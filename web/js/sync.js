// Keeps this device and the server the same. Entries are always saved on the device first.
import * as store from './store.js';

const BATCH = 200;
const EVERY = 30000; // while the app is open

// state.status: 'none' (never connected), 'pending' (waiting to be allowed), 'approved', 'locked' or 'unknown' (the server does not know this device)
export const state = { status: 'none', online: null, waiting: 0, unsent: 0, sending: false, refused: 0, backupFailed: false, device: null, url: '', syncedAt: null };

let tell = () => {};
let running = null;
let again = false;

export class ServerError extends Error {
  constructor(code, answer) {
    super(code);
    this.code = code;
    this.answer = answer;
  }
}

async function ask(path, { url, token, body } = {}) {
  let response;
  let answer;
  try {
    response = await fetch(`${url}/api/${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { ...(token && { authorization: `Bearer ${token}` }), ...(body && { 'content-type': 'application/json' }) },
      body: body && JSON.stringify(body),
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });
    answer = await response.json();
  } catch {
    // No connection, or something else answered at this address.
    throw new ServerError('offline');
  }
  if (!response.ok) throw new ServerError(answer.error ?? 'offline', answer);
  return answer;
}

// A request that needs this device to be allowed.
export async function call(path, body) {
  const server = await store.loadServer();
  if (!server?.token) throw new ServerError('unknown');
  return ask(path, { ...server, body });
}

// Accepts "eddy.example.de", "https://eddy.example.de:8443/" and so on.
export function cleanUrl(input) {
  const address = input.trim();
  try {
    return new URL(/^https?:\/\//i.test(address) ? address : `https://${address}`).origin;
  } catch {
    throw new ServerError('address');
  }
}

export async function findServer(address) {
  const url = cleanUrl(address);
  const status = await ask('status', { url });
  if (status.app !== 'eddy') throw new ServerError('offline');
  return { url, ...status };
}

export async function join(address, name, code) {
  const { url } = await findServer(address);
  const { token, device } = await ask('join', { url, body: { name, ...(code && { code }) } });
  await store.startOver({ url, token, device, status: device.status, epoch: null, syncedAt: null });
  await refresh();
  sync();
}

// The same server under a new address.
export async function move(address) {
  const { url } = await findServer(address);
  await store.saveServer({ url });
  await refresh();
  sync();
}

export async function forget() {
  await store.saveServer(null);
  await refresh();
}

async function refresh(changes = {}) {
  const server = await store.loadServer();
  Object.assign(state, {
    status: server?.status ?? 'none', device: server?.device ?? null, url: server?.url ?? '', syncedAt: server?.syncedAt ?? null,
    unsent: await store.countOutbox(),
  }, changes);
  tell(false);
}

// Sends and fetches now. Calls while it is running lead to one more round afterwards.
export function sync() {
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    do {
      again = false;
      await refresh({ sending: true });
      try {
        await round();
      } finally {
        await refresh({ sending: false });
      }
    } while (again);
  })().catch((error) => console.error(error)).finally(() => { running = null; });
  return running;
}

async function round() {
  let server = await store.loadServer();
  if (!server?.token || server.status === 'locked' && document.hidden) return;
  try {
    if (server.status !== 'approved') {
      const { device } = await ask('me', server);
      await store.saveServer({ device, status: device.status });
      if (device.status !== 'approved') return await refresh({ online: true });
    }
    const refused = new Set();
    for (let restarts = 0; ;) {
      server = await store.loadServer();
      if (!server?.token) return;
      const sent = await store.loadOutbox(refused, BATCH);
      let answer;
      try {
        answer = await ask('sync', { ...server, body: { epoch: server.epoch, cursor: server.cursor, entries: sent } });
      } catch (error) {
        if (error.code !== 'epoch' || restarts++) throw error;
        await store.startOver({ epoch: error.answer.epoch }); // the server was restored from a backup
        continue;
      }
      for (const { id } of answer.rejected) refused.add(id);
      const changed = await store.applySync(sent, answer, server.token);
      await refresh({ online: true, waiting: answer.waiting, backupFailed: answer.backupFailed, refused: refused.size });
      if (changed) tell(true);
      if (!answer.more && sent.length < BATCH) return;
    }
  } catch (error) {
    if (!(error instanceof ServerError)) throw error;
    if (['locked', 'pending', 'unknown'].includes(error.code)) await store.saveServer({ status: error.code });
    await refresh({ online: ['locked', 'pending', 'unknown'].includes(error.code) });
  }
}

// changed(true) is called when entries arrived, changed(false) when only the state did.
export async function start(changed) {
  tell = changed;
  await refresh();
  addEventListener('online', sync);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  setInterval(() => { if (!document.hidden) sync(); }, EVERY);
  setInterval(() => { if (!document.hidden && state.status === 'pending') sync(); }, 4000);
  sync();
}

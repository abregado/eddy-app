// The web server: the app under /, everything else under /api/.
import http from 'node:http';
import { listBackups, makeBackup, pruneBackups, openDatabase } from './database.js';
import { createDevices, Refusal } from './devices.js';
import { createSync } from './sync.js';
import { loadWeb } from './web.js';
import { problemPage } from './problem.js';

const LARGEST_REQUEST = 8e6;

async function readJson(request) {
  const parts = [];
  let size = 0;
  for await (const part of request) {
    size += part.length;
    if (size > LARGEST_REQUEST) throw new Refusal(413, 'size');
    parts.push(part);
  }
  let body;
  try {
    body = JSON.parse(Buffer.concat(parts).toString() || '{}');
  } catch {
    throw new Refusal(400, 'json');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Refusal(400, 'json');
  return body;
}

// Puts versions in order. Test versions such as 0.3.0-beta.1 come before their release 0.3.0.
function isNewer(a, b) {
  const [x, y] = [a, b].map((version) => {
    const [numbers, beta] = version.split('-beta.');
    return [...numbers.split('.').map(Number), beta ? Number(beta) : Infinity];
  });
  const at = x.findIndex((n, i) => n !== y[i]);
  return at >= 0 && x[at] > y[at];
}

// The newest release, asked for only when someone taps the button. Nothing is ever installed from here.
// GitHub leaves out test versions, because they are marked as pre-releases.
async function newestRelease(repository, appVersion) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repository ?? '')) throw new Refusal(503, 'norepo');
  let answer;
  try {
    answer = await fetch(`https://api.github.com/repos/${repository}/releases/latest`, {
      headers: { accept: 'application/vnd.github+json', 'user-agent': 'eddy-server' },
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new Refusal(502, 'offline');
  }
  if (answer.status === 404) throw new Refusal(503, 'norepo');
  if (!answer.ok) throw new Refusal(502, 'offline');
  const { tag_name: tag } = await answer.json();
  const newest = String(tag).replace(/^v/, '');
  // A test version is newer than the last release. The app must not offer the way back as an update.
  return { newest: isNewer(newest, appVersion) ? newest : appVersion, page: `https://github.com/${repository}/releases/latest` };
}

export function startServer({ dir, webDir, appVersion, repository, port = 8080, host, nightlyHour = 3, migrations }) {
  const web = loadWeb(webDir, appVersion);
  let store = null;
  let problem = null;
  let devices;
  let sync;
  let backupError = null;
  try {
    store = openDatabase({ dir, appVersion, migrations });
    devices = createDevices(store.db, dir);
    sync = createSync(store.db);
  } catch (error) {
    store?.close();
    store = null;
    // Stay up and explain, instead of restarting for ever.
    problem = { code: error.code ?? 'other', message: error.message };
    console.error(`Eddy did not open the data (${problem.code}): ${error.message}`);
  }

  const today = (now) => [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  function nightly() {
    const now = new Date();
    if (!store || now.getHours() < nightlyHour) return;
    try {
      if (listBackups(dir).some((b) => b.kind === 'nightly' && b.day === today(now))) return;
      makeBackup(store.db, dir, 'nightly');
      pruneBackups(dir);
      backupError = null;
    } catch (error) {
      backupError = error.message;
      console.error(`The nightly backup failed: ${error.message}`);
    }
  }
  const timer = setInterval(nightly, 600000);
  nightly();

  // [method, path, needs an approved device, work]
  const routes = [
    ['GET', '/api/status', false, () => ({ app: 'eddy', version: appVersion, needsCode: devices.needsCode() })],
    ['POST', '/api/join', false, async ({ request }) => devices.join(await readJson(request))],
    ['POST', '/api/sync', true, async ({ request, device }) => ({ ...sync(await readJson(request), device.id), waiting: devices.waiting(), backupFailed: !!backupError })],
    ['GET', '/api/devices', true, () => ({ devices: devices.list(), version: appVersion, backup: listBackups(dir)[0] ?? null, backupFailed: !!backupError })],
    ['POST', '/api/devices/allow', true, async ({ request }) => { devices.allow(String((await readJson(request)).id)); return {}; }],
    ['POST', '/api/devices/lock', true, async ({ request, device }) => { devices.lock(String((await readJson(request)).id), device.id); return {}; }],
    ['POST', '/api/backup', true, () => {
      makeBackup(store.db, dir, 'manual');
      pruneBackups(dir);
      backupError = null;
      return { backup: listBackups(dir).find((b) => b.kind === 'manual') };
    }],
    ['GET', '/api/newest', true, () => newestRelease(repository, appVersion)],
  ];

  async function api(request, pathname) {
    if (problem) throw new Refusal(503, 'stopped');
    const token = request.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    if (request.method === 'GET' && pathname === '/api/me') return { device: devices.find(token) };
    const route = routes.find(([method, path]) => method === request.method && path === pathname);
    if (!route) throw new Refusal(404, 'path');
    const device = route[2] ? devices.find(token) : null;
    if (device && device.status !== 'approved') throw new Refusal(403, device.status);
    return route[3]({ request, device });
  }

  const server = http.createServer(async (request, response) => {
    const { pathname } = new URL(request.url, 'http://eddy');
    response.setHeader('x-content-type-options', 'nosniff');
    response.setHeader('referrer-policy', 'no-referrer');
    if (pathname.startsWith('/api/')) {
      // An app that was installed under an older address may still reach the server under the new one.
      // This is safe for any origin, because access depends on the token and never on cookies.
      response.setHeader('access-control-allow-origin', '*');
      response.setHeader('cache-control', 'no-store');
      if (request.method === 'OPTIONS') {
        response.setHeader('access-control-allow-headers', 'authorization, content-type');
        response.setHeader('access-control-allow-methods', 'GET, POST');
        response.setHeader('access-control-max-age', '600');
        return response.writeHead(204).end();
      }
      let status = 200;
      let body;
      try {
        body = await api(request, pathname);
      } catch (error) {
        if (!(error instanceof Refusal)) console.error(`${request.method} ${pathname}: ${error.stack}`);
        status = error instanceof Refusal ? error.status : 500;
        body = { error: error instanceof Refusal ? error.code : 'server', ...error.more };
      }
      if (!request.complete) response.setHeader('connection', 'close');
      response.writeHead(status, { 'content-type': 'application/json' });
      return response.end(JSON.stringify(body));
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') return response.writeHead(405).end();
    response.setHeader('content-security-policy', "frame-ancestors 'none'");
    if (problem) {
      response.writeHead(503, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      return response.end(problemPage(problem));
    }
    const file = web.get(pathname);
    if (!file) return response.writeHead(404).end();
    response.setHeader('etag', file.tag);
    response.setHeader('cache-control', 'no-cache');
    if (request.headers['if-none-match'] === file.tag) return response.writeHead(304).end();
    response.writeHead(200, { 'content-type': file.type, 'content-length': file.body.length });
    response.end(file.body);
  });

  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(port, host, () => resolve({
      port: server.address().port,
      problem,
      db: store?.db,
      nightly,
      async stop() {
        clearInterval(timer);
        await new Promise((done) => { server.close(done); server.closeIdleConnections(); setTimeout(() => server.closeAllConnections(), 3000).unref(); });
        store?.close();
      },
    }));
  });
}

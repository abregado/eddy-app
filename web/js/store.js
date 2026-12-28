// Entries live in IndexedDB on this device.
//
// An entry: { id, type, at, values, createdAt, updatedAt, deletedAt, example, import }
// import: when it came from a spreadsheet, so that a whole import can be taken back
// Deleting only sets deletedAt, so that sync can pass deletions on to other devices.
//
// Three stores: entries, outbox (ids that the server has not confirmed yet) and meta (the server connection).
// Everything that belongs together is written in one transaction, so a crash cannot separate it.

let database;

function open() {
  database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('eddy', 2);
    request.onupgradeneeded = () => {
      const { result: db } = request;
      if (!db.objectStoreNames.contains('entries')) db.createObjectStore('entries', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('outbox')) db.createObjectStore('outbox', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta');
    };
    request.onsuccess = () => {
      // Let a newer version of the app in another tab change the database.
      request.result.onversionchange = () => { request.result.close(); database = undefined; };
      resolve(request.result);
    };
    request.onerror = () => reject(request.error);
  }).catch((error) => {
    database = undefined; // let the next call try again
    throw error;
  });
  return database;
}

// work gets the three stores. What it returns through `give` is the result once everything is safely written.
async function run(mode, work) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['entries', 'outbox', 'meta'], mode);
    const store = (name) => transaction.objectStore(name);
    let result;
    work({ entries: store('entries'), outbox: store('outbox'), meta: store('meta') }, (value) => { result = value; });
    transaction.oncomplete = () => resolve(result);
    transaction.onerror = transaction.onabort = () => reject(transaction.error);
  });
}

const then = (request, next) => { request.onsuccess = () => next(request.result); };

// Every entry on this device, the latest first. Deleted ones are included and have deletedAt.
export async function loadEntries() {
  const all = await run('readonly', ({ entries }, give) => then(entries.getAll(), give));
  return all.sort((a, b) => b.at - a.at);
}

export function putEntries(list) {
  return run('readwrite', ({ entries, outbox }) => {
    for (const entry of list) {
      then(entries.get(entry.id), (current) => {
        // Always later than the version it replaces, even when this phone's clock is behind.
        const updatedAt = Math.max(Date.now(), (current?.updatedAt ?? 0) + 1);
        entries.put({ ...entry, updatedAt });
        if (!entry.example) outbox.put({ id: entry.id });
      });
    }
  });
}

export const removeEntries = (list) => putEntries(list.map((entry) => ({ ...entry, deletedAt: Date.now() })));

// ---- For sync.js ----

export const loadServer = () => run('readonly', ({ meta }, give) => then(meta.get('server'), (server) => give(server ?? null)));

// Changes some fields of the server connection. null forgets the connection.
export const saveServer = (change) => run('readwrite', ({ meta }) => {
  if (!change) return meta.delete('server');
  then(meta.get('server'), (server) => { if (server) meta.put({ ...server, ...change }, 'server'); });
});

// Starts over with a server: everything on this device is sent, and everything there is fetched.
export const startOver = (change) => run('readwrite', ({ entries, outbox, meta }) => {
  then(entries.getAll(), (all) => { for (const entry of all) if (!entry.example) outbox.put({ id: entry.id }); });
  then(meta.get('server'), (server) => meta.put({ ...server, ...change, cursor: 0 }, 'server'));
});

export const countOutbox = () => run('readonly', ({ outbox }, give) => then(outbox.count(), give));

// The next entries to send, without the ones in `skip`.
export const loadOutbox = (skip, most) => run('readonly', ({ entries, outbox }, give) => {
  then(outbox.getAllKeys(), (ids) => {
    const list = [];
    give(list);
    for (const id of ids.filter((id) => !skip.has(id)).slice(0, most)) then(entries.get(id), (entry) => { if (entry) list.push(entry); });
  });
});

// Takes in an answer of the server. An entry that was changed here in the meantime stays, and is sent next time.
// token: the connection that was used, because the device may have joined another server since.
export const applySync = (sent, answer, token) => run('readwrite', ({ entries, outbox, meta }, give) => {
  give(false); // becomes true when something on this device changed
  then(meta.get('server'), (server) => {
    if (server?.token === token) apply(sent, answer, server, { entries, outbox, meta }, give);
  });
});

function apply(sent, answer, server, { entries, outbox, meta }, give) {
  const accepted = new Set(answer.accepted);
  for (const { id, updatedAt } of sent) {
    if (accepted.has(id)) then(entries.get(id), (current) => { if (current?.updatedAt === updatedAt) outbox.delete(id); });
  }
  // Requests run in order. This one only waits until everything above is done, because the next part depends on it:
  // an entry that lost against a later edit has just left the outbox, and is replaced by the winner here.
  then(outbox.count(), () => {
    for (const entry of answer.entries) {
      then(outbox.getKey(entry.id), (waiting) => {
        if (waiting) return;
        then(entries.get(entry.id), (current) => {
          if (JSON.stringify(current) === JSON.stringify(entry)) return;
          entries.put(entry);
          give(true);
        });
      });
    }
  });
  meta.put({ ...server, epoch: answer.epoch, cursor: answer.cursor, syncedAt: Date.now() }, 'server');
}

export function newId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  // randomUUID is missing on plain http, for example when testing over the local network.
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
}

// A half-finished entry, so that nothing is lost when the phone closes the app in the background.
const DRAFT = 'eddy-draft';
export const saveDraft = (draft) => localStorage.setItem(DRAFT, JSON.stringify(draft));
export const clearDraft = () => localStorage.removeItem(DRAFT);
export function loadDraft() {
  try {
    return JSON.parse(localStorage.getItem(DRAFT));
  } catch {
    return null;
  }
}

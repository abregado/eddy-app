// Entries live in IndexedDB on this device.
//
// An entry: { id, type, at, values, createdAt, updatedAt, deletedAt, example }
// Deleting only sets deletedAt. A later sync needs that to pass deletions on to other devices.

let database;

function open() {
  database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('eddy', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('entries', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }).catch((error) => {
    database = undefined; // let the next call try again
    throw error;
  });
  return database;
}

async function run(mode, work) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('entries', mode);
    const request = work(transaction.objectStore('entries'));
    transaction.oncomplete = () => resolve(request?.result);
    transaction.onerror = transaction.onabort = () => reject(transaction.error);
  });
}

export async function loadEntries() {
  const all = await run('readonly', (store) => store.getAll());
  return all.filter((entry) => !entry.deletedAt).sort((a, b) => b.at - a.at);
}

export function putEntries(entries) {
  const updatedAt = Date.now();
  return run('readwrite', (store) => {
    for (const entry of entries) store.put({ ...entry, updatedAt });
  });
}

export const removeEntries = (entries) => putEntries(entries.map((entry) => ({ ...entry, deletedAt: Date.now() })));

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

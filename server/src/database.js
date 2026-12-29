// Opens the database, and brings it up to date without ever touching the original before the new one is proven.
import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { MIGRATIONS } from './migrations.js';
import { moveInto } from './files.js';

const APPLICATION = 0x45444459; // "EDDY", marks the file as ours
const KEPT_TABLES = ['entries', 'history', 'devices'];

// code picks the explanation on the page in problem.js.
export class StartError extends Error {
  constructor(code, message, cause) {
    super(message, { cause });
    this.code = code;
  }
}

export const places = (dir) => ({
  database: path.join(dir, 'eddy.db'),
  work: path.join(dir, 'eddy.db.new'),
  lock: path.join(dir, 'eddy.lock'),
  backups: path.join(dir, 'backups'),
  restore: path.join(dir, 'restore'),
});

const version = (db) => db.prepare('PRAGMA user_version').get().user_version;
const quote = (file) => `'${file.replaceAll("'", "''")}'`;

function connect(file, options) {
  const db = new DatabaseSync(file, { timeout: 5000, ...options });
  // One plain file and the most careful way of writing. Speed does not matter for two parents.
  try {
    if (!options?.readOnly) db.exec('PRAGMA journal_mode = DELETE; PRAGMA synchronous = EXTRA;');
  } catch (error) {
    db.close(); // this is where a damaged file is noticed. Windows cannot replace a file that is still open.
    throw error;
  }
  return db;
}

function check(db) {
  if (db.prepare('PRAGMA application_id').get().application_id !== APPLICATION) throw new Error('This is not an Eddy database');
  const { integrity_check: result } = db.prepare('PRAGMA integrity_check').get();
  if (result !== 'ok') throw new Error(`Integrity check: ${result}`);
}

const tables = (db) => new Set(db.prepare("SELECT name FROM sqlite_schema WHERE type = 'table'").all().map((row) => row.name));
function keptIds(db) {
  const present = tables(db);
  return KEPT_TABLES.filter((table) => present.has(table)).map((table) => [table, db.prepare(`SELECT id FROM ${table}`).all().map((row) => row.id)]);
}
function checkNothingLost(before, db) {
  for (const [table, ids] of before) {
    const now = new Set(db.prepare(`SELECT id FROM ${table}`).all().map((row) => row.id));
    const lost = ids.filter((id) => !now.has(id)).length;
    if (lost) throw new Error(`${lost} of ${ids.length} rows are missing from ${table}`);
  }
}

const getMeta = (db, key) => db.prepare('SELECT value FROM meta WHERE key = ?').get(key)?.value;
export const setMeta = (db, key, value) => db.prepare('INSERT INTO meta VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value').run(key, value);
export { getMeta };

function removeWork(file) {
  for (const end of ['', '-journal', '-wal', '-shm']) fs.rmSync(file + end, { force: true });
}

// ---- Backups ----

const stamp = (time) => {
  const d = new Date(time);
  const two = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}`;
};

function freeName(dir, kind, appVersion, now) {
  for (let i = 1; ; i++) {
    const file = path.join(dir, `eddy-${stamp(now)}-${kind}${i > 1 ? `-${i}` : ''}-v${appVersion}.db`);
    if (!fs.existsSync(file)) return file;
  }
}

// Writes a complete copy, reads it back, and only then gives it its final name.
export function makeBackup(db, dir, kind, now = Date.now()) {
  const { backups } = places(dir);
  fs.mkdirSync(backups, { recursive: true });
  const file = freeName(backups, kind, getMeta(db, 'app_version') ?? 'unknown', now);
  const part = `${file}.part`;
  try {
    db.exec(`VACUUM INTO ${quote(part)}`);
    const copy = connect(part, { readOnly: true });
    try {
      check(copy);
      checkNothingLost(keptIds(db), copy);
    } finally {
      copy.close();
    }
    moveInto(part, file);
  } catch (error) {
    removeWork(part);
    throw error;
  }
  return path.basename(file);
}

const BACKUP = /^eddy-(\d{4}-\d\d-\d\d)-(\d{4})-(nightly|manual|before-update|before-restore)(?:-\d+)?-v.+\.db$/;
export function listBackups(dir) {
  const { backups } = places(dir);
  if (!fs.existsSync(backups)) return [];
  return fs.readdirSync(backups).filter((name) => BACKUP.test(name)).sort().reverse().map((name) => {
    const [, day, , kind] = name.match(BACKUP);
    const { size, mtimeMs } = fs.statSync(path.join(backups, name));
    return { name, day, kind, size, at: Math.round(mtimeMs) };
  });
}

// Keeps 14 nightly backups and the last one of each of 12 months, and the 10 newest of every other kind.
export function pruneBackups(dir) {
  const all = listBackups(dir);
  const keep = new Set();
  for (const kind of ['manual', 'before-update', 'before-restore']) all.filter((b) => b.kind === kind).slice(0, 10).forEach((b) => keep.add(b));
  const nightly = all.filter((b) => b.kind === 'nightly');
  nightly.slice(0, 14).forEach((b) => keep.add(b));
  const months = new Map();
  for (const b of nightly) if (!months.has(b.day.slice(0, 7))) months.set(b.day.slice(0, 7), b);
  [...months.values()].slice(0, 12).forEach((b) => keep.add(b));
  for (const b of all) if (!keep.has(b)) fs.rmSync(path.join(places(dir).backups, b.name));
}

// ---- Opening ----

// step is called before and after everything that touches the disk. The tests cut the power there.
export function openDatabase({ dir, appVersion, migrations = MIGRATIONS, step = () => {} }) {
  const at = places(dir);
  try {
    fs.mkdirSync(at.backups, { recursive: true });
    fs.mkdirSync(at.restore, { recursive: true });
  } catch (error) {
    throw new StartError('folder', `Cannot write to the data folder: ${error.message}`, error);
  }

  // Two servers on one folder would lose entries, for example an old container that still runs during an update.
  // The system lets go of this lock by itself when the process ends, however it ends.
  let lock;
  try {
    lock = new DatabaseSync(at.lock, { timeout: 8000 });
    lock.exec('BEGIN EXCLUSIVE');
  } catch (error) {
    lock?.close();
    throw /locked|busy/i.test(error.message)
      ? new StartError('busy', 'Another Eddy server is using this data folder', error)
      : new StartError('folder', `Cannot write to the data folder: ${error.message}`, error);
  }

  try {
    removeWork(at.work); // left over from an interrupted update
    for (const name of fs.readdirSync(at.backups)) if (/\.db\.part(-\w+)?$/.test(name)) fs.rmSync(path.join(at.backups, name));

    if (!restoreIfAsked(at, dir, appVersion, migrations, step)) updateIfNeeded(at, dir, appVersion, migrations, step);

    const db = connect(at.database);
    setMeta(db, 'app_version', appVersion);
    return { db, close: () => { db.close(); lock.close(); } };
  } catch (error) {
    lock.close();
    throw error;
  }
}

// Returns an open and checked database, or throws a StartError.
function openExisting(file, migrations) {
  let db;
  try {
    db = connect(file);
    check(db);
  } catch (error) {
    db?.close();
    throw new StartError('damaged', `${path.basename(file)} cannot be read: ${error.message}`, error);
  }
  if (version(db) > migrations.length) {
    const from = getMeta(db, 'app_version');
    db.close();
    throw new StartError('newer', `The data was written by a newer version of Eddy (${from})`);
  }
  return db;
}

// Runs the missing migrations on the copy at `file` and proves the result.
function migrate(file, migrations, step) {
  const db = connect(file);
  try {
    const before = keptIds(db);
    for (let i = version(db); i < migrations.length; i++) {
      step(`before migration ${i + 1}`);
      db.exec('BEGIN IMMEDIATE');
      migrations[i](db);
      step(`inside migration ${i + 1}`);
      db.exec(`PRAGMA user_version = ${i + 1}`);
      db.exec('COMMIT');
      step(`after migration ${i + 1}`);
    }
    check(db);
    checkNothingLost(before, db);
  } finally {
    db.close();
  }
}

function swapIn(at, step) {
  // A journal left beside the old file would be applied to the new one. Closing cleanly removes it, so this is a last guard.
  if (fs.existsSync(`${at.database}-journal`)) throw new Error('The database was not closed cleanly');
  step('before swap');
  moveInto(at.work, at.database);
  step('after swap');
}

function updateIfNeeded(at, dir, appVersion, migrations, step) {
  if (!fs.existsSync(at.database)) {
    // Backups without a database mean that something went wrong. Starting empty would hide that.
    if (listBackups(dir).length) throw new StartError('missing', 'There are backups but no eddy.db in the data folder');
    const db = connect(at.work);
    db.exec(`PRAGMA application_id = ${APPLICATION}`);
    db.close();
    migrate(at.work, migrations, step);
    const fresh = connect(at.work);
    setMeta(fresh, 'epoch', randomUUID());
    setMeta(fresh, 'app_version', appVersion);
    fresh.close();
    swapIn(at, step);
    return;
  }

  const db = openExisting(at.database, migrations);
  const sameLayout = version(db) === migrations.length;
  if (sameLayout && getMeta(db, 'app_version') === appVersion) return db.close();
  try {
    try {
      step('before backup');
      makeBackup(db, dir, 'before-update');
      step('after backup');
      if (sameLayout) return; // only the app is new
      db.exec(`VACUUM INTO ${quote(at.work)}`);
      step('after copy');
    } finally {
      db.close();
    }
    migrate(at.work, migrations, step);
    swapIn(at, step);
  } catch (error) {
    removeWork(at.work);
    throw new StartError('update', `The update failed and the data was left as it was: ${error.message}`, error);
  }
}

// A backup that someone copied into the restore folder replaces the database.
function restoreIfAsked(at, dir, appVersion, migrations, step) {
  const files = fs.readdirSync(at.restore).filter((name) => name.endsWith('.db') && !name.startsWith('.'));
  if (!files.length) return false;
  if (files.length > 1) throw new StartError('restore', 'There is more than one file in the restore folder');
  const source = path.join(at.restore, files[0]);
  try {
    fs.copyFileSync(source, at.work); // work on a copy, the backup stays as it is
    const candidate = openExisting(at.work, migrations);
    candidate.close();
    migrate(at.work, migrations, step);

    const restored = connect(at.work);
    try {
      // A new epoch tells every phone to send all it has, so entries made after the backup come back by themselves.
      setMeta(restored, 'epoch', randomUUID());
      closeAccess(at.database, restored, migrations);
    } finally {
      restored.close();
    }

    if (fs.existsSync(at.database)) {
      // As a plain copy, because it has to work even when the current file is damaged.
      const kept = freeName(at.backups, 'before-restore', appVersion, Date.now());
      fs.copyFileSync(at.database, `${kept}.part`);
      moveInto(`${kept}.part`, kept);
      // An unfinished write belongs to the file that is being replaced.
      if (fs.existsSync(`${at.database}-journal`)) {
        fs.copyFileSync(`${at.database}-journal`, `${kept}-journal`);
        fs.rmSync(`${at.database}-journal`);
      }
    }
    swapIn(at, step);
  } catch (error) {
    removeWork(at.work);
    throw new StartError('restore', `${files[0]} could not be restored and the data was left as it was: ${error.message}`, error);
  }
  fs.renameSync(source, `${source}.restored`);
  return true;
}

// After a restore no device has access. The first one needs the setup code, which only someone who can open the NAS can read.
// The backup may be older than a lock, so its list must never let anyone in.
// Devices that are known to be locked out stay on the list as locked, so that they cannot simply ask again.
function closeAccess(file, restored, migrations) {
  const current = fs.existsSync(file) ? currentDevices(file, migrations) : [];
  restored.exec('BEGIN');
  restored.exec("DELETE FROM devices WHERE status != 'locked'");
  for (const row of current) {
    restored.prepare('DELETE FROM devices WHERE id = ?').run(row.id); // the current database knows better than the backup
    if (row.status !== 'locked') continue;
    const names = Object.keys(row);
    restored.prepare(`INSERT INTO devices (${names}) VALUES (${names.map(() => '?')})`).run(...Object.values(row));
  }
  restored.exec('COMMIT');
}

function currentDevices(file, migrations) {
  let current;
  try {
    current = connect(file);
    check(current);
    if (version(current) !== migrations.length) throw new Error('it has another layout');
    return current.prepare('SELECT * FROM devices').all();
  } catch (error) {
    console.warn(`Which devices are locked out comes from the backup only, because the current list cannot be used: ${error.message}`);
    return [];
  } finally {
    current?.close();
  }
}

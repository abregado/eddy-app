// The most important tests: an update must never lose an entry.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { DatabaseSync } from 'node:sqlite';
import { getMeta, listBackups, makeBackup, openDatabase, pruneBackups } from '../src/database.js';
import { MIGRATIONS } from '../src/migrations.js';
import { startServer } from '../src/server.js';
import { client, FUTURE, here, layout, load, newFolder, setupCode, version, webDir } from './tools.js';

const releases = fs.readdirSync(here('releases')).filter((name) => name.endsWith('.sql')).map((name) => name.slice(0, -4));
const sample = (release) => {
  const dir = newFolder();
  load(fs.readFileSync(here(`releases/${release}.sql`), 'utf8'), path.join(dir, 'eddy.db'));
  return dir;
};
function rows(file) {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    return {
      entries: db.prepare('SELECT id, updated_at, body FROM entries ORDER BY id').all(),
      history: db.prepare('SELECT id, body FROM history ORDER BY id').all(),
      devices: db.prepare('SELECT id, token_hash, status FROM devices ORDER BY id').all(),
    };
  } finally {
    db.close();
  }
}
const main = (dir) => path.join(dir, 'eddy.db');
const backupsOf = (dir, kind) => listBackups(dir).filter((b) => b.kind === kind).map((b) => path.join(dir, 'backups', b.name));
const open = (dir, more) => openDatabase({ dir, appVersion: version, ...more });
// Linux lets go of a file that is replaced while it is open, but Windows refuses. This finds such files on Linux too.
function assertNothingOpen(dir) {
  if (!fs.existsSync('/proc/self/fd')) return;
  const files = fs.readdirSync('/proc/self/fd').map((n) => { try { return fs.readlinkSync(`/proc/self/fd/${n}`); } catch { return ''; } });
  assert.deepEqual(files.filter((file) => file.startsWith(dir)), []);
}
const code = (expected) => (error) => { assert.equal(error.code, expected, error.message); return true; };

test('this version has a sample', () => {
  assert.ok(releases.includes(version), `Run "npm run sample" to add the sample of ${version}`);
});

for (const release of releases) {
  test(`data of ${release} survives the update to this version`, () => {
    const dir = sample(release);
    const before = rows(main(dir));
    assert.ok(before.entries.length >= 40 && before.history.length && before.devices.length >= 4);
    open(dir).close();
    assert.deepEqual(rows(main(dir)), before);
  });

  test(`${release} ends with the same layout as a new installation`, () => {
    // Fails when someone edits a migration that was already released.
    const old = open(sample(release));
    const fresh = open(newFolder());
    assert.deepEqual(layout(old.db), layout(fresh.db));
    old.close();
    fresh.close();
  });

  test(`an app of ${release} can still sync`, async () => {
    const dir = newFolder();
    const server = await startServer({ dir, webDir, appVersion: version, port: 0, host: '127.0.0.1' });
    const ask = client(server.port);
    const { token } = await ask('join', { body: { name: 'Old app', code: setupCode(dir) } });
    const request = JSON.parse(fs.readFileSync(here(`releases/${release}.json`)));
    const answer = await ask('sync', { token, body: request });
    await server.stop();
    assert.equal(answer.status, 200);
    assert.deepEqual(answer.accepted, request.entries.map((e) => e.id));
    assert.deepEqual(answer.rejected, []);
    assert.deepEqual(answer.entries, request.entries);
  });
}

test('an update makes a backup first and keeps every entry', () => {
  const dir = sample(version);
  const before = rows(main(dir));
  open(dir, { appVersion: '9.0.0', migrations: FUTURE }).close();
  assert.deepEqual(rows(main(dir)), before);
  const [backup, ...others] = backupsOf(dir, 'before-update');
  assert.equal(others.length, 0);
  assert.ok(backup.endsWith(`-v${version}.db`), 'the name says which version can open it');
  assert.deepEqual(rows(backup), before);
});

test('a new version without a new layout makes a backup too, but only on its first start', () => {
  const dir = sample(version);
  const before = rows(main(dir));
  open(dir).close();
  assert.equal(backupsOf(dir, 'before-update').length, 0, 'the same version again');
  open(dir, { appVersion: '9.0.0' }).close();
  open(dir, { appVersion: '9.0.0' }).close();
  const [backup, ...others] = backupsOf(dir, 'before-update');
  assert.equal(others.length, 0);
  assert.ok(backup.endsWith(`-v${version}.db`));
  assert.deepEqual(rows(backup), before);
  assert.deepEqual(rows(main(dir)), before);
});

test('a power cut at any step of an update loses nothing', () => {
  let cuts = 0;
  for (let cutAt = 1; ; cutAt++) {
    const dir = sample(version);
    const before = rows(main(dir));
    const { stdout, status, stderr } = spawnSync(process.execPath, [here('cut.js'), dir, cutAt], { encoding: 'utf8' });
    if (stdout !== 'cut') {
      assert.equal(status, 0, stderr);
      break;
    }
    cuts++;
    assert.deepEqual(rows(main(dir)), before, `right after the cut at step ${cutAt}`);
    open(dir, { appVersion: '9.0.0', migrations: FUTURE }).close();
    assert.deepEqual(rows(main(dir)), before, `after starting again, cut at step ${cutAt}`);
    assert.deepEqual(fs.readdirSync(dir).sort(), ['backups', 'eddy.db', 'eddy.lock', 'restore']);
  }
  assert.ok(cuts >= 10, `only ${cuts} steps were cut`);
});

test('a power cut while entries are being written keeps everything that was confirmed', async () => {
  const dir = newFolder();
  for (let round = 0; round < 5; round++) {
    const child = spawn(process.execPath, [here('writer.js'), dir, round], { stdio: ['ignore', 'pipe', 'inherit'] });
    let output = '';
    child.stdout.on('data', (data) => { output += data; if (output.length > 200 + round * 90) child.kill('SIGKILL'); });
    await once(child, 'close');
    const confirmed = output.split('\n').slice(0, -1);
    assert.ok(confirmed.length);
    const { db, close } = open(dir);
    for (const id of confirmed) assert.ok(db.prepare('SELECT 1 FROM entries WHERE id = ?').get(id), id);
    close();
  }
});

for (const [name, bad] of [
  ['fails', () => { throw new Error('does not work'); }],
  ['loses an entry', (db) => db.exec('DELETE FROM entries WHERE seq = 7')],
  ['loses the history', (db) => db.exec('DELETE FROM history')],
]) {
  test(`an update that ${name} is undone completely`, () => {
    const dir = sample(version);
    const before = fs.readFileSync(main(dir));
    assert.throws(() => open(dir, { appVersion: '9.0.0', migrations: [...MIGRATIONS, bad] }), code('update'));
    assert.ok(before.equals(fs.readFileSync(main(dir))), 'the file is byte for byte the same');
    open(dir).close(); // the previous version still works
  });
}

test('an older version refuses newer data and leaves it alone', () => {
  const dir = sample(version);
  open(dir, { appVersion: '9.0.0', migrations: FUTURE }).close();
  const before = fs.readFileSync(main(dir));
  assert.throws(() => open(dir), code('newer'));
  assert.ok(before.equals(fs.readFileSync(main(dir))));

  // The way back: restore the backup from before the update.
  const [backup] = backupsOf(dir, 'before-update');
  fs.copyFileSync(backup, path.join(dir, 'restore', path.basename(backup)));
  open(dir).close();
  assert.equal(rows(main(dir)).entries.length, 40);
  assert.ok(before.equals(fs.readFileSync(backupsOf(dir, 'before-restore')[0])), 'the newer data is kept too');
});

test('damaged data is not opened, and a backup brings it back', () => {
  const dir = sample(version);
  const first = open(dir);
  makeBackup(first.db, dir, 'manual');
  first.close();
  const good = rows(main(dir));
  fs.writeFileSync(main(dir), 'not a database at all, but long enough to be looked at'.repeat(100));
  assert.throws(() => open(dir), code('damaged'));
  assertNothingOpen(dir);
  const [backup] = backupsOf(dir, 'manual');
  fs.copyFileSync(backup, path.join(dir, 'restore', 'any name.db'));
  open(dir).close();
  assert.deepEqual(rows(main(dir)), { ...good, devices: good.devices.filter((d) => d.status === 'locked') });
  assert.deepEqual(fs.readdirSync(path.join(dir, 'restore')), ['any name.db.restored']);
});

test('a missing database is not silently replaced by an empty one', () => {
  const dir = sample(version);
  const first = open(dir);
  makeBackup(first.db, dir, 'manual');
  first.close();
  fs.rmSync(main(dir));
  assert.throws(() => open(dir), code('missing'));
  assert.ok(!fs.existsSync(main(dir)));
});

// Restores a backup in which every device was allowed, after `change` was made to the current database.
function restoreAfter(change) {
  const dir = sample(version);
  const first = open(dir);
  first.db.exec("UPDATE devices SET status = 'approved'");
  makeBackup(first.db, dir, 'manual');
  change(first.db, dir);
  const epoch = getMeta(first.db, 'epoch');
  first.close();
  fs.copyFileSync(backupsOf(dir, 'manual')[0], path.join(dir, 'restore', 'b.db'));
  return { dir, epoch };
}

test('after a restore no device has access, and locked ones stay locked', () => {
  const { dir, epoch } = restoreAfter((db) => db.exec("UPDATE devices SET status = 'locked' WHERE name = 'Altes iPad'"));
  const second = open(dir);
  assert.deepEqual(second.db.prepare('SELECT name, status FROM devices').all().map((d) => ({ ...d })), [{ name: 'Altes iPad', status: 'locked' }]);
  assert.notEqual(getMeta(second.db, 'epoch'), epoch);
  second.close();
});

test('no device from the backup has access when the current database is gone or damaged', () => {
  for (const harm of [(file) => fs.rmSync(file), (file) => fs.writeFileSync(file, 'x'.repeat(5000))]) {
    const { dir } = restoreAfter(() => {});
    harm(main(dir));
    open(dir).close();
    assertNothingOpen(dir);
    assert.deepEqual(rows(main(dir)).devices, []);
    assert.equal(rows(main(dir)).entries.length, 40);
  }
});

test('a lock that is only in the backup survives, unless the device was allowed again', () => {
  const dir = sample(version); // "Altes iPad" is locked in the sample
  const first = open(dir);
  makeBackup(first.db, dir, 'manual');
  first.close();
  const [backup] = backupsOf(dir, 'manual');
  const restore = () => { fs.copyFileSync(backup, path.join(dir, 'restore', 'b.db')); open(dir).close(); return rows(main(dir)).devices.map((d) => d.status); };
  fs.rmSync(main(dir));
  assert.deepEqual(restore(), ['locked']);
  const again = open(dir);
  again.db.exec("UPDATE devices SET status = 'approved'");
  again.close();
  assert.deepEqual(restore(), []);
});

test('a wrong file in the restore folder changes nothing', () => {
  const dir = sample(version);
  open(dir).close();
  const before = fs.readFileSync(main(dir));
  fs.writeFileSync(path.join(dir, 'restore', 'photo.db'), 'x'.repeat(5000));
  assert.throws(() => open(dir), code('restore'));
  assertNothingOpen(dir);
  assert.ok(before.equals(fs.readFileSync(main(dir))));
});

test('two servers cannot use the same folder', { timeout: 20000 }, () => {
  const dir = sample(version);
  const first = open(dir);
  assert.throws(() => open(dir), code('busy'));
  first.close();
  open(dir).close();
});

test('old backups are thinned out, the important ones stay', () => {
  const dir = sample(version);
  const { close } = open(dir);
  const folder = path.join(dir, 'backups');
  for (let day = 0; day < 500; day++) {
    const d = new Date(Date.UTC(2025, 0, 1 + day)).toISOString().slice(0, 10);
    fs.writeFileSync(path.join(folder, `eddy-${d}-0300-nightly-v0.1.0.db`), '');
  }
  fs.writeFileSync(path.join(folder, 'eddy-2025-01-01-0900-before-update-v0.1.0.db'), '');
  fs.writeFileSync(path.join(folder, 'my own copy.db'), '');
  pruneBackups(dir);
  const left = listBackups(dir);
  assert.equal(left.filter((b) => b.kind === 'nightly').length, 14 + 11);
  assert.equal(left.filter((b) => b.kind === 'before-update').length, 1);
  assert.ok(fs.existsSync(path.join(folder, 'my own copy.db')));
  close();
});

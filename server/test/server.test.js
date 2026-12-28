import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { startServer } from '../src/server.js';
import { listBackups } from '../src/database.js';
import { client, entry, newFolder, setupCode, webDir } from './tools.js';

async function setUp(t, options = {}) {
  const dir = options.dir ?? newFolder();
  const start = () => startServer({ dir, webDir, appVersion: '1.2.3', port: 0, host: '127.0.0.1', ...options });
  const server = await start();
  t.after(() => server.stop().catch(() => {}));
  return { dir, server, start, ask: client(server.port), page: (url, init) => fetch(`http://127.0.0.1:${server.port}${url}`, init) };
}
async function withTwo(t, options) {
  const all = await setUp(t, options);
  const { ask, dir } = all;
  const a = await ask('join', { body: { name: 'A', code: setupCode(dir) } });
  const b = await ask('join', { body: { name: 'B' } });
  await ask('devices/allow', { token: a.token, body: { id: b.device.id } });
  const sync = (who, entries = [], cursor = 0, epoch = null) => ask('sync', { token: who.token, body: { epoch, cursor, entries } });
  return { ...all, a, b, sync };
}

test('the first device needs the setup code, later ones need a device that allows them', async (t) => {
  const { ask, dir } = await setUp(t);
  assert.equal((await ask('status')).needsCode, true);
  assert.equal((await ask('join', { body: { name: 'TV' } })).error, 'code');
  assert.equal((await ask('join', { body: { name: 'TV', code: 'AAAA-AAAA' } })).error, 'code');
  const code = setupCode(dir);
  const a = await ask('join', { body: { name: 'A', code: code.toLowerCase().replace('-', ' ') } });
  assert.equal(a.device.status, 'approved');
  assert.ok(!fs.existsSync(path.join(dir, 'setup-code.txt')));
  assert.equal((await ask('join', { body: { name: 'TV', code } })).error, 'code', 'the code works once');

  const b = await ask('join', { body: { name: 'B' } });
  assert.equal(b.device.status, 'pending');
  for (const route of ['devices', 'newest']) assert.equal((await ask(route, { token: b.token })).status, 403);
  for (const route of ['sync', 'devices/allow', 'devices/lock', 'backup']) assert.equal((await ask(route, { token: b.token, body: { id: b.device.id } })).status, 403);
  assert.equal((await ask('devices', {})).status, 401);
  assert.equal((await ask('devices', { token: 'x' })).status, 401);
  assert.equal((await ask('sync', { token: a.token, body: {} })).waiting, 1);

  const { devices } = await ask('devices', { token: a.token });
  assert.equal(devices[0].number, b.device.number);
  assert.ok(!JSON.stringify(devices).includes('token'));
  await ask('devices/allow', { token: a.token, body: { id: b.device.id } });
  assert.equal((await ask('me', { token: b.token })).device.status, 'approved');
});

test('any device can lock out any other, but not itself', async (t) => {
  const { ask, a, b, sync } = await withTwo(t);
  assert.equal((await ask('devices/lock', { token: b.token, body: { id: b.device.id } })).error, 'self');
  assert.equal((await ask('devices/lock', { token: b.token, body: { id: a.device.id } })).status, 200);
  const refused = await sync(a, [entry(1)]);
  assert.equal(refused.error, 'locked');
  assert.equal((await sync(b)).entries.length, 0);
  await ask('devices/allow', { token: b.token, body: { id: a.device.id } });
  assert.equal((await sync(a, [entry(1)])).status, 200);
});

test('guessing the setup code is slowed down', async (t) => {
  const { ask, dir } = await setUp(t);
  for (let i = 0; i < 10; i++) assert.equal((await ask('join', { body: { name: 'x', code: 'AAAA' } })).status, 403);
  assert.equal((await ask('join', { body: { name: 'x', code: setupCode(dir) } })).status, 429);
});

test('a new setup code can be asked for in the data folder when every phone is lost', async (t) => {
  const { dir, server, start, a } = await withTwo(t);
  await server.stop();
  fs.mkdirSync(path.join(dir, 'new-setup-code'));
  const again = await start();
  t.after(() => again.stop());
  const c = await client(again.port)('join', { body: { name: 'C', code: setupCode(dir) } });
  assert.equal(c.device.status, 'approved');
  assert.equal((await client(again.port)('me', { token: a.token })).device.status, 'approved');
  assert.ok(!fs.existsSync(path.join(dir, 'new-setup-code')));
});

test('entries reach the other device, with fields this version does not know', async (t) => {
  const { a, b, sync } = await withTwo(t);
  const odd = entry(1, { type: 'from-the-future', somethingNew: { deep: [1, 2] } });
  const sent = await sync(a, [odd]);
  assert.deepEqual(sent.accepted, [odd.id]);
  const got = await sync(b);
  assert.deepEqual(got.entries, [odd]);
  assert.deepEqual((await sync(b, [], got.cursor, got.epoch)).entries, []);
});

test('the latest edit wins in any order of arrival, and nothing is thrown away', async (t) => {
  const { a, b, sync, server } = await withTwo(t);
  const v1 = entry(1);
  const v2 = { ...v1, updatedAt: v1.updatedAt + 10, values: { note: 'from B, later' } };
  const v0 = { ...v1, updatedAt: v1.updatedAt - 10, values: { note: 'from A, offline for long' } };
  await sync(a, [v1]);
  await sync(b, [v2]);
  const late = await sync(a, [v0], 99);
  assert.deepEqual(late.accepted, [v1.id]);
  assert.deepEqual(late.entries, [v2], 'the device that lost gets the winner');
  await sync(a, [v0]);
  await sync(b, [v2]);
  const old = server.db.prepare('SELECT body FROM history ORDER BY id').all().map((row) => JSON.parse(row.body));
  assert.deepEqual(old, [v1, v0], 'sending again adds nothing');
});

test('a phone with a clock that runs ahead does not win for ever', async (t) => {
  const { a, b, sync } = await withTwo(t);
  const wrong = entry(1, { updatedAt: Date.now() + 1e10 });
  const [stored] = (await sync(a, [wrong])).entries;
  assert.ok(stored.updatedAt <= Date.now());
  const right = { ...wrong, updatedAt: stored.updatedAt + 1, values: { note: 'corrected' } };
  await new Promise((done) => setTimeout(done, 5));
  await sync(b, [right]);
  assert.deepEqual((await sync(a)).entries, [right]);
});

test('a bad entry does not hold up the good ones', async (t) => {
  const { a, sync } = await withTwo(t);
  const answer = await sync(a, [entry(1), null, { id: 'x' }, entry(2, { at: 'noon' }), entry(3, { values: { note: 'x'.repeat(200000) } }), entry(4)]);
  assert.deepEqual(answer.accepted, [entry(1).id, entry(4).id]);
  assert.deepEqual(answer.rejected.map((r) => r.reason), ['form', 'id', 'at', 'size']);
});

test('many entries come in pages', async (t) => {
  const { a, b, sync } = await withTwo(t);
  await sync(a, Array.from({ length: 1201 }, (_, n) => entry(n)));
  let cursor = 0;
  let total = 0;
  for (let more = true; more;) {
    const answer = await sync(b, [], cursor);
    ({ cursor, more } = answer);
    total += answer.entries.length;
  }
  assert.equal(total, 1201);
});

test('a device is told to start over after a restore', async (t) => {
  const { a, sync } = await withTwo(t);
  const answer = await sync(a, [], 5, 'another-epoch');
  assert.equal(answer.status, 409);
  assert.equal(answer.epoch, (await sync(a)).epoch);
});

test('after a restore the setup code lets the first device in, and entries that were not sent yet arrive', async (t) => {
  const { dir, ask, server, start, a, b, sync } = await withTwo(t);
  const known = await sync(a, [entry(1)]);
  const { backup } = await ask('backup', { token: a.token, body: {} });
  await sync(a, [entry(2)], known.cursor, known.epoch); // on the phone, but not in the backup
  await server.stop();
  fs.copyFileSync(path.join(dir, 'backups', backup.name), path.join(dir, 'restore', 'b.db'));
  const again = await start();
  t.after(() => again.stop());
  const askAgain = client(again.port);
  const syncAgain = (token, entries = [], epoch = null) => askAgain('sync', { token, body: { epoch, cursor: 0, entries } });

  for (const { token } of [a, b]) {
    // "unknown" makes every released app keep its entries and offer to connect again. "me" is what it asks from then on.
    assert.deepEqual(await syncAgain(token, [entry(3)], known.epoch), { status: 401, error: 'unknown' });
    assert.deepEqual(await askAgain('me', { token }), { status: 401, error: 'unknown' });
  }
  assert.equal((await askAgain('status')).needsCode, true);
  assert.equal((await askAgain('join', { body: { name: 'B' } })).error, 'code', 'nobody can even ask before the first one is in');

  const first = await askAgain('join', { body: { name: 'A', code: setupCode(dir) } });
  assert.equal(first.device.status, 'approved');
  await syncAgain(first.token, [entry(1), entry(2), entry(3)]);
  const second = await askAgain('join', { body: { name: 'B' } });
  assert.equal(second.device.status, 'pending');
  await askAgain('devices/allow', { token: first.token, body: { id: second.device.id } });
  assert.deepEqual((await syncAgain(second.token, [entry(4)])).entries, [1, 2, 3, 4].map((n) => entry(n)));
});

test('bad requests are refused without harm', async (t) => {
  const { ask, a } = await withTwo(t);
  for (const raw of ['{', '[]', '"x"', 'null']) assert.equal((await ask('sync', { token: a.token, raw })).status, 400);
  assert.equal((await ask('sync', { token: a.token, raw: ' '.repeat(9e6) }).catch(() => ({ status: 413 }))).status, 413);
  assert.equal((await ask('nothing')).status, 404);
  assert.equal((await ask('status')).app, 'eddy');
});

test('the server hands out the app with sync turned on, and nothing else', async (t) => {
  const { page, dir } = await setUp(t);
  assert.match(await (await page('/')).text(), /connect-src 'self' https:/);
  assert.match(await (await page('/js/config.js')).text(), /SERVER = true/);
  assert.match(await (await page('/sw.js')).text(), /const VERSION = '1\.2\.3-[0-9a-f]{8}';/);
  const app = await page('/js/app.js');
  assert.equal((await page('/js/app.js', { headers: { 'if-none-match': app.headers.get('etag') } })).status, 304);
  for (const url of ['/../server/package.json', '/%2e%2e/server/package.json', '/eddy.db', '/js/', '/setup-code.txt']) assert.equal((await page(url)).status, 404, url);
  assert.ok(dir);
});

test('GitHub Pages stays without a server, and every file works offline', () => {
  assert.match(fs.readFileSync(path.join(webDir, 'js/config.js'), 'utf8'), /^export const SERVER = false;$/m);
  const worker = fs.readFileSync(path.join(webDir, 'sw.js'), 'utf8');
  for (const item of fs.readdirSync(webDir, { recursive: true, withFileTypes: true })) {
    if (!item.isFile() || item.name === 'sw.js') continue;
    const name = path.relative(webDir, path.join(item.parentPath, item.name)).split(path.sep).join('/');
    assert.ok(worker.includes(`'./${name}'`), `${name} is missing in FILES in web/sw.js`);
  }
});

test('backups: every night, and by hand', async (t) => {
  const { dir, ask, a, server } = await withTwo(t, { nightlyHour: 0 });
  server.nightly();
  assert.equal(listBackups(dir).filter((b) => b.kind === 'nightly').length, 1, 'one a day');
  const { backup } = await ask('backup', { token: a.token, body: {} });
  assert.equal(backup.kind, 'manual');
  assert.equal((await ask('devices', { token: a.token })).backupFailed, false);
});

test('a problem with the data is explained instead of crashing', async (t) => {
  const dir = newFolder();
  fs.writeFileSync(path.join(dir, 'eddy.db'), 'garbage'.repeat(1000));
  const { page, ask } = await setUp(t, { dir });
  const answer = await page('/');
  assert.equal(answer.status, 503);
  assert.match(await answer.text(), /restore/);
  assert.deepEqual(await ask('status'), { status: 503, error: 'stopped' });
});

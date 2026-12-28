// Writes the sample of this version into test/releases. Run it for every release: npm run sample
// Its test versions share it. Until the release, replace it whenever the database changes: npm run sample -- --replace
// Never change a sample after its version was released.
//   <version>.sql   the database as this version leaves it
//   <version>.json  what an app of this version sends
import fs from 'node:fs';
import path from 'node:path';
import { startServer } from '../src/server.js';
import { client, dump, entry, here, newFolder, setupCode, version, webDir } from './tools.js';

const target = here(`releases/${version}`);
if (fs.existsSync(`${target}.sql`) && process.argv[2] !== '--replace') {
  console.error(`There already is a sample of ${version}. If this version is not released yet: npm run sample -- --replace`);
  process.exit(1);
}

const dir = newFolder();
const server = await startServer({ dir, webDir, appVersion: version, port: 0, host: '127.0.0.1', nightlyHour: 24 });
const ask = client(server.port);
const mum = await ask('join', { body: { name: 'iPhone Mama', code: setupCode(dir) } });
const dad = await ask('join', { body: { name: "Papa's iPhone" } });
await ask('devices/allow', { token: mum.token, body: { id: dad.device.id } });
const lost = await ask('join', { body: { name: 'Altes iPad' } });
await ask('devices/allow', { token: mum.token, body: { id: lost.device.id } });
await ask('devices/lock', { token: mum.token, body: { id: lost.device.id } });
await ask('join', { body: { name: 'Neues Handy' } });

const entries = Array.from({ length: 40 }, (_, n) => (n % 2 ? entry(n) : entry(n, { type: 'toilet', values: { method: 'catheter', diaper: true, urine: 2, urineNote: '', stool: 5, position: 'wet' } })));
for (const n of [4, 14]) entries[n] = entry(n, { type: 'note', values: { note: `Notiz ${n}\nzweite Zeile` }, import: 1760000000000 }); // as from a spreadsheet
entries[3].deletedAt = entries[3].updatedAt;
const request = { epoch: null, cursor: 0, entries };
const first = await ask('sync', { token: mum.token, body: request });
const edits = [entry(1, { updatedAt: entry(1).updatedAt + 1000, values: { size: 'small', note: "it's shorter" } }), entry(5, { updatedAt: 5 })];
await ask('sync', { token: dad.token, body: { epoch: first.epoch, cursor: first.cursor, entries: edits } });
await server.stop();

fs.writeFileSync(`${target}.sql`, dump(path.join(dir, 'eddy.db')));
fs.writeFileSync(`${target}.json`, `${JSON.stringify(request, null, 1)}\n`);
fs.rmSync(dir, { recursive: true });
console.log(`Wrote the sample of ${version}`);

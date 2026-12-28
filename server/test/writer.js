// Helper of update.test.js: writes entries as fast as it can and prints each id once it is confirmed.
import fs from 'node:fs';
import { openDatabase } from '../src/database.js';
import { createSync } from '../src/sync.js';
import { entry, version } from './tools.js';

const [dir, round] = process.argv.slice(2);
const sync = createSync(openDatabase({ dir, appVersion: version }).db);
for (let n = 0; ; n++) {
  const one = entry(round * 100000 + n);
  sync({ entries: [one] }, 'writer');
  fs.writeSync(1, `${one.id}\n`);
}

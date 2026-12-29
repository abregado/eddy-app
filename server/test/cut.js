// Helper of update.test.js: opens a database and dies at step number N, like a power cut would do it.
import fs from 'node:fs';
import { openDatabase } from '../src/database.js';
import { FUTURE } from './tools.js';

const [dir, cutAt] = process.argv.slice(2);
let count = 0;
function step() {
  if (++count !== Number(cutAt)) return;
  fs.writeSync(1, 'cut'); // Windows does not tell the test that this was a kill
  process.kill(process.pid, 'SIGKILL');
}
openDatabase({ dir, appVersion: '9.0.0', migrations: FUTURE, step }).close();

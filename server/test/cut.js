// Helper of update.test.js: opens a database and dies at step number N, like a power cut would do it.
import { openDatabase } from '../src/database.js';
import { FUTURE } from './tools.js';

const [dir, cutAt] = process.argv.slice(2);
let count = 0;
openDatabase({ dir, appVersion: '9.0.0', migrations: FUTURE, step: () => { if (++count === Number(cutAt)) process.kill(process.pid, 'SIGKILL'); } }).close();

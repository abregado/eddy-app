import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { becomeOwnerOf } from './user.js';
import { startServer } from './server.js';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const { version } = JSON.parse(fs.readFileSync(here('../package.json')));
const dir = process.env.EDDY_DATA ?? here('../data');
becomeOwnerOf(dir);

const server = await startServer({
  dir,
  webDir: process.env.EDDY_WEB ?? here('../../web'),
  appVersion: version,
  repository: process.env.EDDY_REPOSITORY,
  port: Number(process.env.PORT ?? 8080),
});
console.log(`Eddy ${version} is running on port ${server.port}`);

let stopping = false;
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, async () => {
    if (stopping) return;
    stopping = true;
    await server.stop();
    process.exit(0);
  });
}

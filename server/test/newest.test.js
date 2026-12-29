import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../src/server.js';
import { client, newFolder, setupCode, webDir } from './tools.js';

// What "Check for updates" says when `released` is the newest release on GitHub.
async function check(t, installed, released) {
  const real = globalThis.fetch;
  t.mock.method(globalThis, 'fetch', (url, init) => (String(url).startsWith('https://api.github.com/')
    ? Promise.resolve(Response.json({ tag_name: `v${released}` })) : real(url, init)));
  const dir = newFolder();
  const server = await startServer({ dir, webDir, appVersion: installed, repository: 'someone/eddy-app', port: 0, host: '127.0.0.1', nightlyHour: 24 });
  try {
    const ask = client(server.port);
    const { token } = await ask('join', { body: { name: 'A', code: setupCode(dir) } });
    return (await ask('newest', { token })).newest;
  } finally {
    await server.stop();
    t.mock.restoreAll();
  }
}

// The app says "up to date" when the answer is the installed version.
for (const [installed, released, offered] of [
  ['0.2.0', '0.2.0', false],
  ['0.2.0', '0.3.0', true],
  ['0.9.0', '0.10.0', true],
  ['0.3.0-beta.1', '0.2.0', false], // never the way back
  ['0.3.0-beta.10', '0.3.0', true],
  ['0.3.0-beta.3', '1.0.0', true],
  ['0.4.0-beta.1', '0.3.1', false],
]) {
  test(`${installed} ${offered ? 'is offered' : 'is not offered'} ${released} as an update`, async (t) => {
    assert.equal(await check(t, installed, released), offered ? released : installed);
  });
}

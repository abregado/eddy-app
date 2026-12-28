import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { LANGUAGES, checkVersion, listInWorker, pages } from '../../manual/build.js';
import { version, webDir } from './tools.js';

const same = (a, b) => Buffer.from(a).toString('latin1').replaceAll('\r\n', '\n') === Buffer.from(b).toString('latin1').replaceAll('\r\n', '\n');

test('both manuals become web pages with the same structure', () => {
  const files = pages(); // stops at a link, picture or text it cannot handle
  const shape = Object.keys(LANGUAGES).map((name) => [...files.get(`${name}.html`).matchAll(/<(h\d|li|tr|img|pre)\b/g)].map((m) => m[1]).join(' '));
  assert.ok(shape[0].split(' ').length > 100);
  assert.equal(shape[0], shape[1]);
});

test('the publish workflow finds every file of the manual in sw.js, but phones do not keep them', () => {
  const worker = fs.readFileSync(path.join(webDir, 'sw.js'), 'utf8');
  const listed = listInWorker(worker, ['de.html', 'images/a.png']);
  assert.ok(listed.includes("// './manual/de.html'") && listed.includes("// './manual/images/a.png'"));
  assert.equal(listInWorker(listed, ['de.html', 'images/a.png']), listed);
  assert.ok(!worker.match(/const FILES = \[[^\]]*\]/)[0].includes('manual'));
});

// Only when a version is released, so that the manual can be changed before without publishing it.
// A test version leaves the public manual alone.
const release = process.env.GITHUB_REF_TYPE === 'tag' && !process.env.GITHUB_REF_NAME.includes('-beta.');
test('a release comes with its manual', { skip: !release && 'only for the tag of a release' }, () => {
  const help = 'run "npm run manual publish" in server/ and commit the result before tagging';
  checkVersion(version);
  const dir = path.join(webDir, 'manual');
  assert.ok(fs.existsSync(dir), `web/manual is missing: ${help}`);
  for (const [name, content] of pages()) {
    const file = path.join(dir, name);
    assert.ok(fs.existsSync(file) && same(fs.readFileSync(file), content), `web/manual/${name} is not up to date: ${help}`);
  }
});

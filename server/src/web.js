// Serves the app itself. All files are read once at the start, so a request can never reach any other file.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml',
};

function replaceOnce(text, from, to, name) {
  if (text.split(from).length !== 2) throw new Error(`${name} has changed: expected exactly one "${from}"`);
  return text.replace(from, () => to);
}

export function loadWeb(dir, appVersion) {
  const files = new Map();
  for (const item of fs.readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!item.isFile() || !TYPES[path.extname(item.name)]) continue;
    const full = path.join(item.parentPath, item.name);
    files.set(`/${path.relative(dir, full).split(path.sep).join('/')}`, fs.readFileSync(full));
  }
  const edit = (name, from, to) => files.set(name, Buffer.from(replaceOnce(files.get(name).toString(), from, to, name)));

  // The same files run on GitHub Pages without a server. These two edits turn the sync on.
  edit('/js/config.js', 'SERVER = false', 'SERVER = true');
  edit('/index.html', "default-src 'self'", "default-src 'self'; connect-src 'self' https:"); // the server address can be changed in the app

  // Installed apps notice an update by this line.
  const all = createHash('sha256');
  for (const name of [...files.keys()].sort()) all.update(name).update(files.get(name));
  edit('/sw.js', "const VERSION = 'dev';", `const VERSION = '${appVersion}-${all.digest('hex').slice(0, 8)}';`);

  const ready = new Map();
  for (const [name, body] of files) ready.set(name, { body, type: TYPES[path.extname(name)], tag: `"${createHash('sha256').update(body).digest('hex').slice(0, 16)}"` });
  ready.set('/', ready.get('/index.html'));
  return ready;
}

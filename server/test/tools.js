import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { MIGRATIONS } from '../src/migrations.js';

export const here = (name) => fileURLToPath(new URL(name, import.meta.url));
// Test versions such as 0.3.0-beta.1 share the sample of the release they lead to.
export const version = JSON.parse(fs.readFileSync(here('../package.json'))).version.replace(/-beta\.\d+$/, '');
export const webDir = here('../../web');
export const newFolder = () => fs.mkdtempSync(path.join(os.tmpdir(), 'eddy-test-'));

// Pretend future versions, so that updates are tested before there are any real ones.
export const FUTURE = [
  ...MIGRATIONS,
  (db) => db.exec("ALTER TABLE entries ADD COLUMN type TEXT NOT NULL DEFAULT ''; UPDATE entries SET type = body ->> 'type';"),
  (db) => db.exec(`
    CREATE TABLE entries_new (id TEXT PRIMARY KEY, seq INTEGER NOT NULL UNIQUE, updated_at INTEGER NOT NULL, device_id TEXT NOT NULL, body TEXT NOT NULL, type TEXT NOT NULL) STRICT;
    INSERT INTO entries_new SELECT id, seq, updated_at, device_id, body, type FROM entries;
    DROP TABLE entries;
    ALTER TABLE entries_new RENAME TO entries;`),
];

export const entry = (n, more = {}) => ({
  id: `entry-${String(n).padStart(6, '0')}`, type: 'seizure', at: 1760000000000 + n * 60000, createdAt: 1760000000000, updatedAt: 1760000000000 + n,
  values: { size: 'big', state: 'awake', duration: 90, note: `Nr. ${n} – müde, „ruhig“ 😴` }, ...more,
});

export function client(port) {
  const base = `http://127.0.0.1:${port}/api/`;
  return async (route, { token, body, raw } = {}) => {
    const response = await fetch(base + route, {
      method: body || raw ? 'POST' : 'GET',
      headers: { ...(token && { authorization: `Bearer ${token}` }) },
      body: raw ?? (body && JSON.stringify(body)),
    });
    return { status: response.status, ...(await response.json()) };
  };
}

export const setupCode = (dir) => fs.readFileSync(path.join(dir, 'setup-code.txt'), 'utf8').match(/[A-Z0-9]{4}-[A-Z0-9]{4}/)[0];

// Everything in a database as text, so that samples can be read and reviewed in git.
export function dump(file) {
  const db = new DatabaseSync(file, { readOnly: true });
  const value = (v) => (v === null ? 'NULL' : typeof v === 'string' ? `'${v.replaceAll("'", "''")}'` : String(v));
  const lines = ['application_id', 'user_version'].map((name) => `PRAGMA ${name} = ${db.prepare(`PRAGMA ${name}`).get()[name]};`);
  for (const { sql } of db.prepare("SELECT sql FROM sqlite_schema WHERE sql IS NOT NULL ORDER BY type = 'table' DESC, name").all()) lines.push(`${sql};`);
  for (const { name } of db.prepare("SELECT name FROM sqlite_schema WHERE type = 'table' ORDER BY name").all()) {
    for (const row of db.prepare(`SELECT * FROM ${name}`).all()) lines.push(`INSERT INTO ${name} VALUES (${Object.values(row).map(value).join(', ')});`);
  }
  db.close();
  return `${lines.join('\n')}\n`;
}

export function load(sql, file) {
  const db = new DatabaseSync(file);
  db.exec(sql);
  db.close();
}

export const layout = (db) => db.prepare("SELECT type, name, sql FROM sqlite_schema WHERE sql IS NOT NULL ORDER BY type, name").all()
  .map((row) => `${row.type} ${row.name} ${row.sql.replace(/\s+/g, ' ')}`);

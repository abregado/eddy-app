// Which devices may connect. There are no accounts: a device that is allowed can allow or lock out any other.
import { createHash, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { getMeta, setMeta } from './database.js';

const DAY = 864e5;
const MOST_WAITING = 20;
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // without 0 O 1 I
const hash = (secret) => createHash('sha256').update(secret).digest('hex');
const plain = (code) => String(code).toUpperCase().replace(/[^A-Z0-9]/g, '');

export class Refusal extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

export function createDevices(db, dir) {
  const codeFile = path.join(dir, 'setup-code.txt');
  let setupCode = null;
  let wrongCodes = [];

  const approved = () => db.prepare("SELECT count(*) AS n FROM devices WHERE status = 'approved'").get().n;

  // The first device needs a code that only someone with access to the NAS can read. So does the first one after a restore.
  // Later, a file or folder called "new-setup-code" asks for another one, for when every phone is gone.
  const wish = path.join(dir, 'new-setup-code');
  if (fs.existsSync(wish)) {
    setMeta(db, 'setup_open', '1');
    fs.rmSync(wish, { recursive: true });
  }
  if (!approved() || getMeta(db, 'setup_open') === '1') {
    const letters = Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
    setupCode = `${letters.slice(0, 4)}-${letters.slice(4)}`;
    fs.writeFileSync(codeFile, `Eddy\n\nEinrichtungscode / Setup code: ${setupCode}\n`);
    console.log(`Setup code for the first device: ${setupCode}`);
  } else fs.rmSync(codeFile, { force: true });

  function rightCode(code, now) {
    if (!setupCode) throw new Refusal(403, 'code');
    wrongCodes = wrongCodes.filter((time) => now - time < 600000);
    if (wrongCodes.length >= 10) throw new Refusal(429, 'slow');
    if (timingSafeEqual(Buffer.from(hash(plain(code))), Buffer.from(hash(plain(setupCode))))) return;
    wrongCodes.push(now);
    throw new Refusal(403, 'code');
  }

  const view = ({ id, name, status, number, created_at, seen_at }) => ({ id, name, status, number, createdAt: created_at, seenAt: seen_at });

  return {
    needsCode: () => !approved(),

    join({ name, code }) {
      const now = Date.now();
      const cleanName = String(name ?? '').replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 40);
      if (!cleanName) throw new Refusal(400, 'name');
      if (code) rightCode(code, now);
      else if (!approved()) throw new Refusal(403, 'code');
      db.prepare("DELETE FROM devices WHERE status = 'pending' AND created_at < ?").run(now - DAY);
      if (!code && db.prepare("SELECT count(*) AS n FROM devices WHERE status = 'pending'").get().n >= MOST_WAITING) throw new Refusal(429, 'slow');
      const token = randomBytes(32).toString('base64url');
      const id = randomUUID();
      db.prepare('INSERT INTO devices (id, name, token_hash, status, number, created_at, seen_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(id, cleanName, hash(token), code ? 'approved' : 'pending', String(randomInt(1000, 10000)), now, now);
      if (code) {
        setupCode = null;
        setMeta(db, 'setup_open', '0');
        fs.rmSync(codeFile, { force: true });
      }
      return { token, device: this.find(token) };
    },

    // Returns the device that belongs to a token, whatever its status.
    find(token) {
      const row = token && db.prepare('SELECT * FROM devices WHERE token_hash = ?').get(hash(token));
      if (!row) throw new Refusal(401, 'unknown');
      const now = Date.now();
      if (now - row.seen_at > 60000) db.prepare('UPDATE devices SET seen_at = ? WHERE id = ?').run(now, row.id);
      return view(row);
    },

    list: () => db.prepare("SELECT * FROM devices ORDER BY status = 'pending' DESC, status = 'locked', created_at").all().map(view),
    waiting: () => db.prepare("SELECT count(*) AS n FROM devices WHERE status = 'pending'").get().n,

    allow(id) {
      if (!db.prepare("UPDATE devices SET status = 'approved' WHERE id = ?").run(id).changes) throw new Refusal(404, 'gone');
    },

    // Locks a device out, or turns down one that is still waiting.
    lock(id, by) {
      if (id === by) throw new Refusal(400, 'self');
      if (db.prepare("DELETE FROM devices WHERE id = ? AND status = 'pending'").run(id).changes) return;
      if (!db.prepare("UPDATE devices SET status = 'locked' WHERE id = ?").run(id).changes) throw new Refusal(404, 'gone');
    },
  };
}

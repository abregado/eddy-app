// Takes in entries from a device and hands back what it has not seen yet.
//
// Older versions of the app must always be able to sync, so only ever add to the request and the answer.
// Fields that the server does not know are kept as they are.
import { getMeta } from './database.js';
import { Refusal } from './devices.js';

const PAGE = 500;
const LARGEST = 100000;

function problemWith(entry) {
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return 'form';
  if (typeof entry.id !== 'string' || !/^[\w-]{8,64}$/.test(entry.id)) return 'id';
  if (typeof entry.type !== 'string' || !entry.type || entry.type.length > 64) return 'type';
  if (!Number.isFinite(entry.at)) return 'at';
  if (!Number.isFinite(entry.updatedAt)) return 'updatedAt';
  if (!entry.values || typeof entry.values !== 'object' || Array.isArray(entry.values)) return 'values';
  if (JSON.stringify(entry).length > LARGEST) return 'size';
  return null;
}

export function createSync(db) {
  const find = db.prepare('SELECT * FROM entries WHERE id = ?');
  const nextSeq = db.prepare('SELECT coalesce(max(seq), 0) + 1 AS seq FROM entries');
  const put = db.prepare(`INSERT INTO entries (id, seq, updated_at, device_id, body) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT (id) DO UPDATE SET seq = excluded.seq, updated_at = excluded.updated_at, device_id = excluded.device_id, body = excluded.body`);
  const keep = db.prepare('INSERT INTO history (entry_id, updated_at, device_id, body, stored_at) VALUES (?, ?, ?, ?, ?)');
  const kept = db.prepare('SELECT 1 FROM history WHERE entry_id = ? AND body = ?');
  const after = db.prepare('SELECT seq, body FROM entries WHERE seq > ? ORDER BY seq LIMIT ?');

  // The latest edit wins, and the other version goes into the history. Returns the winner if it is not the one sent.
  function take(sent, device, now) {
    // A phone whose clock runs ahead must not win over every later edit.
    const updatedAt = Math.min(Math.trunc(sent.updatedAt), now);
    const body = JSON.stringify({ ...sent, updatedAt });
    const current = find.get(sent.id);
    if (current && current.body === body) return null; // sent again because the answer got lost
    if (current && updatedAt < current.updated_at) {
      if (!kept.get(sent.id, body)) keep.run(sent.id, updatedAt, device, body, now);
      return JSON.parse(current.body);
    }
    if (current) keep.run(current.id, current.updated_at, current.device_id, current.body, now);
    put.run(sent.id, nextSeq.get().seq, updatedAt, device, body);
    return null;
  }

  return function sync(request, device) {
    const epoch = getMeta(db, 'epoch');
    // A restored backup: the device has to start over and send everything it has.
    if (request.epoch != null && request.epoch !== epoch) throw Object.assign(new Refusal(409, 'epoch'), { more: { epoch } });
    const sent = Array.isArray(request.entries) ? request.entries : [];
    const cursor = Number.isSafeInteger(request.cursor) && request.cursor > 0 ? request.cursor : 0;
    const accepted = [];
    const rejected = [];
    const winners = [];
    db.exec('BEGIN IMMEDIATE');
    try {
      const now = Date.now();
      for (const entry of sent) {
        const reason = problemWith(entry);
        // One bad entry must not hold up the others.
        if (reason) {
          rejected.push({ id: entry?.id ?? null, reason });
          continue;
        }
        const winner = take(entry, device, now);
        if (winner) winners.push(winner);
        accepted.push(entry.id);
      }
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
    const rows = after.all(cursor, PAGE);
    return {
      epoch,
      cursor: rows.at(-1)?.seq ?? cursor,
      more: rows.length === PAGE,
      accepted,
      rejected,
      entries: [...winners, ...rows.map((row) => JSON.parse(row.body))],
    };
  };
}

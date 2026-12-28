// Every change to the database layout, oldest first. The database remembers how many it has had.
//
// Rules, because real people's data goes through these:
// - Never edit or remove a migration that was released. Add a new one at the end.
//   Between test versions it may still change, but then their data has to be restored from before. See README.md.
// - A migration only gets a copy of the data. The original is swapped out after all checks passed.
// - Never drop entries, devices or history. The checks in database.js stop the update if any go missing.

export const MIGRATIONS = [
  // 1: the first release
  (db) => db.exec(`
    CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT;

    -- body is the whole entry as the app sent it, so new kinds of entries need no change here.
    -- seq grows with every change. A device asks for everything after the last seq it has seen.
    CREATE TABLE entries (
      id TEXT PRIMARY KEY,
      seq INTEGER NOT NULL UNIQUE,
      updated_at INTEGER NOT NULL,
      device_id TEXT NOT NULL,
      body TEXT NOT NULL
    ) STRICT;

    -- Every version that was replaced, or that lost against a later edit.
    CREATE TABLE history (
      id INTEGER PRIMARY KEY,
      entry_id TEXT NOT NULL,
      updated_at INTEGER NOT NULL,
      device_id TEXT NOT NULL,
      body TEXT NOT NULL,
      stored_at INTEGER NOT NULL
    ) STRICT;
    CREATE INDEX history_entry ON history (entry_id);

    CREATE TABLE devices (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'locked')),
      number TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      seen_at INTEGER NOT NULL
    ) STRICT;
  `),
];

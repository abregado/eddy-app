// File steps that still hold after a power cut.
import fs from 'node:fs';
import path from 'node:path';

export function flush(file) {
  const folder = fs.statSync(file).isDirectory();
  if (folder && process.platform === 'win32') return; // Windows cannot do this for folders, and only development runs there
  const handle = fs.openSync(file, folder ? 'r' : 'r+');
  try {
    fs.fsyncSync(handle);
  } finally {
    fs.closeSync(handle);
  }
}

// Puts a finished file in its place in one step: afterwards there is either the old file or the new one.
export function moveInto(from, to) {
  flush(from);
  fs.renameSync(from, to);
  flush(path.dirname(to));
}

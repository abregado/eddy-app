// The container starts as root, because only root can look after a folder that belongs to someone else.
// Before anything else happens it becomes the owner of the data folder, so that the files
// also stay readable for that person in File Station.
import fs from 'node:fs';
import path from 'node:path';

function canWrite(dir) {
  const probe = path.join(dir, '.write-test');
  try {
    fs.writeFileSync(probe, '');
    fs.rmSync(probe);
    // The files from last time must be ours to change as well.
    for (const name of fs.readdirSync(dir)) if (name.startsWith('eddy.')) fs.accessSync(path.join(dir, name), fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

export function becomeOwnerOf(dir) {
  if (process.getuid?.() !== 0 || !fs.existsSync(dir)) return;
  const { uid, gid } = fs.statSync(dir);
  if (uid === 0) return console.log('The data folder belongs to root, so the server runs as root inside its container.');
  try {
    for (const name of fs.readdirSync(dir, { recursive: true })) {
      const file = path.join(dir, name);
      if (!name.includes('@eaDir') && fs.lstatSync(file).uid !== uid) fs.lchownSync(file, uid, gid);
    }
  } catch (error) {
    console.warn(`Could not hand all files to the owner of the data folder: ${error.message}`);
  }
  process.setgroups([gid]);
  process.setegid(gid);
  process.seteuid(uid);
  const works = canWrite(dir);
  process.seteuid(0);
  process.setegid(0);
  if (!works) return console.warn('The owner of the data folder cannot write to it, so the server runs as root inside its container.');
  process.setgid(gid);
  process.setuid(uid);
}

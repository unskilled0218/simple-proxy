const fs = require('node:fs');

const identity = process.argv[2];
if (!/^\d{1,10}:\d{1,10}$/.test(identity)) throw Error('Expected numeric UID:GID');
const [uid, gid] = identity.split(':').map(Number);
if (Math.max(uid, gid) >= 0xffffffff) throw Error('Invalid UID:GID');

for (const path of ['/deployment/data', '/deployment/tls']) {
  try {
    fs.mkdirSync(path, {mode: 0o700});
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    if (!fs.lstatSync(path).isDirectory()) throw Error(`Expected a directory at ${path}`);
    continue;
  }
  const fd = fs.openSync(path, fs.constants.O_DIRECTORY | fs.constants.O_NOFOLLOW);
  try {
    fs.fchmodSync(fd, 0o700);
    fs.fchownSync(fd, uid, gid);
  } catch (error) {
    fs.rmdirSync(path);
    throw error;
  } finally {
    fs.closeSync(fd);
  }
}

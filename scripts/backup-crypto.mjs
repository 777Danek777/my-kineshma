import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { appendFile, open, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import { Transform, Writable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { pathToFileURL } from 'node:url';

const magic = Buffer.from('MKBACKUP1\n', 'ascii');
const headerSize = magic.length + 12;
const tagSize = 16;

export async function readBackupKey(file) {
  const text = await readFile(file, 'utf8');
  const value = /^key=([A-Za-z0-9_-]{43})$/m.exec(text)?.[1];
  if (!value) throw new Error('Invalid recovery key file.');
  const key = Buffer.from(value, 'base64url');
  if (key.length !== 32) throw new Error('Expected a 256-bit recovery key.');
  return key;
}

export async function encryptBackup(source, destination, key) {
  if (key.length !== 32) throw new Error('Expected a 256-bit recovery key.');
  const nonce = randomBytes(12);
  const header = Buffer.concat([magic, nonce]);
  const cipher = createCipheriv('aes-256-gcm', key, nonce);
  cipher.setAAD(header);
  const hash = createHash('sha256');
  let plaintextBytes = 0;
  const meter = new Transform({ transform(chunk, encoding, callback) { hash.update(chunk); plaintextBytes += chunk.length; callback(null, chunk); } });
  await writeFile(destination, header, { flag: 'wx', mode: 0o600 });
  try {
    await pipeline(source, meter, cipher, createWriteStream(destination, { flags: 'a', mode: 0o600 }));
    await appendFile(destination, cipher.getAuthTag());
    return { plaintextSha256: hash.digest('hex'), plaintextBytes, encryptedBytes: (await stat(destination)).size };
  } catch (error) {
    await unlink(destination).catch(() => {});
    throw error;
  }
}

export async function backupReader(file, key) {
  const size = (await stat(file)).size;
  if (size < headerSize + tagSize) throw new Error('Truncated backup.');
  const handle = await open(file, 'r');
  const header = Buffer.alloc(headerSize), tag = Buffer.alloc(tagSize);
  try {
    await handle.read(header, 0, header.length, 0);
    await handle.read(tag, 0, tag.length, size - tag.length);
  } finally { await handle.close(); }
  if (!header.subarray(0, magic.length).equals(magic)) throw new Error('Unknown backup format.');
  const decipher = createDecipheriv('aes-256-gcm', key, header.subarray(magic.length));
  decipher.setAAD(header);
  decipher.setAuthTag(tag);
  return { source: createReadStream(file, { start: headerSize, end: size - tagSize - 1 }), decipher };
}

export async function verifyBackup(file, key) {
  const { source, decipher } = await backupReader(file, key);
  const hash = createHash('sha256');
  let bytes = 0;
  await pipeline(source, decipher, new Writable({ write(chunk, encoding, callback) { hash.update(chunk); bytes += chunk.length; callback(); } }));
  return { plaintextSha256: hash.digest('hex'), plaintextBytes: bytes };
}

export async function decryptBackup(file, key, destination) {
  // Never overwrite an existing archive. On authentication failure remove only
  // the output created by this invocation; never extract unauthenticated data.
  const handle = await open(destination, 'wx', 0o600);
  try {
    const { source, decipher } = await backupReader(file, key);
    await pipeline(source, decipher, handle.createWriteStream());
  } catch (error) {
    await handle.close().catch(() => {});
    await unlink(destination).catch(() => {});
    throw error;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [action, file, keyFile, destination] = process.argv.slice(2);
  if (!['verify', 'decrypt'].includes(action) || !file || !keyFile || (action === 'decrypt' && !destination)) {
    console.error('Usage: node scripts/backup-crypto.mjs verify <backup.enc> <key.txt>\n       node scripts/backup-crypto.mjs decrypt <backup.enc> <key.txt> <new-archive.tar.gz>');
    process.exitCode = 1;
  } else {
    try {
      const key = await readBackupKey(keyFile);
      if (action === 'verify') console.log(JSON.stringify({ authenticated: true, ...await verifyBackup(file, key) }));
      else { await decryptBackup(file, key, destination); console.log('Backup authenticated and decrypted. The output is a private tar.gz archive.'); }
    } catch { console.error('Backup verification/decryption failed. Check the key, file integrity and output path.'); process.exitCode = 1; }
  }
}

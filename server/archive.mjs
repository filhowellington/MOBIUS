import { closeSync, fstatSync, openSync, readSync, writeSync } from 'node:fs';
import { crc32, deflateRawSync, inflateRawSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { MAX_BACKUP, MAX_FILE, requireValid, validate } from './storage.mjs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const check = ok => requireValid(ok, 'Arquivo ZIP inválido ou incompatível.');

// Access members by central-directory name. No archive-controlled path is written to disk.
export function readZip(source) {
  const fd = typeof source === 'string' ? openSync(source, 'r') : null;
  const size = fd === null ? source.length : fstatSync(fd).size;
  const close = () => { if (fd !== null) closeSync(fd); };
  function read(at, length) {
    check(at >= 0 && length >= 0 && at + length <= size);
    if (fd === null) return source.subarray(at, at + length);
    const buf = Buffer.alloc(length);
    let done = 0;
    while (done < length) {
      const n = readSync(fd, buf, done, length - done, at + done);
      check(n > 0);
      done += n;
    }
    return buf;
  }
  try {
    const tail = read(Math.max(0, size - 65557), Math.min(size, 65557));
    let eocd = tail.length - 22;
    for (; eocd >= 0; eocd--) {
      if (tail.readUInt32LE(eocd) === 0x06054b50 && eocd + 22 + tail.readUInt16LE(eocd + 20) === tail.length) break;
    }
    check(eocd >= 0 && tail.readUInt32LE(eocd + 4) === 0);
    const count = tail.readUInt16LE(eocd + 10);
    let at = tail.readUInt32LE(eocd + 16);
    check(tail.readUInt16LE(eocd + 8) === count && at + tail.readUInt32LE(eocd + 12) === size - tail.length + eocd);
    const entries = new Map();
    for (let i = 0; i < count; i++) {
      const h = read(at, 46);
      check(h.readUInt32LE(0) === 0x02014b50);
      const nameLength = h.readUInt16LE(28);
      const name = read(at + 46, nameLength).toString();
      check(!entries.has(name));
      entries.set(name, { method: h.readUInt16LE(10), flags: h.readUInt16LE(8), crc: h.readUInt32LE(16),
        compressed: h.readUInt32LE(20), size: h.readUInt32LE(24), local: h.readUInt32LE(42) });
      at += 46 + nameLength + h.readUInt16LE(30) + h.readUInt16LE(32);
    }
    check(at === size - tail.length + eocd);
    return { entries, close, get(name, max) {
      const e = entries.get(name);
      check(e && !(e.flags & 1) && [0, 8].includes(e.method));
      requireValid(e.size <= max && e.compressed <= max + 65536, 'Arquivo expandido muito grande.');
      const h = read(e.local, 30);
      check(h.readUInt32LE(0) === 0x04034b50);
      const data = read(e.local + 30 + h.readUInt16LE(26) + h.readUInt16LE(28), e.compressed);
      let bytes;
      try { bytes = e.method === 0 ? data : inflateRawSync(data, { maxOutputLength: Math.max(1, e.size) }); }
      catch { throw Object.assign(new Error('Conteúdo ZIP corrompido.'), { status: 400 }); }
      check(bytes.length === e.size && crc32(bytes) === e.crc);
      return bytes;
    }};
  } catch (err) { close(); throw err; }
}

// Write classic ZIP incrementally. Only one original is compressed in memory at a time.
export function writeZip(path, entries) {
  const fd = openSync(path, 'wx');
  let offset = 0;
  const directory = [];
  function write(buf) {
    let bytes = 0;
    while (bytes < buf.length) bytes += writeSync(fd, buf, bytes, buf.length - bytes);
    offset += buf.length;
  }
  try {
    for (const [name, value] of entries) {
      const data = Buffer.from(value);
      const compressed = deflateRawSync(data, { level: 3 });
      const n = Buffer.from(name);
      requireValid(directory.length < 65535 && offset + compressed.length < 0xffffffff, 'O backup excede os limites do formato ZIP clássico.');
      const h = Buffer.alloc(30);
      h.writeUInt32LE(0x04034b50); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x800, 6); h.writeUInt16LE(8, 8);
      h.writeUInt16LE(0x21, 12); h.writeUInt32LE(crc32(data), 14); h.writeUInt32LE(compressed.length, 18);
      h.writeUInt32LE(data.length, 22); h.writeUInt16LE(n.length, 26);
      const c = Buffer.alloc(46);
      c.writeUInt32LE(0x02014b50); c.writeUInt16LE(20, 4); h.copy(c, 6, 4, 30); c.writeUInt32LE(offset, 42);
      directory.push(Buffer.concat([c, n]));
      write(h); write(n); write(compressed);
    }
    const start = offset;
    for (const record of directory) write(record);
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50); end.writeUInt16LE(directory.length, 8); end.writeUInt16LE(directory.length, 10);
    end.writeUInt32LE(offset - start, 12); end.writeUInt32LE(start, 16);
    write(end);
  } finally { closeSync(fd); }
}

export function backup(store, path) {
  function* entries() {
    const sha256 = Object.create(null);
    for (const { id, data } of store.db.prepare('SELECT id,data FROM originals').iterate()) {
      sha256[id] = hash(data);
      yield ['files/' + id, data];
    }
    yield ['workspace.json', JSON.stringify({ version: 1, state: store.read().state, sha256 })];
  }
  store.transaction(() => writeZip(path, entries()), false);
}

export function restore(store, rev, path) {
  const zip = readZip(path);
  try {
    const m = JSON.parse(zip.get('workspace.json', 2 * MAX_BACKUP));
    requireValid(m.version === 1, 'Versão de backup incompatível.');
    validate(m.state);
    const ids = m.state.attachments.map(a => a.id);
    check(m.sha256 && Object.keys(m.sha256).length === ids.length && zip.entries.size === ids.length + 1);
    const insert = store.db.prepare('INSERT OR REPLACE INTO originals VALUES(?,?)');
    for (const id of ids) {
      const bytes = zip.get('files/' + id, MAX_FILE);
      requireValid(Object.hasOwn(m.sha256, id) && hash(bytes) === m.sha256[id], 'Original corrompido.');
      insert.run(id, bytes);
    }
    store.db.exec('DELETE FROM proposals');
    return store.save(rev, m.state, true);
  } finally { zip.close(); }
}

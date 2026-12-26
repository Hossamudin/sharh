// Builds store/sharh-<version>.zip from the extension folder. Needs Node 20 or later and nothing else.
//   node scripts/package.mjs
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), src = path.join(root, 'extension');
const manifest = JSON.parse(fs.readFileSync(path.join(src, 'manifest.json'), 'utf8')), { version } = manifest;
// Up to 2.2 Alt+S belonged to the icon. When a store copy is updated, Chrome would take the key away and give it to nobody until the update after that.
// Asking for it on the icon as well keeps it alive. New installs are not affected: the named command is served first. A folder moves the key by itself, see icon-back.js.
manifest.commands._execute_action = { suggested_key: { ...manifest.commands['open-sharh'].suggested_key } };
const table = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? (n >>> 1) ^ 0xedb88320 : n >>> 1; return n >>> 0; });
const crc = buf => { let c = ~0; for (const b of buf) c = table[(c ^ b) & 255] ^ (c >>> 8); return ~c >>> 0; };
const files = fs.readdirSync(src, { recursive: true, withFileTypes: true }).filter(f => f.isFile())
  .map(f => path.relative(src, path.join(f.parentPath ?? f.path, f.name)).split(path.sep).join('/')).filter(n => !/(^|\/)(\.|Thumbs\.db$)/.test(n)).sort();

const body = [], index = []; let at = 0;
for (const name of files) {
  const data = name === 'manifest.json' ? Buffer.from(JSON.stringify(manifest, null, 2) + '\n') : fs.readFileSync(path.join(src, name)), packed = zlib.deflateRawSync(data, { level: 9 }), n = Buffer.from(name);
  const info = Buffer.alloc(26);                       // the part both zip headers share
  info.writeUInt16LE(20, 0); info.writeUInt16LE(0x800, 2); info.writeUInt16LE(8, 4); info.writeUInt16LE(0, 6); info.writeUInt16LE(0x21, 8);   // fixed date, so the same files give the same zip
  info.writeUInt32LE(crc(data), 10); info.writeUInt32LE(packed.length, 14); info.writeUInt32LE(data.length, 18); info.writeUInt16LE(n.length, 22);
  const local = Buffer.concat([Buffer.from('PK\x03\x04', 'latin1'), info, n, packed]);
  const tail = Buffer.alloc(14); tail.writeUInt32LE(at, 10);
  index.push(Buffer.concat([Buffer.from('PK\x01\x02\x14\x00', 'latin1'), info, tail, n]));
  body.push(local); at += local.length;
}
const dir = Buffer.concat(index), end = Buffer.alloc(22);
end.write('PK\x05\x06', 'latin1'); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(at, 16);
const out = path.join(root, 'store', `sharh-${version}.zip`);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, Buffer.concat([...body, dir, end]));
console.log(`${path.relative(root, out)}: ${files.length} files, ${Math.round(fs.statSync(out).size / 1024)} KB`);

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { inflateRawSync } from 'node:zlib';

const archive = resolve('golden-adventure-1.3-assets.zip');
const target = resolve('public/golden-adventure');
const prefix = 'puzzling-potions/public/golden-adventure/';
if (!existsSync(archive)) {
    console.log('Golden Adventure: no asset archive; using existing public assets.');
    process.exit(0);
}
const bytes = readFileSync(archive);
let end = bytes.length - 22;
while (end >= Math.max(0, bytes.length - 65557)) {
    if (bytes.readUInt32LE(end) === 0x06054b50 && end + 22 + bytes.readUInt16LE(end + 20) === bytes.length) break;
    end--;
}
if (end < Math.max(0, bytes.length - 65557)) throw new Error('Invalid ZIP directory');
const count = bytes.readUInt16LE(end + 10);
let cursor = bytes.readUInt32LE(end + 16);
const entries = new Map();
let total = 0;
for (let i = 0; i < count; i++) {
    if (bytes.readUInt32LE(cursor) !== 0x02014b50) throw new Error('Invalid ZIP entry');
    const method = bytes.readUInt16LE(cursor + 10);
    const compressedSize = bytes.readUInt32LE(cursor + 20);
    const size = bytes.readUInt32LE(cursor + 24);
    const nameLength = bytes.readUInt16LE(cursor + 28);
    const extraLength = bytes.readUInt16LE(cursor + 30);
    const commentLength = bytes.readUInt16LE(cursor + 32);
    const local = bytes.readUInt32LE(cursor + 42);
    const name = bytes.toString('utf8', cursor + 46, cursor + 46 + nameLength);
    cursor += 46 + nameLength + extraLength + commentLength;
    if (!name.startsWith(prefix)) continue;
    const relative = name.slice(prefix.length);
    if (!/^(assets\/[a-z0-9-]+\.webp|puzzle\/(manifest\.json|outline\.png|color\.webp|pieces\/[0-9]{2}\.png))$/.test(relative)) continue;
    if (entries.has(relative) || size > 16000000 || (total += size) > 64000000) throw new Error('Invalid asset size or duplicate');
    if (bytes.readUInt32LE(local) !== 0x04034b50) throw new Error('Invalid ZIP local header');
    const start = local + 30 + bytes.readUInt16LE(local + 26) + bytes.readUInt16LE(local + 28);
    const data = bytes.subarray(start, start + compressedSize);
    const decoded = method === 0 ? data : method === 8 ? inflateRawSync(data, { maxOutputLength: 16000000 }) : null;
    if (!decoded || decoded.length !== size) throw new Error('Invalid asset: ' + relative);
    entries.set(relative, decoded);
}
const manifest = JSON.parse(entries.get('puzzle/manifest.json')?.toString() ?? 'null');
if (!manifest || manifest.pieces?.length !== 25 || manifest.unlockOrder?.length !== 25 ||
    new Set(manifest.unlockOrder).size !== 25 || !manifest.unlockOrder.every(id => manifest.pieces.some(p => p.id === id)) ||
    !entries.has('puzzle/outline.png') || !entries.has('puzzle/color.webp') ||
    !manifest.pieces.every(p => entries.has('puzzle/' + p.file))) throw new Error('Incomplete Atlantis puzzle');
const required = ['avatar','avatar-ring','badge','coin','heart','gem','resource','plus','settings-base','gear','logo-base','leaves','compass','logo-text','event-tile','tasks','chest','trophy','balloon','play-frame','green','yellow','orange','arrow','world-label','progress-panel','progress-track','progress-fill','counter','star','torch','torch-fire','nav','active-tab','inactive-tab','map','ranking','home','team','shop','events-popup','flags','target','wheel','team-event','chevron'];
for (const name of required) if (!entries.has('assets/' + name + '.webp')) throw new Error('Missing texture: ' + name);
for (const [relative, data] of entries) {
    const file = resolve(target, relative);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, data);
}
console.log('Golden Adventure: imported ' + entries.size + ' assets.');

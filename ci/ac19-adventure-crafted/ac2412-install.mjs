// AC.24.12 — motion-interpolated emergence and unified Phoenix artwork; strictly after AC.24.11.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
const here = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(here, '../../puzzling-potions');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const payload = Buffer.from(fs.readFileSync(path.join(here,'ac2412-payload.b64'),'utf8').trim(),'base64');
if (digest(payload) !== '0f48a35a3cb51a55a78c0249e337357de0794a53e4d2cb15f0c687da064f38b8') throw Error('Damaged AC.24.12 presentation package');
const files = JSON.parse(gunzipSync(payload).toString('utf8'));
const seen = new Set();
const writes = files.map(f => {
    if (!f.name || path.isAbsolute(f.name) || f.name.split('/').includes('..') || seen.has(f.name))
        throw Error('Invalid AC.24.12 path');
    seen.add(f.name);
    const dest = path.join(base,f.name), bytes = Buffer.from(f.content,'utf8');
    const actual = fs.existsSync(dest) ? digest(fs.readFileSync(dest)) : null;
    if (actual !== f.before) throw Error('Unexpected AC.24.12 base '+f.name+' '+actual);
    if (digest(bytes) !== f.after) throw Error('AC.24.12 replacement mismatch '+f.name);
    return {dest, bytes, after:f.after};
});
// Supplemental art is derived from the exact installed approved atlas.
const originalAtlas = path.join(base,'public/adventure-crafted/bonuses/atlas.webp');
if (digest(fs.readFileSync(originalAtlas)) !== '79e6f112a2d6044596403df645c5a9a71c0ab2822cb62690497e02e91cf68920')
    throw Error('Unexpected AC.24.12 original atlas');
const asset = fs.readFileSync(path.join(here,'ac2412-birth-interpolated.webp'));
if (digest(asset) !== '82ef009aec2627d8c31c73d4c25a3d4ab2401a512237a74bcc4606c74b131b8e') throw Error('Damaged AC.24.12 intermediate atlas');
const assetDest = path.join(base,'public/adventure-crafted/bonuses/birth-interpolated.webp');
if (fs.existsSync(assetDest)) throw Error('Unexpected AC.24.12 intermediate atlas already exists');
for (const {dest,bytes,after} of writes) {
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,bytes);
    if (digest(fs.readFileSync(dest)) !== after) throw Error('AC.24.12 final verification failed '+dest);
}
fs.writeFileSync(assetDest,asset);
if (digest(fs.readFileSync(assetDest)) !== digest(asset)) throw Error('AC.24.12 atlas write failed');
console.log('AC.24.12: '+writes.length+' verified source/regression files, plus 98 intermediate views.');


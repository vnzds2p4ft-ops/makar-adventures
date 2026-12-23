// AC.24.13 — forward 360-degree reveal and golden bird transformation; strictly after AC.24.12.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
const here = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(here, '../../puzzling-potions');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const payload = Buffer.from(fs.readFileSync(path.join(here,'ac2413-payload.b64'),'utf8').trim(),'base64');
if (digest(payload) !== 'fe57bce612a79240044e64967474119dac3bdaaba0885bf1fb262fff00159e4b') throw Error('Damaged AC.24.13 presentation package');
const files = JSON.parse(gunzipSync(payload).toString('utf8'));
const seen = new Set();
const writes = files.map(f => {
    if (!f.name || path.isAbsolute(f.name) || f.name.split('/').includes('..') || seen.has(f.name))
        throw Error('Invalid AC.24.13 path');
    seen.add(f.name);
    const dest = path.join(base,f.name), bytes = Buffer.from(f.content,'utf8');
    const actual = fs.existsSync(dest) ? digest(fs.readFileSync(dest)) : null;
    if (actual !== f.before) throw Error('Unexpected AC.24.13 base '+f.name+' '+actual);
    if (digest(bytes) !== f.after) throw Error('AC.24.13 replacement mismatch '+f.name);
    return {dest, bytes, after:f.after};
});
const originalAtlas = path.join(base,'public/adventure-crafted/bonuses/atlas.webp');
if (digest(fs.readFileSync(originalAtlas)) !== '79e6f112a2d6044596403df645c5a9a71c0ab2822cb62690497e02e91cf68920')
    throw Error('Unexpected AC.24.13 original atlas');
const assets = [["ac2413-birth-rotation.webp", "birth-rotation.webp", "ea8a27542763881a30e33bb52639c2db696ec4d3a7e7ef94648b64403ffccd4e"], ["ac2413-phoenix-full.webp", "phoenix-flight-full.webp", "c21244c2c1ae6a66eb590d03f7790c42339b346aea3de31b091b09806ad910b5"]].map(([name,file,sha]) => {
    const bytes = fs.readFileSync(path.join(here,name));
    const dest = path.join(base,'public/adventure-crafted/bonuses',file);
    if (digest(bytes) !== sha || fs.existsSync(dest)) throw Error('Unexpected AC.24.13 art '+name);
    return {bytes,dest,after:sha};
});
for (const {dest,bytes,after} of [...writes,...assets]) {
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,bytes);
    if (digest(fs.readFileSync(dest)) !== after) throw Error('AC.24.13 final verification failed '+dest);
}
console.log('AC.24.13: '+writes.length+' verified source/regression files, 224 cyclic intermediate views and new full bird atlas.');


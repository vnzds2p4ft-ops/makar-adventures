// AC.24.14 — two full turns, continuous mesh warping and Phoenix combination cross; strictly after AC.24.13.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
const here = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(here, '../../puzzling-potions');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const payload = Buffer.from(fs.readFileSync(path.join(here,'ac2414-payload.b64'),'utf8').trim(),'base64');
if (digest(payload) !== 'bb9d2d9c004f6d0e25d44987d5f4feb1f3e66e0d486940b6b18c9a48d64d3651') throw Error('Damaged AC.24.14 presentation package');
const files = JSON.parse(gunzipSync(payload).toString('utf8'));
const seen = new Set();
const writes = files.map(f => {
    if (!f.name || path.isAbsolute(f.name) || f.name.split('/').includes('..') || seen.has(f.name))
        throw Error('Invalid AC.24.14 path');
    seen.add(f.name);
    const dest = path.join(base,f.name), bytes = Buffer.from(f.content,'utf8');
    const actual = fs.existsSync(dest) ? digest(fs.readFileSync(dest)) : null;
    if (actual !== f.before) throw Error('Unexpected AC.24.14 base '+f.name+' '+actual);
    if (digest(bytes) !== f.after) throw Error('AC.24.14 replacement mismatch '+f.name);
    return {dest, bytes, after:f.after};
});
const originalAtlas = path.join(base,'public/adventure-crafted/bonuses/atlas.webp');
if (digest(fs.readFileSync(originalAtlas)) !== '79e6f112a2d6044596403df645c5a9a71c0ab2822cb62690497e02e91cf68920')
    throw Error('Unexpected AC.24.14 original atlas');
const priorRotation = path.join(base,'public/adventure-crafted/bonuses/birth-rotation.webp');
if (digest(fs.readFileSync(priorRotation)) !== 'ea8a27542763881a30e33bb52639c2db696ec4d3a7e7ef94648b64403ffccd4e')
    throw Error('Unexpected AC.24.14 previous rotation atlas');
const assets = [["ac2414-birth-cycle-a.webp", "birth-cycle-a.webp", "a3527809e9383616c66f226e0a81767068c50757a2c77adc5a49dc9b8085f7fd"], ["ac2414-birth-cycle-b.webp", "birth-cycle-b.webp", "6a9b426f91533b6d4978899d690aaaa7878946f590e829aca314396fd96c2d6a"], ["ac2414-birth-flow.json", "birth-flow.json", "541386807666db0fcb93139621284df209a389c32517d62531f061e5296943c3"]].map(([name,file,sha]) => {
    const bytes = fs.readFileSync(path.join(here,name));
    const dest = path.join(base,'public/adventure-crafted/bonuses',file);
    if (digest(bytes) !== sha || fs.existsSync(dest)) throw Error('Unexpected AC.24.14 art '+name);
    return {bytes,dest,after:sha};
});
for (const {dest,bytes,after} of [...writes,...assets]) {
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,bytes);
    if (digest(fs.readFileSync(dest)) !== after) throw Error('AC.24.14 final verification failed '+dest);
}
console.log('AC.24.14: '+writes.length+' verified source/regression files, 280 uniform views, bidirectional sub-frame deformation and Phoenix launch cross.');


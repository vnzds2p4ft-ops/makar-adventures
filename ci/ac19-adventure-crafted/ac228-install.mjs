// AC.20.28 — selective explosive orbit and immediate rocket combos; strictly after AC.20.27.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
const here = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(here, '../../puzzling-potions');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const payload = Buffer.from(fs.readFileSync(path.join(here,'ac228-payload.b64'),'utf8').trim(),'base64');
if (digest(payload) !== 'a24d9b1c1c6b80a6db39a27a00b24aa3846ff8816e4921c9005db6b545bf78ff') throw Error('Damaged AC.20.28 heavy-orbit package');
const files = JSON.parse(gunzipSync(payload).toString('utf8'));
const seen = new Set();
const writes = files.map(f => {
    if (!f.name || path.isAbsolute(f.name) || f.name.split('/').includes('..') || seen.has(f.name))
        throw Error('Invalid AC.20.28 path');
    seen.add(f.name);
    const dest = path.join(base,f.name), bytes = Buffer.from(f.content,'utf8');
    const actual = fs.existsSync(dest) ? digest(fs.readFileSync(dest)) : null;
    if (actual !== f.before) throw Error('Unexpected AC.20.28 base '+f.name+' '+actual);
    if (digest(bytes) !== f.after) throw Error('AC.20.28 replacement mismatch '+f.name);
    return {dest, bytes, after:f.after};
});
for (const {dest,bytes,after} of writes) {
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,bytes);
    if (digest(fs.readFileSync(dest)) !== after) throw Error('AC.20.28 final verification failed '+dest);
}
console.log('AC.20.28: '+writes.length+' verified rapid heavy-orbit and regression files.');


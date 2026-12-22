// AC.20.26 — TNT, bonus combination motion, fuse and isolated QA placement; strictly after AC.20.25.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
const here = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(here, '../../puzzling-potions');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const payload = Buffer.from(fs.readFileSync(path.join(here,'ac226-payload.b64'),'utf8').trim(),'base64');
if (digest(payload) !== 'c2211b107fb89aa8695e930bad23958cde335cbd8782d00d8a122d293c4fa9da') throw Error('Damaged AC.20.26 combo-and-QA package');
const files = JSON.parse(gunzipSync(payload).toString('utf8'));
const seen = new Set();
const writes = files.map(f => {
    if (!f.name || path.isAbsolute(f.name) || f.name.split('/').includes('..') || seen.has(f.name))
        throw Error('Invalid AC.20.26 path');
    seen.add(f.name);
    const dest = path.join(base,f.name), bytes = Buffer.from(f.content,'utf8');
    const actual = fs.existsSync(dest) ? digest(fs.readFileSync(dest)) : null;
    if (actual !== f.before) throw Error('Unexpected AC.20.26 base '+f.name+' '+actual);
    if (digest(bytes) !== f.after) throw Error('AC.20.26 replacement mismatch '+f.name);
    return {dest, bytes, after:f.after};
});
for (const {dest,bytes,after} of writes) {
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,bytes);
    if (digest(fs.readFileSync(dest)) !== after) throw Error('AC.20.26 final verification failed '+dest);
}
console.log('AC.20.26: '+writes.length+' verified combo, TNT, QA and regression files.');

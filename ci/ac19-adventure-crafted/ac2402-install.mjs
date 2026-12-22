// AC.24.02 — common accelerated fall clock, material landing and five clear irregular cuts; strictly after AC.24.01.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
const here = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(here, '../../puzzling-potions');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const payload = Buffer.from(fs.readFileSync(path.join(here,'ac2402-payload.b64'),'utf8').trim(),'base64');
if (digest(payload) !== '281dde321a69d741eb23a4f77c75aae35bac438e38f3f241137e374df32aad22') throw Error('Damaged AC.24.02 presentation package');
const files = JSON.parse(gunzipSync(payload).toString('utf8'));
const seen = new Set();
const writes = files.map(f => {
    if (!f.name || path.isAbsolute(f.name) || f.name.split('/').includes('..') || seen.has(f.name))
        throw Error('Invalid AC.24.02 path');
    seen.add(f.name);
    const dest = path.join(base,f.name), bytes = Buffer.from(f.content,'utf8');
    const actual = fs.existsSync(dest) ? digest(fs.readFileSync(dest)) : null;
    if (actual !== f.before) throw Error('Unexpected AC.24.02 base '+f.name+' '+actual);
    if (digest(bytes) !== f.after) throw Error('AC.24.02 replacement mismatch '+f.name);
    return {dest, bytes, after:f.after};
});
for (const {dest,bytes,after} of writes) {
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,bytes);
    if (digest(fs.readFileSync(dest)) !== after) throw Error('AC.24.02 final verification failed '+dest);
}
console.log('AC.24.02: '+writes.length+' verified tile physical motion regression files.');

const legacyTimingFixture = fs.readFileSync(path.join(base,'scripts/premium654-regression.cjs'),'utf8');
console.log('AC.24.02 legacy timing contract: '+legacyTimingFixture.split('\n').find(line=>line.includes('distance based motion')));

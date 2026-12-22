// AC.24.07 — registered double-sphere charge, synced radial wave, complete carried Phoenix volleys; strictly after AC.24.06.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
const here = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(here, '../../puzzling-potions');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const payload = Buffer.from(fs.readFileSync(path.join(here,'ac2407-payload.b64'),'utf8').trim(),'base64');
if (digest(payload) !== 'c0ab81cccfa593bdd3079f7c8ddb189c4fd19bde501a3bc17dd421d0ace26c8b') throw Error('Damaged AC.24.07 presentation package');
const files = JSON.parse(gunzipSync(payload).toString('utf8'));
const seen = new Set();
const writes = files.map(f => {
    if (!f.name || path.isAbsolute(f.name) || f.name.split('/').includes('..') || seen.has(f.name))
        throw Error('Invalid AC.24.07 path');
    seen.add(f.name);
    const dest = path.join(base,f.name), bytes = Buffer.from(f.content,'utf8');
    const actual = fs.existsSync(dest) ? digest(fs.readFileSync(dest)) : null;
    if (actual !== f.before) throw Error('Unexpected AC.24.07 base '+f.name+' '+actual);
    if (digest(bytes) !== f.after) throw Error('AC.24.07 replacement mismatch '+f.name);
    return {dest, bytes, after:f.after};
});
for (const {dest,bytes,after} of writes) {
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,bytes);
    if (digest(fs.readFileSync(dest)) !== after) throw Error('AC.24.07 final verification failed '+dest);
}
console.log('AC.24.07: '+writes.length+' verified combination wave, target reservation and lifecycle regression files.');


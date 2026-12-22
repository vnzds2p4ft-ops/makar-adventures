// AC.22.01–05 — original core field physics, gravity reservations, light and shock response; strictly after AC.21.08.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
const here = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(here, '../../puzzling-potions');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const payload = Buffer.from(fs.readFileSync(path.join(here,'ac2205-payload.b64'),'utf8').trim(),'base64');
if (digest(payload) !== '2789cf72c7e4ecef65f6328163b9f78d6f6eca2da75268a6340b093aa39fab8a') throw Error('Damaged AC.22.01–05 presentation package');
const files = JSON.parse(gunzipSync(payload).toString('utf8'));
const seen = new Set();
const writes = files.map(f => {
    if (!f.name || path.isAbsolute(f.name) || f.name.split('/').includes('..') || seen.has(f.name))
        throw Error('Invalid AC.22.01–05 path');
    seen.add(f.name);
    const dest = path.join(base,f.name), bytes = Buffer.from(f.content,'utf8');
    const actual = fs.existsSync(dest) ? digest(fs.readFileSync(dest)) : null;
    if (actual !== f.before) throw Error('Unexpected AC.22.01–05 base '+f.name+' '+actual);
    if (digest(bytes) !== f.after) throw Error('AC.22.01–05 replacement mismatch '+f.name);
    return {dest, bytes, after:f.after};
});
for (const {dest,bytes,after} of writes) {
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,bytes);
    if (digest(fs.readFileSync(dest)) !== after) throw Error('AC.22.01–05 final verification failed '+dest);
}
console.log('AC.22.01–05: '+writes.length+' verified core physics regression files.');


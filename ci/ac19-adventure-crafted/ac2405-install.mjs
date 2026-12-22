// AC.24.05 — material-specific obstacle response, stage handoff and bounded destruction; strictly after AC.24.04; preserves the existing matchable-cover contract.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
const here = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(here, '../../puzzling-potions');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const payload = Buffer.from(fs.readFileSync(path.join(here,'ac2405-payload.b64'),'utf8').trim(),'base64');
if (digest(payload) !== '4ecd0c2cdfc6f8720e0f99e53ee37cd5bb6a7bd9009dd9db80118277067c4de0') throw Error('Damaged AC.24.05 presentation package');
const files = JSON.parse(gunzipSync(payload).toString('utf8'));
const seen = new Set();
const writes = files.map(f => {
    if (!f.name || path.isAbsolute(f.name) || f.name.split('/').includes('..') || seen.has(f.name))
        throw Error('Invalid AC.24.05 path');
    seen.add(f.name);
    const dest = path.join(base,f.name), bytes = Buffer.from(f.content,'utf8');
    const actual = fs.existsSync(dest) ? digest(fs.readFileSync(dest)) : null;
    if (actual !== f.before) throw Error('Unexpected AC.24.05 base '+f.name+' '+actual);
    if (digest(bytes) !== f.after) throw Error('AC.24.05 replacement mismatch '+f.name);
    return {dest, bytes, after:f.after};
});
for (const {dest,bytes,after} of writes) {
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,bytes);
    if (digest(fs.readFileSync(dest)) !== after) throw Error('AC.24.05 final verification failed '+dest);
}
console.log('AC.24.05: '+writes.length+' verified obstacle impact and lifecycle regression files.');


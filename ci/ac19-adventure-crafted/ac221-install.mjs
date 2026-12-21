// AC.20.21 — depth, birth and Phoenix flight; strictly after AC.20.20.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
const here = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(here, '../../puzzling-potions');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const payload = Buffer.from(fs.readFileSync(path.join(here,'ac221-payload.b64'),'utf8').trim(),'base64');
if (digest(payload) !== 'ce178b907c6ba4c4811e5c73d5998e880f6cac313e72ce9a8434fe3ae8c30a89') throw Error('Damaged AC.20.21 bonus depth package');
const files = JSON.parse(gunzipSync(payload).toString('utf8'));
const seen = new Set();
const writes = files.map(f => {
    if (!f.name || path.isAbsolute(f.name) || f.name.split('/').includes('..') || seen.has(f.name))
        throw Error('Invalid AC.20.21 path');
    seen.add(f.name);
    const dest = path.join(base,f.name), bytes = Buffer.from(f.content,'utf8');
    const actual = fs.existsSync(dest) ? digest(fs.readFileSync(dest)) : null;
    if (actual !== f.before) throw Error('Unexpected AC.20.21 base '+f.name+' '+actual);
    if (digest(bytes) !== f.after) throw Error('AC.20.21 replacement mismatch '+f.name);
    return {dest, bytes, after:f.after};
});
for (const {dest,bytes,after} of writes) {
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,bytes);
    if (digest(fs.readFileSync(dest)) !== after) throw Error('AC.20.21 final verification failed '+dest);
}
console.log('AC.20.21: '+writes.length+' verified bonus depth, Phoenix flight and regression files.');

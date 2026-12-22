// AC.24.09 — contact priority, bounded cloud and wave reuse, integrated AC.24 stress audit; strictly after AC.24.08.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
const here = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(here, '../../puzzling-potions');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const payload = Buffer.from(fs.readFileSync(path.join(here,'ac2409-payload.b64'),'utf8').trim(),'base64');
if (digest(payload) !== '71eb48f8d8ecca566e04677241abe6dba1267743d2e4b8fe60d8e8f8eebd7cfd') throw Error('Damaged AC.24.09 presentation package');
const files = JSON.parse(gunzipSync(payload).toString('utf8'));
const seen = new Set();
const writes = files.map(f => {
    if (!f.name || path.isAbsolute(f.name) || f.name.split('/').includes('..') || seen.has(f.name))
        throw Error('Invalid AC.24.09 path');
    seen.add(f.name);
    const dest = path.join(base,f.name), bytes = Buffer.from(f.content,'utf8');
    const actual = fs.existsSync(dest) ? digest(fs.readFileSync(dest)) : null;
    if (actual !== f.before) throw Error('Unexpected AC.24.09 base '+f.name+' '+actual);
    if (digest(bytes) !== f.after) throw Error('AC.24.09 replacement mismatch '+f.name);
    return {dest, bytes, after:f.after};
});
for (const {dest,bytes,after} of writes) {
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,bytes);
    if (digest(fs.readFileSync(dest)) !== after) throw Error('AC.24.09 final verification failed '+dest);
}
console.log('AC.24.09: '+writes.length+' verified priority, pool and build-regression files.');


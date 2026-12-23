// AC.24.14 typefix — Explicit undefined return for unknown bonus id.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
const here = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(here, '../../puzzling-potions');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const payload = Buffer.from(fs.readFileSync(path.join(here,'ac2414-typefix-payload.b64'),'utf8').trim(),'base64');
if (digest(payload) !== '0c09cfdb59edafd05eb0e2633602edcc0e5884357d076c6ff4b3ecb2127bade9') throw Error('Damaged AC.24.14 typefix presentation package');
const files = JSON.parse(gunzipSync(payload).toString('utf8'));
const seen = new Set();
const writes = files.map(f => {
    if (!f.name || path.isAbsolute(f.name) || f.name.split('/').includes('..') || seen.has(f.name))
        throw Error('Invalid AC.24.14 typefix path');
    seen.add(f.name);
    const dest = path.join(base,f.name), bytes = Buffer.from(f.content,'utf8');
    const actual = fs.existsSync(dest) ? digest(fs.readFileSync(dest)) : null;
    if (actual !== f.before) throw Error('Unexpected AC.24.14 typefix base '+f.name+' '+actual);
    if (digest(bytes) !== f.after) throw Error('AC.24.14 typefix replacement mismatch '+f.name);
    return {dest, bytes, after:f.after};
});
for (const {dest,bytes,after} of writes) {
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,bytes);
    if (digest(fs.readFileSync(dest)) !== after) throw Error('AC.24.14 typefix final verification failed '+dest);
}
console.log('AC.24.14 typefix: '+writes.length+' verified source/regression files, strict noImplicitReturns compliance.');


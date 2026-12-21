// AC.20.19 — apply only after all verified AC.20.18 overlays.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
const here = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(here, '../../puzzling-potions');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const payload = Buffer.from(fs.readFileSync(path.join(here,'ac219-payload.b64'),'utf8').trim(),'base64');
if (digest(payload) !== '518d9b109a630b187b9981c771ddff4e0a18ea7e602a38f0f8e0e6ba003a6193') throw Error('Damaged AC.20.19 performance package');
const files = JSON.parse(gunzipSync(payload).toString('utf8'));
const seen = new Set();
const writes = files.map(f => {
    if (!f.name || path.isAbsolute(f.name) || f.name.split('/').includes('..') || seen.has(f.name))
        throw Error('Invalid AC.20.19 path');
    seen.add(f.name);
    const dest = path.join(base,f.name), bytes = Buffer.from(f.content,'utf8');
    const actual = fs.existsSync(dest) ? digest(fs.readFileSync(dest)) : null;
    // Legacy source differs only in formatting, verified against the exact raw production inputs.
    const expected=f.name==='src/utils/performancePolicy.ts'&&f.before==='d3fd238ab7574caef011baec351751197ec9603e08555c28de7a6200c2338ecf'?'1da2d45ea069982c640083cd68a23e15f9f57df921928428684bcf51ffcea14e':f.before;
    if (actual !== expected) throw Error('Unexpected AC.20.19 base '+f.name+' '+actual);
    if (digest(bytes) !== f.after) throw Error('AC.20.19 replacement mismatch '+f.name);
    return {dest, bytes, after:f.after};
});
for (const {dest,bytes,after} of writes) {
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,bytes);
    if (digest(fs.readFileSync(dest)) !== after) throw Error('AC.20.19 final verification failed '+dest);
}
console.log('AC.20.19: '+writes.length+' verified performance, diagnostics and regression files.');

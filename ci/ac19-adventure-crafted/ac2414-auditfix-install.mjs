// AC.24.14 auditfix — Preserve legacy sphere, Phoenix and spear regression coverage.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
const here = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(here, '../../puzzling-potions');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const payload = Buffer.from(fs.readFileSync(path.join(here,'ac2414-auditfix-payload.b64'),'utf8').trim(),'base64');
if (digest(payload) !== 'ae84edd64a2f7bebb66e488e4b7a6aaa2f1f0edd58d330a3631249036c489b09') throw Error('Damaged AC.24.14 auditfix presentation package');
const files = JSON.parse(gunzipSync(payload).toString('utf8'));
const seen = new Set();
const writes = files.map(f => {
    if (!f.name || path.isAbsolute(f.name) || f.name.split('/').includes('..') || seen.has(f.name))
        throw Error('Invalid AC.24.14 auditfix path');
    seen.add(f.name);
    const dest = path.join(base,f.name), bytes = Buffer.from(f.content,'utf8');
    const actual = fs.existsSync(dest) ? digest(fs.readFileSync(dest)) : null;
    if (actual !== f.before) throw Error('Unexpected AC.24.14 auditfix base '+f.name+' '+actual);
    if (digest(bytes) !== f.after) throw Error('AC.24.14 auditfix replacement mismatch '+f.name);
    return {dest, bytes, after:f.after};
});
for (const {dest,bytes,after} of writes) {
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,bytes);
    if (digest(fs.readFileSync(dest)) !== after) throw Error('AC.24.14 auditfix final verification failed '+dest);
}
console.log('AC.24.14 auditfix: '+writes.length+' verified source/regression files, legacy sphere/Phoenix tests check launch cross and tiny board; spear test uses real wave clock.');


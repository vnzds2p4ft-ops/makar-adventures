// AC.24.14 buildfix — Update old simulated boards for the new launch cross; preserve independent impact assertions.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
const here = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(here, '../../puzzling-potions');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const payload = Buffer.from(fs.readFileSync(path.join(here,'ac2414-buildfix-payload.b64'),'utf8').trim(),'base64');
if (digest(payload) !== '9ca85e786ffb78126e3e0d3754a85233728abd5bc3bb035aeddfc5a187e99aa4') throw Error('Damaged AC.24.14 buildfix presentation package');
const files = JSON.parse(gunzipSync(payload).toString('utf8'));
const seen = new Set();
const writes = files.map(f => {
    if (!f.name || path.isAbsolute(f.name) || f.name.split('/').includes('..') || seen.has(f.name))
        throw Error('Invalid AC.24.14 buildfix path');
    seen.add(f.name);
    const dest = path.join(base,f.name), bytes = Buffer.from(f.content,'utf8');
    const actual = fs.existsSync(dest) ? digest(fs.readFileSync(dest)) : null;
    if (actual !== f.before) throw Error('Unexpected AC.24.14 buildfix base '+f.name+' '+actual);
    if (digest(bytes) !== f.after) throw Error('AC.24.14 buildfix replacement mismatch '+f.name);
    return {dest, bytes, after:f.after};
});
for (const {dest,bytes,after} of writes) {
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,bytes);
    if (digest(fs.readFileSync(dest)) !== after) throw Error('AC.24.14 buildfix final verification failed '+dest);
}
console.log('AC.24.14 buildfix: '+writes.length+' verified source/regression files, legacy Phoenix tests now verify the new cross before independent flight impacts.');


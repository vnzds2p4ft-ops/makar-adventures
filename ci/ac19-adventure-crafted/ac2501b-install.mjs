// AC.25.01B — all remaining rigid models, continuous 720-degree emergence and physical landing; strictly after AC.25.01.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
const here = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(here, '../../puzzling-potions');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const payload = Buffer.from(fs.readFileSync(path.join(here,'ac2501b-payload.b64'),'utf8').trim(),'base64');
if (digest(payload) !== '40018e373be31a63a66e0b70b271e7a45b828ec585b14d593d91485aa80782e8') throw Error('Damaged AC.25.01B presentation package');
const files = JSON.parse(gunzipSync(payload).toString('utf8'));
const seen = new Set();
const writes = files.map(f => {
    if (!f.name || path.isAbsolute(f.name) || f.name.split('/').includes('..') || seen.has(f.name))
        throw Error('Invalid AC.25.01B path');
    seen.add(f.name);
    const dest = path.join(base,f.name), bytes = Buffer.from(f.content,'utf8');
    const actual = fs.existsSync(dest) ? digest(fs.readFileSync(dest)) : null;
    if (actual !== f.before) throw Error('Unexpected AC.25.01B base '+f.name+' '+actual);
    if (digest(bytes) !== f.after) throw Error('AC.25.01B replacement mismatch '+f.name);
    return {dest, bytes, after:f.after};
});
const assets = [["ac2501b-rigid-phoenix-aqua-2501b.webp", "rigid-phoenix-aqua-2501b.webp", "0b4ab4a28ec88069737c5c8a965041229072e24489e1c1e0a82ae2c1988ba066"], ["ac2501b-rigid-phoenix-coral-2501b.webp", "rigid-phoenix-coral-2501b.webp", "06dd76ab894d23ee45e432b893d873380cca559cde5e427f0db7fe0a7b322fc4"], ["ac2501b-rigid-spear-horizontal-2501b.webp", "rigid-spear-horizontal-2501b.webp", "b353b60812475b9f2cbfb231fdac581e130b098ec0d36db020685b266a41b34e"], ["ac2501b-rigid-spear-vertical-2501b.webp", "rigid-spear-vertical-2501b.webp", "97d96df14e86d3e8a01296018e98d468507b04fe387d5c62cce3c09232e6b350"], ["ac2501b-rigid-sphere-2501b.webp", "rigid-sphere-2501b.webp", "fe2fee73b35804b03348bff23411b81bedfcfeb395d7264b57b934529e547d7c"], ["ac2501b-rigid-tnt-2501b.webp", "rigid-tnt-2501b.webp", "5c448b8f4f3993f564132eef3ef6b63de798782b9b39196a1620466dbd3776e1"]].map(([name,file,sha]) => {
    const bytes = fs.readFileSync(path.join(here,name));
    const dest = path.join(base,'public/adventure-crafted/bonuses',file);
    if (digest(bytes) !== sha || fs.existsSync(dest)) throw Error('Unexpected AC.25.01B art '+name);
    return {bytes,dest,after:sha};
});
for (const {dest,bytes,after} of [...writes,...assets]) {
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,bytes);
    if (digest(fs.readFileSync(dest)) !== after) throw Error('AC.25.01B final verification failed '+dest);
}
console.log('AC.25.01B: '+writes.length+' verified source/regression files, 576 real renders of six original 3D objects, shared two-turn motion and synchronized landing.');


// Preserve the previous prebuild chain; guarantee all six models are tested.
const manifest = path.join(base,'package.json');
if (fs.existsSync(manifest)) {
    const pkg = JSON.parse(fs.readFileSync(manifest,'utf8'));
    const command = 'node scripts/ac2501-bomb-model-regression.cjs';
    if (typeof pkg.scripts?.prebuild !== 'string') throw Error('Unexpected AC.25.01B prebuild contract');
    if (!pkg.scripts.prebuild.includes(command)) {
        pkg.scripts.prebuild = command + ' && ' + pkg.scripts.prebuild;
        fs.writeFileSync(manifest,JSON.stringify(pkg,null,2)+'\n');
    }
}

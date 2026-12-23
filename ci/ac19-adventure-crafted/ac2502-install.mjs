// AC.25.02 — four original rigid chip models, subtle articulation and 3D cuts; strictly after AC.25.01B.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
const here = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(here, '../../puzzling-potions');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const payload = Buffer.from(fs.readFileSync(path.join(here,'ac2502-payload.b64'),'utf8').trim(),'base64');
if (digest(payload) !== 'dece66f82db3436aa3ff07f387293fe98264b03a8eacb0d2f06390bd43e245d3') throw Error('Damaged AC.25.02 presentation package');
const files = JSON.parse(gunzipSync(payload).toString('utf8'));
const seen = new Set();
const writes = files.map(f => {
    if (!f.name || path.isAbsolute(f.name) || f.name.split('/').includes('..') || seen.has(f.name))
        throw Error('Invalid AC.25.02 path');
    seen.add(f.name);
    const dest = path.join(base,f.name), bytes = Buffer.from(f.content,'utf8');
    const actual = fs.existsSync(dest) ? digest(fs.readFileSync(dest)) : null;
    if (actual !== f.before) throw Error('Unexpected AC.25.02 base '+f.name+' '+actual);
    if (digest(bytes) !== f.after) throw Error('AC.25.02 replacement mismatch '+f.name);
    return {dest, bytes, after:f.after};
});
const assets = [["ac2502-chip-fragments-2502.webp", "chip-fragments-2502.webp", null, "bead41c68d6cf1366c67c5493c79d30aaa22e31b6af10138aa8d287bad3a14ae"], ["ac2502-chip-poses-2502.webp", "chip-poses-2502.webp", null, "29e283695487b58f4fdb2b15490f3545a8e20b841618ab7543c623fe8fab774f"], ["ac2502-tile-banana.webp", "tile-banana.webp", "841834e72f70ab4f2d995edec4998789fdc128b7b5d51dabd5dfb4f60ea9860b", "ea00dec53c6a3e6d3f9821753011f1f0f954d05633c48e0ec585ce158dbb6ad0"], ["ac2502-tile-diamond.webp", "tile-diamond.webp", "56fa82fec760246f2fa8f5d7f1c59161c38c6c433ffcf26b76b60f591c418e9e", "b1f53767fef52070cb7a3ee03dce5cd8b629932db509af5c856b114272c59b2d"], ["ac2502-tile-leaf.webp", "tile-leaf.webp", "7c7e09bd6844e90e492ef5cc470b9d613b20b9372744c1343aed98981c124f35", "ff35bec34ee9f6361af7cf01d2fe2b65a4cb9dc42eed9cbf2d3cb04a1219d415"], ["ac2502-tile-strawberry.webp", "tile-strawberry.webp", "db7c86ecff0d57930d583f0747d40ebfc7027dd2564dede2aa4a44c62761266a", "c6bd4a421b21e9070a450bd546c2a648f7fafab05ce25f3904519286551e994a"]].map(([name,file,before,sha]) => {
    const bytes = fs.readFileSync(path.join(here,name));
    const dest = path.join(base,'public/adventure-crafted/field',file);
    const actual = fs.existsSync(dest) ? digest(fs.readFileSync(dest)) : null;
    if (digest(bytes) !== sha || actual !== before) throw Error('Unexpected AC.25.02 art '+name+' '+actual);
    return {bytes,dest,after:sha};
});
for (const {dest,bytes,after} of [...writes,...assets]) {
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,bytes);
    if (digest(fs.readFileSync(dest)) !== after) throw Error('AC.25.02 final verification failed '+dest);
}
console.log('AC.25.02: '+writes.length+' verified source/regression files, four original model fronts, 140 rigid poses, 160 sealed cut views and exact contact.');


const verifiedChipFronts = {"tile-banana.webp": "841834e72f70ab4f2d995edec4998789fdc128b7b5d51dabd5dfb4f60ea9860b", "tile-diamond.webp": "56fa82fec760246f2fa8f5d7f1c59161c38c6c433ffcf26b76b60f591c418e9e", "tile-leaf.webp": "7c7e09bd6844e90e492ef5cc470b9d613b20b9372744c1343aed98981c124f35", "tile-strawberry.webp": "db7c86ecff0d57930d583f0747d40ebfc7027dd2564dede2aa4a44c62761266a"};

// Preserve every prior test; verify the visual contract and published files.
// The existing field regression verifies the declared art digests and silhouette.
const fieldManifest = path.join(base,'public/adventure-crafted/field/manifest.json');
const field = JSON.parse(fs.readFileSync(fieldManifest,'utf8'));
for (const {dest,after} of assets) {
    const file = path.basename(dest);
    const record = field.assets.find(a => a.file === file);
    if (file.startsWith('tile-')) {
        const prior = verifiedChipFronts[file];
        if (!record || record.sha256 !== prior) throw Error('Unexpected original field manifest '+file);
        record.sha256 = after;
    } else {
        if (record) throw Error('Unexpected preexisting chip atlas '+file);
        // Independent atlases use their own loader and output gate, not the legacy field list.
    }
}
fs.writeFileSync(fieldManifest,JSON.stringify(field,null,2)+'\n');
const manifest = path.join(base,'package.json');
if (fs.existsSync(manifest)) {
    const pkg = JSON.parse(fs.readFileSync(manifest,'utf8'));
    const checks = [['prebuild','node scripts/ac2502-chip-model-regression.cjs'],['test:build-output','node scripts/ac2502-chip-output.mjs']];
    for (const [key,command] of checks) {
        if (typeof pkg.scripts?.[key] !== 'string') throw Error('Unexpected AC.25.02 '+key+' contract');
        if (!pkg.scripts[key].includes(command)) pkg.scripts[key] = command + ' && ' + pkg.scripts[key];
    }
    fs.writeFileSync(manifest,JSON.stringify(pkg,null,2)+'\n');
}

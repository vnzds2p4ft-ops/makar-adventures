// AC.25.06 — round 3D-derived galaxy lobes, static front/back rim, substantial targeted plasma. Strictly after AC.25.05.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
const here = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(here, '../../puzzling-potions');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const payload = Buffer.from(fs.readFileSync(path.join(here,'ac2506-payload.b64'),'utf8').trim(),'base64');
if (digest(payload) !== '2694a5b7372faf3ff317b7f623a50913da768e21e2b13adf35756727b3dd0bf2') throw Error('Damaged AC.25.06 presentation package');
const files = JSON.parse(gunzipSync(payload).toString('utf8'));
const seen = new Set();
const writes = files.map(f => {
    if (!f.name || path.isAbsolute(f.name) || f.name.split('/').includes('..') || seen.has(f.name))
        throw Error('Invalid AC.25.06 path');
    seen.add(f.name);
    const dest = path.join(base,f.name), bytes = Buffer.from(f.content,'utf8');
    const actual = fs.existsSync(dest) ? digest(fs.readFileSync(dest)) : null;
    if (actual !== f.before) throw Error('Unexpected AC.25.06 base '+f.name+' '+actual);
    if (digest(bytes) !== f.after) throw Error('AC.25.06 replacement mismatch '+f.name);
    return {dest, bytes, after:f.after};
});
const assets = [["ac2506-rigid-sphere-2501b.webp", "public/adventure-crafted/bonuses/rigid-sphere-2501b.webp", "fe2fee73b35804b03348bff23411b81bedfcfeb395d7264b57b934529e547d7c", "7fd395789cd0ecfe51c4a13be98d42d8dc02738fd3cb7f76c4305f83b2d390fa"], ["ac2506-sphere-2506-core.png", "public/adventure-crafted/bonuses/sphere-2506-core.png", null, "82738a7598a47991655fd0a67974fa4dd68f71e868a4ff4af9dbd94c7ab36e43"], ["ac2506-sphere-2506-lower.png", "public/adventure-crafted/bonuses/sphere-2506-lower.png", null, "c2de8a31fc69b24983f0b7ed80536aa855764bd5583264c323ca8cf1cd954e04"], ["ac2506-sphere-2506-ring-back.png", "public/adventure-crafted/bonuses/sphere-2506-ring-back.png", null, "ff642bfbc2074d643ab7e17ff580495687acf51b164a3a9f4b409af77fb2ad2d"], ["ac2506-sphere-2506-ring.png", "public/adventure-crafted/bonuses/sphere-2506-ring.png", null, "f38b4a08242d4e9bcb56351feac6fe497feb297d3a1211d8f8bd6c93163bf667"], ["ac2506-sphere-2506-upper.png", "public/adventure-crafted/bonuses/sphere-2506-upper.png", null, "220b6228af56c2868fac487472c6c3da4dd8bddf58a3313c398690c9d00bc36f"], ["ac2506-sphere-geometry-2506.json", "public/adventure-crafted/bonuses/sphere-geometry-2506.json", null, "3946b289aa0c863ea23733870eed205a5b8af73aca2f5cc5599aaadb013bc8c8"]].map(([name,file,before,sha]) => {
    if (!file.startsWith('public/adventure-crafted/') || file.split('/').includes('..')) throw Error('Invalid harmony art path');
    const bytes = fs.readFileSync(path.join(here,name));
    const dest = path.join(base,file);
    const actual = fs.existsSync(dest) ? digest(fs.readFileSync(dest)) : null;
    if (digest(bytes) !== sha || actual !== before) throw Error('Unexpected AC.25.06 art '+name+' '+actual);
    return {bytes,dest,after:sha,before};
});
for (const {dest,bytes,after} of [...writes,...assets]) {
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,bytes);
    if (digest(fs.readFileSync(dest)) !== after) throw Error('AC.25.06 final verification failed '+dest);
}
console.log('AC.25.06: '+writes.length+' verified source/regression files, 96 round galaxy views and independent, aligned front/back orbit and hemispheres.');



const manifest = path.join(base,'package.json');
if (fs.existsSync(manifest)) {
    const pkg = JSON.parse(fs.readFileSync(manifest,'utf8'));
    const checks = [['prebuild','node scripts/ac2506-sphere-geometry-regression.cjs'],['test:build-output','node scripts/ac2506-sphere-output.mjs']];
    for (const [key,command] of checks) {
        if (typeof pkg.scripts?.[key] !== 'string') throw Error('Unexpected AC.25.06 '+key+' contract');
        if (!pkg.scripts[key].includes(command)) pkg.scripts[key] = command + ' && ' + pkg.scripts[key];
    }
    fs.writeFileSync(manifest,JSON.stringify(pkg,null,2)+'\n');
}


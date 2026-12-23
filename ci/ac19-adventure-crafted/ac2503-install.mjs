// AC.25.03 — jointed sculpted Phoenix hunter, two color variants and local fire; strictly after AC.25.02.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
const here = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(here, '../../puzzling-potions');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const payload = Buffer.from(fs.readFileSync(path.join(here,'ac2503-payload.b64'),'utf8').trim(),'base64');
if (digest(payload) !== '215bc163b0fd708d4660e9b501ac6879e35420c381dbb15251a387b39ee51cac') throw Error('Damaged AC.25.03 presentation package');
const files = JSON.parse(gunzipSync(payload).toString('utf8'));
const seen = new Set();
const writes = files.map(f => {
    if (!f.name || path.isAbsolute(f.name) || f.name.split('/').includes('..') || seen.has(f.name))
        throw Error('Invalid AC.25.03 path');
    seen.add(f.name);
    const dest = path.join(base,f.name), bytes = Buffer.from(f.content,'utf8');
    const actual = fs.existsSync(dest) ? digest(fs.readFileSync(dest)) : null;
    if (actual !== f.before) throw Error('Unexpected AC.25.03 base '+f.name+' '+actual);
    if (digest(bytes) !== f.after) throw Error('AC.25.03 replacement mismatch '+f.name);
    return {dest, bytes, after:f.after};
});
const assets = [["ac2503-phoenix-hunter-coral-2503.webp", "phoenix-hunter-coral-2503.webp", null, "526675494af14044abdc5bb82fd4bfc9f811b1a9ac19dbd74f456aa410112d52"], ["ac2503-rigid-phoenix-coral-2501b.webp", "rigid-phoenix-coral-2501b.webp", "06dd76ab894d23ee45e432b893d873380cca559cde5e427f0db7fe0a7b322fc4", "4b3d740a218d3d14f7cfef61e1e031e8fe59c1fcb2fb9a6ace31725c9aeb7ba0"], ["ac2503-phoenix-hunter-aqua-2503.webp", "phoenix-hunter-aqua-2503.webp", null, "2505af41c21f9d143b91166536602f96a9eb2a18bb89394901a1c0bb7c15b241"], ["ac2503-rigid-phoenix-aqua-2501b.webp", "rigid-phoenix-aqua-2501b.webp", "0b4ab4a28ec88069737c5c8a965041229072e24489e1c1e0a82ae2c1988ba066", "f88ed7b3eaa529ee2fedaf5983b5e25c2f1359eb94e264b83236bf821639aee7"]].map(([name,file,before,sha]) => {
    const bytes = fs.readFileSync(path.join(here,name));
    const dest = path.join(base,'public/adventure-crafted/bonuses',file);
    const actual = fs.existsSync(dest) ? digest(fs.readFileSync(dest)) : null;
    if (digest(bytes) !== sha || actual !== before) throw Error('Unexpected AC.25.03 art '+name+' '+actual);
    return {bytes,dest,after:sha};
});
for (const {dest,bytes,after} of [...writes,...assets]) {
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,bytes);
    if (digest(fs.readFileSync(dest)) !== after) throw Error('AC.25.03 final verification failed '+dest);
}
console.log('AC.25.03: '+writes.length+' verified source/regression files, 160 sculpted bird poses, recolored orbital models and actual cardinal/target fire.');



const manifest = path.join(base,'package.json');
if (fs.existsSync(manifest)) {
    const pkg = JSON.parse(fs.readFileSync(manifest,'utf8'));
    const checks = [['prebuild','node scripts/ac2503-phoenix-hunter-regression.cjs'],['test:build-output','node scripts/ac2503-hunter-output.mjs']];
    for (const [key,command] of checks) {
        if (typeof pkg.scripts?.[key] !== 'string') throw Error('Unexpected AC.25.03 '+key+' contract');
        if (!pkg.scripts[key].includes(command)) pkg.scripts[key] = command + ' && ' + pkg.scripts[key];
    }
    fs.writeFileSync(manifest,JSON.stringify(pkg,null,2)+'\n');
}

// AC.25.04 — refined chip geometry, heavier spear shafts and contact shadow harmony; strictly after AC.25.03.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
const here = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(here, '../../puzzling-potions');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const payload = Buffer.from(fs.readFileSync(path.join(here,'ac2504-payload.b64'),'utf8').trim(),'base64');
if (digest(payload) !== 'fea489d3468692e89e249f85af401cd9d173b2219f27a3a46a7c34bda48541f6') throw Error('Damaged AC.25.04 presentation package');
const files = JSON.parse(gunzipSync(payload).toString('utf8'));
const seen = new Set();
const writes = files.map(f => {
    if (!f.name || path.isAbsolute(f.name) || f.name.split('/').includes('..') || seen.has(f.name))
        throw Error('Invalid AC.25.04 path');
    seen.add(f.name);
    const dest = path.join(base,f.name), bytes = Buffer.from(f.content,'utf8');
    const actual = fs.existsSync(dest) ? digest(fs.readFileSync(dest)) : null;
    if (actual !== f.before) throw Error('Unexpected AC.25.04 base '+f.name+' '+actual);
    if (digest(bytes) !== f.after) throw Error('AC.25.04 replacement mismatch '+f.name);
    return {dest, bytes, after:f.after};
});
const assets = [["ac2504-chip-fragments-2502.webp", "public/adventure-crafted/field/chip-fragments-2502.webp", "bead41c68d6cf1366c67c5493c79d30aaa22e31b6af10138aa8d287bad3a14ae", "f83ca29c282a1caa230e2476acfdd88ce004ef43e0a42649db37d464624e9a17"], ["ac2504-chip-poses-2502.webp", "public/adventure-crafted/field/chip-poses-2502.webp", "29e283695487b58f4fdb2b15490f3545a8e20b841618ab7543c623fe8fab774f", "4ce3c2b22c3c3a330fd9b16d2c42f967cd44e98ba9642231672a0fcd73a9063a"], ["ac2504-tile-banana.webp", "public/adventure-crafted/field/tile-banana.webp", "ea00dec53c6a3e6d3f9821753011f1f0f954d05633c48e0ec585ce158dbb6ad0", "2bd3fb935ad3b3f996eb88172d27e45fac2259dfe1e7f5e5ea912eedf2fb13a3"], ["ac2504-tile-diamond.webp", "public/adventure-crafted/field/tile-diamond.webp", "b1f53767fef52070cb7a3ee03dce5cd8b629932db509af5c856b114272c59b2d", "fb5237648d7754c8fe4fba094ed19ffa1a21c855e217463096ee6d2f2c8f08db"], ["ac2504-tile-leaf.webp", "public/adventure-crafted/field/tile-leaf.webp", "ff35bec34ee9f6361af7cf01d2fe2b65a4cb9dc42eed9cbf2d3cb04a1219d415", "ae754790b45f150d1117c98ba27f67750ed7926a056c34a11884ae03741a7b00"], ["ac2504-tile-strawberry.webp", "public/adventure-crafted/field/tile-strawberry.webp", "c6bd4a421b21e9070a450bd546c2a648f7fafab05ce25f3904519286551e994a", "8b2df774ec59938e8e6ba203e51b47a9bb6e77753a36e1ba4adbd87fe43dea67"], ["ac2504-visual-weight-2504.json", "public/adventure-crafted/field/visual-weight-2504.json", null, "b9464bb37528c9ee1d3302265137cad9ed209d173cb47f221b301c04ba5b69a3"], ["ac2504-rigid-spear-horizontal-2501b.webp", "public/adventure-crafted/bonuses/rigid-spear-horizontal-2501b.webp", "b353b60812475b9f2cbfb231fdac581e130b098ec0d36db020685b266a41b34e", "efe7b777ff08a4e4ec6e040fb6cb20e734422e757d1bab47407bc3b97ed40066"], ["ac2504-rigid-spear-vertical-2501b.webp", "public/adventure-crafted/bonuses/rigid-spear-vertical-2501b.webp", "97d96df14e86d3e8a01296018e98d468507b04fe387d5c62cce3c09232e6b350", "1886e26793e5b9ce7b91d4b3a8714b9e8f6b9458e44c30c8c8cbb1670c00a7ae"]].map(([name,file,before,sha]) => {
    if (!file.startsWith('public/adventure-crafted/') || file.split('/').includes('..')) throw Error('Invalid harmony art path');
    const bytes = fs.readFileSync(path.join(here,name));
    const dest = path.join(base,file);
    const actual = fs.existsSync(dest) ? digest(fs.readFileSync(dest)) : null;
    if (digest(bytes) !== sha || actual !== before) throw Error('Unexpected AC.25.04 art '+name+' '+actual);
    return {bytes,dest,after:sha,before};
});
for (const {dest,bytes,after} of [...writes,...assets]) {
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,bytes);
    if (digest(fs.readFileSync(dest)) !== after) throw Error('AC.25.04 final verification failed '+dest);
}
console.log('AC.25.04: '+writes.length+' verified source/regression files, 140 refined chip poses, 160 solid cuts and 192 thicker spear poses.');



const manifest = path.join(base,'package.json');
if (fs.existsSync(manifest)) {
    const pkg = JSON.parse(fs.readFileSync(manifest,'utf8'));
    const checks = [['prebuild','node scripts/ac2504-visual-harmony-regression.cjs'],['test:build-output','node scripts/ac2504-harmony-output.mjs']];
    for (const [key,command] of checks) {
        if (typeof pkg.scripts?.[key] !== 'string') throw Error('Unexpected AC.25.04 '+key+' contract');
        if (!pkg.scripts[key].includes(command)) pkg.scripts[key] = command + ' && ' + pkg.scripts[key];
    }
    fs.writeFileSync(manifest,JSON.stringify(pkg,null,2)+'\n');
}

const fieldManifest = path.join(base,'public/adventure-crafted/field/manifest.json');
const field = JSON.parse(fs.readFileSync(fieldManifest,'utf8'));
for (const {dest,after,before} of assets) {
    const file = path.basename(dest);
    if (!file.startsWith('tile-')) continue;
    const record = field.assets.find(a=>a.file===file);
    if (!record || record.sha256!==before) throw Error('Unexpected AC.25.04 prior field art registration '+file);
    record.sha256=after;
}
fs.writeFileSync(fieldManifest,JSON.stringify(field,null,2)+'\n');

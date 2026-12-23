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
if (digest(payload) !== '0c50a54160e5da782053d2eb2764583bc8ee092f2a128cd06ad2605c8a7d8b53') throw Error('Damaged AC.24.14 auditfix presentation package');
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

// The archive's map-seam update subsequently changed a different part of this
// test. Use the full observed preimage hash and exact, unique Phoenix anchors,
// preserving all later map and navigation assertions.
const legacyPath=path.join(base,'scripts/gameplay-vfx-23-regression.cjs');
const legacyBytes=fs.readFileSync(legacyPath);
if (digest(legacyBytes) !== 'fffd57f2b7fee09ae362d3456dabcb756ad95be875264e0de6a8eda5fd1428b4') throw Error('Unexpected AC.24.14 legacy Phoenix test '+digest(legacyBytes));
let legacy=legacyBytes.toString('utf8');
const changes=[[" const origin={row:1,column:1},grid=[[1,1],[1,0]],launches=[],hits=[],pending=[];\n let epoch=1;\n", " const origin={row:1,column:1},grid=Array.from({length:3},()=>Array(3).fill(1)),launches=[],hits=[],pending=[],cross=[];\n grid[1][1]=0;let epoch=1;\n"], ["    async popPiece(p){hits.push(p);grid[p.row][p.column]=0;}\n", "    async popPieces(ps,special){assert.equal(special,true);for(const p of ps){cross.push(p);grid[p.row][p.column]=0;}},\n    async popPiece(p){hits.push(p);grid[p.row][p.column]=0;}\n"], [" assert.equal(launches.length,2,'both phoenixes fly before either resolves');\n", " assert.deepEqual(cross.map(p=>p.row+':'+p.column).sort(),['0:1','1:0','1:2','2:1']);\n assert.equal(launches.length,2,'both phoenixes fly before either resolves');\n"], [" grid[0][0]=grid[0][1]=1;launches.length=hits.length=pending.length=0;\n const cancelled=new Match3Combo({board}).trigger(8,8,origin);epoch++;pending.forEach(r=>r(true));await cancelled;assert.equal(hits.length,0);\n", " grid.forEach(r=>r.fill(1));grid[1][1]=0;launches.length=hits.length=pending.length=cross.length=0;\n const cancelled=new Match3Combo({board}).trigger(8,8,origin);epoch++;pending.forEach(r=>r(true));await cancelled;assert.equal(hits.length,0);assert.equal(cross.length,4,'launch already occurred before cancellation');\n // On the original two-by-two board only the far corner survives the cross.\n epoch++;grid.splice(0,grid.length,[1,1],[1,0]);launches.length=hits.length=pending.length=cross.length=0;\n const tiny=new Match3Combo({board}).trigger(8,8,origin);assert.equal(cross.length,2);assert.equal(launches.length,1);assert.deepEqual(launches[0].to,{row:0,column:0});pending[0](true);await tiny;assert.equal(hits.length,1);\n"]];
for (const [before,after] of changes) {
    if (legacy.split(before).length !== 2) throw Error('AC.24.14 missing or ambiguous legacy Phoenix anchor '+before.slice(0,100));
    legacy=legacy.replace(before,()=>after);
}
const bytes=Buffer.from(legacy,'utf8');
writes.push({dest:legacyPath,bytes,after:digest(bytes)});

for (const {dest,bytes,after} of writes) {
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,bytes);
    if (digest(fs.readFileSync(dest)) !== after) throw Error('AC.24.14 auditfix final verification failed '+dest);
}
console.log('AC.24.14 auditfix: '+writes.length+' verified source/regression files, legacy sphere/Phoenix tests check launch cross and tiny board; spear test uses real wave clock.');


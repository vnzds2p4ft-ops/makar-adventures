// Obstacle 3D Production 2.0 — Crate V1. An art-only overlay after the historical installers.
// The live board, durability rules, goal counts, particles and save data are unchanged.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=process.env.OBSTACLE_3D_ROOT||path.resolve(here,'../../puzzling-potions');
const dest=path.join(root,'public/adventure-crafted/obstacles2509');
const manifest=JSON.parse(fs.readFileSync(path.join(here,'manifest.json'),'utf8'));
const names=['crate-1.webp','crate-2.webp','crate-3.webp'];
const old={
 'crate-1.webp':'0097e531ac0e2cb5ac54e999f46e68ed12a33dd5e2123262e6252d566a25bc19',
 'crate-2.webp':'4596befc10d21b0eecfefb2e063be519d0f51b174c167f6c8de8f53001416cb1',
 'crate-3.webp':'b02e366ed0b97d9edb03b9ca87871a0d4b490198fbb166810accec085babba57',
};
const sha=b=>createHash('sha256').update(b).digest('hex');
assert.deepEqual(Object.keys(manifest.assets).sort(),names);
const source=fs.readFileSync(path.join(root,'src/ui/ObstaclePreviewArt2509.ts'),'utf8');
assert(source.includes("crate")&&source.includes("v2GoalTexture"),'Original crate registry and goal icon must remain wired');
const pending=names.map(name=>{
 const buf=fs.readFileSync(path.join(here,name)),meta=manifest.assets[name];
 assert.equal(sha(buf),meta.sha256,name+' verified model render');
 assert.equal(buf.length,meta.bytes);assert(buf.length<20000,name+' sprite budget');
 assert.equal(buf.subarray(0,4).toString(),'RIFF');assert.equal(buf.subarray(8,12).toString(),'WEBP');
 assert.equal(buf.subarray(12,16).toString(),'VP8X');
 assert(buf[20]&0x10,'RGBA WebP alpha flag');
 assert.equal(buf.readUIntLE(24,3)+1,192);assert.equal(buf.readUIntLE(27,3)+1,192);
 const file=path.join(dest,name),hash=sha(fs.readFileSync(file));
 assert(hash===old[name]||hash===meta.sha256,name+' expected original or V1 art; refuse unexpected overwrite');
 return {file,buf};
});
assert.equal(new Set(pending.map(x=>sha(x.buf))).size,3,'Three distinct stages');
for(const {file,buf} of pending){fs.writeFileSync(file,buf);assert.equal(sha(fs.readFileSync(file)),sha(buf));}
console.log('Obstacle 3D Production 2.0: Crate V1, 3 original verified 192px renders, original crate rules and renderer preserved.');

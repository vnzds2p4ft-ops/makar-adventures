import assert from 'node:assert/strict';
import fs from 'node:fs';
import {jigsawLockedSeams47,puzzleRows46,jigsawPath45} from '../public/atlantis-j-review/world-jigsaw-45.mjs';
for(const chapter of [2,3,4,5,6]){
 const rows=puzzleRows46(chapter),total=5*rows,box=[20,30,500,rows*100],moves=[];
 const c={moveTo:(x,y)=>moves.push([x,y]),lineTo(){},bezierCurveTo(){},closePath(){}};
 assert.equal(jigsawLockedSeams47(c,box,chapter),rows*4+(rows-1)*5);
 assert.equal(moves.length,rows*4+(rows-1)*5);
 // Test adjacent visible pieces do not receive any seam.
 assert.equal(jigsawLockedSeams47(c,box,chapter,new Set(Array.from({length:total},(_,i)=>i))),0);
 assert.equal(jigsawLockedSeams47(c,box,chapter,new Set([0])),rows*4+(rows-1)*5-2);
 assert.ok(jigsawPath45(c,total-1,box,chapter));assert.equal(jigsawPath45(c,total,box,chapter),false);
}
const r=fs.readFileSync('public/atlantis-j-review/world-home-45.mjs','utf8');
assert.ok(r.includes("pc.strokeStyle='rgba(20,30,25,0.19)'"));
assert.ok(r.includes("globalCompositeOperation='destination-in'"));
assert.ok(!r.includes('#f3efdb8c')&&!r.includes("panel(ctx,x-4,y-4,w+8,h+8"));
assert.ok(r.includes('pictureLayer.width=1')&&r.includes('pictureLayer.height=1'));
console.log('Puzzle Harmony 4.7: single low-contrast internal seams, no outer frame, no seam on revealed pieces, cached feathered painting; 25/45-piece geometry preserved.');

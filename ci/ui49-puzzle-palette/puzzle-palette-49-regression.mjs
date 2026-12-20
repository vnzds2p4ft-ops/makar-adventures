import assert from 'node:assert/strict';
import fs from 'node:fs';
import {tintLockedSand49,puzzleSeam49} from '../public/atlantis-j-review/puzzle-palette-49.mjs';
import {puzzleRows46,jigsawLockedSeams47} from '../public/atlantis-j-review/world-jigsaw-45.mjs';
const input=Uint8ClampedArray.from([24,165,42,255,22,162,210,255,245,135,16,255,140,140,140,190,0,0,0,0,255,255,255,255]);
const result=tintLockedSand49(input.slice());
for(let i=0;i<input.length;i+=4){
 const original=[...input.slice(i,i+3)],out=[...result.slice(i,i+3)];
 assert.equal(input[i+3],result[i+3],'alpha untouched');
 assert.ok(original.every((v,j)=>Math.abs(v-out[j])<=44),'subtle tone only');
 if(Math.max(...original)-Math.min(...original)>100)assert.ok(Math.max(...out)-Math.min(...out)>=.78*(Math.max(...original)-Math.min(...original)),'most original color retained');
}
assert.ok(result[12]>result[13]&&result[13]>result[14],'neutral pixel becomes gently warm');
assert.ok(puzzleSeam49.width>1&&puzzleSeam49.width<2.25&&puzzleSeam49.color==='rgba(58,39,23,0.39)');
const ctx={moveTo(){},lineTo(){},bezierCurveTo(){}};
for(const chapter of [2,3,4,5,6]){
 const rows=puzzleRows46(chapter),total=rows*4+(rows-1)*5,all=new Set(Array.from({length:5*rows},(_,i)=>i)),box=[0,0,720,960];
 assert.equal(rows*5,chapter===6?45:25);
 assert.equal(jigsawLockedSeams47(ctx,box,chapter),total);
 assert.equal(jigsawLockedSeams47(ctx,box,chapter,new Set([0])),total,'visible border if only one neighbor is released');
 assert.equal(jigsawLockedSeams47(ctx,box,chapter,new Set([0,1])),total-1,'only shared seam between two released cells disappears');
 assert.equal(jigsawLockedSeams47(ctx,box,chapter,all),0,'complete picture has no seams');
}
const s=fs.readFileSync('public/atlantis-j-review/world-home-45.mjs','utf8');
assert.ok(s.includes('tintLockedSand49(pixels.data)'));
assert.ok(s.includes('open.size===pieceTotal?color:sand')&&s.includes('pc.drawImage(color,0,0,cw,ch);pc.restore();'));
assert.ok(s.includes('c.drawImage(color,...box)'),'reward piece uses original art');
assert.ok(!s.includes('d[i]=d[i+1]=d[i+2]=l'));
assert.ok(s.includes('color.width=sand.width=pictureLayer.width=1'));
console.log('Puzzle Palette 4.9: warm locked tint retains RGB and alpha, 25/45-piece grid, revealed pieces use original picture and completed art has no seams.');

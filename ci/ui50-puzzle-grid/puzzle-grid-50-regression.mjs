import fs from 'node:fs';
import assert from 'node:assert/strict';
import {referenceSign50,referenceEdge50,paintPuzzleContour50,puzzleContour50} from '../public/atlantis-j-review/puzzle-grid-50.mjs';
import {jigsawPath45,jigsawBounds45,jigsawEdge45,puzzleRows46,jigsawLockedSeams47} from '../public/atlantis-j-review/world-jigsaw-45.mjs';
const rounded=v=>Math.round(v*1e7)/1e7;
const build=()=>{const paths=[];return {paths,moveTo:(...p)=>paths.push(['M',...p]),lineTo:(...p)=>paths.push(['L',...p]),bezierCurveTo:(...p)=>paths.push(['C',...p]),closePath:()=>paths.push(['Z'])}};
const box=[0,0,720,960];
for(const chapter of [2,3,4,5,6]){
 const rows=puzzleRows46(chapter),total=rows*5,expected=rows*4+(rows-1)*5;
 assert.equal(total,chapter===6?45:25);
 const recorder=build();
 assert.equal(jigsawLockedSeams47(recorder,box,chapter),expected);
 assert.equal(recorder.paths.filter(x=>x[0]==='M').length,expected);
 const [x,y,w,h]=box,cw=w/5,ch=h/rows,depth=Math.min(cw,ch);
 let i=0;
 for(let r=1;r<rows;r++)for(let col=0;col<5;col++){
   const [ax,ay,bx,by]=[x+col*cw,y+r*ch,x+(col+1)*cw,y+r*ch];
   const e=[['M',ax,ay],...referenceEdge50(ax,ay,bx,by,referenceSign50(0,r,col),depth)];
   assert.deepEqual(recorder.paths.slice(i,i+e.length),e);i+=e.length;
 }
 for(let r=0;r<rows;r++)for(let col=1;col<5;col++){
   const [ax,ay,bx,by]=[x+col*cw,y+r*ch,x+col*cw,y+(r+1)*ch];
   const e=[['M',ax,ay],...referenceEdge50(ax,ay,bx,by,referenceSign50(1,col,r),depth)];
   assert.deepEqual(recorder.paths.slice(i,i+e.length),e);i+=e.length;
 }
 assert.equal(i,recorder.paths.length);
 const fullyOpen=new Set(Array.from({length:total},(_,i)=>i));
 assert.equal(jigsawLockedSeams47(build(),box,chapter,fullyOpen),0);
 assert.equal(jigsawLockedSeams47(build(),box,chapter,new Set([0,1])),expected-1);
 for(let id=0;id<total;id++){
  const p=build(),[x,y,w,h]=jigsawBounds45(id,box,chapter);
  assert.ok(jigsawPath45(p,id,box,chapter));
  for(const cmd of p.paths)for(let n=1;n<cmd.length;n+=2){assert.ok(cmd[n]>=x-.001&&cmd[n]<=x+w+.001&&cmd[n+1]>=y-.001&&cmd[n+1]<=y+h+.001);}
 }
}
// The reference's mirrored 6 cubic segments must trace identical boundaries
// when addressed from either jigsaw cell.
for(const [[ax,ay,bx,by],s] of [[[20,50,120,50],1],[[20,50,20,150],-1]]){
 const a=jigsawEdge45(ax,ay,bx,by,s,80),b=jigsawEdge45(bx,by,ax,ay,-s,80);
 assert.equal(a.length,8);assert.equal(a.length,b.length);
 for(let i=1;i<=6;i++){
  const f=a[i].slice(1).map(rounded),r=b[7-i].slice(1).map(rounded);
  assert.deepEqual(f.slice(0,4),[...r.slice(2,4),...r.slice(0,2)]);
  assert.deepEqual(f.slice(4),b[6-i+1-1].slice(-2).map(rounded));
 }
}
const strokes=[],c={save(){},restore(){},stroke(){strokes.push([this.lineWidth,this.strokeStyle]);}};
paintPuzzleContour50(c,2);
assert.deepEqual(strokes,[[puzzleContour50.dark.width*2,puzzleContour50.dark.color],[puzzleContour50.gold.width*2,puzzleContour50.gold.color]]);
assert.ok(puzzleContour50.dark.width<3&&puzzleContour50.gold.width<1.3);
assert.ok(puzzleContour50.dark.color.includes('0.34')&&puzzleContour50.gold.color.includes('0.48'));
const src=fs.readFileSync('public/atlantis-j-review/world-home-45.mjs','utf8');
assert.ok(src.includes('jigsawLockedSeams47(pc,localBox,worldChapter+1,open)')&&src.includes('paintPuzzleContour50(pc,cw/w)')&&src.includes('jigsawPath45(c,id,box,worldChapter+1)')&&src.includes('paintPuzzleContour50(c)'));
assert.ok(src.includes('open.size===pieceTotal?color:sand')&&src.includes('c.drawImage(color,...box)'));
console.log('Puzzle Grid 5.0: exact symmetric reference profiles, sampled direction matrix, matching shared paths, 25/45 cell bounds, subtle bronze/gold and a clean completed painting.');

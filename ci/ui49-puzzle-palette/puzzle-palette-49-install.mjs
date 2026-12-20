import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const base=path.resolve(process.argv[2]||'puzzling-potions'),here=path.dirname(fileURLToPath(import.meta.url));
const read=f=>fs.readFileSync(path.join(base,f),'utf8'),write=(f,s)=>fs.writeFileSync(path.join(base,f),s),dir='public/atlantis-j-review/',marker='/* AUTHOR_PUZZLE_PALETTE_49 */';
function replace(s,a,b){if(!s.includes(a))throw Error('Puzzle Palette 4.9: missing anchor '+a.slice(0,140));return s.replace(a,b);}
function edit(f,fn){const old=read(f);if(old.includes(marker))return;const next=fn(old);if(next===old)throw Error('Puzzle Palette 4.9: no changes '+f);write(f,next+'\n'+marker+'\n');}
fs.copyFileSync(path.join(here,'puzzle-palette-49.mjs'),path.join(base,dir,'puzzle-palette-49.mjs'));
edit(dir+'world-home-45.mjs',s=>{
 s=replace(s,"import {drawHomeWallet48,drawHomeActions48} from './home-widgets-48.mjs';","import {drawHomeWallet48,drawHomeActions48} from './home-widgets-48.mjs';\nimport {tintLockedSand49,puzzleSeam49} from './puzzle-palette-49.mjs';");
 s=replace(s,"const color=makeCanvas(cw,ch),gray=makeCanvas(cw,ch),pictureLayer=makeCanvas(cw,ch),gc=gray.getContext('2d',{willReadFrequently:true});\n color.getContext('2d').drawImage(original,0,0,cw,ch);gc.drawImage(color,0,0);\n const pixels=gc.getImageData(0,0,cw,ch);for(let i=0;i<pixels.data.length;i+=4){const d=pixels.data,l=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];d[i]=d[i+1]=d[i+2]=l;}gc.putImageData(pixels,0,0);", "const color=makeCanvas(cw,ch),sand=makeCanvas(cw,ch),pictureLayer=makeCanvas(cw,ch),sc=sand.getContext('2d',{willReadFrequently:true});\n color.getContext('2d').drawImage(original,0,0,cw,ch);sc.drawImage(color,0,0);\n const pixels=sc.getImageData(0,0,cw,ch);tintLockedSand49(pixels.data);sc.putImageData(pixels,0,0);");
 s=replace(s,'pc.drawImage(open.size===pieceTotal?color:gray,0,0,cw,ch);','pc.drawImage(open.size===pieceTotal?color:sand,0,0,cw,ch);');
 s=replace(s,"pc.lineWidth=1.15*cw/w;\n       pc.strokeStyle='rgba(20,30,25,0.19)';","pc.lineWidth=puzzleSeam49.width*cw/w;\n       pc.strokeStyle=puzzleSeam49.color;");
 s=replace(s,'color.width=gray.width=pictureLayer.width=1;color.height=gray.height=pictureLayer.height=1','color.width=sand.width=pictureLayer.width=1;color.height=sand.height=pictureLayer.height=1');
 return s;
});
edit(dir+'world-jigsaw-45.mjs',s=>{
 s=replace(s,'A released piece already has a visible color boundary; no line is needed.','Keep the delicate seam if either cell is still locked; only two released\n * neighbors need no dividing line. The outer border is never stroked.');
 s=replace(s,'if(!open.has(a)&&!open.has(b))edge(x+c*cw,y+r*ch,x+(c+1)*cw,y+r*ch','if(!open.has(a)||!open.has(b))edge(x+c*cw,y+r*ch,x+(c+1)*cw,y+r*ch');
 s=replace(s,'if(!open.has(a)&&!open.has(b))edge(x+c*cw,y+r*ch,x+c*cw,y+(r+1)*ch','if(!open.has(a)||!open.has(b))edge(x+c*cw,y+r*ch,x+c*cw,y+(r+1)*ch');
 return s;
});
edit('scripts/puzzle-harmony-47-regression.mjs',s=>{
 s=replace(s,'// Test adjacent visible pieces do not receive any seam.','// All visible pieces have no seams, and two released neighbors are clean.');
 s=replace(s,'assert.equal(jigsawLockedSeams47(c,box,chapter,new Set([0])),rows*4+(rows-1)*5-2);','assert.equal(jigsawLockedSeams47(c,box,chapter,new Set([0])),rows*4+(rows-1)*5);\n assert.equal(jigsawLockedSeams47(c,box,chapter,new Set([0,1])),rows*4+(rows-1)*5-1);');
 s=replace(s,'assert.ok(r.includes("pc.strokeStyle=\'rgba(20,30,25,0.19)\'"));','assert.ok(r.includes("pc.strokeStyle=puzzleSeam49.color"));');
 s=replace(s,'no seam on revealed pieces','no seam between revealed pieces');
 return s;
});
fs.copyFileSync(path.join(here,'puzzle-palette-49-regression.mjs'),path.join(base,'scripts/puzzle-palette-49-regression.mjs'));
const f='package.json',p=JSON.parse(read(f)),gate='node scripts/puzzle-palette-49-regression.mjs';p.scripts['test:puzzle-palette-49']=gate;if(!p.scripts.prebuild.includes(gate))p.scripts.prebuild=gate+' && '+p.scripts.prebuild;write(f,JSON.stringify(p,null,2)+'\n');
console.log('Puzzle Palette 4.9: faint sand tint, original RGB retained, restrained interlocking grid, clean completed picture, original art and level progress unchanged.');

await import('../ui50-puzzle-grid/puzzle-grid-50-install.mjs');

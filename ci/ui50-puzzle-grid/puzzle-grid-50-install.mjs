import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const base=path.resolve(process.argv[2]||'puzzling-potions'),here=path.dirname(fileURLToPath(import.meta.url));
const dir='public/atlantis-j-review/',read=f=>fs.readFileSync(path.join(base,f),'utf8'),write=(f,s)=>fs.writeFileSync(path.join(base,f),s),marker='/* AUTHOR_PUZZLE_GRID_50 */';
function edit(f,fn){const s=read(f);if(s.includes(marker))return;const next=fn(s);if(next===s)throw Error('Puzzle Grid 5.0: no changes '+f);write(f,next+'\n'+marker+'\n');}
function replace(s,a,b){if(!s.includes(a))throw Error('Puzzle Grid 5.0: missing anchor '+a.slice(0,120));return s.replace(a,b);}
function range(s,a,b,c){const x=s.indexOf(a),y=s.indexOf(b,x+a.length);if(x<0||y<0)throw Error('Puzzle Grid 5.0: missing block '+a);return s.slice(0,x)+c+s.slice(y);}
fs.copyFileSync(path.join(here,'puzzle-grid-50.mjs'),path.join(base,dir,'puzzle-grid-50.mjs'));
edit(dir+'world-jigsaw-45.mjs',s=>{
 s="import {referenceSign50,referenceEdge50} from './puzzle-grid-50.mjs';\n"+s;
 s=range(s,'function sign(seed,axis,a,b){','export function jigsawPath45',`function sign(seed,axis,a,b){return referenceSign50(axis,a,b);}
export function jigsawEdge45(ax,ay,bx,by,s,depth){return referenceEdge50(ax,ay,bx,by,s,depth);}
`);
 return s;
});
edit(dir+'world-home-45.mjs',s=>{
 s=replace(s,"import {tintLockedSand49,puzzleSeam49} from './puzzle-palette-49.mjs';","import {tintLockedSand49} from './puzzle-palette-49.mjs';\nimport {paintPuzzleContour50} from './puzzle-grid-50.mjs';");
 s=replace(s,'// A single low-contrast, hairline seam — no white highlight, bevel or\n     // repeated stroke on shared edges. Finished pieces are entirely clean.','// One registered interior path, with the reference bronze/gold finish.\n     // Finished neighbors are clean; no bright white or exterior frame.');
 s=replace(s,'pc.lineJoin=\'round\';pc.lineCap=\'round\';pc.lineWidth=puzzleSeam49.width*cw/w;\n       pc.strokeStyle=puzzleSeam49.color;pc.stroke();pc.restore();','paintPuzzleContour50(pc,cw/w);pc.restore();');
 s=replace(s,"c.lineWidth=1.15;c.strokeStyle='rgba(20,30,25,0.19)';c.stroke();","paintPuzzleContour50(c);");
 return s;
});
edit('scripts/world-stability-45-regression.mjs',s=>replace(s,'for(let i=1;i<=4;i++){const f=a[i].slice(1).map(rounded),r=b[5-i].slice(1).map(rounded);assert.deepEqual(f.slice(0,4),[...r.slice(2,4),...r.slice(0,2)]);}', 'assert.equal(a.length,b.length);const cubicCount=a.length-2;for(let i=1;i<=cubicCount;i++){const f=a[i].slice(1).map(rounded),r=b[cubicCount+1-i].slice(1).map(rounded);assert.deepEqual(f.slice(0,4),[...r.slice(2,4),...r.slice(0,2)]);}'));
edit('scripts/puzzle-harmony-47-regression.mjs',s=>{
 s=replace(s,'assert.ok(r.includes("pc.strokeStyle=puzzleSeam49.color"));','assert.ok(r.includes("paintPuzzleContour50(pc,cw/w)"));');
 return s;
});
edit('scripts/puzzle-palette-49-regression.mjs',s=>{
 s=replace(s,"import {tintLockedSand49,puzzleSeam49} from '../public/atlantis-j-review/puzzle-palette-49.mjs';","import {tintLockedSand49} from '../public/atlantis-j-review/puzzle-palette-49.mjs';\nimport {puzzleContour50} from '../public/atlantis-j-review/puzzle-grid-50.mjs';");
 s=replace(s,"assert.ok(puzzleSeam49.width>1&&puzzleSeam49.width<2.25&&puzzleSeam49.color==='rgba(58,39,23,0.39)');","assert.ok(puzzleContour50.dark.width<3&&puzzleContour50.gold.width<puzzleContour50.dark.width);");
 return s;
});
fs.copyFileSync(path.join(here,'puzzle-grid-50-regression.mjs'),path.join(base,'scripts/puzzle-grid-50-regression.mjs'));
const f='package.json',p=JSON.parse(read(f)),gate='node scripts/puzzle-grid-50-regression.mjs';p.scripts['test:puzzle-grid-50']=gate;if(!p.scripts.prebuild.includes(gate))p.scripts.prebuild=gate+' && '+p.scripts.prebuild;write(f,JSON.stringify(p,null,2)+'\n');
console.log('Puzzle Grid 5.0: reference tab/profile and direction pattern, low-opacity gold/bronze finish, registered 25/45-cell masks and reward pieces.');

await import('../ui51-home-top/home-top-51-install.mjs');

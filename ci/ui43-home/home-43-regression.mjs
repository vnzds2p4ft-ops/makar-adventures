import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {geometry,harmony41Layout} from '../public/atlantis-j-review/atlantis-home.mjs';
import {cover43Dimensions} from '../public/atlantis-j-review/home-43-layout.mjs';
const names=['avatar','coins','lives','gems','settings','gallery','tasks','treasure','tournament','events','play'];
for(const [w,h,t,b] of [[320,568,20,0],[375,667,20,0],[390,844,47,34],[430,932,59,34],[414,736,20,0],[393,852,59,34],[390,700,47,34]]){
 const g=geometry(w,h,{top:t,bottom:b}),l=harmony41Layout(g),dock=Math.min(.18*w,90,.18*h);
 const boxes=[...l.hud,l.gallery,...l.actions];assert.deepEqual(boxes.map(x=>x.name),names);
 for(const {box:[x,y,ww,hh]} of boxes){assert.ok(x>=0&&y*g.scale>=t-1&&x+ww<=709);assert.ok((y+hh)*g.scale<=h-dock);assert.ok(ww>0&&hh>0);}
 for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
   const [x,y,ww,hh]=boxes[i].box,[X,Y,WW,HH]=boxes[j].box;
   assert.ok(x+ww<=X||X+WW<=x||y+hh<=Y||Y+HH<=y,boxes[i].name+' overlaps '+boxes[j].name);
 }
 const [x,y,hw,hh]=l.hero;assert.ok(y>=l.progressY+42);assert.ok(hw>0&&hh>0);assert.ok(x>=0&&x+hw<=709);
 assert.ok(Math.abs(y+hh-l.ground)<.0001);assert.ok(l.ground<l.panelTop&&l.panelTop<l.actions[0].box[1]);
 const crop=cover43Dimensions(1014,1294,709,l.sceneEnd);
 assert.ok(crop[0]>=-1e-7&&crop[1]>=-1e-7&&crop[0]+crop[2]<=1014+1e-7&&crop[1]+crop[3]<=1294+1e-7);
 assert.ok(Math.abs(crop[2]/crop[3]-709/l.sceneEnd)<1e-8,'uniform backdrop proportions');
 const pzBottom=345*(1-g.sceneScale)+(345+665)*g.sceneScale;
 assert.ok(pzBottom<=l.sceneEnd+1,'puzzle capture stays inside landscape');
}
const records=JSON.parse(fs.readFileSync('scripts/home43-assets.json','utf8'));assert.equal(records.length,12);
for(const a of records){const bytes=fs.readFileSync('public/author-ui-harmony/home43/'+a.name);assert.equal(bytes.subarray(8,12).toString(),'WEBP');assert.equal(bytes.length,a.size);assert.equal(createHash('sha256').update(bytes).digest('hex'),a.sha);}
const home=fs.readFileSync('public/atlantis-j-review/atlantis-home.mjs','utf8');
assert.match(home,/if\(requestedPiece\)captureRegisteredPiece\(geo\);\s*rebuildPuzzle\(\)/);
assert.match(home,/home43Locked\.globalCompositeOperation='destination-in'/);
assert.match(home,/home43Locked\.drawImage\(mask\.canvas/);
assert.match(home,/if\(state\.revealed\.length<25\)/);
assert.match(home,/home43Ready/);
assert.match(home,/\['#39d9ba','#087a6e'\],\['#ffe49a','#bd851f'\],\['#ffc66c','#c4631c'\]/);
const css=fs.readFileSync('public/golden-home-polish.css','utf8').split('/* Home only:')[1];assert.ok(css);
for(const selector of css.split('\n').filter(x=>x.includes('#makar-shared-dock')))assert.match(selector,/data-active="2"/);
console.log('Home 4.3: seven iPhone sizes, 11 nonoverlapping live targets, native art aspect, matching puzzle capture, 12 verified textures, difficulty colors and home-only navigation skin.');

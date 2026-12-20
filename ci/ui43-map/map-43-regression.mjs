import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {map43Medallion} from '../public/author-map-v1/map-43-style.mjs';
import {presentLevel,worldLevels,centerScroll,scrollTarget} from '../public/author-map-v1/map-model.mjs';
import {ATLANTIS42_WIDTH as W,ATLANTIS42_HEIGHT as H,atlantis42Centers as points} from '../public/author-map-v1/map-route42.mjs';
const dir='public/author-map-v1/',progress={unlocked:24,completed:Array.from({length:23},(_,i)=>i+1)},bestStars={21:1,22:2,23:3,24:3};
const models=worldLevels({first:1,last:30},progress,bestStars,()=> 'hard');
assert.equal(models.length,30);assert.equal(map43Medallion(models[22]),'done');assert.equal(models[22].stars,3);
assert.equal(map43Medallion(models[23]),'current');assert.equal(models[23].stars,0);assert.equal(models[23].href,'./?game=1&level=24');
assert.equal(map43Medallion(models[24]),'locked');assert.equal(models[24].href,null);
assert.equal(map43Medallion(presentLevel(12,{unlocked:24,completed:[]},{},'medium')),null);
assert.equal(models[20].stars,1);assert.equal(models[21].stars,2);
const hash=b=>createHash('sha256').update(b).digest('hex');
assert.equal(hash(fs.readFileSync(dir+'atlantis-map-42.webp')),'7f57449052abac8d402f367dbe0df923bc2262cbc62999223c3647aea73df968');
assert.equal(W,724);assert.equal(H,4304);assert.equal(points.length,30);
const records=JSON.parse(fs.readFileSync('scripts/map43-assets.json','utf8'));assert.equal(records.length,6);
for(const record of records){const b=fs.readFileSync(dir+'ui43/'+record.name);assert.equal(hash(b),record.sha);assert.equal(b.length,record.size);assert.equal(b.toString('ascii',8,12),'WEBP');}
const code=fs.readFileSync(dir+'map.mjs','utf8'),css=fs.readFileSync(dir+'map.css','utf8'),dock=fs.readFileSync('public/golden-home-polish.css','utf8');
assert.match(code,/floating\.append\(rewardsBtn,diaryBtn\)/);assert.match(code,/footer\.append\(jumpBtn\)/);
assert.match(code,/shell\.append\(head,view,footer\)/);assert.match(code,/jumpLabel\.textContent=active\.id===currentRegion\.id/);
assert.match(code,/model\.done&&model\.stars/);assert.match(code,/earned\?ui43\('star'\):ui\('star-empty'\)/);
assert.match(css,/author-map-footer \.author-map-jump\{[^}]*position:relative!important/);
assert.match(css,/author-map-panorama-route[^}]*aspect-ratio:724\/4304/);
assert.match(dock,/data-active="0"[^}]+map-active\.webp/);
for(const [w,h] of [[320,568],[375,667],[390,844],[414,736],[430,932],[540,960]]){
 const viewport=h-180-85-78,content=H*w/W;assert.ok(viewport>200);
 for(let unlocked=1;unlocked<=30;unlocked++){
  const target=scrollTarget({first:1,last:30},{unlocked});const y=points[30-target][1]*content;
  const size=Math.max(48,Math.min(75,w*.145)),top=centerScroll(y-size/2,viewport,content,size);
  assert.ok(top>=0&&top<=content-viewport);assert.ok(y-size/2>=top-1&&y+size/2<=top+viewport+1);
 }
}
console.log('Map 4.3: original panorama/hash, all 30 levels at 6 screen sizes, actual earned stars/locked state, scoped dock and separate CTA verified.');

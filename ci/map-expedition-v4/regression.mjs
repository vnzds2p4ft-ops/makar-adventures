import assert from 'node:assert/strict';
import fs from 'node:fs';
import {galleryModel} from '../../puzzling-potions/public/adventure-crafted/map/chapter-gallery.mjs';
import {visualSnapshot,planRoute,seenKey} from '../../puzzling-potions/public/adventure-crafted/map/route-motion.mjs';
const p=n=>({unlocked:n,completed:Array.from({length:n-1},(_,i)=>i+1),finished:false});
const at=n=>galleryModel(p(n));
for(const [before,after] of [[1,2],[30,31],[60,61],[90,91],[120,121],[150,151],[199,200]]){
 const old=visualSnapshot(at(before)),newCards=at(after),keep=JSON.stringify(newCards),plan=planRoute(old,newCards);
 assert(plan.changed);assert.equal(JSON.stringify(newCards),keep);assert.deepEqual(plan.reveals,[31,61,91,121,151].includes(after)?[newCards.find(c=>c.current).chapter]:[]);
 for(let i=0;i<6;i++){assert(plan.fraction(i,0)<=plan.fraction(i,.5));assert(plan.fraction(i,.5)<=plan.fraction(i,1));assert.equal(plan.fraction(i,1),newCards[i].count/(newCards[i].last-newCards[i].first+1))}
 assert.equal(planRoute(plan.next,newCards).changed,false);assert.equal(planRoute(old,newCards,{qa:true}).changed,false);assert.equal(planRoute(old,newCards,{reduced:true}).changed,false);
}
assert.equal(planRoute(null,at(39)).changed,false);assert.equal(planRoute(visualSnapshot(at(39)),at(38)).changed,false);assert.equal(planRoute([{count:999}],at(39)).changed,false);
assert.equal(seenKey,'makar.map.expedition.v4.seen');
const final=galleryModel({...p(200),completed:Array.from({length:200},(_,i)=>i+1),finished:true});assert(final.every(c=>c.finished));assert(planRoute(visualSnapshot(at(200)),final).changed);
const css=fs.readFileSync('public/adventure-crafted/map-expedition-v4/expedition.css','utf8');for(const s of ['@layer makar-map-expedition-v4','.mc-route','.mc-unlock-fx','prefers-reduced-motion','.mc-expedition-footer'])assert(css.includes(s));
for(const f of ['index.html','public/campaign.html'])assert(fs.readFileSync(f,'utf8').includes('map-expedition-v4/expedition.css?v=4'));
console.log('Map Expedition V4 PASS — 6 worlds, all 5 chapter unlocks, final campaign, cosmetic progress, no replay, QA and reduced motion.');

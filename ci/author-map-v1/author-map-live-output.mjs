import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {pathToFileURL} from 'node:url';
const root=process.argv[2]||'dist',pub=path.resolve(root),dir=path.join(pub,'author-map-v1');
const html=fs.readFileSync(path.join(pub,'campaign.html'),'utf8');
assert.equal(html.split('Author Map 1.0 runtime').length,2);assert.ok(html.includes("import('./author-map-v1/map.mjs')"));assert.ok(html.includes('href="./author-map-v1/map.css"'));assert.ok(html.includes("mapProgress(readChapterProgress(storage,totalLevels),wallet)"));assert.ok(html.includes('shared-dock.js'));
for(const id of ['map-rewards','map-daily','makar-tutorial','painting-collection-preview','chapter-rewards-preview','campaign-expansion-preview'])assert.ok(html.includes('id="'+id+'"'));
for(const file of ['map-model.mjs','map.mjs','map.css'])assert.ok(fs.statSync(path.join(dir,file)).size>0);
const manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
const {validateMapManifest,presentLevel,worldLevels,scrollTarget,centerScroll}=await import(pathToFileURL(path.join(dir,'map-model.mjs')));
validateMapManifest(manifest);
for(const r of manifest.records){const data=fs.readFileSync(path.join(dir,r.file));assert.equal(data.length,r.bytes,r.file);assert.equal(createHash('sha256').update(data).digest('hex'),r.sha256,r.file);}
for(const name of ['A03_coins_plaque','A04_lives_plaque','A05_gems_plaque','A06_avatar_frame','B01_R2_world_title_plaque','B02_R2_progress_outer_frame','B05_progress_gold_star','J1_A10_coin_M','J1_A11_heart_empty','J1_A12_purple_diamond','J1_A13_green_plus'])assert.ok(fs.statSync(path.join(pub,'atlantis-j-review/assets/Author_UI_2_1/'+name+'.webp')).size>0,name);
assert.ok(fs.statSync(path.join(pub,'atlantis-j-review/assets/A_Top_UI/J1_A09_avatar_portrait.png')).size>0);
let checks=0;for(let unlocked=1;unlocked<=100;unlocked++){
 const progress={unlocked,completed:Array.from({length:unlocked-1},(_,i)=>i+1),finished:false};
 const best=Object.fromEntries(Array.from({length:100},(_,i)=>[i+1,i%3+1]));
 for(let n=1;n<=100;n++){
  const l=presentLevel(n,progress,best,'medium');
  assert.equal(l.open,n<=unlocked);assert.equal(l.current,n===unlocked);assert.equal(l.done,n<unlocked);assert.equal(l.stars,n<unlocked?best[n]:0);assert.equal(l.href,n<=unlocked?'./?game=1&level='+n:null);checks+=5;
 }
}
for(const range of [[1,30],[31,60],[61,90],[91,100]]){
 const region={first:range[0],last:range[1]};assert.equal(worldLevels(region,{unlocked:1,completed:[]},{},()=> 'easy').length,range[1]-range[0]+1);
 assert.equal(scrollTarget(region,{unlocked:1}),range[0]);assert.equal(scrollTarget(region,{unlocked:100}),range[1]);checks+=3;
}
assert.equal(centerScroll(500,300,1000,50),375);assert.equal(centerScroll(10,300,1000,50),0);assert.equal(centerScroll(980,300,1000,50),700);checks+=3;
assert.throws(()=>validateMapManifest({...manifest,segments:manifest.segments.slice(1)}));
assert.equal(presentLevel(9,{unlocked:9,completed:[8]}, {9:3},'hard').stars,0);
assert.equal(presentLevel(100,{unlocked:100,completed:[100],finished:true},{100:2},'hard').current,false);
console.log('Author Map: '+checks+' read-only level/scroll assertions, 15 exact assets, shared HUD and legacy modules verified.');

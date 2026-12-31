import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath,pathToFileURL} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(process.argv[2]||'public/adventure-crafted/home-v3'),read=p=>fs.readFileSync(p,'utf8');
const {layout}=await import(pathToFileURL(path.join(root,'layout.mjs')));
const {hudLayoutV4}=await import(pathToFileURL(path.join(root,'hud-v4.mjs')));
const {homeC03Layout,REFERENCE_HITS,referenceBox,referenceLifeSpec,paintReferenceLevel}=await import(pathToFileURL(path.join(root,'reference-home.mjs')));
const meta=JSON.parse(read(path.join(here,'assets.json')));
for(const m of [meta.scene,meta.badge]){
 const data=fs.readFileSync(path.join(root,'assets/home-c03',m.name));assert.equal(data.length,m.bytes);assert.equal(crypto.createHash('sha256').update(data).digest('hex'),m.sha256);
}
const overlap=(a,b)=>a[0]<b[0]+b[2]&&a[0]+a[2]>b[0]&&a[1]<b[1]+b[3]&&a[1]+a[3]>b[1];
let count=0;
for(const [w,h,safe] of [[320,568,{}],[375,667,{}],[390,844,{top:47,bottom:34}],[405,880,{top:62,bottom:34}],[420,912,{top:62,bottom:34}],[430,932,{top:59,bottom:34}],[390,645,{top:47,bottom:34}],[768,1024,{top:24,bottom:20}],[844,390,{left:47,right:20,bottom:21}]]){
 for(const world of ['atlantis','jungle','safari','dinosaurs','egypt','ice']){
  const base=hudLayoutV4(layout(w,h,safe,world)),l=homeC03Layout(base,true);
  assert(!l.hits.some(x=>['puzzleView','islandView'].includes(x.name)));
  assert(!homeC03Layout(base,false).hits.some(x=>['puzzleView','islandView'].includes(x.name)));
  assert.equal(l.hits.filter(x=>x.name==='backHome').length,1);
  assert(Math.abs(l.referenceScene[2]/l.referenceScene[3]-850/1850)<1e-9);
  for(const [key,b] of Object.entries(REFERENCE_HITS)){
   assert.deepEqual(l[key],referenceBox(l.referenceScene,b));
   assert(l[key][0]>=0&&l[key][0]+l[key][2]<=w&&l[key][1]>=l.hud[1]+l.hud[3]);
   assert(l[key][1]+l[key][3]<l.barY);
   assert.deepEqual(l.hits.find(x=>x.name===key).box,l[key]);
   for(const [other,ob] of Object.entries(REFERENCE_HITS))if(key!==other)assert(!overlap(l[key],referenceBox(l.referenceScene,ob)));
  }
  assert(l.backHome[1]>=l.gear[1]+l.gear[3]);
  assert.equal(referenceLifeSpec(l).landscape,l.referenceScene);
  count++;
 }
}
const calls=[];const g={addColorStop(){}};const fake={save(){},restore(){},getTransform(){return {a:2}},createLinearGradient(){return g},strokeText(t){calls.push(t)},fillText(t){calls.push(t)}};
for(const value of [1,198,327,2000,NaN,0]){
 calls.length=0;const text=paintReferenceLevel(fake,[0,0,420,420*1850/850],value);
 assert.equal(text,String(Number.isFinite(value)?Math.max(1,value):1));assert(calls.every(t=>t===text));
}
const rt=read(path.join(root,'runtime.mjs'));
assert(rt.includes('paintReferenceHome(ctx,reference,badge,l,state,paintEventRewardBadge)'));
assert(rt.includes("if(view!=='home')paintHomeReturn(ctx,l,state,paintHudV4Button)"));
assert(rt.includes('homeC03Layout(hudLayoutV4(layout(w,h,safe,world)),!!reference)'));
assert(rt.includes('captureHomePiece(bg,mapping,id,state.chapter,'));
const src=path.resolve(root,'../../../src/ui');
if(fs.existsSync(path.join(src,'AdventureCraftedHome.ts'))){
 const host=read(path.join(src,'AdventureCraftedHome.ts')),activity=read(path.join(src,'AdventureCraftedActivityView.ts')),golden=read(path.join(src,'GoldenHomeActivity.ts'));
 assert(host.includes("case 'backHome':")&&host.includes('this.openEventDestination(target)')&&/this\.runtime\.isMainActive\?\.\(\)\s*===\s*false\s*\?\s*'static'\s*:\s*'none'/.test(host));
 assert(/craftedActivityRows\(\s*wallet,\s*Date\.now\(\),\s*'tasks',\s*'chests',?\s*\)/.test(host));
 assert(activity.includes("this.section === 'events' && this.navigateHome")&&activity.includes("['puzzle', 'Пазлы']")&&activity.includes("['island', 'Остров']"));
 assert(/void\s+view\s*\.dismiss\(\)\s*\.then\(/.test(golden)&&golden.includes('navigate(target)'));
}
console.log('[Home C03] PASS '+count+' device/world geometries, six real level values, integrity, exclusive hit regions, existing puzzle and event routes.');

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'..');
const old=JSON.parse(fs.readFileSync(path.join(here,'phoenix-v80-manifest.json'),'utf8'));
const assets='adventure-crafted/bonuses';
const historical=JSON.parse(fs.readFileSync(path.join(root,'public',assets,'models-preview-1.json'),'utf8'));
const scarab=JSON.parse(fs.readFileSync(path.join(root,'public',assets,'scarab-v7.json'),'utf8'));
assert.equal(scarab.release,'scarab-v12');
for(const model of ['phoenix-aqua','phoenix-coral']){
 const current=scarab.legacyModelEntries[model];
 assert.equal(current.file,'scarab-v12-orbit-'+model.slice(8)+'.webp');
 assert.equal(current.frameSize,112);assert.equal(current.frames,96);
}
const preferred={models:{...historical.models,...scarab.legacyModelEntries}};
const hash=b=>createHash('sha256').update(b).digest('hex');
function checkAtlas(dir,record,frameSize=112){
 const b=fs.readFileSync(path.join(root,dir,assets,record.file));
 assert.equal(b.length,record.bytes);assert.equal(hash(b),record.sha256);
 assert.ok(b.length<650000);assert.equal(b.toString('ascii',0,4),'RIFF');
 assert.equal(b.toString('ascii',8,12),'WEBP');assert.equal(b.toString('ascii',12,16),'VP8X');
 assert.ok(b[20]&0x10,'alpha flag');
 assert.equal(1+b.readUIntLE(24,3),(frameSize+4)*12);assert.equal(1+b.readUIntLE(27,3),(frameSize+4)*8);
 assert.equal(record.frames,96);
}
for(const r of Object.values(old)){checkAtlas('public',r);if(process.argv.includes('--dist'))checkAtlas('dist',r);}
const models={'special-row':'spear-horizontal','special-column':'spear-vertical','special-snitch-green':'phoenix-coral','special-snitch-gold':'phoenix-aqua','special-colour':'sphere','special-tnt':'tnt'};
for(const model of Object.values(models)){
 const oldRecord=historical.models[model],r=preferred.models[model];assert.ok(oldRecord&&r,model+' current and historical manifests');
 for(const record of new Set([oldRecord,r])){checkAtlas('public',record);if(process.argv.includes('--dist'))checkAtlas('dist',record);}
}
const src=fs.readFileSync(path.join(root,'src/ui/BonusArt214.ts'),'utf8');
const start=src.indexOf('async function loadRigidModels()'),end=src.indexOf('\nlet energyRegistered',start);
assert.ok(start>=0&&end>start);
const body=src.slice(start,end);
assert.ok(src.includes("'special-snitch-green': 'phoenix-coral'")&&src.includes("'special-snitch-gold': 'phoenix-aqua'"));
const cases=[
 {failure:null,depth:0},
 {failure:'phoenix-aqua',depth:1},
 {failure:'phoenix-aqua',depth:2},
 {failure:'spear-horizontal',depth:1},
 {failure:'sphere',depth:1},
];
for(const {failure,depth} of cases){
 const requests=[],cache=new Map(),ready=new Set(),modelPreviewReady=new Set();
 const Assets={load:async args=>{
  requests.push(args);
  const file=new URL(args.src).pathname.split('/').pop();
  if(failure&&file===preferred.models[failure].file)throw Error('mock current atlas unavailable');
  if(failure&&depth===2&&file==='rigid-'+failure+'-v80.webp')throw Error('mock V80 unavailable');
 }};
 const Cache={set:(key,value)=>cache.set(key,value)};
 class Texture{constructor(o){Object.assign(this,o)}static from(alias){return {source:alias}}}
 class Rectangle{constructor(x,y,width,height){Object.assign(this,{x,y,width,height})}}
 const run=new Function('Assets','Cache','Texture','Rectangle','rigidModels','rigidReady','rigidKey','BOMB_ORBIT_STEPS','document','modelPreviewReady',body+';return loadRigidModels()');
 await run(Assets,Cache,Texture,Rectangle,models,ready,(n,i)=>n+':'+i,96,{baseURI:'https://test.invalid/'},modelPreviewReady);
 assert.equal(ready.size,6);assert.equal(modelPreviewReady.size,failure?5:6);
 for(const [name,model] of Object.entries(models)){
  const key='ac-rigid-orbit-2501b-'+model,primary=preferred.models[model].file;
  assert.equal(requests.filter(r=>r.src.endsWith(primary)&&r.alias===key).length,1,name+' preferred source');
  const failed=model===failure,phoenix=model.startsWith('phoenix-');
  const legacy=phoenix?'rigid-'+model+'-v80.webp':'rigid-'+model+'-2501b.webp';
  const original='rigid-'+model+'-2501b.webp';
  assert.equal(requests.filter(r=>r.src.endsWith(legacy)&&r.alias===key+'-legacy').length,failed?1:0,name+' isolated fallback');
  if(phoenix)assert.equal(requests.filter(r=>r.src.endsWith(original)&&r.alias===key+'-original').length,failed&&depth===2?1:0,name+' original fallback');
  assert.equal(modelPreviewReady.has(model),!failed);
  const expected=key+(failed?(depth===2?'-original':'-legacy'):'');
  for(let i=0;i<96;i++){const f=cache.get(name+':'+i);assert.ok(f,name+' frame '+i);assert.deepEqual([f.frame.x,f.frame.y,f.frame.width,f.frame.height],[i%12*116+2,Math.floor(i/12)*116+2,112,112]);assert.equal(f.source,expected);}
 }
}
console.log('Scarab V12 + legacy Phoenix V80 + Models Preview PASS: all current/fallback atlas bytes, 2,880 frame rectangles, color registration, isolated V80/original and non-Phoenix fallbacks'+(process.argv.includes('--dist')?', published bytes':'')+'.');

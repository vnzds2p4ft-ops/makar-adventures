const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createHash}=require('node:crypto'),ts=require('typescript');
const root=path.resolve(__dirname,'..');
const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'models-preview-1-manifest.json'),'utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
let n=0;
function check(v,label){assert.ok(v,label);n++}
const dirs=process.argv.includes('--dist')?['public','dist']:['public'];
const files=Object.values(manifest.models);
check(files.length===7,'seven physical atlases');
for(const model of ['spear-horizontal','spear-vertical']){
 const m=manifest.models[model];
 check(m.rotation==='longitudinal'&&m.file==='rigid-'+model+'-preview-2.webp','axial spear asset: '+model);
}
for(const dir of dirs){
 const prefix=path.join(root,dir,'adventure-crafted/bonuses');
 for(const m of files){
  const b=fs.readFileSync(path.join(prefix,m.file));
  check(sha(b)===m.sha256&&b.length===m.bytes,'verified '+dir+'/'+m.file);
  check(b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'&&b.toString('ascii',12,16)==='VP8X'&&(b[20]&0x10),'transparent WebP');
  check(1+b.readUIntLE(24,3)===m.width&&1+b.readUIntLE(27,3)===m.height,'exact atlas dimensions');
  check(m.frames===96&&m.bounds.length===96&&m.bounds.every(([x,y,x2,y2])=>x>=1&&y>=1&&x2<m.frameSize&&y2<m.frameSize),'all 96 sealed frames fit');
  if(m.rotation==='longitudinal'){
   const vertical=m.file.includes('spear-vertical');
   const span=m.bounds.map(([x,y,x2,y2])=>vertical?y2-y:x2-x);
   const cross=m.bounds.map(([x,y,x2,y2])=>vertical?x2-x:y2-y);
   check(Math.min(...span)>=100&&Math.max(...span)-Math.min(...span)<=2,'spear retains its long axis in all views: '+m.file);
   check(Math.max(...cross)-Math.min(...cross)>=3,'visible axial 3D rotation: '+m.file);
  }
 }
 const sphere=JSON.parse(fs.readFileSync(path.join(prefix,'sphere-geometry-model-preview.json'),'utf8'));
 check(sphere.canvas===256&&sphere.ringWidth>sphere.coreWidth&&sphere.maxScale===sphere.ringWidth/sphere.coreWidth,'sphere registered proportions');
 check(sphere.idleCompositeMeanAbsoluteDifference.every(v=>v<2),'separated ring and round core reproduce idle');
 for(const [f,h] of Object.entries(sphere.assets))check(sha(fs.readFileSync(path.join(prefix,f)))===h,'sphere layer '+f);
}
const src=fs.readFileSync(path.join(root,'src/ui/BonusArt214.ts'),'utf8');
const js=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const models={'special-blast':'bomb','special-row':'spear-horizontal','special-column':'spear-vertical','special-snitch-green':'phoenix-coral','special-snitch-gold':'phoenix-aqua','special-colour':'sphere','special-tnt':'tnt'};
async function simulate(fail){
 const requests=[],cache=new Map();
 const Assets={load:async args=>{requests.push(args);if(fail(args))throw Error('mock failure');cache.set(args.alias,{source:args.alias});}};
 class Texture{constructor(v){Object.assign(this,v)}static from(k){return cache.get(k)??{source:k}}}
 class Rectangle{constructor(x,y,width,height){Object.assign(this,{x,y,width,height})}}
 const mock={
  'pixi.js':{Assets,Cache:{set:(k,v)=>cache.set(k,v),has:k=>cache.has(k)},Texture,Rectangle},
  './BonusEnergyVfx':{energyKey:()=>'',energyNames:[]},
  './BombFormationMotion':{BOMB_ORBIT_STEPS:96,bombOrbitIndex:t=>((Math.round(t*96)%96)+96)%96},
  './RigidChipArt':{loadRigidChips:async()=>{}},
  './PhoenixHunterArt':{loadPhoenixHunter:async()=>{}},
 };
 // Newer unrelated patches may import a view registration module. Only its
 // optional load call is used by this mocked art test, not gameplay.
 const req=id=>{if(mock[id])return mock[id];if(id.startsWith('./'))return new Proxy({}, {get:()=>async()=>{}});throw Error('Unexpected import '+id)};
 const mod={exports:{}};
 new Function('require','module','exports','document','atob',js)(req,mod,mod.exports,{baseURI:'https://test.invalid/'},s=>Buffer.from(s,'base64').toString('binary'));
 await mod.exports.loadApprovedBonuses();
 return {requests,cache,A:mod.exports};
}
(async()=>{
 const {requests,cache,A}=await simulate(()=>false);
 for(const [id,model] of Object.entries(models)){
  const m=manifest.models[model],alias=model==='bomb'?'ac-bomb-orbit-2501':'ac-rigid-orbit-2501b-'+model;
  check(requests.some(r=>r.src.endsWith(m.file)&&r.alias===alias),'new url '+id);
  for(let i=0;i<96;i++){
   const k=A.rigidOrbitAlias(id,i/96),v=cache.get(k);
   check(v&&v.source===alias&&v.frame.x===i%12*m.stride+2&&v.frame.y===Math.floor(i/12)*m.stride+2&&v.frame.width===m.frameSize&&v.frame.height===m.frameSize,'actual registered frame '+id+' '+i);
  }
  check(A.approvedBonusAlias(id)===A.rigidOrbitAlias(id,4),'same settled front '+id);
 }
 check(!requests.some(r=>r.alias==='ac-birth-cycle-a'),'no redundant legacy morph load');
 for(const part of ['core','ring','ring-back','upper','lower'])check(requests.some(r=>r.src.endsWith('sphere-preview-1-'+part+'.png')),'active sphere layer '+part);
 for(const id of ['special-blast','special-tnt']){
  const a=A.previewModelWick(id,0),b=A.previewModelWick(id,.5);
  check(a.x>0.15&&b.x<-.15&&a.y<-.25&&Math.abs(a.x+b.x)<1e-8,'real projected cap position '+id);
  check(JSON.stringify(a)===JSON.stringify(A.previewModelWick(id,4)),'exact fuse return');
 }
 const partial=await simulate(r=>r.src.endsWith('rigid-tnt-preview-1.webp')||r.src.endsWith('rigid-phoenix-aqua-preview-1.webp')||r.src.endsWith('bomb-preview-1.webp'));
 check(partial.requests.some(r=>r.src.endsWith('rigid-tnt-2501b.webp'))&&partial.A.rigidOrbitAlias('special-tnt',0)&&!partial.A.previewModelWick('special-tnt',0),'TNT isolated fallback');
 check(partial.requests.some(r=>r.src.endsWith('rigid-phoenix-aqua-v80.webp'))&&partial.A.rigidOrbitAlias('special-snitch-gold',0),'Phoenix V80 fallback');
 check(partial.requests.some(r=>r.src.endsWith('bomb-orbit-2501.webp'))&&partial.A.rigidOrbitAlias('special-blast',0)&&!partial.A.previewModelWick('special-blast',0),'bomb fallback');
 check(partial.A.rigidOrbitAlias('special-snitch-green',0),'other model unaffected');
 console.log('MODELS-PREVIEW-1 PASS: '+n+' checks, all 672 registered model views and isolated fallback'+(process.argv.includes('--dist')?', exact published assets':'')+'.');
})().catch(e=>{console.error(e);process.exitCode=1});

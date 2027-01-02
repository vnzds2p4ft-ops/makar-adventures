const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto'),ts=require('typescript');
const root=path.resolve(__dirname,'..'),base='adventure-crafted/bonuses/';
const m=JSON.parse(fs.readFileSync(path.join(root,'public',base,'atlas8.json'),'utf8'));
let checks=0;const check=(v,label)=>{assert.ok(v,label);checks++};
check(m.release==='bonus-atlas-v8','release identity');
check(Object.keys(m.orbit).length===7&&Object.keys(m.flight).length===2&&Object.keys(m.sphereLayers).length===5,'complete art');
for(const dir of (process.argv.includes('--dist')?['public','dist']:['public'])){
 for(const rec of [...Object.values(m.orbit),...Object.values(m.flight),...Object.values(m.sphereLayers)]){
  const b=fs.readFileSync(path.join(root,dir,base,rec.file));
  check(b.length===rec.bytes&&createHash('sha256').update(b).digest('hex')===rec.sha256,'exact '+dir+'/'+rec.file);
  if(rec.file.endsWith('.webp')){
   check(b.toString('ascii',8,16)==='WEBPVP8X'&&(b[20]&0x10),'transparent WebP');
   check(b.readUIntLE(24,3)+1===rec.width&&b.readUIntLE(27,3)+1===rec.height,'exact geometry');
   check(rec.bounds.length===rec.frames&&rec.bounds.every(([x,y,x2,y2])=>x>=1&&y>=1&&x2<rec.frameWidth&&y2<rec.frameHeight),'zero clipped poses');
  }
 }
}
for(const rec of Object.values(m.orbit)){
 check(rec.frames===96&&rec.nativeFrames===48&&rec.nativeAngles.length===48,'48 native angles / existing 96-slot clock');
 check(rec.nativeAngles.every((a,i)=>a===i*7.5),'uniform native sampling');
}
for(const rec of Object.values(m.flight))check(rec.frames===125&&rec.nativeFrames===125,'125 native flight poses');
const modelMap={'special-blast':'bomb','special-row':'spear-horizontal','special-column':'spear-vertical','special-snitch-green':'scarab-coral','special-snitch-gold':'scarab-aqua','special-colour':'sphere','special-tnt':'tnt'};
const readTS=f=>ts.transpileModule(fs.readFileSync(path.join(root,'src/ui',f),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const records=new Map([...Object.values(m.orbit),...Object.values(m.flight),...Object.values(m.sphereLayers)].map(x=>[x.file,x]));
async function simulate(fail=()=>false){
 const cache=new Map(),requests=[];
 class Texture{constructor(x){Object.assign(this,x)}static from(k){return cache.get(k)??{source:k}}}
 class Rectangle{constructor(x,y,width,height){Object.assign(this,{x,y,width,height})}}
 const Assets={load:async a=>{requests.push(a);const file=a.src.split('/').pop();if(fail(file))throw Error('fixture asset unavailable');const r=records.get(file);cache.set(a.alias,{source:r?{width:r.width,height:r.height,file}:{width:1776,height:1276,file}});},unload:async a=>cache.delete(a)};
 const pixi={Texture,Rectangle,Assets,Cache:{set:(k,v)=>cache.set(k,v),has:k=>cache.has(k)}};
 const mock={
 'pixi.js':pixi,'./BonusEnergyVfx':{energyKey:()=>'',energyNames:[]},
 './BombFormationMotion':{BOMB_ORBIT_STEPS:96,bombOrbitIndex:t=>((Math.round(t*96)%96)+96)%96},
 './RigidChipArt':{loadRigidChips:async()=>{}},'./PhoenixHunterArt':{loadPhoenixHunter:async()=>{}}
 };
 const load=(f,req)=>{const mod={exports:{}};new Function('require','module','exports','document','atob',readTS(f))(req,mod,mod.exports,{baseURI:'https://fixture.invalid/'},s=>Buffer.from(s,'base64').toString('binary'));return mod.exports};
 const flight=load('ScarabV7Art.ts',r=>mock[r]);
 mock['./ScarabV7Art']=flight;
 const art=load('BonusArt214.ts',r=>mock[r]??new Proxy({},{get:()=>async()=>{}}));
 await art.loadApprovedBonuses();
 return {flight,art,cache,requests};
}
(async()=>{
 const {art,flight,cache,requests}=await simulate();
 for(const [id,model] of Object.entries(modelMap)){
  const r=m.orbit[model];
  check(requests.some(x=>x.src.endsWith(r.file)),'preferred actual '+id);
  for(let i=0;i<96;i++){
   const texture=cache.get(art.rigidOrbitAlias(id,i/96));
   check(texture?.source?.file===r.file&&texture.frame.x===i%12*(r.frameWidth+4)+2&&texture.frame.y===Math.floor(i/12)*(r.frameHeight+4)+2&&texture.frame.width===r.frameWidth&&texture.frame.height===r.frameHeight,'registered '+id+' slot '+i);
  }
  check(art.approvedBonusAlias(id)===art.rigidOrbitAlias(id,4),'same settled front '+id);
 }
 for(const part of Object.keys(m.sphereLayers))
  check(requests.some(x=>x.src.endsWith(m.sphereLayers[part].file)),'new sphere part '+part);
 for(const [id,color] of [['special-snitch-green','coral'],['special-snitch-gold','aqua']]){
  const frames=flight.getScarabV7(id);check(frames.length===125,'flight length '+id);
  frames.forEach((t,i)=>check(t.source.file===m.flight[color].file&&t.frame.x===i%12*148+2&&t.frame.y===Math.floor(i/12)*116+2,'flight pose '+id+' '+i));
 }
 for(const id of ['special-blast','special-tnt']){
  const a=art.previewModelWick(id,0),b=art.previewModelWick(id,.5);check(a.x>.15&&b.x<-.15&&a.y<-.25,'V8 cap projection '+id);
  check(JSON.stringify(a)===JSON.stringify(art.previewModelWick(id,4)),'exact return');
 }
 const fallback=await simulate(f=>f==='atlas8-orbit-bomb.webp'||f==='atlas8-orbit-scarab-aqua.webp'||f==='atlas8-flight-aqua.webp'||f==='atlas8-orbit-sphere.webp');
 check(fallback.cache.get(fallback.art.rigidOrbitAlias('special-blast',0)).source.file==='bomb-preview-1.webp','bomb isolated fallback');
 check(fallback.cache.get(fallback.art.rigidOrbitAlias('special-snitch-gold',0)).source.file==='scarab-v12-orbit-aqua.webp','scarab idle isolated fallback');
 check(fallback.flight.getScarabV7('special-snitch-gold')[0].source.file==='scarab-v12-flight-aqua.webp','scarab flight fallback');
 check(fallback.cache.get(fallback.art.rigidOrbitAlias('special-row',0)).source.file==='atlas8-orbit-spear-horizontal.webp','other orbit unaffected');
 check(fallback.requests.some(x=>x.src.endsWith('sphere-preview-1-upper.png')),'matching legacy sphere parts');
 if(process.argv.includes('--dist')){
  const js=fs.readdirSync(path.join(root,'dist/assets')).filter(f=>f.endsWith('.js')).map(f=>fs.readFileSync(path.join(root,'dist/assets',f),'utf8')).join('');
  for(const marker of ['atlas8-orbit-','atlas8-flight-','atlas8-sphere-'])check(js.includes(marker),'live bundle '+marker);
 }
 console.log('[Bonus Atlas V8 PASS] '+checks+' checks: seven orbits, actual flight, sphere pieces, fuse, older independent fallbacks'+(process.argv.includes('--dist')?', output hashes':'')+'.');
})().catch(e=>{console.error(e);process.exitCode=1});

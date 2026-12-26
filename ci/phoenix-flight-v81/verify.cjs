const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),ts=require('typescript');
const root=path.resolve(__dirname,'..'),relative='adventure-crafted/bonuses',prefix=path.join(root,'public',relative);
const m=JSON.parse(fs.readFileSync(path.join(prefix,'phoenix-flight-v81-1.json'),'utf8'));
let count=0;const check=(v,label)=>{assert.ok(v,label);count++};
for(const colour of ['coral','aqua']){
 const a=m.models[colour],file=path.join(prefix,a.file),b=fs.readFileSync(file);
 check(b.length===a.bytes&&crypto.createHash('sha256').update(b).digest('hex')===a.sha256&&b.length<650000,'real '+colour+' render');
 check(b.toString('ascii',8,12)==='WEBP'&&b.toString('ascii',12,16)==='VP8X'&&(b[20]&0x10),'transparency');
 check(1+b.readUIntLE(24,3)===1800&&1+b.readUIntLE(27,3)===1440,'exact atlas size');
 check(a.bounds.length===80&&a.bounds.every(([x,y,x2,y2])=>Math.min(x,y,176-x2,176-y2)>=2),'all 80 views unclipped');
 check(a.bounds[19][2]-a.bounds[19][0]>1.35*(a.bounds[0][2]-a.bounds[0][0]),'actual spread expands');
 if(process.argv.includes('--dist'))check(fs.readFileSync(path.join(root,'dist',relative,a.file)).equals(b),'exact deployed output');
}
const src=fs.readFileSync(path.join(root,'src/ui/PhoenixHunterArt.ts'),'utf8');
const js=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
async function simulate(failure){
 const requests=[],cache=new Map();
 const Assets={load:async a=>{requests.push(a);if(failure(a))throw Error('mock missing');cache.set(a.alias,{source:a.alias})}};
 class Texture{constructor(o){Object.assign(this,o)}static from(k){return cache.get(k)??{key:k}}}
 class Rectangle{constructor(x,y,width,height){Object.assign(this,{x,y,width,height})}}
 const point=()=>({x:0,y:0,set(x,y=x){this.x=x;this.y=y}});
 class Container{constructor(){this.children=[];this.scale=point();this.visible=true;this.alpha=1;}addChild(...a){this.children.push(...a)}}
 class Sprite extends Container{constructor(texture){super();this.texture=texture;this.anchor=point();}}
 const module={exports:{}};
 new Function('require','module','exports','document',js)(id=>{assert.equal(id,'pixi.js');return {Assets,Texture,Rectangle,Container,Sprite,Cache:{has:k=>cache.has(k),set:(k,v)=>cache.set(k,v)}}},module,module.exports,{baseURI:'https://test.invalid/'});
 await module.exports.loadPhoenixHunter();await module.exports.loadPhoenixHunter();
 return {A:module.exports,requests,cache};
}
(async()=>{
 const {A,requests,cache}=await simulate(()=>false);
 check(requests.length===2,'both actual atlases loaded only once');
 for(const colour of ['coral','aqua']){
  check(requests.some(r=>r.src.endsWith(m.models[colour].file)),'V81 URL for '+colour);
  const name=colour==='aqua'?'special-snitch-gold':'special-snitch-green';
  const rig=A.createHunterRig(name,'folded',60,'cargo'),[bird,folded,cargo]=rig.root.children;
  rig.flap(0,0,0,0,0,0,1,1,0);
  check(!bird.visible&&folded.visible,'exact folded board jewel');
  for(let i=0;i<80;i++){
   const key='ac-phoenix-hunter-2503:'+colour+':'+i;
   const texture=cache.get(key);
   check(texture.frame.x===i%10*180+2&&texture.frame.y===Math.floor(i/10)*180+2&&texture.frame.width===176&&texture.frame.height===176,'view '+colour+' '+i);
   rig.flap(0,i<20?i/19:1,i>=44?1:0,0,0,0,i%2?1:-1,1,i);
   check(bird.texture===texture&&bird.width===bird.height,'whole articulated frame '+colour+' '+i);
   if(i>=4)check(!folded.visible&&bird.alpha===1,'single model after unfold '+i);
  }
  check(cargo.width===cargo.height,'carried bonus unchanged');
 }
 const fallback=await simulate(r=>r.src.includes('aqua-v81-1'));
 check(fallback.requests.some(r=>r.src.endsWith('phoenix-hunter-aqua-2503.webp'))&&!!fallback.A.createHunterRig('special-snitch-gold','folded',60),'previous hunter fallback works');
 check(fallback.requests.some(r=>r.src.endsWith('phoenix-hunter-coral-v81-1.webp')),'other variant independent');
 const miss=await simulate(r=>r.src.includes('hunter-aqua-'));
 check(!miss.A.createHunterRig('special-snitch-gold','folded',60)&&!!miss.A.createHunterRig('special-snitch-green','folded',60),'both missing paths degrade only one variant');
 if(process.argv.includes('--dist')){
  const js=fs.readdirSync(path.join(root,'dist/assets')).filter(f=>f.endsWith('.js')).map(f=>fs.readFileSync(path.join(root,'dist/assets',f),'utf8')).join('\n');
  check(js.includes('-v81-1.webp')&&js.includes('ac-phoenix-hunter-2503'),'production V81 hunter registered');
 }
 console.log('V81-FLIGHT PASS: '+count+' assertions, 160 real 3D poses, colour isolation and safe fallback.');
})().catch(e=>{console.error(e);process.exitCode=1});

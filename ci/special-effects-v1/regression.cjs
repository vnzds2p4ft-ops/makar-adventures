// Original animated effects: asset integrity, actual runtime clocks, fallback, pool and reduced mode.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),crypto=require('node:crypto');
const ts=require(process.env.TYPESCRIPT_PATH||'typescript');
Module._extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++;};
const prefix=path.join(process.cwd(),process.argv.includes('--dist')?'dist':'public','adventure-crafted','bonuses');
const manifest=JSON.parse(fs.readFileSync(path.join(prefix,'effects-v1-atlas.json')));
const bytes=fs.readFileSync(path.join(prefix,manifest.file));
check(crypto.createHash('sha256').update(bytes).digest('hex')===manifest.sha256,'atlas exact hash');
check(bytes.length===manifest.bytes&&bytes.toString('ascii',8,16)==='WEBPVP8X'&&(bytes[20]&0x10),'alpha WebP');
check(bytes.readUIntLE(24,3)+1===1184&&bytes.readUIntLE(27,3)+1===1036,'texture geometry');
check(manifest.bounds.length===52,'52 frames');
for(const box of manifest.bounds)check(box.every(Number.isFinite)&&box[0]>0&&box[1]>0&&box[2]<144&&box[3]<144&&box[2]>box[0]&&box[3]>box[1],'no empty or clipped frame');
const {specialFamilies,specialFrameIndex,specialBurstPose,scarabTrailSample}=require('../src/ui/SpecialEffectsV1Motion.ts');
for(const [kind,f] of Object.entries(specialFamilies)){
 check(f.frames===manifest.families[kind].frames&&f.first===manifest.families[kind].first,'manifest-family agreement');
 for(let i=-200;i<=200;i++){
  const j=specialFrameIndex(kind,i/100);
  check(j>=f.first&&j<f.first+f.frames,'no neighboring frame read');
 }
 check(specialFrameIndex(kind,0)===f.first,'first frame');
 check(specialFrameIndex(kind,1)===(f.loop?f.first:f.first+f.frames-1),'loop or hold');
}
for(const style of ['impact','formation','merge','launch','land','conversion','spear']){
 for(let k=0;k<=100;k++){
  const p=specialBurstPose(style,k/100,.85,false),r=specialBurstPose(style,k/100,.85,true);
  check(Object.values(p).every(Number.isFinite)&&Object.values(r).every(Number.isFinite),'finite poses');
  check(p.glowAlpha>=0&&p.glowAlpha<=1&&p.ringAlpha>=0&&p.ringAlpha<=1&&p.airAlpha>=0&&p.airAlpha<=1,'bounded alpha');
  check(p.glowSize>0&&p.ringSize>0&&p.airSize>0&&p.ringSize<=2.6,'bounded geometry');
  check(r.ringAlpha<=p.ringAlpha&&r.glowAlpha===p.glowAlpha,'reduced mode preserves essential flash');
  if(style==='conversion')check(p.ringAlpha===0&&p.airAlpha===0,'no false selection ring');
 }
 check(specialBurstPose(style,1,1,false).glowAlpha===0,'end flash clear');
}
check(specialBurstPose('formation',0,1,false).ringSize>specialBurstPose('formation',.9,1,false).ringSize,'formation converges');
check(specialBurstPose('impact',0,1,false).ringSize<specialBurstPose('impact',.9,1,false).ringSize,'impact expands');
for(let k=0;k<=300;k++)for(let i=0;i<4;i++){
 const at=k/100, sample=scarabTrailSample(at,1.7,2.4,i);
 check(sample.time<at&&sample.size>0,'trail behind physical flight');
 check((sample.alpha===0)===(sample.time<1.7||at>=2.4),'no fake trail before attack or after contact');
}
const point=()=>({x:0,y:0,set(x,y=x){this.x=x;this.y=y}});
let nodeCount=0;
class Container{
 constructor(){this.position=point();this.scale=point();this.children=[];this.alpha=1;nodeCount++;}
 addChild(...cs){for(const c of cs){c.parent=this;this.children.push(c)}}
 removeChild(c){this.children=this.children.filter(x=>x!==c);c.parent=undefined}
 destroy(o){this.parent?.removeChild(this);if(o?.children)for(const c of [...this.children])c.destroy(o);this.destroyed=true;}
}
class Sprite extends Container{constructor(t){super();this.texture=t;this.anchor=point()}}
class Graphics extends Container{}
for(const k of ['clear','moveTo','lineTo','stroke','circle','fill'])Graphics.prototype[k]=function(){return this};
class Texture{constructor(args){Object.assign(this,args)} static from(k){return k==='makar-special-effects-v1'?{source:{width:1184,height:1036}}:k}}
class Rectangle{constructor(x,y,width,height){Object.assign(this,{x,y,width,height})}}
let reduced=false, loads=0, fail=true;
const Assets={load:async()=>{loads++;if(fail)throw Error('intentional unavailable art')}};
global.document={baseURI:'https://example.invalid/game/'};
const load=Module._load;Module._load=function(r,p,m){
 if(r==='pixi.js')return {Container,Sprite,Graphics,Cache:{has:()=>true},Texture,Rectangle,Assets};
 if(r==='./PremiumEffects')return {reducedEffects:()=>reduced};
 return load.call(this,r,p,m);
};
(async()=>{
 const filename=require.resolve('../src/ui/BonusEnergyVfx.ts');
 let mod=require(filename);
 check(await mod.loadSpecialEffectsV1Art()===false,'missing asset optional');
 const layer0=new Container(),legacy=new mod.BonusEnergyVfx(layer0);
 legacy.burst({x:0,y:0},50,0xffa779,1);
 check(!legacy.hasArt&&legacy.items[0].glow.texture==='ac-vfx:glow','real legacy fallback intact');
 legacy.destroy();
 delete require.cache[filename];fail=false;mod=require(filename);
 const [r1,r2]=await Promise.all([mod.loadSpecialEffectsV1Art(),mod.loadSpecialEffectsV1Art()]);
 check(r1&&r2&&loads===2,'single-flight loader');
 const frames=new Set();
 for(const [kind,f] of Object.entries(specialFamilies))for(let i=0;i<f.frames;i++){
  const t=mod.energyFrame(kind,(i+.1)/f.frames);
  check(t.frame.x===((f.first+i)%8)*148+2&&t.frame.y===Math.floor((f.first+i)/8)*148+2&&t.frame.width===144&&t.frame.height===144,'exact atlas registration');
  frames.add(t);
 }
 check(frames.size===52,'each frame allocated once');
 const layer=new Container(),v=new mod.BonusEnergyVfx(layer);
 for(let i=0;i<28;i++)v.burst({x:i,y:i},50,0x45bdb6,2,.8,90,220,'conversion');
 check(v.hasArt&&v.items.length===22&&layer.children.length===22,'burst budget');
 v.tick(89,2);check(v.items.every(b=>!b.root.visible),'no contact visual before travel');
 v.tick(1,2);check(v.items.every(b=>b.root.visible&&frames.has(b.glow.texture)&&b.ring.alpha===0),'actual V1 contact with no fake rings');
 const warm=nodeCount;v.tick(240,2);check(layer.children.length===0,'completed contact cleanup');
 for(let i=0;i<22;i++)v.burst({x:i,y:0},50,0xffa779,2,1,0,185,'formation',0x45bdb6);
 check(nodeCount===warm&&v.items.every(b=>b.ring.tint===0x45bdb6&&b.glow.tint===0xffa779),'pool reuse and accent reset');
 v.tick(10,3);check(layer.children.length===0,'epoch cleanup');
 reduced=true;v.burst({x:0,y:0},50,0xffffff,3,1,0,190,'merge');
 check(v.items[0].glow.texture==='ac-vfx:glow'&&v.items[0].sparks.alpha===0&&v.items[0].vapour.alpha===0,'reduced effect retains only core');
 v.destroy();check(layer.children.length===0&&v.idle.length===0,'complete destruction');
 console.log('[Special Effects V1 PASS] '+checks+' checks: atlas, fallback, primary load, contact clocks, formation, reduced effects and pooling.');
})().catch(e=>{console.error(e);process.exitCode=1;});

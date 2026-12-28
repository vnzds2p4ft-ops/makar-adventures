import assert from 'node:assert/strict';
import ts from 'typescript';
import {createBannerMotion,BANNER_WIDTH,BANNER_HEIGHT,BANNER_PANORAMA_WIDTH,BANNER_PANORAMA_HEIGHT,BANNER_FRAME_MS,descendingFlow} from '../public/adventure-crafted/home-v3/banner-motion.mjs';
import {patchHomeBanner} from './banner-host-patch.mjs';
// Every visible optical sample travels down. The only negative displacement
// is a hidden wrap whose crossfade weight is effectively zero.
for(const period of [.61,.64,.68,.72,.82]){
 let prev=descendingFlow(0,period,.17,13);
 for(let i=1;i<=4000;i++){
  const f=descendingFlow(i*.001,period,.17,13);
  assert(Math.abs(f.firstAlpha+f.secondAlpha-1)<1e-10);
  if(f.first<prev.first)assert(f.firstAlpha<.0001&&prev.firstAlpha<.0001);
  else assert(f.first>prev.first);
  if(f.second<prev.second)assert(f.secondAlpha<.0001&&prev.secondAlpha<.0001);
  else assert(f.second>prev.second);
  prev=f;
 }
}
const calls=[],surfaces=[];
const graphics=new Proxy({}, {get(target,k){if(k==='createRadialGradient'||k==='createLinearGradient')return()=>({addColorStop(){}});return target[k]||((...v)=>{if(k==='drawImage')calls.push(v);});},set(target,k,v){target[k]=v;return true;}});
const make=(width,height)=>{const c={width,height,getContext:()=>graphics};surfaces.push(c);return c;};
let reduce=false,hidden=false;
const motion=createBannerMotion(make,{reduceMotion:()=>reduce,hidden:()=>hidden});
const img={width:640,height:228},box=[5,10,128,44];
assert.equal(motion.frame(0,false,img,'atlantis',box),undefined);
assert.equal(surfaces.length,0);
reduce=true;assert.equal(motion.frame(0,true,img,'atlantis',box),undefined);reduce=false;
hidden=true;assert.equal(motion.frame(0,true,img,'atlantis',box),undefined);hidden=false;
const f=motion.frame(0,true,img,'atlantis',box);
assert(f.changed);assert.equal(f.box,box);assert.equal(surfaces.length,5);
assert.equal(f.canvas,surfaces[0]);assert.equal(f.canvas.width,BANNER_PANORAMA_WIDTH);assert.equal(f.canvas.height,BANNER_PANORAMA_HEIGHT);assert.equal(f.canvas.width/f.canvas.height,3.6);assert(surfaces.slice(1).every(c=>c.width===BANNER_WIDTH&&c.height===BANNER_HEIGHT));
const n=calls.length;
assert(!motion.frame(BANNER_FRAME_MS/2,true,img,'atlantis',box).changed);assert.equal(calls.length,n);
assert(motion.frame(BANNER_FRAME_MS+1,true,img,'atlantis',box).changed);
for(const id of ['jungle','safari','egypt','dinosaurs','ice']){
 const f=motion.frame(200,true,img,id,box);assert(f.changed);assert.equal(f.canvas,surfaces[0]);
 assert(motion.frame(300,true,img,id,box).changed);
}
assert.equal(surfaces.length,5);assert.equal(motion.frame(400,true,img,'unknown',box),undefined);
assert.equal(motion.frame(3000,false,img,'ice',box),undefined);
assert(!motion.frame(30000,true,img,'ice',box).changed,'paused time must not advance animation');
motion.destroy();assert(surfaces.every(c=>c.width===1&&c.height===1));assert.equal(motion.frame(40000,true,img,'ice',box),undefined);
const host=`type Runtime={hitBoxes: () => Hit[]; animate:(now:number,active:boolean)=>boolean;};
class Home {
 private updateMotion(now:number,enabled:boolean) {
  const active=enabled;
  try { if(this.runtime.animate(now, active)) this.texture.source.update(); }
  catch { this.motionFailed = true; this.runtime.animate(now, false); }
 }
 resize(w: number,h: number,safe: Safe,dpr: number) {
  this.runtime.resize(w,h,safe,dpr);
 }
 private renderLatest() {
 }
 destroy() { this.runtime.destroy(); }
}`;
const patched=patchHomeBanner(host);
assert(patched.includes('this.animateWithBanner(now, active)'));
assert(patched.includes('this.runtime.animate(now, false)'));
assert(patched.includes('this.addChildAt(sprite, this.getChildIndex(this.hits))'));
assert(patched.includes('if (frame.changed) this.bannerMotionTexture?.source.update()'));
assert(patched.includes('this.releaseBannerMotion();\n        this.runtime.destroy();'));
assert(patched.includes("sprite.eventMode = 'none'"));
assert(patched.includes('sprite.anchor.set(0)'));
assert(patched.includes("this.runtime.hitBoxes().find((hit) => hit.name === 'banner')"));
assert(patched.includes('Math.abs(value - slot[index]) < .01'));
assert(patched.includes('if (this.bannerMotionSprite) this.bannerMotionSprite.visible = false;\n        this.runtime.resize'));
assert(patched.indexOf('sprite.visible = true;') > patched.indexOf('const [x, y, w, h] = slot;'));
// Execute the generated host methods (no GPU): old layout frames must be
// invisible immediately after resize, until the authoritative slot matches.
const source=ts.transpileModule(patched,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText;
class SpriteStub {
 constructor(texture){this.texture=texture;this.x=0;this.y=0;this.width=0;this.height=0;this.position={set:(x,y)=>{this.x=x;this.y=y;}};this.anchor={set:value=>{this.anchorValue=value;}};}
 destroy(){this.destroyed=true;}
}
const TextureStub={from:()=>({source:{update(){}},destroy(){}})};
const Host=new Function('Sprite','Texture','console',source+'\nreturn Home;')(SpriteStub,TextureStub,{warn(){}});
const sample=new Host();
sample.visible=true;sample.showDock=true;sample.texture={source:{update(){}}};sample.hits={};
sample.addChildAt=()=>{};sample.getChildIndex=()=>0;
let slot=[10,20,120,40],frameBox=slot,throwActive=false;
sample.runtime={
 hitBoxes:()=>[{name:'banner',box:slot}],
 bannerFrame:()=>({canvas:{},box:frameBox,changed:true}),
 animate:(_now,enabled)=>{if(throwActive&&enabled)throw Error('simulated failure');return true;},
 resize:()=>{slot=[20,30,150,50];},
 destroy(){}
};
sample.updateMotion(1,true);
const sprite=sample.bannerMotionSprite;
assert(sprite.visible);assert.equal(sprite.anchorValue,0);
assert.deepEqual([sprite.x,sprite.y,sprite.width,sprite.height],slot);
sample.resize(390,844,{},2);
assert(!sprite.visible,'resize must hide old geometry synchronously');
sample.updateMotion(2,true);
assert(!sprite.visible,'stale frame must remain hidden');
frameBox=slot;
sample.updateMotion(3,true);assert(sprite.visible);
assert.deepEqual([sprite.x,sprite.y,sprite.width,sprite.height],slot);
sample.updateMotion(4,false);assert(!sprite.visible);
sample.updateMotion(5,true);assert(sprite.visible);
sample.showDock=false;sample.renderLatest();assert(!sprite.visible);
sample.showDock=true;sample.updateMotion(6,true);assert(sprite.visible);
throwActive=true;sample.updateMotion(7,true);assert(!sprite.visible,'motion failure must reveal static banner');
sample.destroy();assert(sprite.destroyed);
console.log('Sapphire Banner Motion PASS — six checked scenes, monotonic down-flow with invisible reset, frame cap, 4 effect canvases plus 1 reusable panoramic crop, visibility suspension, resource release, independent non-interactive Pixi texture.');

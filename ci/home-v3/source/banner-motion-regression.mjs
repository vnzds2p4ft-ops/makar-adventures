import assert from 'node:assert/strict';
import {createBannerMotion,BANNER_WIDTH,BANNER_HEIGHT,BANNER_FRAME_MS,descendingFlow} from '../public/adventure-crafted/home-v3/banner-motion.mjs';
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
assert(f.changed);assert.equal(f.box,box);assert.equal(surfaces.length,4);
assert(surfaces.every(c=>c.width===BANNER_WIDTH&&c.height===BANNER_HEIGHT));
const n=calls.length;
assert(!motion.frame(BANNER_FRAME_MS/2,true,img,'atlantis',box).changed);assert.equal(calls.length,n);
assert(motion.frame(BANNER_FRAME_MS+1,true,img,'atlantis',box).changed);
for(const id of ['jungle','safari','egypt','dinosaurs','ice']){
 const f=motion.frame(200,true,img,id,box);assert(f.changed);assert.equal(f.canvas,surfaces[0]);
 assert(motion.frame(300,true,img,id,box).changed);
}
assert.equal(surfaces.length,4);assert.equal(motion.frame(400,true,img,'unknown',box),undefined);
assert.equal(motion.frame(3000,false,img,'ice',box),undefined);
assert(!motion.frame(30000,true,img,'ice',box).changed,'paused time must not advance animation');
motion.destroy();assert(surfaces.every(c=>c.width===1&&c.height===1));assert.equal(motion.frame(40000,true,img,'ice',box),undefined);
const host=`type Runtime={hitBoxes: () => Hit[]; animate:(now:number,active:boolean)=>boolean;};
class Home {
 private updateMotion(now:number,enabled:boolean) {
  const active=enabled;
  try { if(this.runtime.animate(now, active)) this.texture.source.update(); }
  catch { this.runtime.animate(now, false); }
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
console.log('Sapphire Banner Motion PASS — six checked scenes, monotonic down-flow with invisible reset, frame cap, 4 small reusable canvases, visibility suspension, resource release, independent non-interactive Pixi texture.');

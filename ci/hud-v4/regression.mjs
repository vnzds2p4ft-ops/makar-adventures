import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';
const root=path.resolve('public/adventure-crafted/home-v3'),{layout}=await import(pathToFileURL(path.join(root,'layout.mjs'))),{hudLayoutV4,HUD_ASSETS,avatarHeadLayer,avatarPlacement,bannerOpeningPath,BANNER_OPENING}=await import(pathToFileURL(path.join(root,'hud-v4.mjs')));
for(const [w,h,top,bottom] of [[390,844,47,34],[420,912,62,34],[405,912,62,34],[375,667,20,0],[768,1024,24,20]]){
 const l=hudLayoutV4(layout(w,h,{top,bottom},'atlantis'));
 assert(l.hud[1]>=top&&l.avatar[1]>=top);assert(l.hud[0]>=0&&l.hud[0]+l.hud[2]<=w);assert(l.gear[1]+l.gear[3]>l.shell[1]+l.shell[3]);assert(l.toggle[1]>l.gear[1]+l.gear[3]);assert(l.bannerCut===0);assert(!l.hits.some(h=>h.name==='gemWell'));assert(Math.abs(l.avatar[0]+l.avatar[2]/2-w/2)<l.u*.005);assert(l.lifeWell[0]>l.coinWell[0]+l.coinWell[2]);assert(l.bannerHit[0]+l.bannerHit[2]<l.gear[0]);assert(l.toggle[1]+l.toggle[3]<l.play[1]);
 assert(l.avatarHit[1]>=top&&l.avatarHit[1]<l.avatar[1],'head overhang is safe-area and profile-click aware');
 assert.equal(l.hits.find(h=>h.name==='avatar').box,l.avatarHit);
 assert(l.avatarHit[0]+l.avatarHit[2]<l.bannerHit[0],'profile and banner tap targets remain disjoint');
 assert(l.banner[0]<=l.avatar[0]+l.avatar[2]&&l.avatar[0]+l.avatar[2]-l.banner[0]<l.u*.008,'banner touches frame without uncovered strip');
}
assert.equal(BANNER_OPENING[0]+BANNER_OPENING[2],1216);
const calls=[],fakePath=new Proxy({}, {get:(_,name)=>(...args)=>calls.push([name,...args])});
bannerOpeningPath(fakePath,0,0,474,146);
assert.deepEqual(calls[1],['moveTo',0,0]);assert(calls.some(c=>c[0]==='lineTo'&&c[1]===0&&c[2]===146));
for(const t of [.025,.035,.047,.115,.18]){
 const [,,size]=avatarPlacement(t),[,dy]=avatarPlacement(t);
 assert(Math.abs(dy+size-223)<1e-7);assert(Math.abs(dy+t*size+16)<1e-7);
}
let allocations=0;const sample={width:384,height:384};const pixels=new Uint8ClampedArray(192*80*4);
for(let i=0;i<pixels.length;i+=4)pixels.set([68,181,196,255],i);
for(let x=90;x<101;x++)pixels.set([50,32,24,255],(6*192+x)*4);
const surface=()=>{allocations++;return {getContext:()=>({drawImage(){},getImageData:()=>({data:pixels}),putImageData(){}})}};
const head=avatarHeadLayer(sample,surface);assert(head&&head.top===6/192);assert.equal(pixels[3],0);assert.equal(pixels[(6*192+90)*4+3],255);assert.equal(avatarHeadLayer(sample,surface),head);assert.equal(allocations,1);
for(const asset of HUD_ASSETS)assert(fs.readFileSync(path.join(root,'assets',asset+'.png')).subarray(1,4).toString()==='PNG');
const runtime=fs.readFileSync(path.join(root,'runtime.mjs'),'utf8');assert(runtime.includes('paintHudV4(ctx,assets,l,state,profile,bannerSourceCrop)')&&runtime.includes('hudLayoutV4(layout(w,h,safe,world))'));
assert(runtime.includes('paintHudV4Button(c,b,b[2]*.29,l.u,active)')&&runtime.includes('paintHudV4Button(c,[x+.45,y+.45,w-.9,h-.9],u*.013,u,selected,true)'));
const motion=fs.readFileSync(path.join(root,'banner-motion.mjs'),'utf8');
assert(motion.includes('bannerOpeningPath(panoramaCtx,0,0,pw,ph)'));
const css=fs.readFileSync(path.join(root,'../hud-v4.css'),'utf8');
assert(css.includes('--ux32-blue-rail:')&&css.includes('#9768e8')&&css.includes('#be9cf9'));
assert(!/\b(?:animation|transition|left|width|height|top|bottom|inset|position):/.test(css),'material-only dock override');
for(const entry of ['index.html','public/campaign.html']){
 const html=fs.readFileSync(entry,'utf8');
 assert(html.indexOf('hud-v4.css?v=2')>html.indexOf('sapphire-home-v1.css?v=1'));
}
console.log('HUD V4.1 PASS: approved assets, 5 viewport layouts, safe head overhang, keyed foreground cache, gapless shared banner path, violet page and dock materials.');

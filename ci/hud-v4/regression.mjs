import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';
const root=path.resolve('public/adventure-crafted/home-v3'),{layout}=await import(pathToFileURL(path.join(root,'layout.mjs'))),{hudLayoutV4,HUD_ASSETS}=await import(pathToFileURL(path.join(root,'hud-v4.mjs')));
for(const [w,h,top,bottom] of [[390,844,47,34],[420,912,62,34],[375,667,20,0],[768,1024,24,20]]){
 const l=hudLayoutV4(layout(w,h,{top,bottom},'atlantis'));
 assert(l.hud[1]>=top&&l.avatar[1]>=top);assert(l.hud[0]>=0&&l.hud[0]+l.hud[2]<=w);assert(l.gear[1]+l.gear[3]>l.shell[1]+l.shell[3]);assert(l.toggle[1]>l.gear[1]+l.gear[3]);assert(l.bannerCut===0);assert(!l.hits.some(h=>h.name==='gemWell'));assert(Math.abs(l.avatar[0]+l.avatar[2]/2-w/2)<l.u*.005);assert(l.lifeWell[0]>l.coinWell[0]+l.coinWell[2]);assert(l.bannerHit[0]+l.bannerHit[2]<l.gear[0]);assert(l.toggle[1]+l.toggle[3]<l.play[1]);
}
for(const asset of HUD_ASSETS)assert(fs.readFileSync(path.join(root,'assets',asset+'.png')).subarray(1,4).toString()==='PNG');
const runtime=fs.readFileSync(path.join(root,'runtime.mjs'),'utf8');assert(runtime.includes('paintHudV4(ctx,assets,l,state,profile,bannerSourceCrop)')&&runtime.includes('hudLayoutV4(layout(w,h,safe,world))'));
console.log('HUD V4 PASS: approved assets, four viewport layouts, safe-area placement, live routes, independent controls.');

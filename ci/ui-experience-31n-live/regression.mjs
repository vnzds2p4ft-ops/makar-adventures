import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const root=path.resolve(process.argv[2]||'public');
const rel=f=>path.join(root,f);
const read=f=>fs.readFileSync(rel(f),'utf8');
const {layout,HUD_BODY,toggleParts,DOCK_BAR_RATIO,DOCK_LENS_RATIO,dockGrowth,WORLDS}=await import(pathToFileURL(rel('adventure-crafted/home-v3/layout.mjs')));
const {BANNER_WIDTH,BANNER_HEIGHT,BANNER_PANORAMA_WIDTH,BANNER_PANORAMA_HEIGHT,BANNER_FRAME_MS}=await import(pathToFileURL(rel('adventure-crafted/home-v3/banner-motion.mjs')));
const overlap=(a,b)=>a[0]+a[2]>b[0]+.01&&b[0]+b[2]>a[0]+.01&&a[1]+a[3]>b[1]+.01&&b[1]+b[3]>a[1]+.01;
const near=(a,b)=>assert(Math.abs(a-b)<.001,a+' vs '+b);
const center=b=>[b[0]+b[2]/2,b[1]+b[3]/2];
let cases=0;
for(const [w,h,safe] of [[320,568,{}],[375,667,{}],[390,844,{top:47,bottom:34}],[393,852,{top:59,bottom:34}],[420,912,{top:62,bottom:34}],[430,932,{top:59,bottom:34}],[768,1024,{top:24,bottom:20}],[844,390,{left:47,right:20,bottom:21}]]){
 for(const world of [undefined,...WORLDS]){
  const l=layout(w,h,safe,world),u=l.u,bottom=l.shell[1]+l.shell[3];
  near(l.avatar[2]/u,.174);near(l.avatar[2],l.avatar[3]);
  near(l.shell[3]/u,.158);near(l.bannerCut/u,.074);
  near(center(l.banner)[1],center(l.avatar)[1]);
  near(l.avatar[1]+l.avatar[3]/2,l.shell[1]+l.shell[3]/2);
  assert(l.shell[0]>=l.avatar[0]&&l.shell[0]<l.avatar[0]+l.avatar[2]&&l.avatar[1]<l.shell[1]&&l.avatar[1]+l.avatar[3]>bottom,'independent portrait frame');
  near(l.coinWell[0],l.gemWell[0]);near(l.coinWell[2],l.gemWell[2]);near(l.coinWell[3],l.gemWell[3]);
  near(center(l.coinWell)[1],center(l.lifeWell)[1]);near(center(l.gemWell)[1],center(l.levelBadge)[1]);
  near(l.levelBadge[0],l.lifeWell[0]);
  near((center(l.coinWell)[1]+center(l.gemWell)[1])/2,center(l.avatar)[1]);
  assert(l.coinWell[1]+l.coinWell[3]<l.gemWell[1]&&l.hits.some(h=>h.name==='gemWell'&&h.box===l.gemWell));
  near((bottom-l.gear[1])/l.gear[3],.65);
  assert(l.avatar[0]+l.avatar[2]<l.coinWell[0]&&l.coinWell[0]+l.coinWell[2]<l.lifeWell[0]&&l.lifeWell[0]+l.lifeWell[2]<l.banner[0]);
  assert(overlap(l.gear,l.banner)&&l.gear[1]+l.gear[3]>bottom,'gear intentionally overlaps art');
  assert(l.levelBadge[0]+l.levelBadge[2]<l.banner[0]+l.bannerCut*(l.levelBadge[1]-l.banner[1])/l.banner[3],'level remains left of diagonal');
  assert(l.toggle[1]>bottom&&l.toggle[1]>l.gear[1]+l.gear[3]);
  near(l.toggle[2]/u,.4);near(l.lens[3]/u,DOCK_LENS_RATIO+dockGrowth(u,h));near(l.bar[3]/u,DOCK_BAR_RATIO+dockGrowth(u,h));near(l.lens[1]+l.lens[3],h);
  for(let i=0;i<l.hits.length;i++){
   const a=l.hits[i];assert(a.box[0]>=0&&a.box[1]>=0&&a.box[0]+a.box[2]<=w+.01&&a.box[1]+a.box[3]<=h+.01,a.name);
   assert(!overlap(a.box,l.levelBadge),a.name+' covers level');
   for(let j=i+1;j<l.hits.length;j++)assert(!overlap(a.box,l.hits[j].box),a.name+' overlaps '+l.hits[j].name);
  }
  for(const view of ['puzzle','island']){
   const parts=toggleParts(l.toggle,view);near(center(parts.thumb)[0],center(parts.icons[view==='island'?1:0])[0]);near(center(parts.thumb)[1],center(parts.icons[view==='island'?1:0])[1]);assert(parts.thumb[0]>=parts.trackInner[0]&&parts.thumb[0]+parts.thumb[2]<=parts.trackInner[0]+parts.trackInner[2]+.001);
  }
  cases++;
 }
}
near(BANNER_PANORAMA_WIDTH/BANNER_PANORAMA_HEIGHT,3.6);assert.equal(BANNER_WIDTH,448);assert.equal(BANNER_HEIGHT,154);near(BANNER_FRAME_MS,1000/24);
const css=read('adventure-crafted/ui-experience-31n.css'),runtime=read('adventure-crafted/home-v3/runtime.mjs'),gallery=read('adventure-crafted/map/chapter-gallery.mjs'),dock=read('shared-dock.js');
assert(css.includes('#a3c8c3')&&css.includes('#79b1aa')&&css.includes('calc(var(--ux31-radius) - 2px)')&&css.includes('0 0!important'));
assert(css.includes('grid-template-columns:1fr 1.08fr 1.36fr .90fr 1.12fr')&&css.includes('[hidden]{display:none!important}'));
assert(css.includes('clip-path:none!important;overflow:visible!important')&&css.includes('shape(from'));
assert(!/\b(?:backdrop-filter|will-change|animation):/.test(css),'no new ambient animation or expensive backdrop effect');
assert(dock.includes('controller.acquireV3HomeDock')&&dock.includes('UX32_EXPANDING_DOCK')&&dock.includes('dockFractions'));
// The approved Sapphire Home V1 supersedes the old animated two-page slider.
const {homeDestination,homeSceneLayers,pageButtonBoxes}=await import(pathToFileURL(rel('adventure-crafted/home-v3/runtime.mjs')));
for(const view of ['home','puzzle','island']) {
 for(const dest of ['home','puzzle','island']) {
  assert.equal(homeDestination(view,dest),dest===view?'home':dest);
 }
 assert.deepEqual(homeSceneLayers(view),{puzzle:view==='puzzle',foreground:view==='home',actions:view==='home',island:view==='island'});
}
assert(runtime.includes('switchMotion=null;view=target')&&runtime.includes("if(view!=='home')paintHomeReturn(ctx,l,state,paintHudV4Button)"));
assert(runtime.includes('paintHudV4(ctx,assets,l,state,profile,bannerSourceCrop)')&&runtime.includes('hudLayoutV4(layout(w,h,safe,world))'));
const hud=read('adventure-crafted/home-v3/hud-v4.mjs');
const correction=read('adventure-crafted/ui-experience-31n-r2.css');
assert(correction.includes('--ux31-scope:shape(')&&correction.includes('data-sapphire-team-locked')&&correction.includes('shop43-featured'));
assert(!/\b(?:backdrop-filter|will-change|animation):/.test(correction));
assert(runtime.includes('layout.mjs?v=16')&&hud.includes('gemWell:null,levelBadge:null')&&hud.includes('profile.avatar')&&hud.includes('profile.frame'));
assert(runtime.includes('if(externalDock)return;')&&hud.includes('profile.banner')&&hud.includes('state.coins')&&hud.includes('state.lives'));
assert(gallery.includes('if(card.current&&card.ready)')&&gallery.includes("button('mc-action','Открыть',()=>details(card))")&&gallery.includes('if(!card.ready)return;'));
assert(gallery.includes('card.current||large||near')&&gallery.includes('if(card.current&&!large)frame.append(fg)'));
for(const entry of ['campaign.html'])assert(read(entry).includes('ui-experience-31n.css?v=1')&&read(entry).includes('ui-experience-31n-r2.css?v=1'));
const indexPath=fs.existsSync(rel('index.html'))?rel('index.html'):path.resolve('index.html');
assert(fs.readFileSync(indexPath,'utf8').includes('ui-experience-31n.css?v=1')&&fs.readFileSync(indexPath,'utf8').includes('ui-experience-31n-r2.css?v=1'));
console.log('[UI Experience 3.1N] PASS '+cases+' real layout/world/viewport combinations, legacy base geometry, expanding dock, no overlapping hit targets, approved three-page routing and active A V4 HUD integration.');



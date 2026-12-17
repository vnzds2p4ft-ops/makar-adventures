// J.13.4: targeted rollback to the original, approved shared stone navigation.
// Reuse the existing shared dock controller and exact legacy PNG/WebP assets;
// do not redraw, replace or touch any scene, action HUD or game state.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const [review,root]=process.argv.slice(2);assert.ok(review);
function patch(file,changes){let s=fs.readFileSync(file,'utf8');for(const [a,b] of changes){assert.equal(s.split(a).length,2,'J.13.4 marker '+a.slice(0,100));s=s.replace(a,()=>b);}fs.writeFileSync(file,s);}
const renderer=path.join(review,'atlantis-home.mjs');
patch(renderer,[
 ["initialState={},viewportInsets=()=>({})})","initialState={},viewportInsets=()=>({}),externalDock=false})"],
 [" // J.13.1: contiguous solid cubes over an opaque backing, then contact shadows and the upper stone ledge."," if(!externalDock){\n // J.13.1: contiguous solid cubes over an opaque backing, then contact shadows and the upper stone ledge."],
 [" geo.dockMetrics={inactiveCenters,center:(1394+delta+h)/2,lens:[lx,ly,lens.width,lens.height],paintedBottom:ly+lens.height*464/472};"," geo.dockMetrics={inactiveCenters,center:(1394+delta+h)/2,lens:[lx,ly,lens.width,lens.height],paintedBottom:ly+lens.height*464/472};\n }else{geo.dockMetrics={external:true};}"],
 ["{ctx.save();if(filter('tasks'))","{if(externalDock&&filter('activeTab'))continue;ctx.save();if(filter('tasks'))"],
 ["Math.max(0,h-top)]};})];}","Math.max(0,h-top)]};})].filter(hit=>!externalDock||hit.name!=='tab');}"]
]);
if(root){
 const adapter=path.join(root,'src/ui/AtlantisLiveHome.ts');
 patch(adapter,[["canvas, fontUrl:new URL('fonts/makar-ultra-puffy22.woff2',base).href,","canvas, fontUrl:new URL('fonts/makar-ultra-puffy22.woff2',base).href,\n            externalDock: !!(window as Window & {makarDock?:unknown}).makarDock,"]]);
 const css=path.join(root,'public/golden-home-polish.css');
 patch(css,[['html.atlantis-live-home #makar-shared-dock[data-active="2"]{visibility:hidden!important;pointer-events:none!important}','/* J.13.4: Home reuses the already approved shared navigation controller. */']]);
 // The previous screenshot has a 1170×300 stone frame and a lens rising 41px above it.
 // Match its width-relative frame height, leaving the existing grid, artwork, lens
 // and icon CSS in charge. Absolute anchoring is limited to the fixed iOS Home.
 fs.appendFileSync(css,`
/* J.13.4 — the original stone dock, not the new cube/lavender canvas variant. */
@media (orientation:portrait){
 html.golden-immersive.atlantis-live-home #makar-shared-dock[data-active="2"]{
  --atlantis-restored-dock-height:min(25.64vw,138.46px,22dvh);
  --dock-base:var(--atlantis-restored-dock-height)!important;
  --dock-safe:0px!important;
  height:var(--atlantis-restored-dock-height)!important;
  padding:0!important;
  bottom:0!important;top:auto!important;
  border:0!important;
  overflow:visible!important;
  pointer-events:none!important;
 }
 html.golden-immersive.atlantis-live-home #makar-shared-dock[data-active="2"] .makar-dock-inner {
  --frame-safe:0px!important;
  height:var(--atlantis-restored-dock-height)!important;
  width:min(100%,540px)!important;
 }
 html.golden-immersive.atlantis-live-home #makar-shared-dock[data-active="2"] .makar-dock-inner::before{
  bottom:0!important;
 }
 html.golden-immersive.atlantis-live-home.atlantis-viewport-stable #makar-shared-dock[data-active="2"]{
  position:absolute!important;left:0!important;right:0!important;
  bottom:0!important;top:auto!important;
 }
}
`);
 // Build-time provenance of every original dock resource. All are already
 // maintained by the existing shared dock; no additional assets or copies.
 const files=['golden-adventure/assets/nav-premium-v15.webp','golden-adventure/assets/inactive-tab.webp','golden-adventure/assets/active-tab-matte-v15.webp','golden-adventure/assets/home-approved.webp','golden-adventure/assets/team.webp','premium-home/reference/dock-map.png','premium-home/reference/dock-rating.png','premium-home/reference/dock-shop.png'];
 for(const f of files)assert.ok(fs.statSync(path.join(root,'public',f)).size>0,'Missing original dock '+f);
}
console.log('Atlantis J.13.4: original shared stone dock restored on Home; no duplicate canvas dock; eight existing art files, original routing, full-height iOS anchor.');

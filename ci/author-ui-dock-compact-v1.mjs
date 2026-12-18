// Compact shared dock artwork; preserve all five tab routes, touch targets and viewport anchoring.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=process.argv[2]||'puzzling-potions';
const review=path.join(root,'public/atlantis-j-review');
const cssFile=path.join(root,'public/golden-home-polish.css'),rendererFile=path.join(review,'atlantis-home.mjs'),typeFile=path.join(review,'atlantis-typography.mjs');
const marker='Author UI 2.7 compact dock';
let css=fs.readFileSync(cssFile,'utf8'),r=fs.readFileSync(rendererFile,'utf8'),t=fs.readFileSync(typeFile,'utf8');
assert.ok(css.includes('Author UI 2.3 navigation')&&css.includes('nav-seat.webp'));
assert.ok(r.includes('Author UI 2.3: one original continuous dock'));
function patch(s,a,b){assert.equal(s.split(a).length,2,'compact dock anchor: '+a);return s.replace(a,b);}
if(!r.includes(marker)){
 r=patch(r,'const dockTop=1393+delta,edges=manifest.navEdges[d.active];',`// ${marker}: only paint geometry, not click routing.\n const dockTop=1408+delta,edges=manifest.navEdges[d.active];`);
 r=patch(r,'drawEntry(ctx,{...base,x:0,y:1367,width:W,height:H-1367},0,delta);','drawEntry(ctx,{...base,x:0,y:1385,width:W,height:H-1385},0,delta);');
 r=patch(r,'const r=Math.min(1.04,(bottom-top)/e.height,(W/5-10)/e.width),iw=e.width*r,ih=e.height*r;','const r=Math.min(.90,(bottom-top)/e.height,(W/5-10)/e.width),iw=e.width*r,ih=e.height*r;');
 r=patch(r,'y=(1394+delta+h-ih)/2;','y=(1408+delta+h-ih)/2-3;');
 r=patch(r,"const lens=nav.find(e=>e.kind==='active'),lx=lens.x+slide,ly=lens.y+delta;", "const oldLens=nav.find(e=>e.kind==='active');const lens={...oldLens,x:oldLens.x+oldLens.width*.025,y:H-(H-oldLens.y)*.89,width:oldLens.width*.95,height:oldLens.height*.89},lx=lens.x+slide,ly=lens.y+delta;");
 r=patch(r,"if(e.kind==='active icon'){contactShade(e.x+e.width/2+slide,e.y+e.height-2+delta,e.width*.36,5,.24,'37,19,10');fitNavIcon(e,e.x+slide,e.y+delta,e.width,e.height);}else if(assetKey(e.asset).endsWith('/nav-active.png'))drawEntry(ctx,e,slide,delta);", "if(e.kind==='active icon'){const w=e.width*.87,h=e.height*.87,x=e.x+(e.width-w)/2+slide,y=e.y+8+delta;contactShade(x+w/2,y+h-2,w*.36,5,.24,'37,19,10');fitNavIcon(e,x,y,w,h);}else if(assetKey(e.asset).endsWith('/nav-active.png'))drawEntry(ctx,lens,slide,delta);");
 r=patch(r,'center:(1394+delta+h)/2,lens:', 'center:(1408+delta+h)/2-3,lens:');
}
if(!t.includes(marker))t=patch(t,'+22,1472,128,29],23]]};','+22,1462,128,29],23]]};\n// '+marker);
if(!css.includes(marker)){
 const roots=['html #makar-shared-dock','html.golden-immersive #makar-shared-dock','html.golden-immersive.golden-native-clipped #makar-shared-dock','html.golden-immersive.golden-viewport-restored #makar-shared-dock'];
 const sel=s=>roots.map(p=>p+' '+s).join(',\n');
 css+=`\n/* ${marker}: keep all five slot widths and full touch areas; remove old oversized artwork. */\n@media (orientation:portrait){\nhtml.golden-immersive.atlantis-live-home #makar-shared-dock[data-active="2"]{--atlantis-restored-dock-height:min(23vw,124px,20dvh);}\n${sel('.makar-dock-slots .makar-dock-tab:not([aria-current="page"]) .makar-dock-icon')}{width:min(70%,49px)!important;height:clamp(22px,calc(var(--slot-height) - 14px),40px)!important;transform:translate(-50%,-50%)!important;}\n${sel('.makar-dock-slots .makar-dock-selection')}{top:-21px!important;bottom:0!important;width:calc(23.664122% + 4px)!important;}\n${sel('.makar-dock-slots .makar-dock-tab[aria-current="page"] .makar-dock-icon')},\n${sel('.makar-dock-slots .makar-dock-tab[data-tab="home"][aria-current="page"] .makar-dock-icon')}{top:-13px!important;bottom:calc(var(--content-bottom) + var(--label-height) + 11px)!important;width:min(85%,71px)!important;height:auto!important;transform:translateX(-50%)!important;transform-origin:50% 50%!important;}\n${sel('.makar-dock-slots .makar-dock-tab[aria-current="page"] .makar-dock-label')}{bottom:calc(var(--content-bottom) + 6px)!important;line-height:1.16!important;left:2px!important;right:2px!important;z-index:3!important;overflow:visible!important;}\n}\n`;
}
fs.writeFileSync(cssFile,css);fs.writeFileSync(rendererFile,r);fs.writeFileSync(typeFile,t);
console.log('Author UI 2.7: compact portrait dock, smaller icons, lifted label; original routes retained.');

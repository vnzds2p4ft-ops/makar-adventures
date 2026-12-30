import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {applyDock32} from './install.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../puzzling-potions');
applyDock32(path.join(root,'public'),[path.join(root,'index.html'),path.join(root,'public/campaign.html')]);
const home=path.join(root,'src/ui/AdventureCraftedHome.ts');let s=fs.readFileSync(home,'utf8');
if(!s.includes('home-v3/runtime.mjs?v=34')){
 assert.equal(s.split('home-v3/runtime.mjs?v=31').length,2,'UX32 Home runtime cache key');
 s=s.replace('home-v3/runtime.mjs?v=31','home-v3/runtime.mjs?v=34');
}
// The original banner host used the banner click box as its sprite box.
 // Its fully visible art is deliberately wider than the safe click region now.
 // Resolve the art rectangle independently and retain the stale-frame guard.
 if(!s.includes('bannerBox?:')){
  const anchor=/hitBoxes:\s*\(\)\s*=>\s*Hit\[\];/;
  assert(anchor.test(s),'banner type anchor');
  s=s.replace(anchor,m=>m+'\n    bannerBox?: () => [number, number, number, number] | undefined;');
  const slot=/this\.runtime\.hitBoxes\(\)\.find\(\(hit\)\s*=>\s*hit\.name\s*===\s*['"]banner['"]\)\?\.box/;
  assert(slot.test(s),'banner host rectangle anchor');
  s=s.replace(slot,m=>'this.runtime.bannerBox?.() ?? '+m);
 }
 fs.writeFileSync(home,s);
 // Update the exact cosmetic-frame contract (real painting and live choice
 // remain covered, while the old portrait mask has intentionally changed).
 const economy=path.join(root,'scripts/economy-balance-13-regression.cjs');
 if(fs.existsSync(economy)){
  let e=fs.readFileSync(economy,'utf8');
  const old=String.raw`assert.match(runtime,/masked\(c,profile\.avatar,l\.avatar,110,110,20\);\s*if\(profile\.frame\)draw\(c,profile\.frame,l\.avatar\);/);`;
  const updated=String.raw`assert.match(runtime,/function paintPortrait\(c,l,profile\)/);assert.match(runtime,/if\(profile\.frame\)draw\(c,profile\.frame,b\);/);assert.match(runtime,/paintPortrait\(c,l,profile\);/);`;
  if(!e.includes(updated)){assert(e.includes(old),'economy portrait test anchor');e=e.replace(old,updated);fs.writeFileSync(economy,e);}
 }
const test=path.join(root,'scripts/home-v3-regression.mjs');
if(fs.existsSync(test)){
 // Update only explicit retired-lens width geometry expectations, if they
 // occur in the archived Home V3 regression. Route/height checks stay intact.
 let t=fs.readFileSync(test,'utf8');
 t=t.replace(/(l\.lens\[2\]\s*\/\s*l\.u\s*-\s*)\.225\b/g,'$1.32')
    .replace(/(l\.lens\[2\]\s*-\s*l\.u\s*\*\s*)\.225\b/g,'$1.32')
    .replace(/(l\.u\s*\*\s*)\.225(\s*-\s*l\.lens\[2\])/g,'$1.32$2');
 // Migrate the exact legacy assertions for intentionally replaced geometry.
 const checks=[
 ["assert(Math.abs(bx-(l.hud[0]+l.hud[2]*HUD_BODY[0]))<.001);","assert(Math.abs(bx-l.lifeWell[0])<.001);"],
 ["assert(Math.abs(l.hud[1]+l.hud[3]*.888-by-l.u*.012)<.001,'attached level plaque');","assert(Math.abs(by-l.gemWell[1])<.001,'aligned level row');"],
 ["assert(by<l.hud[1]+l.hud[3]*.888&&by+bh>l.hud[1]+l.hud[3]*.888&&by>l.avatar[1]+l.avatar[3]);","assert(by>=l.shell[1]&&by+bh<=l.shell[1]+l.shell[3]);"],
 ["assert(bx>=l.x&&bx+bw<l.toggle[0]&&by+bh<l.play[1]);","assert(bx>=l.x&&bx+bw<l.banner[0]+l.bannerCut&&by+bh<l.play[1]);"],
 ["assert(Math.abs(l.gear[1]-Math.max(l.hud[1]+l.hud[3]*.888-l.gear[3]*.62,l.banner[1]+l.banner[3]+l.u*.004))<.001);","assert(Math.abs(l.gear[1]-(l.shell[1]+l.shell[3]-l.gear[3]*.65))<.001);"],
 ["assert(l.avatar[0]+l.avatar[2]+l.u*.017<l.coinWell[0]);","assert(l.avatar[0]+l.avatar[2]+l.u*.010<l.coinWell[0]);"],
 ["assert.equal(l.avatar[2],l.avatar[3]);assert(Math.abs(l.avatar[2]/l.u-.139)<1e-9);assert(Math.abs(l.banner[2]/l.banner[3]-3.6)<1e-9&&Math.abs(l.banner[2]/l.u-.37)<1e-9);","assert.equal(l.avatar[2],l.avatar[3]);assert(Math.abs(l.avatar[2]/l.u-.174)<1e-9);assert(Math.abs(l.bannerCut/l.u-.074)<1e-9&&Math.abs(l.banner[2]/l.u-.419)<1e-9);"],
 ["const centerY=l.hud[1]+l.hud[3]*(HUD_BODY[1]+HUD_BODY[3]/2)-l.u*.005;","const centerY=l.shell[1]+l.shell[3]/2;"],
 ["assert(slot[1]>=l.hud[1]+l.hud[3]*HUD_BODY[1]+l.u*.005,'top inset');","assert(slot===l.avatar?slot[1]<l.shell[1]:slot[1]>=l.shell[1],'intentional portrait overhang');"],
 ["assert(slot[1]+slot[3]<=l.hud[1]+l.hud[3]*(HUD_BODY[1]+HUD_BODY[3])-l.u*.005,'bottom inset');","assert(slot===l.avatar?slot[1]+slot[3]>l.shell[1]+l.shell[3]:slot[1]+slot[3]<=l.shell[1]+l.shell[3],'intentional portrait overhang');"],
 ["assert(l.levelBadge[1]>l.avatar[1]+l.avatar[3]);","assert(l.levelBadge[1]===l.gemWell[1]);"],
 ["assert(l.gear[1]>l.banner[1]+l.banner[3]);","assert(l.gear[1]<l.banner[1]+l.banner[3]&&l.gear[1]+l.gear[3]>l.shell[1]+l.shell[3]);"],
 ["runtime.includes('matteShell(c,b,u*.055,{edge:u*.0077})')","runtime.includes('paintHudRim(c,b,u*.032,u)')"],
 ["runtime.includes('layout.mjs?v=13')","runtime.includes('layout.mjs?v=16')"]
 ];
 for(const [old,next] of checks)t=t.replace(old,next);
 // Assertions on a retired lens position, not the still-valid dock height.
 t=t.replace(/(l\.lens\[0\]\s*-\s*l\.x\s*-\s*l\.u\s*\*\s*)\.3875\b/g,'$1.34')
    .replace(/(l\.lens\[0\]\s*-\s*\(l\.x\s*\+\s*l\.u\s*\*\s*)\.3875\b/g,'$1.34');
 // Replace the retired separate lens fixture with the expanded-tile
 // fixture. The new fixture covers each of the 20 directed transitions,
 // rapid selection, original routes, ownership, hidden and release.
 const oldStart=t.indexOf('function checkDockLifecycle('),oldEnd=t.indexOf("assert(dock.includes('--ac-dock-tail:0px;'))",oldStart);
 if(oldStart>=0){
  assert(oldEnd>oldStart,'retired lens fixture end');
  t=t.slice(0,oldStart)+"await import('../../ci/ui-dock-32/regression.mjs');\nconst dockCss=fs.readFileSync('public/adventure-crafted/dock-32/dock.css','utf8');\n"+t.slice(oldEnd);
  for(const token of ['--ac-dock-tail:0px;','--ac-dock-bar-height:calc(var(--ac-dock-width)*.185);','--ac-dock-lift:calc(var(--ac-dock-height) - var(--ac-dock-bar-height));'])
   t=t.replace("assert(dock.includes('"+token+"'));","assert(dockCss.includes('"+token.replace('*.185);','*.185 + var(--ux32-dock-extra));')+"'));");
  t=t.replace("assert(dock.includes('.ac-dock-art::before{display:none!important;content:none!important;background:none!important}'));","assert(dockCss.includes('.ac-dock-art::before')&&dockCss.includes('display:none!important;content:none!important;background:none!important'));");
  t=t.replace("assert(dock.includes('controller.acquireV3HomeDock')&&dock.includes('visible||sharedHome')&&dock.includes('transition:transform .28s')&&dock.includes('translate3d(var(--v3-lens-x'));","assert(dock.includes('controller.acquireV3HomeDock')&&dock.includes('visible||sharedHome')&&dock.includes('UX32_EXPANDING_DOCK')&&dockCss.includes('transition:left var(--ux32-duration)'));");
  t=t.replace("assert(dock.includes('.v3-lens-plate')&&dock.includes('#6194b1')&&dock.includes('#2d5c79'));","assert(dockCss.includes('.ux32-tile')&&dockCss.includes('#639e98')&&dockCss.includes('#32586e'));");
  t=t.replace("assert(dock.includes('nav.insertBefore(bar,inner)')&&dock.includes('border-radius:0!important'));","assert(dock.includes('nav.insertBefore(bar,inner)')&&dockCss.includes('border-radius:0!important'));");
  t=t.replace("for(const [,color] of DOCK_STOPS)assert(dock.includes(color),color+' dock colour drift');","for(const color of ['#a0c0d0','#81a9bb','#6e96ad','#507b94','#31566e','#24485d'])assert(dockCss.includes(color),color+' dock colour drift');");
  t=t.replace('badgeDraw.includes("\'Уровень \'+level")', "badgeDraw.includes('ink(c,level,')&&badgeDraw.includes('state.level')");
  t=t.replace('text-free sapphire play triangle with independent level plaque under avatar','text-free sapphire play triangle and numeric level under lives').replace('20 directed transitions on one shared lens','20 directed transitions on five persistent tiles');
 }
 fs.writeFileSync(test,t);
}
const pkgPath=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath,'utf8')),step='node ../ci/ui-dock-32/regression.mjs && ';
for(const k of ['prebuild','test:build-output'])if(!pkg.scripts[k].startsWith(step))pkg.scripts[k]=step+pkg.scripts[k];
fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');
console.log('[UI Dock 3.2] five real expanding tiles, straight rail and compact original sprites; no route/gameplay changes.');

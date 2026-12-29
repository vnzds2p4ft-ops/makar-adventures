import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {applyDock32} from './install.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../puzzling-potions');
applyDock32(path.join(root,'public'),[path.join(root,'index.html'),path.join(root,'public/campaign.html')]);
const home=path.join(root,'src/ui/AdventureCraftedHome.ts'),s=fs.readFileSync(home,'utf8');
if(!s.includes('home-v3/runtime.mjs?v=32')){
 assert.equal(s.split('home-v3/runtime.mjs?v=31').length,2,'UX32 Home runtime cache key');
 fs.writeFileSync(home,s.replace('home-v3/runtime.mjs?v=31','home-v3/runtime.mjs?v=32'));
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
 ["assert.equal(l.avatar[2],l.avatar[3]);assert(Math.abs(l.avatar[2]/l.u-.139)<1e-9);assert(Math.abs(l.banner[2]/l.banner[3]-3.6)<1e-9&&Math.abs(l.banner[2]/l.u-.37)<1e-9);","assert.equal(l.avatar[2],l.avatar[3]);assert(Math.abs(l.avatar[2]/l.u-.174)<1e-9);assert(Math.abs(l.bannerCut/l.u-.074)<1e-9&&Math.abs(l.banner[2]/l.u-.439)<1e-9);"],
 ["const centerY=l.hud[1]+l.hud[3]*(HUD_BODY[1]+HUD_BODY[3]/2)-l.u*.005;","const centerY=l.shell[1]+l.shell[3]/2;"],
 ["assert(slot[1]>=l.hud[1]+l.hud[3]*HUD_BODY[1]+l.u*.005,'top inset');","assert(slot===l.avatar?slot[1]<l.shell[1]:slot[1]>=l.shell[1],'intentional portrait overhang');"],
 ["assert(slot[1]+slot[3]<=l.hud[1]+l.hud[3]*(HUD_BODY[1]+HUD_BODY[3])-l.u*.005,'bottom inset');","assert(slot===l.avatar?slot[1]+slot[3]>l.shell[1]+l.shell[3]:slot[1]+slot[3]<=l.shell[1]+l.shell[3],'intentional portrait overhang');"],
 ["assert(l.levelBadge[1]>l.avatar[1]+l.avatar[3]);","assert(l.levelBadge[1]===l.gemWell[1]);"],
 ["assert(l.gear[1]>l.banner[1]+l.banner[3]);","assert(l.gear[1]<l.banner[1]+l.banner[3]&&l.gear[1]+l.gear[3]>l.shell[1]+l.shell[3]);"],
 ["runtime.includes('matteShell(c,b,u*.055,{edge:u*.0077})')","runtime.includes('paintHudRim(c,b,u*.032,u)')"],
 ["runtime.includes('layout.mjs?v=13')","runtime.includes('layout.mjs?v=14')"]
 ];
 for(const [old,next] of checks)t=t.replace(old,next);
 // Assertions on a retired lens position, not the still-valid dock height.
 t=t.replace(/(l\.lens\[0\]\s*-\s*l\.x\s*-\s*l\.u\s*\*\s*)\.3875\b/g,'$1.34')
    .replace(/(l\.lens\[0\]\s*-\s*\(l\.x\s*\+\s*l\.u\s*\*\s*)\.3875\b/g,'$1.34');
 fs.writeFileSync(test,t);
}
const pkgPath=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath,'utf8')),step='node ../ci/ui-dock-32/regression.mjs && ';
for(const k of ['prebuild','test:build-output'])if(!pkg.scripts[k].startsWith(step))pkg.scripts[k]=step+pkg.scripts[k];
fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');
console.log('[UI Dock 3.2] five real expanding tiles, straight rail and compact original sprites; no route/gameplay changes.');

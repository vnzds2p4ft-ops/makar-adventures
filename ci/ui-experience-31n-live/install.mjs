import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {applyMatte} from './apply.mjs';
const dir=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(dir,'../../puzzling-potions');
applyMatte(path.join(root,'public'),[path.join(root,'index.html'),path.join(root,'public/campaign.html')]);
// Preserve existing Home V3 regression coverage. Only the intentional
// profile/switch geometry expectations change; the existing hit-test,
// puzzle, foreground, assets and all navigation lifecycle checks remain.
const test=path.join(root,'scripts/home-v3-regression.mjs');
let text=fs.readFileSync(test,'utf8');
function change(a,b){
 if(text.includes(b))return;
 assert.equal(text.split(a).length,2,'UI 3.1N regression anchor: '+a.slice(0,90));text=text.replace(a,b);
}
change("assert(Math.abs(by+bh/2-l.gear[1]-l.gear[3]/2)<.001);","assert(Math.abs(l.hud[1]+l.hud[3]*.888-by-l.u*.012)<.001,'attached level plaque');");
change("assert(Math.abs(l.toggle[1]-(baseHudY+l.hud[3]+l.u*.0335))<.001);","assert(Math.abs(l.toggle[1]-(l.hud[1]+l.hud[3]*.888+l.u*.049))<.001);");
change("assert(Math.abs(l.gear[1]-l.hud[1]-l.hud[3]*.79-l.u*.006)<.001);","assert(Math.abs(l.gear[1]-Math.max(l.hud[1]+l.hud[3]*.888-l.gear[3]*.5,l.banner[1]+l.banner[3]+l.u*.002))<.001);");
change("assert(l.avatar[0]+l.avatar[2]+l.u*.02<l.coinWell[0]);","assert(l.avatar[0]+l.avatar[2]+l.u*.017<l.coinWell[0]);");
change("assert.equal(l.avatar[2],l.avatar[3]);assert(Math.abs(l.avatar[2]/l.u-.148)<1e-9);assert.deepEqual(hudPixel(l.banner),[440,45,239,101]);","assert.equal(l.avatar[2],l.avatar[3]);assert(Math.abs(l.avatar[2]/l.u-.154)<1e-9);assert(Math.abs(l.banner[2]/l.banner[3]-3.6)<1e-9&&Math.abs(l.banner[2]/l.u-.37)<1e-9);");
change("runtime.includes('matteShell(c,b,u*.037)')","runtime.includes('matteShell(c,b,u*.055,{edge:u*.0077})')");
fs.writeFileSync(test,text);
// Archived AC.06.4 tests exercise the actual chapter gallery at current
// chapter 2. Preserve the route, lock, save and fallback assertions; only
// the approved current-first visual order supersedes the old descending list.
const mapTest=path.join(root,'scripts/adventure-crafted-064-live-regression.mjs');
if(fs.existsSync(mapTest)){
 let map=fs.readFileSync(mapTest,'utf8');
 const oldOrder=/\[\s*6\s*,\s*5\s*,\s*4\s*,\s*3\s*,\s*2\s*,\s*1\s*\]/g;
 if(!map.includes('[2,3,4,5,6,1]')){
  const lines=map.split('\n'),assertion=lines[97];
  if(assertion&&assertion.match(oldOrder)?.length===1&&assertion.includes('deepEqual')){
   lines[97]=assertion.replace(oldOrder,'[2,3,4,5,6,1]');map=lines.join('\n');
  }else{
   assert.equal([...map.matchAll(oldOrder)].length,1,'UI 3.1N AC06.4 chapter order anchor');
   map=map.replace(oldOrder,'[2,3,4,5,6,1]');
  }
  fs.writeFileSync(mapTest,map);
 }
}
const p=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(p,'utf8'));
const step='node ../ci/ui-experience-31n-live/regression.mjs && ';
for(const key of ['prebuild','test:build-output'])if(!pkg.scripts[key].startsWith(step))pkg.scripts[key]=step+pkg.scripts[key];
fs.writeFileSync(p,JSON.stringify(pkg,null,2)+'\n');
console.log('[UI Experience 3.1N] Live five-tab sapphire skin, actual HUD geometry, panoramic banner, original data and movement routes retained.');

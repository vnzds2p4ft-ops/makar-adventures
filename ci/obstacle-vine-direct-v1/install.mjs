/* Ordinary wrapping vines: only a participating carrier or a direct bonus hit removes a stage. */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=process.env.OBSTACLE_VINE_DIRECT_ROOT||path.resolve(here,'../../puzzling-potions');
const marker='MAKAR_VINE_DIRECT_V1',pending=[];
function edit(relative,changes){
 const file=path.join(root,relative);let source=fs.readFileSync(file,'utf8');
 if(source.includes(marker))return;
 for(const [before,after] of changes){
  assert.equal(source.split(before).length,2,'exact patch anchor '+relative+': '+before);
  source=source.replace(before,after);
 }
 pending.push([file,'// '+marker+'\n'+source]);
}
edit('src/match3/ObstacleRules2508.ts',[
 ["vine: rule('cover', 'near', 3, true)","vine: rule('cover', 'direct', 3, true)"]
]);
edit('src/match3/LiveTutorial.ts',[
 ['Комбинации рядом с лианами ослабляют их. Бонусы помогают освободить сразу несколько клеток.',
  'Собери три или больше фишек одного цвета вместе с опутанной фишкой или попади бонусом прямо в неё. Каждый удар снимает один слой лиан.']
]);
edit('scripts/obstacle-rules-regression.cjs',[
 ["const adjacent=new Set(['ice','vine','flower','crate','vegetation','chest','honey','chain']);","const adjacent=new Set(['ice','flower','crate','vegetation','chest','honey','chain']);"]
]);
edit('scripts/ac2508-obstacle-regression.cjs',[
 ["if(['ice','vine','flower','crate','vegetation','chain','honey'].includes(kind))wanted=d<=1;",
  "if(['ice','flower','crate','vegetation','chain','honey'].includes(kind))wanted=d<=1;"],
 ["if(['hidden','storyItem','layered','key','ball','gear'].includes(kind))wanted=d===0;",
  "if(['vine','hidden','storyItem','layered','key','ball','gear'].includes(kind))wanted=d===0;"]
]);
edit('scripts/ac2405-obstacle-impact-regression.cjs',[
 ["const vBatch=new Set(),first=vl.markers.get(key);vl.hit(q,false,vBatch);",
  "const vBatch=new Set(),first=vl.markers.get(key);vl.hit(q,false,vBatch);vl.hit(q,true,vBatch);\n    assert.equal(first.destroyed,false);assert.equal(vl.vineFx.activeCount,0);assert.equal(vl.markers.get(key),first);assert.equal(v.goals(),0);\n    vl.hit(p,false,vBatch);"]
]);
for(const [file,source] of pending)fs.writeFileSync(file,source);
fs.copyFileSync(path.join(here,'vine-direct-regression.cjs'),path.join(root,'scripts/vine-direct-regression.cjs'));
const pkg=path.join(root,'package.json'),config=JSON.parse(fs.readFileSync(pkg,'utf8'));
for(const name of ['prebuild','test:build-output'])if(!config.scripts[name].includes('vine-direct-regression'))config.scripts[name]='node scripts/vine-direct-regression.cjs && '+config.scripts[name];
fs.writeFileSync(pkg,JSON.stringify(config,null,2)+'\n');
console.log('Vine Direct 1.0 installed: covered chip matches or direct bonus, no adjacent damage, updated tutorial, full regression gate.');

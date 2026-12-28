/* Gameplay Stress 1.0 — preserve the main effect when optional early refill fails. */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../puzzling-potions');
const marker='// MAKAR_GAMEPLAY_STRESS_V1';
function patch(name,fn){
 const file=path.join(root,name),original=fs.readFileSync(file,'utf8');
 if(original.includes(marker))return;
 let source=original;
 const edit=(from,to)=>{assert.equal(source.split(from).length-1,1,name+': '+from);source=source.replace(from,to);};
 fn(edit,original);
 fs.writeFileSync(file,marker+'\n'+source);
}
patch('src/match3/Match3Process.ts',(edit,source)=>{
 edit('waves: number;','waves: number;\n        failed?: boolean;');
 const begin=source.indexOf('    public async refillSettledColumn('),end=source.indexOf('    /** Victory-only processing',begin);
 assert(begin>=0&&end>begin);
 const original=source.slice(begin,end);let block=original;
 function sub(a,b){assert.equal(block.split(a).length-1,1,a);block=block.replace(a,b)}
 sub('const task = session.tail.then(async () => {\n            if (!active()) return;',
 `// Wait for sibling animations on the exceptional path before releasing ownership.
        const join = async (tasks: Promise<unknown>[]) => {
            try { await Promise.all(tasks); }
            catch (error) { await Promise.allSettled(tasks); throw error; }
        };
        const task = session.tail.then(async () => {
            if (!active() || session.failed) return;`);
 sub('await Promise.all([this.applyGravity(column), this.refillGrid(column)]);','await join([this.applyGravity(column), this.refillGrid(column)]);');
 sub('await Promise.all(\n                    groups.map','await join(\n                    groups.map');
 sub('await Promise.all([...affected].map((c) => Promise.all([this.applyGravity(c), this.refillGrid(c)])));',
 'await join([...affected].map((c) => join([this.applyGravity(c), this.refillGrid(c)])));');
 sub('session.tail = task;\n        await task;',`// Early refill is speculative. On failure, finish the actual bonus and
        // let its ordinary cascade checkpoint own remaining board work.
        session.tail = task.catch((error) => {
            session.failed = true;
            session.columns.clear();
            if (active()) console.warn('[Match3] Early gravity fallback', error);
        });
        await session.tail;`);
 edit(original,block);
});
patch('scripts/beta8281-destruction-regression.cjs',edit=>{
 edit("const batch=new Set();const hit=s.hit({row:1,column:0},false,batch);check(hit.damaged.length===1,'adjacent match damages');\n  check(s.hit({row:0,column:1},false,batch).damaged.length===0,'one damage per wave');",
 `const batch=new Set();let hit;
  if(kind==='vine'){
   check(s.hit({row:1,column:0},false,batch).damaged.length===0,'vine ignores adjacent match');
   hit=s.hit(pos,h%2===0,batch);check(hit.damaged.length===1,'direct match or bonus damages vine');
   check(s.hit(pos,true,batch).damaged.length===0,'one vine damage per wave');
  }else{
   hit=s.hit({row:1,column:0},false,batch);check(hit.damaged.length===1,'adjacent match damages');
   check(s.hit({row:0,column:1},false,batch).damaged.length===0,'one damage per wave');
  }`);
});
patch('scripts/grand-finale-regression.cjs',edit=>{
 edit("check(codeHas(screen,'this.attempt = undefined; if (won) { if(playtestActive())advancePlaytest(spec.id);else unlockAfter(spec.id);'),'attempt consumed once');",
 "check(codeHas(screen,'if (won && !practice && !playtestActive() && reward === undefined) { this.showVictorySaveRecovery(); return; }'),'failed reward write retains attempt');check(codeHas(screen,'this.clearVictorySaveRecovery(); this.attempt = undefined; if (won && (!practice || playtestActive())) { if(playtestActive())advancePlaytest(spec.id);else unlockAfter(spec.id);'),'attempt consumed once after successful settlement');");
});
patch('scripts/premium653-regression.cjs',edit=>{
 edit("'glove chosen'","'teleporter chosen'");
 edit("hud.hint.text.includes('Перчатка')","hud.hint.text.includes('Телепорт')&&hud.hint.text.includes('бонус')");
});
const pkgFile=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgFile,'utf8'));
for(const name of ['prebuild','test:build-output'])if(!pkg.scripts[name].includes('gameplay-stress-v1/regression'))pkg.scripts[name]='node ../ci/gameplay-stress-v1/regression.cjs && '+pkg.scripts[name];
fs.writeFileSync(pkgFile,JSON.stringify(pkg,null,2)+'\n');
console.log('Gameplay Stress 1.0 installed: failure-safe optional early gravity, current regression contracts.');

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import * as mod from 'node:module';
const root=process.argv[2]||process.cwd();
const require=createRequire(path.join(path.resolve(root),'package.json'));
const strip=mod.stripTypeScriptTypes || (s=>{const ts=require('typescript');return ts.transpileModule(s,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;});
const source=p=>fs.readFileSync(path.join(root,'src',p),'utf8');
const defer=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
const quiet={log(){}};
const make=(file,start,end,bindings={})=>{
 let s=source(file);s=s.slice(s.indexOf(start),s.indexOf(end,s.indexOf(start))).trim().replace(/^(?:public|private) async (\w+)/,'async function $1');
 const name=/async function (\w+)/.exec(s)[1];
 return new Function(...Object.keys(bindings),strip(s)+';return '+name)(...Object.values(bindings));
};
const Queue=new Function(strip(source('utils/asyncUtils.ts').replaceAll('export ','').replaceAll('export type ','type '))+';return AsyncQueue;')();
let assertions=0;const check=(a,b)=>{assert.deepEqual(a,b);assertions++;};
{
 const q=new Queue(),old=defer(),fresh=defer(),events=[];
 const a=q.add(async()=>{events.push('old-start');await old.promise;events.push('old-end')});
 await q.add(async()=>{events.push('discard')});
 q.clear();
 const b=q.add(async()=>{events.push('new-start');await fresh.promise;events.push('new-end')});
 await q.add(async()=>{events.push('new-next')});
 old.resolve();await a;
 check(events,['old-start','new-start','old-end']);check(q.isProcessing(),true);
 fresh.resolve();await b;
 check(events,['old-start','new-start','old-end','new-end','new-next']);check(q.isProcessing(),false);
 // Clearing a paused worker must not let it consume a subsequent queue.
 q.pause();const p=q.add(async()=>events.push('discard-paused'));q.clear();
 await q.add(async()=>events.push('after-pause'));await p;
 check(events.at(-1),'after-pause');check(events.includes('discard-paused'),false);
}
{
 const run=make('match3/Match3Process.ts','private async runProcessRound()','    /** Update gameplay stats',{console:quiet});
 let epoch=1,gravity=0,refill=0;const jobs=[],gate=defer();
 const board={getAnimationEpoch:()=>epoch,beforeGravity:()=>gate.promise};
 const proc={queue:{add:fn=>jobs.push(fn)},processing:true,firstRound:true,match3:{board,isPlaying:()=>true},applyGravity:async()=>gravity++,refillGrid:async()=>refill++};
 await run.call(proc);const old=jobs[3]();epoch++;gate.resolve();await old;
 check(gravity,0);check(refill,0);
 jobs.length=0;proc.firstRound=true;await run.call(proc);await jobs[3]();
 check(gravity,1);check(refill,1);check(proc.fallWindow,undefined);
}
{
 const trigger=make('match3/Match3Special.ts','public async trigger(pieceType: Match3Type','    /**\n     * Check if a piece type');
 let epoch=1;const gate=defer(),calls=[];
 const s={isSpecial:()=>true,match3:{board:{getAnimationEpoch:()=>epoch}},specialHandlers:[{trigger:async()=>{calls.push('old');await gate.promise}},{trigger:async()=>calls.push('stale')}]};
 const pending=trigger.call(s,1,{row:0,column:0});epoch++;s.specialHandlers.splice(0,2,{trigger:async()=>calls.push('new-first')},{trigger:async()=>calls.push('new-second')});gate.resolve();await pending;
 check(calls,['old']);await trigger.call(s,1,{row:0,column:0});check(calls,['old','new-first','new-second']);
}
{
 let current,unlocks=0,shadows=0;
 const fall=make('match3/Match3Piece.ts','public async animateFall(','    /** Anticipation:',{
  gsap:{to:()=>{current=defer();return current.promise}},resolveAndKillTweens:()=>current?.resolve(),
  reducedEffects:()=>false,fallDuration:()=>.2,easeSoftLanding:'ease'});
 const piece={fallAnimationId:0,animationVersion:0,position:{},y:0,shadowSize:50,lock(){},unlock(){unlocks++},updateShadow(){shadows++}};
 const a=fall.call(piece,0,100),b=fall.call(piece,0,200);await a;
 check(unlocks,0);check(piece.fallTargetY,200);current.resolve();await b;check(unlocks,1);check(shadows,1);check(piece.fallTargetY,undefined);
 const c=fall.call(piece,0,300);piece.animationVersion++;current.resolve();await c;check(unlocks,1);
}
console.log('Cascade session regression: '+assertions+' assertions passed (actual methods, mock animations).');

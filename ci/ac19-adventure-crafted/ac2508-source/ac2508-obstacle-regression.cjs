const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const ts = require(process.env.TYPESCRIPT_PATH || 'typescript');
Module._extensions['.ts'] = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
}).outputText, f);
const load = Module._load;
Module._load = function(r, p, m) {
    if (r === './BoardDevices' && process.env.AC2508_PARTIAL === '1') return { isBoardDevice: k => ['gear','generator','portal','fountain','platform','idol'].includes(k) };
    return load.call(this, r, p, m);
};
const { ObstacleField2508 } = require('../src/match3/ObstacleField2508.ts');
const { obstacleRule } = require('../src/match3/ObstacleRules2508.ts');
const { ObstacleState, isSolidObstacle, showsCoveredPiece, isMatchableCover, stagedObstacleHp, obstacleAcceptsHit } = require('../src/match3/ObstacleState.ts');
let checks=0;
const eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const ok=(a,m)=>{assert.ok(a,m);checks++;};
const cell=(row,column)=>({row,column});
const p=cell(2,2), q=cell(2,3), r=cell(2,4), gap=cell(0,1);
const key=p=>p.row+':'+p.column;
const active=p=>p.row>=0&&p.row<5&&p.column>=0&&p.column<5&&key(p)!==key(gap);
const at=(p,kind,value)=>({...p,kind,value});
const field=items=>{const f=new ObstacleField2508(active);f.reset(items);return f;};
const impact=(f,id,type,cells,origin)=>f.apply({id,type,cells,origin});
// Explicitly verify every legacy rule to preserve the existing campaign.
const kinds=['ice','vine','crate','flower','vegetation','stone','shell','lock','colorLock','generator','honey','chain','hidden','storyItem','layered','key','ball','gear','platform','idol','chest','portal','fountain','unknown'];
const solid=['ice','vine','crate','flower','vegetation','stone','shell','lock','colorLock','generator','honey','chain'];
const visible=['ice','vine','flower','vegetation','honey','chain','lock','colorLock'];
for(const kind of kinds){
 eq(isSolidObstacle(kind),solid.includes(kind));eq(showsCoveredPiece(kind),visible.includes(kind));eq(isMatchableCover(kind),['ice','vine'].includes(kind));
 eq(stagedObstacleHp(kind),kind==='ice'?2:['vine','crate','flower','vegetation'].includes(kind)?3:undefined);
 for(const special of [false,true])for(let d=0;d<4;d++){
  let wanted=false;
  if(!special||d===0){
   if(['ice','vine','flower','crate','vegetation','chain','honey'].includes(kind))wanted=d<=1;
   if(['hidden','storyItem','layered','key','ball','gear'].includes(kind))wanted=d===0;
   if(['stone','shell','platform','idol'].includes(kind))wanted=special&&d===0;
   if(kind==='chest')wanted=special?d===0:d===1;
  }
  eq(obstacleAcceptsHit(kind,d,special),wanted,kind+' '+d+' '+special);
 }
}
eq(obstacleRule('__proto__').blocks,false);
eq(obstacleRule('magicWater').layer,'ground');eq(obstacleRule('moss').blocks,false);
eq(obstacleRule('ancientAltar').layer,'solid');
// Actual live crate and ice use the shared rule table with unchanged legacy semantics.
for(const kind of ['crate','ice']){
 const s=new ObstacleState(),hp=kind==='crate'?3:2;s.reset([{...p,kind,hp}]);
 for(let n=0;n<hp;n++){
  const batch=new Set();eq(s.hit(q,true,batch).damaged.length,0);
  eq(s.hit(p,true,batch).damaged.length,1);eq(s.hit(p,true,batch).damaged.length,0);
  eq(s.isFrozen(p),n<hp-1);
 }
}
// New crate HP stages 1–3; one impact across multiple neighboring cells.
for(let hp=1;hp<=3;hp++){
 const f=field([at(p,'crate',hp)]);
 eq(f.isBlocked(p),true);
 for(let i=hp;i>0;i--){
   const hit=impact(f,'crate'+i,'match',[q,cell(1,2),q,cell(3,2)]);
   eq(hit.length,1);eq(hit[0].after,i-1);
   eq(impact(f,'crate'+i,'match',[q]).length,0);
   eq(f.isBlocked(p),i>1);
 }
 eq(f.snapshot().length,0);
}
{
 const f=field([at(p,'iceV2',2)]);
 eq(f.isMatchableCover(p),true);eq(impact(f,'adj','match',[q]).length,0);
 eq(impact(f,'hit','match',[p,p]).map(x=>x.after),[1]);
 eq(impact(f,'hit2','bonus',[p]).map(x=>x.after),[0]);eq(f.isBlocked(p),false);
}
{
 const f=field([at(p,'moss',2)]);
 eq(f.isBlocked(p),false);eq(impact(f,'near','match',[q]).length,0);
 eq(impact(f,'direct','match',[p,p]).map(x=>x.after),[1]);
 eq(impact(f,'direct2','bonus',[p]).map(x=>x.after),[0]);
 eq(impact(f,'direct3','bonus',[p]).length,0);
}
{
 const f=field([at(p,'magicWater',1),at(r,'crate',1),at(cell(1,2),'moss',1),at(cell(3,2),'iceV2',1)]);
 eq(f.isBlocked(p),false);eq(f.waterCount(),1);
 eq(impact(f,'dry','match',[cell(4,4)]).length,0);
 eq(impact(f,'dryBonus','bonus',[p,q],q).filter(x=>x.action==='spread').length,0);
 const result=impact(f,'wet','match',[p,q,q,r,gap,cell(9,9),cell(1,2),cell(3,2)]);
 eq(result.filter(x=>x.action==='spread').map(x=>key(x.cell)),[key(q)]);
 eq(f.waterCount(),2);eq(impact(f,'wet','match',[p,q,cell(1,1)]).length,0);
 const next=impact(f,'origin','bonus',[q,cell(4,2),cell(4,3),gap],q);
 eq(next.filter(x=>x.action==='spread').length,2);eq(f.waterCount(),4);
 eq(impact(f,'repeat','bonus',[p,q,cell(4,2),cell(4,3)],p).length,0);
}
{
 const f=field([at(p,'ancientAltar',0)]);
 eq(f.isBlocked(p),true);
 eq(impact(f,'diagonal','match',[cell(1,1)]).length,0);
 for(let i=1;i<=9;i++){
   const e=impact(f,'charge'+i,i%2?'match':'bonus',i%2?[q,cell(3,2),q]:[p,p],p);
   eq(e.length,1);eq(e[0].after,i%3);eq(e[0].action,i%3===0?'artifact':'charge');
   eq(impact(f,'charge'+i,'bonus',[p],p).length,0);
 }
 eq(f.isBlocked(p),true);
}
{
 const f=field([at(p,'magicWater',1)]);
 const out=impact(f,'mask','bonus',[p,gap,cell(-1,2),cell(2,6),cell(4,4)],p);eq(out.length,1);
 const copy=f.snapshot();copy[0].value=0;eq(f.waterCount(),2);
 assert.throws(()=>f.reset([at(p,'crate',0)]));checks++;
 assert.throws(()=>f.reset([at(p,'crate',1),at(p,'magicWater',1)]));checks++;
 assert.throws(()=>f.reset([at(p,'moss',1),at(p,'magicWater',1)]));checks++;
 assert.throws(()=>f.reset([at(gap,'magicWater',1)]));checks++;
 eq(f.waterCount(),2,'bad reset atomic');
 f.reset([at(p,'magicWater',1)]);eq(impact(f,'mask','bonus',[q],p).length,1,'new level resets event IDs');
}
console.log('AC.25.08: '+checks+' obstacle assertions (legacy parity, real state, positive water, moss, crate, ice, altar, duplicate impacts and board masks).');

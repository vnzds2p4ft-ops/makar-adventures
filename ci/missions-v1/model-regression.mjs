import assert from 'node:assert/strict';
import {createMissions, rollMissions, restoreMissions, recordMissionOutcome, missionRows, takeMission, modernMissionPeriod, missionReady, cloneMissions} from './MissionModel.ts';
let assertions=0;
const check=(v,msg)=>{assert.ok(v,msg);assertions++};
const eq=(a,b,msg)=>{assert.deepEqual(a,b,msg);assertions++};
const start=20822; // Monday, using the model epoch rotation; week key supplied by native economy.
const week=2974;
const profile=(daily)=>daily.map(a=>a.filter(x=>x>0));
const days=Array.from({length:7},(_,i)=>start+i);
const payAll=(s,day,w)=>{
 let coins=0,crystals=0;
 for(const kind of ['daily','weekly'])for(const row of missionRows(s,kind)){
  if(row.status!=='ready')continue;
  const t=takeMission(s,row,day,w);check(t, 'ready reward settles');
  s=t.state;coins+=t.coins;crystals+=t.crystals;
  eq(takeMission(s,row,day,w),undefined,'repeat claim');
 }
 return {s,coins,crystals};
};
for(let offset=0;offset<7;offset++){
 let s=createMissions(start+offset,week,false,false);
 const d=missionRows(s,'daily'),w=missionRows(s,'weekly');
 eq(d.length,4);eq(w.length,5);eq(d.reduce((a,r)=>a+r.coins,0),90);eq(w.reduce((a,r)=>a+r.coins,0),260);eq(w.reduce((a,r)=>a+r.crystals,0),3);
 eq(d.filter(r=>r.chest).length,1);eq(w.filter(r=>r.chest).length,1);
 for(let n=0;n<4;n++)s=recordMissionOutcome(s,start+offset,week,'win',true,3);
 eq(missionRows(s,'daily').every(r=>r.status==='ready'),true);
 const after=payAll(s,start+offset,week);check(after.coins>=90&&after.coins<350);eq(after.crystals,0);
}
let s=createMissions(start,week,false,false),coins=0,crystals=0;
for(const day of days){
 for(let i=0;i<6;i++)s=recordMissionOutcome(s,day,week,'win',true,3);
 const x=payAll(s,day,week);s=x.s;coins+=x.coins;crystals+=x.crystals;
 // Serialized restore must preserve exact claims and readiness, no new payouts.
 const before=JSON.parse(JSON.stringify(s));
 s=restoreMissions(before,day,week);eq(s,before);eq(payAll(s,day,week).coins,0);
}
eq(coins,890);eq(crystals,3);eq(s.weekly.days,7);eq(s.weekly.wins,42);check(!missionReady(s));
let old=createMissions(start,week,true,true);
eq(missionRows(old,'daily'),[]);eq(missionRows(old,'weekly'),[]);
old=recordMissionOutcome(old,start,week,'win',true,3);eq(old.daily.wins,0);eq(old.weekly.wins,0);
old=recordMissionOutcome(old,start+1,week,'win',true,3);eq(old.daily.wins,1);eq(old.weekly.wins,0);
old=recordMissionOutcome(old,start+7,week+1,'win',true,3);eq(old.weekly.wins,1);eq(old.weekly.days,1);
check(modernMissionPeriod(old,'daily',start+1)&&!modernMissionPeriod(old,'daily',start));
let rest=createMissions(start,week,false,false);
for(let i=0;i<5;i++)rest=recordMissionOutcome(rest,start,week,'win',true,3);
const claimRow=missionRows(rest,'daily')[0];
rest=takeMission(rest,claimRow,start,week).state;eq(rest.daily.claimed,[0]);
rest=rollMissions(rest,start+1,week);
eq(rest.pending.filter(r=>r.kind==='daily').length,3);
let p=payAll(rest,start+1,week);eq(p.coins,140);eq(p.s.pending.length,0);
eq(takeMission(p.s,claimRow,start+1,week),undefined);
let w=createMissions(start,week,false,false);
for(let j=0;j<4;j++)for(let i=0;i<3;i++)w=recordMissionOutcome(w,start+j,week,'win',true,3);
w=rollMissions(w,start+7,week+1);
eq(w.pending.filter(r=>r.kind==='weekly').length,5);
const saved=restoreMissions(JSON.parse(JSON.stringify(w)),start+7,week+1);
eq(saved,w);const out=payAll(saved,start+7,week+1);eq(out.crystals,3);eq(out.coins,620);
let streak=createMissions(start,week,false,false);
streak=recordMissionOutcome(streak,start,week,'win',true,3);
streak=recordMissionOutcome(streak,start,week,'loss',false,0);
streak=recordMissionOutcome(streak,start,week,'win',true,2);
eq(streak.daily.bestStreak,1);eq(streak.daily.streak,1);
streak=recordMissionOutcome(streak,start,week,'win',false,3);eq(streak.daily.wins,2);eq(streak.daily.streak,0);
const rollback=recordMissionOutcome(streak,start+1,week,'win',true,2);
eq(recordMissionOutcome(rollback,start,week,'win',true,3),rollback);
eq(takeMission(rollback,{kind:'daily',period:start+1,slot:99},start+1,week),undefined);
eq(takeMission(rollback,{kind:'daily',period:start,slot:0},start,week)?.coins,15); // earned and pending on rollover
const tampered=cloneMissions(rollback);tampered.pending.push(...tampered.pending,{kind:'daily',period:start+30,slot:0},{kind:'weekly',period:week,slot:9});
const restored=restoreMissions(tampered,start+1,week);eq(restored.pending.length,rollback.pending.length);
console.log('Missions 1.0 model: '+assertions+' assertions; 890 coins and 3 crystals max/week; migration, pending, reload, rollback, duplicate claims PASS');
const full={daily:['spear','bomb','scarab','combo','crate','ice','noExtra','hard'],weekly:['spear','bomb','scarab','combo','crate','ice','noExtra','hard']};
const captured=new Set();
for(let offset=1;offset<=8;offset++){
 const day=start+offset,wk=week+offset;
 let v=createMissions(day-1,wk-1,false,false);
 v=rollMissions(v,day,wk,full);
 const variant=v.daily.variant;captured.add(variant);
 eq(missionRows(v,'daily').reduce((n,r)=>n+r.coins,0),90);
 eq(missionRows(v,'weekly').reduce((n,r)=>n+r.coins,0),260);
 const chosen=missionRows(v,'daily')[2];
 const base=v;
 v=recordMissionOutcome(v,day,wk,'loss',false,0,{[variant]:1000});eq(v.daily.gameplay,0);
 v=recordMissionOutcome(v,day,wk,'win',false,3,{[variant]:1000});eq(v.daily.gameplay,0);
 v=recordMissionOutcome(v,day,wk,'win',true,3,{[variant]:-1});eq(v.daily.gameplay,0);
 v=recordMissionOutcome(v,day,wk,'win',true,3,{[variant]:1e9});eq(v.daily.gameplay,0);
 for(let i=0;i<chosen.target;i++)v=recordMissionOutcome(v,day,wk,'win',true,3,{[variant]:1});eq(v.daily.gameplay,chosen.target);
 eq(missionRows(v,'daily')[2].status,'ready');
 const same=rollMissions(v,day,wk,{daily:[],weekly:[]});eq(same,v);
 eq(restoreMissions(JSON.parse(JSON.stringify(v)),day,wk,full),v);
 const p=rollMissions(v,day+1,wk+1,full);
 const old=missionRows(p,'daily').find(r=>r.pending&&r.slot===2);
 eq(old.title,chosen.title);eq(old.target,chosen.target);eq(old.coins,30);
 const restored=restoreMissions(JSON.parse(JSON.stringify(p)),day+1,wk+1,full);eq(restored,p);
 const claim=takeMission(restored,old,day+1,wk+1);eq(claim.coins,30);eq(takeMission(claim.state,old,day+1,wk+1),undefined);
}
eq(captured.size,8);
let unavailable=rollMissions(createMissions(start,week,false,false),start+1,week+1,{daily:['noExtra'],weekly:[]});
eq(unavailable.daily.variant,'noExtra');eq(unavailable.weekly.variant,undefined);
let budget=createMissions(start-1,week-1,false,false),paid=0,paidCrystals=0;
for(let i=0;i<7;i++){
 budget=rollMissions(budget,start+i,week,full);
 for(let j=0;j<6;j++)budget=recordMissionOutcome(budget,start+i,week,'win',true,3,Object.fromEntries(full.daily.map(k=>[k,k==='noExtra'||k==='hard'?1:40])));
 const out=payAll(budget,start+i,week);budget=out.s;paid+=out.coins;paidCrystals+=out.crystals;
}
eq(paid,890);eq(paidCrystals,3);
console.log('Missions 1.1 gameplay rotation: '+assertions+' total assertions; all eight variants, stable assignments, pending receipt, no loss/replay progress and unchanged budget PASS');

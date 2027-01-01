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

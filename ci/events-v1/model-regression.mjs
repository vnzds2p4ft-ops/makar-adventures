import assert from 'node:assert/strict';
import {createSeason,cloneSeason,restoreSeason,rollSeason,recordSeason,eventCards,pendingEventStages,takeSeason,seasonReady,seasonModern,cycleOf,cycleEnd,DAY} from './EventSeason.ts';
let checks=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++};
const ok=v=>{assert.ok(v);checks++};
const mon=Date.UTC(2027,0,4),week=cycleOf(mon);
eq(cycleEnd(week),mon+7*DAY);
for(let w=week;w<week+12;w++){
 const now=cycleEnd(w)-7*DAY, friday=now+4*DAY;
 for(const allowCombo of [false,true]){
  let s=createSeason(w,false,allowCombo);
  eq(eventCards(s,now).length,3);
  eq(eventCards(s,now)[2].locked,true);
  let cards=eventCards(s,now);
  eq(cards.flatMap(c=>c.stages).reduce((a,b)=>a+b.coins,0),550);
  eq(cards.flatMap(c=>c.stages).reduce((a,b)=>a+b.crystals,0),3);
  eq(recordSeason(s,now,false,3,{combo:100,noExtra:1}),s);
  eq(recordSeason(s,now-DAY,true,3,{}),s);
  for(let i=0;i<9;i++)s=recordSeason(s,now,true,3,{combo:3,noExtra:1});
  eq(s.current.weekend.value,0);
  eq(eventCards(s,now)[0].stages.map(r=>r.status),['ready','ready','ready']);
  eq(eventCards(s,now)[1].stages.map(r=>r.status),['ready','ready','ready']);
  const t=eventCards(s,now)[0].stages[0],claim=takeSeason(s,t,now);
  ok(claim);eq(claim.coins,30);eq(s.current.race.claimed,[]);
  s=claim.season;eq(takeSeason(s,t,now),undefined);
  eq(takeSeason(s,t,now-DAY),undefined);
  eq(takeSeason(s,{week:w,mode:'race',stage:3},now),undefined);
  for(let i=0;i<5;i++)s=recordSeason(s,friday,true,3,{combo:3,noExtra:1});
  eq(eventCards(s,friday)[2].stages.map(r=>r.status),['ready','ready','ready']);
  ok(seasonReady(s,friday));
  const copy=cloneSeason(s);copy.current.race.claimed.push(2);eq(s.current.race.claimed,[0]);
  eq(restoreSeason(JSON.parse(JSON.stringify(s)),w,allowCombo),s);
  s=rollSeason(s,w+1,allowCombo);eq(s.current.race.value,0);
  eq(pendingEventStages(s).length,8);eq(rollSeason(s,w-1,false),s);
  const earned=pendingEventStages(s);let total=30;
  for(const row of earned){const t=takeSeason(s,row,cycleEnd(w));ok(t);s=t.season;total+=t.coins;eq(takeSeason(s,row,cycleEnd(w)),undefined)}
  eq(total,550);eq(pendingEventStages(s).length,0);
 }
}
let legacy=createSeason(week,true,true);
eq(seasonModern(legacy,week),false);eq(eventCards(legacy,mon).length,0);
eq(recordSeason(legacy,mon,true,3),legacy);
legacy=rollSeason(legacy,week+1,false);ok(seasonModern(legacy,week+1));
eq(restoreSeason({version:2},week,false),undefined);
let bad=createSeason(week,false,false);bad.current.race.value=999;bad.current.race.claimed=[0,0,2];bad.pending=[{week,mode:'race',stage:0},{week:week-1,mode:'race',stage:1}];
bad=restoreSeason(bad,week,false);eq(bad.current.race,{value:0,claimed:[]});eq(bad.pending,[]);
console.log('Events 1.0 model: '+checks+' assertions; 12-week rotation, weekend boundary, fixed caps, immutable claims, restart, migration and rollback PASS');

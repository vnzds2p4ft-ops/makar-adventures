const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {Economy,ECONOMY_KEY}=require('../src/match3/Economy.ts');
const {eventCards,pendingEventStages,cycleOf}=require('../src/match3/EventSeason.ts');
const {craftedActivityRows}=require('../src/match3/AdventureCraftedActivities.ts');
let checks=0;const eq=(a,b)=>{assert.deepEqual(a,b);checks++},ok=v=>{assert.ok(v);checks++};
const monday=Date.UTC(2027,0,4,9),day=86400000;
function setup(){let now=monday,fail=false;const data=new Map(),store={getItem:k=>data.get(k)??null,setItem:(k,v)=>{if(fail)throw Error('blocked');data.set(k,v)}};
 return {store,make:()=>new Economy(store,()=>now),advance:n=>now+=n*day,now:()=>now,fail:v=>fail=v};}
const details={difficulty:'easy',first:true,stars:3,chapter:false,campaignReward:true,settlementVersion:2,missionGameplay:{combo:3,extraMoves:false}};
const run=(e,id)=>{const a=e.begin(id);ok(a);ok(e.finish(a,true,details));return a};
let t=setup(),e=t.make();
ok(e.activateMissions());ok(e.activateEventsV1());eq(e.snapshot().eventSeason.current.race.value,0);
const a=e.begin(0);eq(e.finish(a,true,details),undefined);eq(e.snapshot().eventSeason.current.race.value,0);
run(e,1);run(e,1);eq(e.snapshot().eventSeason.current.race.value,1);
const b=e.begin(2);ok(b);t.fail(true);eq(e.finish(b,true,details),undefined);eq(e.snapshot().eventSeason.current.race.value,1);
t.fail(false);ok(e.finish(b,true,details));eq(e.finish(b,true,details),undefined);eq(e.snapshot().eventSeason.current.race.value,2);
const row=eventCards(e.snapshot().eventSeason,t.now())[0].stages[0];eq(row.status,'ready');
const stale=t.make(),before=e.snapshot().coins;t.fail(true);eq(e.claimEventStage(row),false);eq(e.snapshot().coins,before);
t.fail(false);eq(e.claimEventStage(row),true);eq(stale.claimEventStage(row),false);eq(e.snapshot().coins,before+30);
eq(e.claimEventStage(row),false);eq(e.claimEvent('race'),false);eq(e.snapshot().events.counts.race,0);
eq(craftedActivityRows(e.snapshot(),t.now(),'tournament','chests').length,0);
t.advance(4);for(let id=3;id<=7;id++)run(e,id);
eq(eventCards(e.snapshot().eventSeason,t.now())[2].stages.map(r=>r.status),['ready','ready','ready']);
const snap=e.snapshot();snap.eventSeason.current.race.claimed.push(2);eq(e.snapshot().eventSeason.current.race.claimed,[0]);
t.advance(3);e=t.make();const pending=pendingEventStages(e.snapshot().eventSeason);ok(pending.length>=5);
for(const r of pending){const before=e.snapshot();eq(e.claimEventStage(r),true);eq(e.snapshot().coins,before.coins+r.coins);eq(e.snapshot().crystals,before.crystals+r.crystals);eq(e.claimEventStage(r),false)}
eq(pendingEventStages(t.make().snapshot().eventSeason).length,0);eq(e.snapshot().eventSeason.current.race.value,0);
// Existing progress remains eligible to claim using the exact legacy reward.
t=setup();e=t.make();for(let id=1;id<=5;id++)run(e,id);
ok(e.activateEventsV1());eq(eventCards(e.snapshot().eventSeason,t.now()).length,0);eq(e.snapshot().eventSeason.start,cycleOf(t.now())+1);
const old=e.snapshot().coins;eq(e.claimEvent('race'),true);eq(e.snapshot().coins,old+250);
t.advance(7);e=t.make();eq(eventCards(e.snapshot().eventSeason,t.now()).length,3);eq(e.claimEvent('race'),false);
eq(e.snapshot().eventSeason.current.race.value,0);
console.log('Events 1.0 real wallet: '+checks+' assertions; migration, first victory, practice/replay, storage retry, refresh and single payout PASS');

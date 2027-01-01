// Actual generated Economy class and campaign tier, not an imitation wallet.
const assert=require('node:assert/strict'),fs=require('node:fs');
if(!process.env.MISSIONS_LOCAL_NATIVE){
 const ts=require(process.env.TYPESCRIPT_PATH||'typescript');
 require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
}
const {Economy,ECONOMY_KEY}=require('../src/match3/Economy.ts');
const {missionRows,missionReady}=require('../src/match3/MissionModel.ts');
const {craftedActivityRows}=require('../src/match3/AdventureCraftedActivities.ts');
const {weekOf}=require('../src/match3/Events.ts');
let n=0;function eq(a,b){assert.deepEqual(a,b);n++}function ok(v){assert.ok(v);n++}
const DAY=86400000,MON=Date.UTC(2027,0,4,9);
const setup=(now=MON)=>{
 let t=now,fail=false;const data=new Map();
 const store={getItem:k=>data.get(k)??null,setItem:(k,v)=>{if(fail)throw Error('storage fail');data.set(k,v)}};
 return {store,data,clock:()=>t,advance:days=>t+=days*DAY,setFail:x=>fail=x,make:()=>new Economy(store,()=>t)};
};
const details=(stars=3,first=true)=>({difficulty:'easy',first,stars,chapter:false,campaignReward:true,settlementVersion:2,missionGameplay:{spear:12,bomb:8,scarab:5,combo:5,crate:16,ice:24,extraMoves:false}});
function win(e,id,stars=3,first=true){const a=e.begin(id);ok(a);ok(e.finish(a,true,details(stars,first)));return a}
let x=setup(),e=x.make();
ok(e.activateMissions());eq(e.snapshot().coins,0);eq(e.snapshot().missions.daily.wins,0);
const noTicket=e.finish({id:1,reserved:true,practice:false},true,details());eq(noTicket,undefined);
const practice=e.begin(0);eq(e.finish(practice,true,details()),undefined);eq(e.snapshot().missions.daily.wins,0);
win(e,1);win(e,1,3,true);eq(e.snapshot().missions.daily.wins,1);eq(e.snapshot().missions.weekly.wins,1);
win(e,2);eq(e.snapshot().missions.daily.wins,2);eq(e.snapshot().missions.daily.streak,1);
const q=missionRows(e.snapshot().missions,'daily').find(r=>r.slot===0);ok(q.status==='ready');
const before=e.snapshot().coins;const second=x.make();
x.setFail(true);eq(e.claimMission(q),false);eq(e.snapshot().coins,before);eq(missionRows(e.snapshot().missions,'daily')[0].status,'ready');
x.setFail(false);eq(e.claimMission(q),true);eq(e.snapshot().coins,before+15);eq(e.claimMission(q),false);eq(second.claimMission(q),false);
eq(e.claimQuest(),false);eq(e.claimEvent('treasure'),false);
eq(craftedActivityRows(e.snapshot(),x.clock(),'tasks','chests').filter(r=>r.id==='quest'||r.id==='treasure').length,0);
const snap=e.snapshot();snap.missions.daily.wins=100;snap.missions.daily.claimed.length=0;eq(e.snapshot().missions.daily.wins,2);
const durable=e.begin(3);ok(durable);x.setFail(true);const old=e.snapshot();eq(e.finish(durable,true,details()),undefined);eq(e.snapshot().missions,old.missions);eq(e.snapshot().coins,old.coins);
x.setFail(false);ok(e.finish(durable,true,details()));eq(e.snapshot().missions.daily.wins,3);eq(e.finish(durable,true,details()),undefined);
const loss=e.begin(4);e.finish(loss,false);eq(e.snapshot().missions.daily.streak,0);
const abandon=e.begin(4);e.abandon(abandon);eq(e.snapshot().missions.daily.streak,0);
eq(e.snapshot().rewards.wins,0);eq(e.snapshot().events.counts.treasure,0);ok(e.snapshot().events.counts.race>=3);
x.advance(1);e=x.make();const pending=missionRows(e.snapshot().missions,'daily').filter(r=>r.pending);ok(pending.length>=1);const pendingBefore=e.snapshot().coins;
for(const r of pending){eq(e.claimMission(r),true);eq(e.claimMission(r),false)}
eq(e.snapshot().coins,pendingBefore+pending.reduce((a,r)=>a+r.coins,0));eq(e.snapshot().missions.daily.wins,0);
// Full seven-day live campaign sequence: cap is independent of base first-win income.
x=setup();e=x.make();ok(e.activateMissions());let earned=0,crystals=0,id=1;
for(let day=0;day<7;day++){
 if(day)x.advance(1);
 for(let i=0;i<6;i++)win(e,id++);
 for(const kind of ['daily','weekly'])for(const row of missionRows(e.snapshot().missions,kind)){
  if(row.status!=='ready')continue;
  const b=e.snapshot();eq(e.claimMission(row),true);const a=e.snapshot();
  eq(a.coins-b.coins,row.coins);eq(a.crystals-b.crystals,row.crystals);
  earned+=a.coins-b.coins;crystals+=a.crystals-b.crystals;
 }
 // Legacy quest/treasure never generate overlap or rollover rewards.
 eq(e.claimQuest(),false);eq(e.claimEvent('treasure'),false);eq(e.snapshot().rewards.wins,0);eq(e.snapshot().events.counts.treasure,0);
 e=x.make();
}
eq(earned,890);eq(crystals,3);eq(missionReady(e.snapshot().missions),false);eq(e.snapshot().missions.weekly.days,7);
x.advance(1);e=x.make();eq(e.snapshot().pendingRewards?.some(r=>r.id==='quest'||r.id==='treasure')??false,false);eq(e.snapshot().missions.weekly.wins,0);
// Existing daily and weekly task progress is not forfeited, and never double pays.
x=setup();e=x.make();win(e,1);win(e,2);const oldDay=e.snapshot().rewards.day,oldWeek=e.snapshot().events.week;
ok(e.activateMissions());eq(missionRows(e.snapshot().missions,'daily').length,0);eq(missionRows(e.snapshot().missions,'weekly').length,0);
win(e,3);win(e,4);eq(e.snapshot().rewards.wins,3);eq(e.snapshot().events.counts.treasure,12);
eq(craftedActivityRows(e.snapshot(),x.clock(),'tasks','chests').filter(r=>r.status==='ready').length,2);
x.advance(1);e=x.make();ok(e.snapshot().pendingRewards.some(r=>r.id==='quest'&&r.period===oldDay));
const b=e.snapshot().coins;eq(e.claimPendingReward('quest',oldDay),true);eq(e.snapshot().coins,b+100);eq(e.claimPendingReward('quest',oldDay),false);
eq(missionRows(e.snapshot().missions,'daily').length,4);eq(missionRows(e.snapshot().missions,'weekly').length,0);
x.advance(6);e=x.make();ok(e.snapshot().pendingRewards.some(r=>r.id==='treasure'&&r.period===oldWeek));
const beforeWeekly=e.snapshot();eq(e.claimPendingReward('treasure',oldWeek),true);eq(e.snapshot().coins,beforeWeekly.coins+300);eq(e.snapshot().crystals,beforeWeekly.crystals+3);eq(e.claimPendingReward('treasure',oldWeek),false);
eq(missionRows(e.snapshot().missions,'weekly').length,5);eq(e.claimEvent('treasure'),false);
// Daily gift and other event wallets are still independent.
const giftBefore=e.snapshot().coins;eq(e.claimDaily(),true);eq(e.snapshot().coins,giftBefore+50);
console.log('Missions 1.0 actual wallet: '+n+' assertions; real first wins, atomic failure/retry, replay, migration, pending, reload, other rewards and cap PASS');
// Actual wallet: gameplay stats are committed with the current attempt, not the displayed UI.
const {MissionGameplay,availableGameplay,settleGameplay}=require('../src/match3/MissionGameplay.ts');
const {gameplayMetrics,gameplayTarget}=require('../src/match3/MissionModel.ts');
const tracker=new MissionGameplay();
tracker.created('special-row');tracker.created('special-column');tracker.created('special-blast');
tracker.activated('special-blast');tracker.activated('special-tnt');
tracker.activated('special-snitch-green');tracker.activated('special-snitch-gold');
tracker.combined();tracker.destroyed('crate');tracker.destroyed('v2-crate');tracker.destroyed('ice');tracker.destroyed('v2-iceV2');tracker.destroyed('vine');
eq(tracker.snapshot(),{extraMoves:false,spear:2,bomb:1,scarab:2,combo:1,crate:2,ice:2});
const frozen=tracker.snapshot();tracker.extraMoves();eq(frozen.extraMoves,false);eq(settleGameplay(tracker.snapshot(),false,true).noExtra,undefined);eq(settleGameplay(frozen,true,false).noExtra,undefined);eq(settleGameplay(frozen,false,true).hard,1);
eq(settleGameplay(undefined,false,true),{});eq(settleGameplay({bomb:-1,scarab:NaN,combo:9999,extraMoves:false},false,false),{noExtra:1});
tracker.reset();eq(tracker.snapshot(),{extraMoves:false});
const early=availableGameplay({});ok(!early.daily.includes('spear')&&!early.daily.includes('crate')&&!early.daily.includes('ice'));
const stars={};for(let i=1;i<=200;i++)stars[i]=3;
eq(availableGameplay(stars),{daily:[],weekly:[]});
const seen={daily:new Set(),weekly:new Set()};const progress={};
for(let i=1;i<=200;i++){
 const available=availableGameplay(progress);
 for(const kind of ['daily','weekly'])for(const metric of available[kind])seen[kind].add(metric);
 progress[i]=3;
}
eq([...seen.daily].sort(),[...gameplayMetrics].sort());eq([...seen.weekly].sort(),[...gameplayMetrics].sort());
function withVariant(metric){
 const t=setup(),wallet=t.make();ok(wallet.activateMissions());const st=wallet.snapshot();
 st.missions.daily.variant=metric;st.missions.daily.gameplay=0;st.coins=1000;
 t.store.setItem(ECONOMY_KEY,JSON.stringify(st));return {t,e:t.make()};
}
for(const metric of gameplayMetrics){
 const {t,e}=withVariant(metric);const a=e.begin(8);ok(a);
 // Actual campaign loss does not bank work.
 e.finish(a,false);eq(e.snapshot().missions.daily.gameplay,0);
 const practice=e.begin(0);eq(e.finish(practice,true,details()),undefined);eq(e.snapshot().missions.daily.gameplay,0);
 const receipt=e.begin(8);const stat=details();const expected=metric==='noExtra'||metric==='hard'?1:gameplayTarget('daily',metric);
 t.setFail(true);eq(e.finish(receipt,true,stat),undefined);eq(e.snapshot().missions.daily.gameplay,0);
 // A retried client payload cannot change the original stored pending victory.
 const retry={...details(),missionGameplay:{extraMoves:true}};
 t.setFail(false);ok(e.finish(receipt,true,retry));eq(e.snapshot().missions.daily.gameplay,expected);
 eq(e.finish(receipt,true,stat),undefined);
 const repeat=e.begin(8);ok(e.finish(repeat,true,details()));eq(e.snapshot().missions.daily.gameplay,expected);
 eq(t.make().snapshot().missions.daily.gameplay,expected);
}
{
 const {e}=withVariant('noExtra');const a=e.begin(1);ok(e.buyContinue(a,1));ok(e.finish(a,true,details()));eq(e.snapshot().missions.daily.gameplay,0);
 const b=e.begin(2);ok(e.finish(b,true,{...details(),missionGameplay:{extraMoves:true}}));eq(e.snapshot().missions.daily.gameplay,0);
 const c=e.begin(3);ok(e.finish(c,true,{...details(),missionGameplay:undefined}));eq(e.snapshot().missions.daily.gameplay,0);
 win(e,4);eq(e.snapshot().missions.daily.gameplay,1);
}
{
 const {e}=withVariant('hard');win(e,1);eq(e.snapshot().missions.daily.gameplay,0);win(e,8);eq(e.snapshot().missions.daily.gameplay,1);
}
console.log('Missions 1.1 gameplay wallet: '+n+' total assertions; real settlement retry, assisted win, authoritative difficulty, practice/replay/loss isolation, availability PASS');

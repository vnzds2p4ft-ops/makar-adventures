const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {AnalyticsV1,ANALYTICS_KEY}=require('../src/match3/AnalyticsV1.ts');
const {Economy,ECONOMY_KEY}=require('../src/match3/Economy.ts');
const {localAnalyticsEnabled}=require('../src/utils/AnalyticsDiagnostics.ts');
const {eventCards}=require('../src/match3/EventSeason.ts');
let checks=0;const eq=(a,b)=>{assert.deepEqual(a,b);checks++},ok=v=>{assert.ok(v);checks++};
const day=86400000,base=Date.UTC(2027,0,4,9);
function setup(){
 let now=base,blocked='',data=new Map();
 const store={getItem:k=>data.get(k)??null,setItem:(k,v)=>{if(k===blocked)throw Error('write blocked');data.set(k,v)},removeItem:k=>data.delete(k)};
 return {store,clock:()=>now,move:n=>now+=n,block:k=>blocked=k,analytics:()=>new AnalyticsV1(store,()=>now),wallet:()=>new Economy(store,()=>now)};
}
const details={difficulty:'easy',first:true,stars:3,chapter:false,campaignReward:true,settlementVersion:2,missionGameplay:{extraMoves:false}};
for(const q of ['', '?analytics=0','?analytics=yes','?analytics=1&qaLevel=1','?analytics=1&qaPlay=1'])eq(localAnalyticsEnabled('https://example.test/'+q),false);
eq(localAnalyticsEnabled('https://example.test/?analytics=1'),true);eq(localAnalyticsEnabled('bad url'),false);
// Ordinary wallet has no collection at all.
let t=setup(),e=t.wallet();let ticket=e.begin(1);ok(ticket);ok(e.finish(ticket,true,details));eq(t.store.getItem(ANALYTICS_KEY),null);
t=setup();e=t.wallet();const a=t.analytics();e.installAnalytics(a);a.visit();a.visit();eq(Object.values(a.report().days)[0].visits,1);eq(a.report().retention,{D1:null,D7:null,D30:null});eq(a.report().winRate,null);
ok(e.activateMissions());ok(e.activateEventsV1());
ticket=e.begin(0);ok(ticket);e.analyticsBonus('activated','special-blast');e.analyticsCombination();e.analyticsTutorial('shown');e.finish(ticket,true,details);eq(a.report().totals.starts,0);eq(a.report().activated.bomb,0);
ticket=e.begin(1);ok(ticket);eq(e.begin(2),undefined);
e.analyticsTutorial('accepted');e.analyticsTutorial('shown');e.analyticsTutorial('shown');e.analyticsTutorial('skipped');e.analyticsTutorial('accepted');
for(const name of ['special-row','special-column','special-blast','special-tnt','special-colour','special-snitch-green','special-snitch-gold','special-super-colour','untrusted-id']){e.analyticsBonus('formed',name);e.analyticsBonus('activated',name)}
e.analyticsCombination();e.analyticsAssistance();t.move(30000);
const before=e.snapshot().coins;t.block(ECONOMY_KEY);eq(e.finish(ticket,true,details),undefined);eq(a.report().totals.wins,0);eq(a.report().currency.victory.coinsIn,0);
t.block('');const reward=e.finish(ticket,true,details);ok(reward);eq(e.finish(ticket,true,details),undefined);
let r=a.report();eq(r.totals.starts,1);eq(r.totals.wins,1);eq(r.totals.firstWins,1);eq(r.totals.stars,3);eq(r.totals.assisted,1);eq(r.totals.seconds,30);eq(r.totals.timed,1);eq(r.winRate,1);eq(r.currency.victory.coinsIn,e.snapshot().coins-before);eq(r.currency.victory.transactions,1);
eq(r.totals.tutorialShown,1);eq(r.totals.tutorialSkipped,1);eq(r.totals.tutorialAccepted,0);eq(r.totals.combinations,1);eq(r.formed,{spear:2,bomb:1,tnt:1,sphere:1,scarab:2,crystalSphere:1});eq(r.activated,r.formed);
e.analyticsBonus('activated','special-row');eq(a.report().activated.spear,2);
ticket=e.begin(1);ok(ticket);t.move(2000);ok(e.finish(ticket,true,details));r=a.report();eq(r.totals.replays,1);eq(r.totals.firstWins,1);eq(r.totals.wins,2);eq(r.currency.victory.transactions,1);
ticket=e.begin(2);ok(ticket);t.move(5000);e.finish(ticket,false);e.finish(ticket,false);eq(a.report().totals.losses,1);eq(a.report().winRate,2/3);
ticket=e.begin(2);ok(ticket);t.move(6000);e.abandon(ticket);e.abandon(ticket);eq(a.report().totals.exits,1);eq(a.report().exitRate,1/4);
ticket=e.begin(2);ok(ticket);e.cancel(ticket);e.cancel(ticket);eq(a.report().totals.cancelled,1);eq(a.report().totals.timed,4);
ticket=e.begin(2);ok(ticket);ok(e.finish(ticket,true,details));const race=eventCards(e.snapshot().eventSeason,t.clock())[0].stages[0];ok(e.claimEventStage(race));eq(e.claimEventStage(race),false);eq(a.report().currency.event.coinsIn,30);eq(a.report().currency.event.transactions,1);
const dailyBefore=e.snapshot().coins;ok(e.claimDaily());eq(e.claimDaily(),false);eq(a.report().currency.daily.coinsIn,e.snapshot().coins-dailyBefore);
ok(e.buy('life1'));eq(a.report().currency.shop.coinsOut,90);
const walletBefore=e.snapshot();t.block(ANALYTICS_KEY);ticket=e.begin(3);ok(ticket);ok(e.finish(ticket,true,details));ok(e.snapshot().coins>walletBefore.coins);ok(a.report().storageFailures>=2);t.block('');
const saved=t.analytics().report();eq(saved.totals.wins,3);eq(saved.currency.event.coinsIn,30);
// Paid continue is accounted only when the exact native offer commits.
t=setup();t.store.setItem(ECONOMY_KEY,JSON.stringify({coins:1000}));e=t.wallet();const funded=t.analytics();e.installAnalytics(funded);
ticket=e.begin(1);ok(ticket);e.analyticsTutorial('shown');e.analyticsTutorial('accepted');
t.block(ECONOMY_KEY);eq(e.buyContinue(ticket,1),false);eq(funded.report().currency.continue.coinsOut,0);
t.block('');ok(e.buyContinue(ticket,1));eq(e.buyContinue(ticket,1),false);eq(funded.report().currency.continue.coinsOut,250);eq(funded.report().currency.continue.transactions,1);
ok(e.finish(ticket,true,details));eq(funded.report().totals.assisted,1);eq(funded.report().totals.tutorialAccepted,1);
// Native mini-treasure settlement must use the exact credited amount and persist once.
t=setup();e=t.wallet();const treasureAnalytics=t.analytics();e.installAnalytics(treasureAnalytics);
ticket=e.begin(5);ok(ticket);ok(e.finish(ticket,true,details));t.store.setItem('makar.campaign.completed.v2','[1,2,3,4,5]');
t.block(ECONOMY_KEY);eq(e.claimMiniTreasure(5,['drain','gold','chest']),undefined);eq(treasureAnalytics.report().currency.treasure.transactions,0);
t.block('');eq(e.claimMiniTreasure(5,['drain','gold','chest']),10);eq(e.claimMiniTreasure(5,['drain','gold','chest']),undefined);
eq(treasureAnalytics.report().currency.treasure.coinsIn,10);eq(treasureAnalytics.report().currency.treasure.transactions,1);
// Local return-day flags, no population metrics or identities, bounded history.
t=setup();let m=t.analytics();m.visit();
for(const n of [1,6,23,20]){t.move(n*day);m=t.analytics();m.visit()}
r=m.report();eq(r.retention,{D1:true,D7:true,D30:true});ok(Object.keys(r.days).length<=45);ok(!Object.hasOwn(r.days,String(Math.floor(base/day))));
t.move(-5*day);m.visit();eq(m.report().retention,{D1:true,D7:true,D30:true});
const raw=JSON.parse(t.store.getItem(ANALYTICS_KEY));raw.email='not-collected';raw.levels['999']={starts:10};raw.levels['1']={starts:-3,name:'not-collected'};raw.currency.fake={coinsIn:100};t.store.setItem(ANALYTICS_KEY,JSON.stringify(raw));m.error();r=m.report();eq(r.levels['1'].starts,0);ok(!r.levels['999']);ok(!r.currency.fake);ok(!JSON.stringify(r).includes('not-collected'));ok(!t.store.getItem(ANALYTICS_KEY).includes('not-collected'));
const unrelated=t.store.getItem(ECONOMY_KEY);ok(m.clear());eq(t.store.getItem(ANALYTICS_KEY),null);eq(t.store.getItem(ECONOMY_KEY),unrelated);eq(m.report().totals.starts,0);
for(let level=1;level<=200;level++){m.start(level,false);m.finish(level,'wins',{stars:2,first:true,assisted:false})}
r=m.report();eq(Object.keys(r.levels).length,200);eq(r.totals.starts,200);eq(r.totals.wins,200);ok(t.store.getItem(ANALYTICS_KEY).length<100000);
m.start(201,false);m.finish(201,'wins');eq(m.report().totals.starts,200);
const game=path.join(__dirname,'../src/screens/GameScreen.ts'),init=path.join(__dirname,'../src/utils/economy.ts');
if(fs.existsSync(game)){
 const source=fs.readFileSync(game,'utf8'),wiring=fs.readFileSync(init,'utf8');
 for(const k of ['analyticsBonus','analyticsCombination','analyticsAssistance','analyticsTutorial'])ok(source.includes(k));
 ok(wiring.includes('if (!playtestActive()) economy.installAnalytics(installLocalAnalytics(store))'));
}
console.log('Analytics 1.0: '+checks+' assertions; native admission/results, practice isolation, wallet receipts, bonus counters, onboarding, retention, privacy and storage failure PASS');

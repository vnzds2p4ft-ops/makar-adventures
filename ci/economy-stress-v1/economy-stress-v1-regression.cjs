// Reproducible screening: actual Economy and CampaignProgress on isolated storage,
// with resampled prior board-probe outcomes. Never accesses a player's storage.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{stripTypeScriptTypes}=require('node:module');
const root=process.env.LEVEL_BALANCE_ROOT||path.resolve(__dirname,'..');
const ci=process.env.ECON_STRESS_CI||path.resolve(__dirname,'../../ci/economy-stress-v1');
const curveDir=process.env.DIFFICULTY_CURVE_CI||path.resolve(ci,'../difficulty-curve-v1');
const balanceDir=process.env.LEVEL_BALANCE_CI||path.resolve(ci,'../level-balance-v1');
const {definition,hash,C,runtimeModule}=require(path.join(balanceDir,'probe.cjs'));
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const trial=read(path.join(ci,'trials.json')),plan=read(path.join(curveDir,'curve.json')),evidence=read(path.join(curveDir,'evidence.json')).levels;
function pure(name,bindings={},additional=[]){
 let s=fs.readFileSync(path.join(root,'src/match3',name+'.ts'),'utf8');
 const names=[...new Set([...s.matchAll(/^export\s+(?:const|let|class|function)\s+(\w+)/gm)].map(m=>m[1]).concat(additional))];
 s=s.replace(/^import\s[\s\S]*?;\s*$/gm,'').replace(/^export\s+/gm,'');
 return new Function(...Object.keys(bindings),stripTypeScriptTypes(s,{mode:'transform'})+'\nreturn {'+names.join(',')+'};')(...Object.values(bindings));
}
const events=runtimeModule('Events')??pure('Events');
const painting=runtimeModule('PaintingAdventure')??pure('PaintingAdventure');
const treasure=runtimeModule('TreasureModel')??pure('TreasureModel');
const core=runtimeModule('Economy')??pure('Economy',{...events,...painting,...treasure},['CONTINUE_MOVES']);
const {CampaignProgress}=runtimeModule('CampaignProgress')??pure('CampaignProgress');
const {Economy,ECONOMY_KEY,MAX_LIVES,CONTINUE_MOVES,continuePrice,gradeWin,SHOP,MILESTONES,PAINTING_REWARD_COINS,LIFE_INTERVAL}=core;
const {EVENTS,eventIds}=events;
const {treasureReward,treasurePuzzle,treasureReceipt,validateTreasure}=treasure;
const game=fs.readFileSync(path.join(root,'src/screens/GameScreen.ts'),'utf8');
// This is the existing settlement contract, not a proposed new reward policy.
assert.match(game,/difficulty:\s*spec\.hard\s*\?\s*['"]hard['"]\s*:\s*\(?\s*spec\.obstacles\.length\s*\|\|\s*this\.obstaclesV2\.active\s*\)?\s*\?\s*['"]medium['"]\s*:\s*['"]easy['"]/s);
assert.match(game,/chapter:\s*spec\.id\s*===\s*chapterSize/);
assert.match(game,/gradeWin\(this\.level\.moves,\s*spec\.moves\)/);
assert.equal(trial.curveSha256,crypto.createHash('sha256').update(fs.readFileSync(path.join(curveDir,'curve.json'))).digest('hex'));
assert.equal(plan.length,200);assert.equal(trial.levels.length,200);assert.equal(C.campaignSize,200);
assert.equal(MAX_LIVES,5);assert.equal(CONTINUE_MOVES,5);assert.deepEqual([1,2,3].map(continuePrice),[250,350,450]);
assert.equal(SHOP.refill.price,300);assert.equal(SHOP.unlimited15.price,400);assert.equal(PAINTING_REWARD_COINS,150);
const levels=trial.levels.map((row,k)=>{
 const p=plan[k],e=evidence[k],d=definition(k+1),stats=e.followup||e.initial;
 assert.equal(row.id,k+1);assert.equal(row.moves,p.moves);assert.equal(row.tier,p.tier);assert.equal(row.seedOffset,stats.seedOffset);
 assert.equal(hash(C.campaignLevel(row.id)),e.baselineHash);
 assert.equal(d.encounter?.mode??null,p.mode);assert.equal(d.hard,p.mechanicalHard);
 for(const [policy,s] of Object.entries(stats.stats)){
  const a=row.samples[policy];assert.equal(a.length,s.trials);
  assert.ok(a.every(n=>n===null||Number.isInteger(n)&&n>=1&&n<=trial.cap));
  assert.equal(a.filter(n=>n!==null&&n<=p.moves).length,s.withinBudget);
  assert.equal(a.filter(n=>n!==null).length,s.completedByCap);
 }
 return {...row,difficulty:d.hard?'hard':d.obstacles.length||d.encounter?'medium':'easy'};
});
const rawCampaign=fs.readFileSync(path.join(root,'src/match3/Campaign.ts'),'utf8');
const from=rawCampaign.indexOf('let progress: CampaignProgress | undefined;'),to=rawCampaign.indexOf('let selection:',from);
assert.ok(from>=0&&to>from);
const adapterSource=stripTypeScriptTypes(rawCampaign.slice(from,to).replace(/^export /gm,''),{mode:'transform'});
const newCampaign=new Function('CampaignProgress','ECONOMY_KEY','localStorage','playtestActive',adapterSource+'\nreturn {completedCount,unlockedLevel,unlockAfter,isCompleted};');
const DAY=86400000,MINUTE=60000,START=Date.UTC(2026,11,28,12);
const profiles=[
 {id:'skilled-free',skill:'skilled',offerLimit:0,reserve:0,lives:'wait',rewards:true},
 {id:'casual-free',skill:'casual',offerLimit:0,reserve:0,lives:'wait',rewards:true},
 {id:'casual-minimal',skill:'casual',offerLimit:0,reserve:0,lives:'wait',rewards:false},
 {id:'casual-budget',skill:'casual',offerLimit:1,reserve:500,lives:'wait',rewards:true},
 {id:'casual-spender',skill:'casual',offerLimit:3,reserve:0,lives:'refill-or-unlimited',rewards:true},
 // Sensitivity test, not a measured human skill rate. Deliberately inflate
 // the move demand of the observed casual samples to put genuine wallet pressure on the model.
 {id:'novice-free-stress',skill:'casual',stretch:1.35,offerLimit:0,reserve:0,lives:'wait',rewards:true},
 {id:'novice-spender-stress',skill:'casual',stretch:1.35,offerLimit:3,reserve:0,lives:'refill-or-unlimited',rewards:true},
 {id:'novice-life-spender-stress',skill:'casual',stretch:1.35,offerLimit:0,reserve:0,lives:'refill-or-unlimited',rewards:true},
];
const endChapters=new Map([[30,1],[60,2],[90,3],[120,4],[150,5],[200,6]]);
const seedRng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const totals={};const profileRuns={};let assertions=0;
function eq(a,b,what){assert.equal(a,b,what);assertions++;}
function simulation(profile,index){
 // Same seeds across spending profiles; per-level, per-attempt sampling is paired.
 const draws=levels.map(l=>seedRng((0x6af27813^Math.imul(index+1,0x9e3779b1)^Math.imul(l.id,0x85ebca6b))>>>0));
 let now=START,day=0,sessionEnd=now,id=1,e,campaign;
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 const metric={seed:index+1,completed:0,attempts:0,firstTry:0,firstTryNoContinue:0,losses:0,lifeCharged:0,blockedSessions:0,lifeWaitMs:0,continues:0,deniedOffers:0,refills:0,unlimited:0,spent:0,earned:0,minimumAfterFirstWin:null,zeroBalanceWins:0,days:0,playMs:0,coins:0,crystals:0,stars:0,claims:{daily:0,quest:0,event:0,milestone:0,painting:0,treasure:0,win:0},spending:{continue:0,lives:0},chapterBalances:[],reopens:0};
 const rawLevel=Array.from({length:200},()=>({attempts:0,losses:0,continues:0,denied:0,spent:0}));
 function open(){
  e=new Economy(storage,()=>now);campaign=newCampaign(CampaignProgress,ECONOMY_KEY,storage,()=>false);
  eq(campaign.completedCount(),id-1,'reloaded campaign');
  metric.reopens++;
 }
 function snap(){const s=e.snapshot();assert.ok(s.coins>=0&&s.crystals>=0&&s.lives>=0&&s.lives<=MAX_LIVES);return s;}
 function income(kind,operation,expected){
  const before=snap(),success=operation(),after=snap(),delta=after.coins-before.coins;
  assert.ok(delta>=0);
  if(success===false||success===undefined){eq(delta,0,'rejected reward must not credit');return false;}
  if(expected!==undefined)eq(delta,expected,kind+' exact credit');
  metric.earned+=delta;metric.claims[kind]+=delta;return true;
 }
 function debit(kind,operation,price){
  const before=snap(),success=operation(),after=snap();
  if(success){eq(before.coins-after.coins,price,kind+' exact debit');metric.spent+=price;metric.spending[kind]+=price;}
  else eq(after.coins,before.coins,'failed purchase must not debit');
  return success;
 }
 function claimAvailable(){
  if(!profile.rewards)return;
  let s=snap();
  if(s.rewards.wins>=3&&!s.rewards.questClaimed)assert.ok(income('quest',()=>e.claimQuest(),100));
  for(const key of eventIds)if(s.events.counts[key]>=EVENTS[key].target&&!s.events.claimed.includes(key))
   assert.ok(income('event',()=>e.claimEvent(key),EVENTS[key].coins));
  const vals=Object.values(s.bestStars),stars=vals.reduce((a,b)=>a+b,0);
  for(const [key,rule] of Object.entries(MILESTONES))if(!s.rewards.claimed.includes(key)&&(rule.kind==='stars'?stars:vals.length)>=rule.target)
   assert.ok(income('milestone',()=>e.claimMilestone(key),rule.coins));
  for(const pending of s.pendingRewards??[])assert.ok(income(pending.id==='quest'?'quest':'event',()=>e.claimPendingReward(pending.id,pending.period),pending.id==='quest'?100:EVENTS[pending.id].coins));
 }
 function claimTreasure(level){
  const p=treasurePuzzle(level);if(!p||!profile.rewards)return;
  // Use the current real settlement validation, not a mock treasure payout.
  const steps=['drain','gold',...(p.reward===15?['gold2']:[]),'chest'];
  assert(validateTreasure(level,steps));
  assert.ok(income('treasure',()=>e.claimMiniTreasure(level,steps),treasureReward(level)));
  eq(e.claimMiniTreasure(level,steps),undefined,'treasure cannot repeat');
 }
 const sample=(l)=>{
  const used=l.samples[profile.skill][Math.floor(draws[l.id-1]()*l.samples[profile.skill].length)];
  return used===null?null:Math.ceil(used*(profile.stretch??1));
 };
 for(day=0;day<120&&id<=200;day++){
  now=START+day*DAY;sessionEnd=now+30*MINUTE;metric.days=day+1;open();
  if(profile.rewards)assert.ok(income('daily',()=>e.claimDaily()));
  claimAvailable();
  while(id<=200&&now<sessionEnd){
   let s=snap();
   if(!e.canStart()){
    if(profile.lives==='refill-or-unlimited'){
     const useUnlimited=sessionEnd-now>=12*MINUTE&&s.coins>=SHOP.unlimited15.price;
     if(useUnlimited&&debit('lives',()=>e.buy('unlimited15'),SHOP.unlimited15.price))metric.unlimited++;
     else if(s.coins>=SHOP.refill.price&&debit('lives',()=>e.buy('refill'),SHOP.refill.price))metric.refills++;
    }
    if(!e.canStart()){
     s=snap();
     const wait=Math.max(1,s.nextLifeAt-now);
     metric.lifeWaitMs+=Math.min(wait,sessionEnd-now);
     if(now+wait>=sessionEnd){metric.blockedSessions++;now=sessionEnd;break;}
     now+=wait;continue;
    }
   }
   const l=levels[id-1],m=rawLevel[id-1],used=sample(l);
   eq(campaign.unlockedLevel(),id,'no skipped levels');
   eq(campaign.isCompleted(id),false,'no already-completed first win');
   const ticket=e.begin(id);assert.ok(ticket&&!ticket.practice);
   metric.attempts++;m.attempts++;
   let budget=l.moves,paid=0;
   while((used===null||used>budget)&&paid<profile.offerLimit){
    const offer=paid+1,price=continuePrice(offer);
    if(snap().coins<price+profile.reserve){
     if(snap().coins<price){metric.deniedOffers++;m.denied++;}
     break;
    }
    assert.ok(debit('continue',()=>e.buyContinue(ticket,offer),price),'eligible continue purchase failed');
    metric.continues++;m.continues++;m.spent+=price;budget+=CONTINUE_MOVES;paid++;
   }
   const won=used!==null&&used<=budget;
   // One attempt's duration includes active moves, loading and extra-offer UI.
   const duration=(25+4*(won?used:budget)+3*paid)*1000;
   now+=duration;metric.playMs+=duration;
   const before=snap();
   if(won){
    const stars=gradeWin(budget-used,l.moves);
    const reward=e.finish(ticket,true,{difficulty:l.difficulty,first:true,stars,chapter:id===30});
    assert.ok(reward);
    eq(snap().lives,before.lives,'win must not consume life');
    eq(snap().coins-before.coins,reward.coins,'win credit');
    metric.earned+=reward.coins;metric.claims.win+=reward.coins;
    if(m.attempts===1){metric.firstTry++;if(paid===0)metric.firstTryNoContinue++;}
    campaign.unlockAfter(id);eq(campaign.completedCount(),id,'win must advance once');
    if(profile.rewards){
     claimTreasure(id);
     if(endChapters.has(id))assert.ok(income('painting',()=>e.claimPainting(endChapters.get(id)),PAINTING_REWARD_COINS));
     claimAvailable();
    }
    const balance=snap().coins;
    metric.minimumAfterFirstWin=metric.minimumAfterFirstWin===null?balance:Math.min(balance,metric.minimumAfterFirstWin);
    if(balance===0)metric.zeroBalanceWins++;
    if(endChapters.has(id))metric.chapterBalances.push(balance);
    metric.completed=id;id++;
   }else{
    e.finish(ticket,false);
    const after=snap(),charged=ticket.reserved&&before.unlimitedUntil<=now&&before.lives>0?1:0;
    eq(before.lives-after.lives,charged,'one reserved life on loss');
    eq(after.coins,before.coins,'loss itself does not debit coins');
    eq(campaign.completedCount(),id-1,'failed attempt must not advance');
    metric.losses++;m.losses++;metric.lifeCharged+=charged;
   }
  }
 }
 let final=snap();
 eq(metric.attempts,metric.completed+metric.losses,'attempt accounting');
 eq(final.coins,metric.earned-metric.spent,'entire coin ledger');
 eq(Object.keys(final.bestStars).length,metric.completed,'one star record per unique win');
 eq(campaign.completedCount(),metric.completed,'final campaign count');
 eq(campaign.unlockedLevel(),Math.min(metric.completed+1,200),'final unlocked level');
 eq(CampaignProgress.restoreRecords(CampaignProgress.readRecords(storage)).state.count,metric.completed,'persistent view count');
 if(profile.rewards&&metric.completed===200){
  eq(metric.claims.treasure,465,'40 scheduled treasures');
  eq(metric.claims.painting,900,'six chapter rewards');
  eq(final.rewards.claimed.filter(k=>k.startsWith('atlantis-cache-')).length,40,'40 unique treasure receipts');
  eq(final.rewards.claimed.filter(k=>k.startsWith('painting')).length,6,'six unique chapter receipts');
  eq(e.claimPainting(6),false,'no second chapter payout');
  eq(e.claimMiniTreasure(200,['drain','gold','chest']),undefined,'no second treasure payout');
 }
 // Controlled replay, after virtual next-day refill, must not mint repeat coins.
 if(metric.completed){
  const current=metric.completed;now+=DAY;e=new Economy(storage,()=>now);campaign=newCampaign(CampaignProgress,ECONOMY_KEY,storage,()=>false);
  const previous=e.snapshot(),ticket=e.begin(current);assert.ok(ticket);
  const reward=e.finish(ticket,true,{difficulty:levels[current-1].difficulty,first:false,stars:previous.bestStars[current],chapter:current===30});
  eq(reward.coins,0,'same-grade replay pays zero');campaign.unlockAfter(current);eq(campaign.completedCount(),current,'replay cannot advance');
  eq(e.snapshot().coins,previous.coins,'replay ledger intact');
 }
 metric.coins=final.coins;metric.crystals=final.crystals;
 metric.stars=Object.values(final.bestStars).reduce((a,b)=>a+b,0);
 metric.lifeWaitMinutes=Math.round(metric.lifeWaitMs/MINUTE*10)/10;
 metric.playHours=Math.round(metric.playMs/3600000*100)/100;
 return {metric,rawLevel};
}
const runs=Number(process.env.ECON_STRESS_RUNS||8);
assert.ok(Number.isSafeInteger(runs)&&runs>=1&&runs<=256);
const mean=(values)=>Math.round(values.reduce((a,b)=>a+b,0)/values.length*100)/100;
const pct=(values,p)=>[...values].sort((a,b)=>a-b)[Math.max(0,Math.ceil(p*values.length)-1)];
const keys=['completed','attempts','firstTry','firstTryNoContinue','losses','lifeCharged','blockedSessions','lifeWaitMinutes','continues','deniedOffers','refills','unlimited','spent','earned','minimumAfterFirstWin','zeroBalanceWins','days','playHours','coins','crystals','stars'];
for(const p of profiles){
 const metrics=[],sum=Array.from({length:200},(_,k)=>({id:k+1,attempts:0,losses:0,continues:0,denied:0,spent:0}));
 for(let i=0;i<runs;i++){
  const {metric,rawLevel}=simulation(p,i);metrics.push(metric);
  for(let j=0;j<200;j++)for(const k of Object.keys(rawLevel[j]))sum[j][k]+=rawLevel[j][k];
 }
 profileRuns[p.id]=metrics;
 const completed=metrics.filter(m=>m.completed===200).length;
 const out={completed,runs,mean:Object.fromEntries(keys.map(k=>[k,mean(metrics.map(m=>m[k]??0))])),
  coins:{p10:pct(metrics.map(m=>m.coins),.1),median:pct(metrics.map(m=>m.coins),.5),p90:pct(metrics.map(m=>m.coins),.9)},
  days:{p10:pct(metrics.map(m=>m.days),.1),median:pct(metrics.map(m=>m.days),.5),p90:pct(metrics.map(m=>m.days),.9)},
  claims:Object.fromEntries(Object.keys(metrics[0].claims).map(k=>[k,mean(metrics.map(m=>m.claims[k]))])),
  spending:Object.fromEntries(Object.keys(metrics[0].spending).map(k=>[k,mean(metrics.map(m=>m.spending[k]))])),
  chapterBalances:[0,1,2,3,4,5].map(k=>mean(metrics.map(m=>m.chapterBalances[k]??0))),
  levels:sum};
 // Never mask stalled campaign or negative balance in a simulator.
 assert.equal(completed,runs,'a simulated campaign stalled: '+p.id);
 assert.ok(metrics.every(m=>m.chapterBalances.length===6&&m.coins>=0&&m.completed===200));
 totals[p.id]=out;
 console.log(p.id+': '+completed+'/'+runs+' complete; average attempts '+out.mean.attempts+', losses '+out.mean.losses+', coins '+out.mean.coins+', days '+out.mean.days);
}
// A deterministic no-income exhaustion case: five consecutive failed attempts,
 // zero wallet, no cash or video reward, and all five lives regenerate in time.
 {
  let now=START;const map=new Map(),store={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
  let wallet=new Economy(store,()=>now);
  for(let k=5;k>=1;k--){
   const a=wallet.begin(1);assert.ok(a);eq(wallet.buyContinue(a,1),false,'zero balance blocks continue');
   wallet.finish(a,false);eq(wallet.snapshot().lives,k-1,'each loss consumes one life');
  }
  eq(wallet.canStart(),false,'cannot start with empty lives');
  eq(wallet.buy('refill'),false,'zero balance blocks refill');
  now+=LIFE_INTERVAL-1;eq(wallet.canStart(),false,'no early life');
  now++;wallet=new Economy(store,()=>now);eq(wallet.snapshot().lives,1,'exact timer after reload');
  now+=4*LIFE_INTERVAL;eq(wallet.snapshot().lives,5,'all five lives recovered');
  eq(wallet.snapshot().coins,0,'no phantom currency');
  const practice=wallet.begin(0);assert.ok(practice&&practice.practice);
  eq(wallet.buyContinue(practice,1),true,'free practice continuation');wallet.abandon(practice);
  eq(wallet.snapshot().lives,5,'practice exit does not consume life');
  const voluntary=wallet.begin(1);assert.ok(voluntary);
  wallet.abandon(voluntary);wallet.abandon(voluntary);
  eq(wallet.snapshot().lives,4,'confirmed voluntary exit charged once');
  eq(wallet.snapshot().coins,0,'no charge for practice or exit');
  eq(Object.keys(wallet.snapshot().bestStars).length,0,'practice and exits do not mint wins');
 }
const output={version:1,runsPerProfile:runs,profiles,trialSamples:trial.levels.reduce((a,l)=>a+Object.values(l.samples).reduce((b,x)=>b+x.length,0),0),assertions,totals,
  // First four seeds per profile are the portable CI replay contract.
  reference:Object.fromEntries(Object.entries(profileRuns).map(([k,v])=>[k,v.slice(0,4)])),
  assumptions:{startCoins:0,startCrystals:0,freeLives:5,daysCap:120,sessionMinutes:30,moveSeconds:4,attemptOverheadSeconds:25,continueOverheadSeconds:3,noPaidMoney:true,unresolved:'always treated as unsuccessful at available budget',source:'Difficulty Curve 1.0 prior probe; sampled with replacement; not actual human win rates, device timing or real retention.',noviceStress:'ceil(casual winning moves × 1.35); illustrative sensitivity, not observed performance.'},
  displayedTierVsRewardTier:levels.reduce((a,l)=>{const k=l.tier+' / '+l.difficulty;a[k]=(a[k]||0)+1;return a;},{}),
};
if(process.env.ECON_STRESS_OUTPUT)fs.writeFileSync(process.env.ECON_STRESS_OUTPUT,JSON.stringify(output)+'\n');
const reference=path.join(ci,'report.json');
if(!process.env.ECON_STRESS_OUTPUT&&fs.existsSync(reference)){
 const recorded=read(reference);
 for(const p of profiles)assert.deepEqual(output.reference[p.id],recorded.reference[p.id].slice(0,Math.min(runs,4)),'reference seed drift '+p.id);
}
console.log('Economy & Progression Stress 1.0 PASS: '+(runs*profiles.length)+' complete campaigns, '+(runs*profiles.length*200)+' first clears, '+assertions+' assertions; actual wallet/receipts, all 200 levels, no paid money.');

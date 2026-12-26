// Exercise real wallet and production campaign save adapter; no player data or network.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{stripTypeScriptTypes}=require('node:module');
const root=process.env.LEVEL_BALANCE_ROOT||path.resolve(__dirname,'..');
const walletOnly=process.argv.includes('--wallet-only');
function pure(name,bindings={}){
 let s=fs.readFileSync(path.join(root,'src/match3',name+'.ts'),'utf8');
 const names=[...new Set([...s.matchAll(/^export\s+(?:const|let|class|function)\s+(\w+)/gm)].map(m=>m[1]))];
 s=s.replace(/^import\s[\s\S]*?;\s*$/gm,'').replace(/^export\s+/gm,'');
 return new Function(...Object.keys(bindings),stripTypeScriptTypes(s,{mode:'transform'})+'\nreturn {'+names.join(',')+'};')(...Object.values(bindings));
}
const events=pure('Events'),painting=pure('PaintingAdventure'),treasure=pure('TreasureModel'),balance=pure('LevelBalanceV1'),curve=pure('DifficultyCurveV1',balance);
const core=pure('Economy',{...events,...painting,...treasure,...curve});
const {Economy,ECONOMY_KEY,LIFE_INTERVAL,PROFILE_FRAMES,MILESTONES,SHOP_OFFERS}=core;
const keys=['makar.campaign.completed.v2','makar.chapter1.completed','makar.chapter1.unlocked',ECONOMY_KEY];
const day=86400000,start=Date.UTC(2026,11,28,12),list=n=>Array.from({length:n},(_,i)=>i+1);
let now=start,qa=false,blocked=new Set();
const data=new Map();
const store={getItem:k=>data.get(k)??null,setItem(k,v){if(blocked.has(k))throw Error('storage blocked');data.set(k,String(v));}};
let makeCampaign;
if(!walletOnly){
 const {CampaignProgress}=pure('CampaignProgress');
 const src=fs.readFileSync(path.join(root,'src/match3/Campaign.ts'),'utf8');
 const from=src.indexOf('let progress: CampaignProgress | undefined;'),to=src.indexOf('let selection:',from);
 assert.ok(from>=0&&to>from);
 const adapter=stripTypeScriptTypes(src.slice(from,to).replace(/^export /gm,''),{mode:'transform'});
 makeCampaign=()=>new Function('CampaignProgress','ECONOMY_KEY','localStorage','playtestActive','chapterSize',adapter+'\nreturn {completedCount,unlockedLevel,unlockAfter,isCompleted};')(CampaignProgress,ECONOMY_KEY,store,()=>qa,30);
}
let w=new Economy(store,()=>now),campaign=makeCampaign?.(),coins=0,crystals=0,firstCoins=0,treasures=0,paintings=0,replays=0,restores=0,purchases=0,pending=0;
const normalized=s=>({...s,events:{...s.events,claimed:[...s.events.claimed].sort()},rewards:{...s.rewards,claimed:[...s.rewards.claimed].sort()},pendingRewards:s.pendingRewards?.length?s.pendingRewards:undefined});
function reload(){const old=normalized(w.snapshot());w=new Economy(store,()=>now);assert.deepEqual(normalized(w.snapshot()),old);campaign=makeCampaign?.();restores++;}
function saveFixture(id){store.setItem(keys[0],JSON.stringify(list(id)));store.setItem(keys[1],JSON.stringify(list(Math.min(id,30))));store.setItem(keys[2],Math.min(id+1,30));}
const backupSource=fs.readFileSync(path.join(root,'src/utils/socialAccount.ts'),'utf8');
const b=backupSource.indexOf('const backupKeys = ['),e=backupSource.indexOf('function localEntries',b);
assert.ok(b>=0&&e>b);
const prepareRestore=new Function(stripTypeScriptTypes(backupSource.slice(b,e).replace(/^export /gm,''),{mode:'transform'})+'\nreturn prepareRestore;')();
const chapterEnd=new Map([[30,1],[60,2],[90,3],[120,4],[150,5],[200,6]]);
function verifyBalance(){const s=w.snapshot();assert.equal(s.coins,coins);assert.equal(s.crystals,crystals);assert.ok(s.lives>=0&&s.lives<=5);}
function pay(id){
 const f=SHOP_OFFERS[id],before=w.snapshot();assert.ok(w.buy(id),id);
 if(f.currency==='coins')coins-=f.price;else crystals-=f.price;
 assert.equal(w.snapshot()[f.currency],before[f.currency]-f.price);purchases++;verifyBalance();
}
function claimExtras(){
 let s=w.snapshot();
 if(s.rewards.wins>=3&&!s.rewards.questClaimed){assert.ok(w.claimQuest());coins+=100;assert.equal(w.claimQuest(),false);}
 for(const id of events.eventIds){
  s=w.snapshot();const rule=events.EVENTS[id];
  if(s.events.counts[id]>=rule.target&&!s.events.claimed.includes(id)){assert.ok(w.claimEvent(id));coins+=rule.coins;crystals+=rule.crystals;assert.equal(w.claimEvent(id),false);}
 }
 for(const [id,rule] of Object.entries(MILESTONES)){
  s=w.snapshot();const vals=Object.values(s.bestStars),n=rule.kind==='stars'?vals.reduce((a,v)=>a+v,0):vals.length;
  if(n>=rule.target&&!s.rewards.claimed.includes(id)){assert.ok(w.claimMilestone(id));coins+=rule.coins;crystals+=rule.crystals;assert.equal(w.claimMilestone(id),false);}
 }
 for(const r of w.snapshot().pendingRewards??[]){
  const rule=r.id==='quest'?{coins:100,crystals:0}:events.EVENTS[r.id];
  assert.ok(w.claimPendingReward(r.id,r.period));coins+=rule.coins;crystals+=rule.crystals;pending++;
  assert.equal(w.claimPendingReward(r.id,r.period),false);
 }
 verifyBalance();
}
const exactBase={normal:50,hard:100,expert:200};
const daily=()=>{assert.ok(w.claimDaily());const streak=w.snapshot().rewards.streak;coins+=core.DAILY_REWARDS[streak-1];if(streak===7)crystals+=3;assert.equal(w.claimDaily(),false);verifyBalance();};
daily();
for(let id=1;id<=200;id++){
 if(id>1&&id%8===1){now+=day;daily();reload();}
 if(campaign){assert.equal(campaign.completedCount(),id-1);assert.equal(campaign.unlockedLevel(),id);assert.equal(campaign.isCompleted(id),false);}
 if(id%19===0){
  const before=w.snapshot(),t=w.begin(id);assert.ok(t);w.finish(t,false);assert.equal(w.snapshot().lives,before.lives-1);w.finish(t,false);assert.equal(w.snapshot().lives,before.lives-1);
  if(before.lives<2){now+=LIFE_INTERVAL;assert.ok(w.canStart());}
  else pay('life1');
 }
 const details={difficulty:id%3===0?'hard':'medium',first:true,stars:1,chapter:id===30,campaignReward:true};
 if(id%37===0){
  const t=w.begin(id);assert.ok(t);qa=true;const before=w.snapshot();
  assert.equal(w.buyContinue(t,2),false);blocked.add(ECONOMY_KEY);assert.equal(w.buyContinue(t,1),false);blocked.clear();
  assert.deepEqual(normalized(w.snapshot()),normalized(before));assert.ok(w.buyContinue(t,1));coins-=250;
  assert.equal(w.buyContinue(t,1),false);assert.ok(w.buyContinue(t,2));coins-=350;
  assert.ok(w.buyContinue(t,3));coins-=450;assert.equal(w.buyContinue(t,3),false);
  const r=w.finish(t,true,details);const base=exactBase[curve.difficultyTierV1(id)]+10;assert.equal(r.coins,base);coins+=base;firstCoins+=base;qa=false;
 }else{
  const t=w.begin(id);assert.ok(t);let r=w.finish(t,true,details);
  const base=exactBase[curve.difficultyTierV1(id)]+10+(id===30?500:0);
  assert.deepEqual(r,{coins:base,stars:1,newStars:1});coins+=base;firstCoins+=base;
  assert.equal(w.finish(t,true,details),undefined);
 }
 // Real campaign is allowed to heal incomplete saves from the durable wallet.
 if(campaign){
  campaign.unlockAfter(id);
  assert.equal(campaign.completedCount(),id);
 }else saveFixture(id); // local wallet-only mode does not claim actual campaign adapter coverage.
 assert.deepEqual(JSON.parse(data.get(keys[0])),list(id));
 assert.deepEqual(JSON.parse(data.get(keys[1])),list(Math.min(id,30)));
 assert.equal(Number(data.get(keys[2])),Math.min(id+1,30));
 const replay=w.begin(id);assert.ok(replay);
 assert.deepEqual(w.finish(replay,true,{...details,first:false,stars:3}),{coins:20,stars:3,newStars:2});coins+=20;replays++;
 const duplicate=w.begin(id);assert.ok(duplicate);assert.equal(w.finish(duplicate,true,{...details,first:true,stars:3}).coins,0);
 if(id%5===0){
  const p=treasure.treasurePuzzle(id),steps=['drain','gold',...(p.gates.some(g=>g.id==='gold2')?['gold2']:[]),'chest'];
  assert.ok(treasure.validateTreasure(id,steps));assert.equal(w.claimMiniTreasure(id,['spill']),undefined);
  // A single corrupt shadow key cannot block the valid current campaign receipt.
  const legacy=data.get(keys[1]);data.set(keys[1],'{broken');
  assert.equal(w.claimMiniTreasure(id,steps),p.reward);coins+=p.reward;treasures++;
  data.set(keys[1],legacy);assert.equal(w.claimMiniTreasure(id,steps),undefined);
  if(id<200)assert.equal(w.claimMiniTreasure(id+5,['drain','gold','chest']),undefined);
 }
 if(chapterEnd.has(id)){
  const chapter=chapterEnd.get(id);
  assert.ok(w.claimPainting(chapter));coins+=150;paintings++;
  assert.equal(w.claimPainting(chapter),false);if(chapter<6)assert.equal(w.claimPainting(chapter+1),false);
 }
 // Leave some quests/events unclaimed to cross date boundaries and exercise pending receipts.
 if(id%16===12||id===200)claimExtras();
 if(id%10===0){
  const next=PROFILE_FRAMES.find(f=>!w.snapshot().cosmetics?.owned.includes(f.id));
  if(next&&coins>=next.price+1500){assert.ok(w.buyProfileFrame(next.id));coins-=next.price;assert.ok(w.equipProfileFrame(next.id));assert.equal(w.buyProfileFrame(next.id),false);purchases++;}
  const payload={schema:1,entries:Object.fromEntries(keys.map(k=>[k,data.get(k)]))};
  const plan=prepareRestore(payload);assert.equal(plan.completed,id);assert.equal(plan.coins,coins);assert.equal(plan.crystals,crystals);
  const copy=new Map(Object.entries(plan.entries)),target=new Economy({getItem:k=>copy.get(k)??null,setItem:(k,v)=>copy.set(k,v)},()=>now);
  assert.deepEqual(normalized(target.snapshot()),normalized(w.snapshot()));restores++;
 }
 if(id%13===0){
  const before=normalized(w.snapshot()),p=w.begin(0);assert.ok(p);assert.ok(w.buyContinue(p,1));assert.equal(w.finish(p,true,details),undefined);
  assert.deepEqual(normalized(w.snapshot()),before);
  if(campaign){qa=true;campaign.unlockAfter(id+1);qa=false;assert.equal(campaign.completedCount(),id);}
 }
 verifyBalance();reload();
}
assert.equal(firstCoins,16700); // 140×50 + 48×100 + 12×200 + 200×10 + 500
assert.equal(treasures,40);assert.equal(paintings,6);assert.equal(replays,200);assert.equal(Object.keys(w.snapshot().bestStars).length,200);
assert.ok(Object.values(w.snapshot().bestStars).every(s=>s===3));assert.ok(purchases>0);assert.ok(pending>0);
if(campaign){assert.equal(campaign.completedCount(),200);assert.equal(campaign.unlockedLevel(),200);}
// Check independence in both directions when only one receipt can be decoded.
const makeRaw=(a,b)=>({getItem:k=>k===keys[0]?a:b});
assert.equal(treasure.realTreasureCompletion(5,makeRaw('[5]','{bad')),true);
assert.equal(treasure.realTreasureCompletion(5,makeRaw('{bad','[5]')),true);
assert.equal(treasure.realTreasureCompletion(5,makeRaw('{bad','{bad')),false);
assert.equal(treasure.realTreasureCompletion(5,makeRaw('[]','[]')),false);
console.log('Economy Final Audit '+(walletOnly?'WALLET-ONLY':'FULL')+' PASS '+JSON.stringify({levels:200,replays,treasures,paintings,restores,purchases,pending,firstCoins,coins,crystals}));

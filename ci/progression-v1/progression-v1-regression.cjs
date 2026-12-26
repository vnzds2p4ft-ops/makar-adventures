const assert=require('node:assert/strict');
const fs=require('node:fs');
const {stripTypeScriptTypes}=require('node:module');
const src=fs.readFileSync('src/match3/CampaignProgress.ts','utf8');
const {CampaignProgress}=new Function(stripTypeScriptTypes(src.replace(/^export /gm,''),{mode:'transform'})+'\nreturn {CampaignProgress}')();
const keys=['makar.chapter1.unlocked','makar.chapter1.completed','makar.campaign.completed.v2','makar.economy.v1'];
const list=n=>Array.from({length:n},(_,i)=>i+1);
const wallet=n=>({bestStars:Object.fromEntries(list(n).map(i=>[i,(i%3)+1])),rewards:{claimed:[]}});
const make=(raw={})=>{const m=new Map(Object.entries(raw));return {m,getItem:k=>m.get(k)??null,setItem(){throw Error('read-only projection wrote storage');}};};
const view=s=>CampaignProgress.restoreRecords(CampaignProgress.readRecords(s));
(async()=>{
 const {CampaignProgress:Browser}=await import('../public/progression-v1.mjs');
 const {readCollection,collectionProgress}=await import('../public/painting-collection-model.mjs');
 const {chapterRewards,readChapterRewards}=await import('../public/chapter-rewards-model.mjs');
 const {worlds,activeLimit}=await import('../public/painting-collection-data.mjs');
 const {earnedStars}=await import('../public/adventure-crafted/home-v3/island-development.mjs');
 const {readChapterProgress}=await import('../public/story-state.mjs');
 const {mapProgress,mapWallet}=await import('../public/campaign-regions.mjs');
 const live=new CampaignProgress([30,30,30,30,30,50]);
 for(let n=0;n<=200;n++){
  assert.equal(live.count,n);
  const w=wallet(n),all=list(n);
  // Campaign-only, wallet-only, proper save, interrupted save (wallet bridges a gap).
  const variants=[
   { [keys[2]]:JSON.stringify(all) },
   { [keys[3]]:JSON.stringify(w) },
   { [keys[1]]:JSON.stringify(all.slice(0,30)),[keys[2]]:JSON.stringify(all),[keys[3]]:JSON.stringify(w) },
   { [keys[2]]:JSON.stringify(all.filter(i=>i!==Math.max(1,n-1))),[keys[3]]:JSON.stringify({bestStars:Object.fromEntries(all.filter(i=>i===Math.max(1,n-1)).map(i=>[i,1]))}) },
  ];
  for(const records of variants){
   const storage=make(records),before=JSON.stringify([...storage.m]);
   const {state}=view(storage),browser=Browser.restoreRecords(Browser.readRecords(storage)).state;
   assert.deepEqual(state.snapshot(),live.snapshot());assert.deepEqual(browser.snapshot(),live.snapshot());
   assert.equal(state.finished,n===200);assert.equal(state.unlocked,Math.min(200,n+1));
   assert.equal(earnedStars(storage),n);
   const c=readCollection(storage,worlds,activeLimit);
   assert.equal(c.completed,n);assert.equal(c.current,n===200?null:worlds.find(p=>n<p.last).chapter);
   assert.deepEqual(c.paintings.map(p=>p.pieces),worlds.map(p=>Math.min(p.last-p.first-4,Math.max(0,n-p.first+1))));
   assert.equal(c.paintings.reduce((sum,p)=>sum+p.revealed,0),n);
   const projected=readChapterRewards(storage,worlds,activeLimit);
   assert.equal(projected.rows.reduce((sum,p)=>sum+p.revealed,0),n);
   for(const [i,p] of c.paintings.entries())assert.equal(projected.rows[i].status,p.rewardable?'ready':'locked');
   const map=mapProgress(readChapterProgress(storage,200),mapWallet(storage));
   assert.deepEqual(map.completed,all);assert.equal(map.unlocked,Math.min(n+1,200));
   assert.equal(JSON.stringify([...storage.m]),before);
  }
  const c=collectionProgress(w,worlds,200),r=chapterRewards(w,worlds,200);
  for(const [i,p] of c.paintings.entries()){
   assert.equal(p.rewardable,n>=p.last);
   assert.equal(r[i].status,n>=p.last?'ready':'locked');
   assert.equal(r[i].coins,150);
  }
  if(n>0){const snapshot=live.snapshot();assert.ok(live.complete(n),'replay must remain playable');assert.deepEqual(live.snapshot(),snapshot);}
  if(n<200){assert.equal(live.complete(n+2),false);assert.ok(live.complete(n+1));}
 }
 assert.equal(live.count,200);assert.equal(live.unlocked,200);assert.equal(live.finished,true);
 const sparse=make({[keys[0]]:'999',[keys[1]]:'[1,2,31,100]',[keys[2]]:'[1,1,2,4,200,"3"]',[keys[3]]:'{"bestStars":{"4":3,"30":3,"3":"3"}}'});
 assert.equal(view(sparse).state.count,2);assert.equal(earnedStars(sparse),2);
 assert.equal(readCollection(sparse,worlds).completed,2);
 const legacy=make({[keys[0]]:'5',[keys[1]]:'[1,2,5]',[keys[2]]:'[1,2,3,4,5]'});
 assert.equal(view(legacy).state.count,5);
 const missing=make({[keys[2]]:JSON.stringify(list(30))});
 assert.equal(readCollection(missing,worlds).paintings[0].status,'completed');
 assert.equal(readCollection(missing,worlds).paintings[0].rewardable,false);
 assert.equal(chapterRewards({},worlds)[0].status,'locked');
 const claimed=wallet(200);claimed.rewards.claimed=['painting1','painting6'];
 assert.equal(chapterRewards(claimed,worlds)[0].status,'claimed');assert.equal(chapterRewards(claimed,worlds)[5].status,'claimed');
 for(const c of [25,55,85,115,145,195]){const w=wallet(c);assert.equal(collectionProgress(w,worlds).paintings.find(p=>p.first<=c&&c<=p.last).status,'completed');assert.equal(chapterRewards(w,worlds).find(p=>p.revealed>0&&p.revealed<p.required).status,'locked');}
 const broken=make({[keys[2]]:'[1,2]',[keys[3]]:'{bad'});
 assert.equal(view(broken).state.count,2);assert.equal(earnedStars(broken),2);assert.equal(readCollection(broken,worlds).unavailable,true);assert.equal(readCollection(broken,worlds).completed,2);assert.equal(readChapterRewards(broken,worlds).rows[0].revealed,2);
 const campaign=fs.readFileSync('src/match3/Campaign.ts','utf8');
 // Exercise the actual production cache/load/write adapter, not a test copy.
 const start=campaign.indexOf('let progress: CampaignProgress | undefined;'),end=campaign.indexOf('let selection:',start);
 assert.ok(start>=0&&end>start);
 const adapter=stripTypeScriptTypes(campaign.slice(start,end).replace(/^export /gm,''),{mode:'transform'});
 let current=new Map(),qa=false,fail=false,writes=0;
 const storage={getItem:k=>current.get(k)??null,setItem(k,v){if(fail)throw Error('quota');writes++;current.set(k,v);}};
 const api=new Function('CampaignProgress','ECONOMY_KEY','localStorage','playtestActive',adapter+'\nreturn {completedCount,unlockedLevel,unlockAfter,isCompleted}')(CampaignProgress,keys[3],storage,()=>qa);
 assert.equal(api.completedCount(),0);api.unlockAfter(1);assert.equal(api.completedCount(),1);
 const prior=writes;api.unlockAfter(1);assert.equal(writes,prior);
 qa=true;api.unlockAfter(2);assert.equal(api.completedCount(),1);assert.equal(writes,prior);qa=false;
 current.set(keys[3],JSON.stringify(wallet(2)));assert.equal(api.completedCount(),2);assert.equal(api.unlockedLevel(),3);assert.equal(JSON.parse(current.get(keys[2])).length,2);
 current=new Map([[keys[2],JSON.stringify(list(60))]]);assert.equal(api.completedCount(),60);assert.equal(api.unlockedLevel(),61);
 current=new Map([[keys[2],JSON.stringify(list(1))]]);assert.equal(api.completedCount(),1);
 fail=true;api.unlockAfter(2);assert.equal(api.completedCount(),2);assert.equal(api.unlockedLevel(),3);
 console.log('Progression 1.0 PASS: 201 states × 4 save modes; 200 unique wins and replays; all chapter/puzzle/reward boundaries; map, island, wallet, recovery, corrupt saves and QA isolation.');
})().catch(e=>{console.error(e);process.exitCode=1;});

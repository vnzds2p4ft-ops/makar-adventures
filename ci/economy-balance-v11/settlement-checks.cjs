// Each live level is checked against the authored tier, not the board's old hard flag.
{
 const balance={normal:50,hard:100,expert:200},tier={normal:'easy',hard:'medium',expert:'hard'};
 const counts={normal:0,hard:0,expert:0};let campaignBase=0,legacyBase=0;
 for(const l of levels){
  const now=Date.UTC(2026,11,28,12),data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const chapter=l.id===30;
  const details={difficulty:l.difficulty,first:true,stars:1,chapter,campaignReward:true};
  let wallet=new Economy(storage,()=>now);
  assert.equal(curve.difficultyTierV1(l.id),l.tier);
  assert.equal(core.campaignRewardTier11(l.id),tier[l.tier]);
  counts[l.tier]++;campaignBase+=balance[l.tier];
  legacyBase+=({easy:50,medium:100,hard:200})[l.difficulty];
  const a=wallet.begin(l.id);
  assert.ok(a&&!a.practice);
  assert.equal(wallet.finish(a,true,{...details,campaignReward:'invalid'}),undefined);
  assert.equal(wallet.snapshot().coins,0,'invalid flag cannot pay');
  const reward=wallet.finish(a,true,details);
  const coins=balance[l.tier]+10+(chapter?500:0);
  assert.equal(reward.coins,coins,'fixed base for '+l.id);
  assert.equal(wallet.snapshot().coins,coins);
  assert.equal(wallet.snapshot().lives,5);
  assert.equal(wallet.snapshot().events.counts.secret,l.difficulty==='hard'?1:0,'old event eligibility');
  assert.equal(wallet.finish(a,true,details),undefined,'ticket cannot pay twice');
  wallet=new Economy(storage,()=>now);
  assert.equal(wallet.snapshot().coins,coins,'persisted balance intact');
  const replay=wallet.begin(l.id);
  assert.equal(wallet.finish(replay,true,{...details,stars:3}).coins,20,'only improved stars pay, even if caller says first');
  const again=wallet.begin(l.id);
  assert.equal(wallet.finish(again,true,{...details,stars:3}).coins,0);
  assert.equal(wallet.snapshot().coins,coins+20);
  const practice=wallet.begin(0);
  assert.equal(wallet.finish(practice,true,{...details,stars:3}),undefined);
  assert.equal(wallet.snapshot().coins,coins+20,'QA cannot credit');
  assert.equal(Object.keys(wallet.snapshot().bestStars).length,1);
 }
 assert.deepEqual(counts,{normal:140,hard:48,expert:12});
 assert.equal(campaignBase,14200);
 assert.ok(campaignBase<legacyBase);
 for(const id of [0,201,1.5,NaN,Infinity])assert.equal(core.campaignRewardTier11(id),undefined);
 // Unknown/outside-campaign IDs and historical callers retain the prior contract.
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 let wallet=new Economy(storage,()=>Date.UTC(2026,11,28,12));
 const old=wallet.begin(1);
 assert.equal(wallet.finish(old,true,{difficulty:'hard',first:true,stars:3,chapter:false}).coins,230);
 wallet=new Economy(storage,()=>Date.UTC(2026,11,28,12));
 assert.equal(wallet.snapshot().coins,230,'existing wallet not repriced');
 const restored=wallet.begin(1);
 assert.equal(wallet.finish(restored,true,{difficulty:'easy',first:true,stars:3,chapter:false,campaignReward:true}).coins,0,'previously awarded stars not repriced');
 const outside=wallet.begin(201);
 assert.equal(wallet.finish(outside,true,{difficulty:'medium',first:true,stars:1,chapter:false,campaignReward:true}).coins,110);
 assert.equal(wallet.snapshot().coins,340);
 console.log('Economy 1.1 exact settlement: '+JSON.stringify(counts)+'; campaign base '+legacyBase+' -> '+campaignBase+' coins; legacy prices, replay, practice and event contracts passed.');
}

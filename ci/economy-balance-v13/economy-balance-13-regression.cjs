// Actual wallet model, paired deterministic free/collector campaigns,
// existing backup payload and live profile DOM; no real player storage or UI pixel claims.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{stripTypeScriptTypes}=require('node:module');
const root=process.env.LEVEL_BALANCE_ROOT||path.resolve(__dirname,'..');
const loadSource=(name,bindings={})=>{
 let s=fs.readFileSync(path.join(root,'src/match3',name+'.ts'),'utf8');
 const names=[...new Set([...s.matchAll(/^export\s+(?:const|let|class|function)\s+(\w+)/gm)].map(m=>m[1]))];
 s=s.replace(/^import\s[\s\S]*?;\s*$/gm,'').replace(/^export\s+/gm,'');
 return new Function(...Object.keys(bindings),stripTypeScriptTypes(s,{mode:'transform'})+'\nreturn {'+names.join(',')+'};')(...Object.values(bindings));
};
const events=loadSource('Events'),painting=loadSource('PaintingAdventure'),treasure=loadSource('TreasureModel'),balance=loadSource('LevelBalanceV1'),curve=loadSource('DifficultyCurveV1',balance);
const core=loadSource('Economy',{...events,...painting,...treasure,...curve});
const {Economy,ECONOMY_KEY,PROFILE_FRAMES,LIFE_INTERVAL,SHOP,profileFrameDefinition}=core;
const rows=PROFILE_FRAMES;
assert.deepEqual(rows.map(f=>[f.id,f.price]),[['pearl',900],['grove',1400],['sun',2200],['amber',3200],['lapis',4300],['frost',6000]]);
const total=rows.reduce((s,r)=>s+r.price,0);assert.equal(total,18000);
const start=Date.UTC(2026,11,28,12), day=86400000;
function create(initial){
 let now=start,fail=false;
 const map=new Map(initial===undefined?[]:[[ECONOMY_KEY,JSON.stringify(initial)]]);
 const store={getItem:k=>map.get(k)??null,setItem:(k,v)=>{if(fail)throw Error('storage blocked');map.set(k,v);},removeItem:k=>map.delete(k)};
 return {store,map,clock:()=>now,advance:n=>now+=n,fail:v=>fail=v,newWallet:()=>new Economy(store,()=>now)};
}
const noCosmetics=s=>{const {cosmetics,...rest}=s;return rest;};
{
 const t=create({coins:23000,lives:4,nextLifeAt:start+12345,crystals:9,bestStars:{1:3}});
 let wallet=t.newWallet(),other=t.newWallet();
 const legacy=wallet.snapshot();assert.equal(legacy.cosmetics,undefined);
 assert.equal(profileFrameDefinition('../ice'),undefined);
 assert.equal(wallet.buyProfileFrame('classic'),false);
 assert.equal(wallet.buyProfileFrame('__proto__'),false);
 assert.equal(wallet.equipProfileFrame('pearl'),false,'not owned');
 assert.equal(wallet.profileFrameStatus('pearl'),'available');
 t.fail(true);assert.equal(wallet.buyProfileFrame('pearl'),false);assert.deepEqual(wallet.snapshot(),legacy);
 t.fail(false);
 const active=wallet.begin(2);assert.ok(active);
 assert.equal(wallet.profileFrameStatus('pearl'),'busy');assert.equal(wallet.buyProfileFrame('pearl'),false);assert.equal(wallet.equipProfileFrame('classic'),false);wallet.cancel(active);
 let spent=0;
 for(const f of rows){
  assert.equal(wallet.profileFrameStatus(f.id),'available');
  assert.equal(wallet.buyProfileFrame(f.id),true);
  spent+=f.price;
  assert.equal(wallet.snapshot().coins,23000-spent);
  assert.equal(wallet.profileFrameStatus(f.id),'owned');
  assert.equal(other.buyProfileFrame(f.id),false,'no sequential cross-tab duplicate payment');
  assert.equal(wallet.buyProfileFrame(f.id),false,'no repeat receipt');
  assert.ok(wallet.equipProfileFrame(f.id),'free equip');
  assert.equal(wallet.snapshot().coins,23000-spent);
  wallet=t.newWallet();assert.equal(wallet.snapshot().cosmetics.equipped,f.id);
 }
 const owned=wallet.snapshot().cosmetics.owned;
 assert.deepEqual(owned,rows.map(f=>f.id));
 owned.pop();assert.equal(wallet.snapshot().cosmetics.owned.length,6,'snapshot cannot mutate receipt');
 t.fail(true);assert.equal(wallet.equipProfileFrame('classic'),false);assert.equal(wallet.snapshot().cosmetics.equipped,'frost');t.fail(false);
 assert.equal(wallet.equipProfileFrame('classic'),true);
 assert.equal(wallet.snapshot().cosmetics.equipped,'classic');
 assert.deepEqual(noCosmetics(wallet.snapshot()),{...legacy,coins:5000});
 const saved=wallet.snapshot();
 // Existing private-backup client preserves the whole wallet string. Verify
 // using the real prepareRestore implementation, not a separate mock schema.
 const backup=fs.readFileSync(path.join(root,'src/utils/socialAccount.ts'),'utf8');
 const from=backup.indexOf('const backupKeys = ['),to=backup.indexOf('function localEntries',from);
 assert.ok(from>=0&&to>from,'wallet backup contract');
 const prep=new Function(stripTypeScriptTypes(backup.slice(from,to).replace(/^export /gm,''),{mode:'transform'})+'\nreturn prepareRestore;')();
 const payload={schema:1,entries:{'makar.campaign.completed.v2':'[1]',[ECONOMY_KEY]:JSON.stringify(saved)}};
 const plan=prep(payload);
 assert.equal(plan.entries[ECONOMY_KEY],payload.entries[ECONOMY_KEY]);
 const restored=create(JSON.parse(plan.entries[ECONOMY_KEY])).newWallet().snapshot();
 assert.deepEqual(restored.cosmetics,saved.cosmetics);
 assert.equal(restored.coins,5000);
}
{
 const malformed=create({coins:42,cosmetics:{owned:['frost','frost','ghost','classic',null,'../pearl'],equipped:'pearl'}}).newWallet();
 assert.deepEqual(malformed.snapshot().cosmetics,{owned:['frost'],equipped:'classic'});
 assert.equal(malformed.snapshot().coins,42);assert.equal(malformed.profileFrameStatus('pearl'),'funds');
 assert.equal(malformed.buyProfileFrame('pearl'),false);assert.equal(malformed.equipProfileFrame('ghost'),false);
 assert.equal(create({coins:20,cosmetics:{owned:['bad'],equipped:'bad'}}).newWallet().snapshot().cosmetics,undefined);
 assert.equal(new Economy(undefined,()=>start).profileFrameStatus('pearl'),'unavailable');
}
// 128 paired 200-level settlement simulations (64 without, 64 with extras). Same outcomes, rewards and
// free-life policy; collectors choose to maintain a separate 1,500-coin
// reserve before a voluntary purchase. No actual board win rate is inferred.
let count=0;
const aggregates=[];
function claimExtras(w,chapter) {
 const s=w.snapshot();
 if(s.rewards.wins>=3&&!s.rewards.questClaimed)assert.ok(w.claimQuest());
 for(const id of events.eventIds)if(s.events.counts[id]>=events.EVENTS[id].target&&!s.events.claimed.includes(id))
  assert.ok(w.claimEvent(id));
 for(const [id,rule] of Object.entries(core.MILESTONES)){
  const vals=Object.values(s.bestStars),n=rule.kind==='stars'?vals.reduce((a,b)=>a+b,0):vals.length;
  if(n>=rule.target&&!s.rewards.claimed.includes(id))assert.ok(w.claimMilestone(id));
 }
 for(const p of s.pendingRewards??[])assert.ok(w.claimPendingReward(p.id,p.period));
 if(chapter)assert.ok(w.claimPainting(chapter));
}
const chapters=new Map([[30,1],[60,2],[90,3],[120,4],[150,5],[200,6]]);
for(const extras of [false,true]){
 let coinsSpent=0,fullSets=0,ownedSum=0,minCollector=Infinity,freeWallet=0,collectorWallet=0;
 for(let seed=0;seed<64;seed++){
  const a=create(),b=create();let free=a.newWallet(),collector=b.newWallet(),spent=0;
  if(extras){assert.ok(free.claimDaily());assert.ok(collector.claimDaily());}
  for(let id=1;id<=200;id++){
   if((id+seed)%30===0){a.advance(day);b.advance(day);free=a.newWallet();collector=b.newWallet();if(extras){assert.ok(free.claimDaily());assert.ok(collector.claimDaily());}}
   // Matched deterministic grade variation and a periodically failed attempt.
   if((id*17+seed*13)%23===0){
    for(const w of [free,collector]){const t=w.begin(id);assert.ok(t);w.finish(t,false);}
   }
   if(!free.canStart()){assert.equal(collector.canStart(),false);a.advance(LIFE_INTERVAL);b.advance(LIFE_INTERVAL);}
   const details={difficulty:'medium',first:true,stars:1+(id*17+seed*13)%3,chapter:id===30,campaignReward:true};
   const t=free.begin(id),u=collector.begin(id);assert.ok(t&&u);
   assert.deepEqual(collector.finish(u,true,details),free.finish(t,true,details));
   if(extras){claimExtras(free,chapters.get(id));claimExtras(collector,chapters.get(id));}
   const wallet=collector.snapshot(),next=rows.find(f=>!wallet.cosmetics?.owned.includes(f.id));
   if(next&&wallet.coins>=next.price+1500){assert.equal(collector.buyProfileFrame(next.id),true);spent+=next.price;assert.equal(collector.equipProfileFrame(next.id),true);}
   const f=free.snapshot(),c=collector.snapshot();
   assert.deepEqual(noCosmetics(c),{...noCosmetics(f),coins:f.coins-spent},'all non-cosmetic state identical, level '+id);
   assert.ok(c.coins>=0);count++;
  }
  const c=collector.snapshot();assert.equal(Object.keys(c.bestStars).length,200);
  coinsSpent+=spent;const n=c.cosmetics?.owned.length??0;ownedSum+=n;if(n===6)fullSets++;minCollector=Math.min(minCollector,c.coins);
  freeWallet+=free.snapshot().coins;collectorWallet+=c.coins;
 }
 const result={extras,paired:64,meanSpent:coinsSpent/64,meanOwned:ownedSum/64,fullSets,minCollector,freeWallet:freeWallet/64,collectorWallet:collectorWallet/64};
 aggregates.push(result);
 console.log('Economy 1.3 optional-spend policy '+JSON.stringify(result));
}
assert.equal(count,25600);
assert.equal(aggregates[1].fullSets,64,'full collection affordable with ordinary available rewards and the modeled reserve');
console.log('Economy 1.3 paired settlements: '+count+' identical gameplay outcomes across '+(aggregates.length*64)+' pairs.');
// Validate six actual PNGs; exact dimensions and alpha-channel format.
for(const f of rows){const png=fs.readFileSync(path.join(root,'public/adventure-crafted/profile/frames',f.id+'.png'));assert.equal(png.readUInt32BE(16),256);assert.equal(png.readUInt32BE(20),256);assert.equal(png[25],6);}
const home=fs.readFileSync(path.join(root,'src/ui/AdventureCraftedHome.ts'),'utf8');
assert.match(home,/frameId:\s*wallet\.cosmetics\?\.equipped\s*\?\?\s*['"]classic['"]/);
const runtime=fs.readFileSync(path.join(root,'public/adventure-crafted/home-v3/runtime.mjs'),'utf8');
assert.match(runtime,/masked\(c,profile\.avatar,l\.avatar,110,110,20\);\s*if\(profile\.frame\)draw\(c,profile\.frame,l\.avatar\);/);
const source=fs.readFileSync(path.join(root,'src/ui/AdventureCraftedProfileView.ts'),'utf8');
const savedProfile=create({coins:2000}),wallet=savedProfile.newWallet();
const P=loadSource('AdventureCraftedProfile',{localStorage:savedProfile.store});
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.dataset={};this.handlers={};this._text='';this.disabled=false;this.hidden=false;this.className='';}
 set textContent(v){this._text=String(v);this.children=[];}get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}
 append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);if(n.tag==='link')queueMicrotask(()=>n.onload());}}
 replaceChildren(...nodes){this.children=[];this._text='';this.append(...nodes);}
 setAttribute(k,v){this.attrs[k]=String(v);}
 addEventListener(k,fn){this.handlers[k]=fn;}
 focus(){document.activeElement=this;}
 contains(n){return n===this||this.children.some(c=>c.contains(n));}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this);}
 get isConnected(){return true;}
 querySelectorAll(sel){const match=n=>sel==='[data-choice]'?'choice'in n.dataset:sel==='[aria-pressed=true]'?n.attrs['aria-pressed']==='true':sel==='[data-frame-option]'?'frameOption'in n.dataset:sel.startsWith('.')?n.className.split(' ').includes(sel.slice(1)):sel.startsWith('button')?n.tag==='button'&&!n.disabled:n.tag===sel;return this.children.flatMap(c=>[...(match(c)?[c]:[]),...c.querySelectorAll(sel)]);}
 querySelector(sel){return this.querySelectorAll(sel)[0];}
}
const document={createElement:t=>new Element(t),head:new Element('head'),body:new Element('body'),baseURI:'https://test.invalid/',activeElement:null,addEventListener(){},removeEventListener(){}};
let perf=1000;
const bindings={...P,...core,economy:wallet,playerName:()=> 'Искатель',savePlayerName:()=>true,profileSummary:()=>({}),completedCount:()=>0,unlockedLevel:()=>1,readProfileTeamName:async()=>null,socialAccountAvailable:()=>false,localStorage:savedProfile.store,document,HTMLElement:Element,window:{setTimeout,prompt:()=>null},performance:{now:()=>perf}};
const viewSource=source.replace(/^import\s[\s\S]*?;\s*$/gm,'').replace(/^export\s+/gm,'');
const View=new Function(...Object.keys(bindings),stripTypeScriptTypes(viewSource,{mode:'transform'})+'\nreturn AdventureCraftedProfileView;')(...Object.values(bindings));
(async()=>{
 const v=new View({close(){},collection(){},settings(){},chests(){},account(){}});
 await v.mount();const page=document.body;
 const button=(parent,label)=>parent.querySelectorAll('button').find(b=>b.textContent===label);
 const click=(parent,label)=>{const b=button(parent,label);assert.ok(b&&!b.disabled,label);b.handlers.click();return b;};
 assert.equal(page.querySelectorAll('[data-choice]').length,6,'all avatars free');
 click(page,'Баннеры');assert.equal(page.querySelectorAll('[data-choice]').length,6,'all banners free');
 click(page,'Аватары');click(page,'Рамки профиля');
 assert.equal(page.querySelectorAll('[data-frame-option]').length,7);
 const card=id=>page.querySelectorAll('[data-frame-option]').find(n=>n.dataset.frameOption===id);
 assert.ok(card('pearl').textContent.includes('900 монет'));
 const stale=click(card('pearl'),'Купить');click(card('pearl'),'Подтвердить');assert.equal(wallet.snapshot().coins,2000,'early tap cannot debit');
 click(card('pearl'),'Отмена');assert.equal(wallet.snapshot().coins,2000);
 click(card('pearl'),'Купить');click(page,'Баннеры');click(page,'Аватары');click(page,'Рамки профиля');assert.ok(button(card('pearl'),'Купить'),'tab change clears confirmation');
 click(card('pearl'),'Купить');perf+=500;const confirm=click(card('pearl'),'Подтвердить');
 assert.equal(wallet.snapshot().coins,1100);assert.equal(wallet.snapshot().cosmetics.equipped,'classic');
 stale.handlers.click();confirm.handlers.click();assert.equal(wallet.snapshot().coins,1100);
 click(card('pearl'),'Надеть');assert.equal(wallet.snapshot().cosmetics.equipped,'pearl');assert.equal(wallet.snapshot().coins,1100);
 const frame=page.querySelector('.ac-profile-current-frame');assert.equal(frame.hidden,false);assert.match(frame.src,/\/frames\/pearl\.png/);
 click(card('classic'),'Надеть');assert.equal(wallet.snapshot().cosmetics.equipped,'classic');assert.equal(frame.hidden,true);
 assert.equal(wallet.snapshot().coins,1100);assert.ok(card('frost').textContent.includes('Мало монет'));
 click(card('pearl'),'Надеть');click(page,'Назад');assert.equal(page.querySelectorAll('[data-choice]').length,6);
 v.destroy();confirm.handlers.click();assert.equal(wallet.snapshot().coins,1100);assert.equal(document.body.children.length,0);

 // Execute the real async appearance loader with controlled promises to prove
 // an old download cannot replace the currently equipped choice.
 const begin=runtime.indexOf(' function syncAppearance(){'),end=runtime.indexOf(' function redraw(',begin);
 assert.ok(begin>=0&&end>begin);
 const requests=[];
 const loader=new Function('requests',`
 let state={avatarId:'makar',bannerId:'atlantis'},wanted,disposed=false,dirty=false;
 const profile={},loaded={avatar:'makar',banner:'atlantis'},cosmeticFrameIds=new Set(${JSON.stringify(rows.map(r=>r.id))});
 const image=url=>new Promise((resolve,reject)=>requests.push({url,resolve,reject}));
 const cleanAppearance=()=>({avatar:'makar',banner:'atlantis'}),readAppearance=cleanAppearance,appearanceUrl=()=>'';\n
 ${runtime.slice(begin,end).replaceAll('import.meta.url',"'https://test.invalid/adventure-crafted/home-v3/runtime.mjs'")}\n
 return {set:id=>{state.frameId=id;syncAppearance();},profile,dispose:()=>disposed=true};
 `)(requests);
 loader.set('pearl');loader.set('lapis');assert.equal(requests.length,2);
 assert.match(requests[1].url,/\/profile\/frames\/lapis\.png/);
 requests[0].resolve('old');await Promise.resolve();assert.equal(loader.profile.frame,undefined);
 requests[1].resolve('current');await Promise.resolve();assert.equal(loader.profile.frame,'current');
 loader.set('classic');assert.equal(loader.profile.frame,undefined);
 loader.set('../../bad');assert.equal(requests.length,2);
 loader.set('frost');loader.dispose();requests[2].resolve('late');await Promise.resolve();assert.equal(loader.profile.frame,undefined);
 console.log('Economy Balance 1.3 PASS: 6 permanent original frames, 200-level paired settlement, atomic storage/backup, free ownership, real profile interactions and stale Home loading.');
})().catch(err=>{console.error(err);process.exitCode=1;});

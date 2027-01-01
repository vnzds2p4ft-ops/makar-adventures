import assert from 'node:assert/strict';
import fs from 'node:fs';
import {existsSync} from 'node:fs';
const installed=existsSync('src/match3/TreasureModel.ts');
const model=await import(installed?'../src/match3/TreasureModel.ts':'./TreasureModel.ts');
const {TREASURE_LEVELS,TREASURE_RECEIPTS,treasureReward,treasurePuzzle,startTreasure,pullTreasure,validateTreasure,realTreasureCompletion}=model;
assert.equal(TREASURE_LEVELS.length,40);assert.equal(new Set(TREASURE_RECEIPTS).size,40);
assert.equal(TREASURE_LEVELS.filter(l=>l<=30).reduce((sum,l)=>sum+treasureReward(l),0),70);
for(const level of [0,-5,1,4,201,999,5.5,NaN,'5'])assert.equal(treasureReward(level),0);
for(const level of TREASURE_LEVELS){
 const p=treasurePuzzle(level),start=startTreasure(p),steps=['drain','gold',...(p.reward===15?['gold2']:[]),'chest'];
 assert(validateTreasure(level,steps));assert(!validateTreasure(level,[]));assert(!validateTreasure(level,['drain','gold']));
 assert(!validateTreasure(level,[...steps,'chest']));assert(!validateTreasure(level,['unknown',...steps]));
 let state=start;
 for(const id of steps){const step=pullTreasure(p,state,id);assert.notEqual(step.state,state);state=step.state;assert.equal(Object.values(state.gold).reduce((a,b)=>a+b,0),p.reward);assert.equal(Object.values(state.water).reduce((a,b)=>a+b,0),3);}
 assert.equal(state.status,'won');assert.equal(state.gold.chest,p.reward);assert.equal(state.water.drain,3);
 assert.equal(start.open.length,0);assert.equal(start.gold.chest,0);assert.equal(pullTreasure(p,state,'spill').state,state);
 const wrong=pullTreasure(p,start,'spill');const invalid=pullTreasure(p,wrong.state,'gold');assert.equal(invalid.state.status,'lost');
 const alternate=pullTreasure(p,start,'gold');assert.equal(alternate.state.status,'playing');assert.equal(pullTreasure(p,alternate.state,'gold').state,alternate.state);
 for(const g of p.gates){assert(g.path.every(([x,y])=>x>=0&&x<=320&&y>=0&&y<=445));}
}
assert.equal(TREASURE_LEVELS.reduce((sum,l)=>sum+treasureReward(l),0),465);
let data=new Map(),storage={getItem:k=>data.get(k)??null};
assert.equal(realTreasureCompletion(5,storage),false);
data.set('makar.campaign.completed.v2','[1,2,3,4,5]');assert(realTreasureCompletion(5,storage));assert(!realTreasureCompletion(10,storage));
data.set('makar.campaign.completed.v2','not json');assert(!realTreasureCompletion(5,storage));
if(installed){
 const compact=p=>fs.readFileSync(p,'utf8').replace(/\s+/g,'').replaceAll('"',"'");
 const economy=compact('src/match3/Economy.ts'),game=compact('src/screens/GameScreen.ts'),view=compact('src/ui/TreasureView.ts');
 assert(economy.includes('...TREASURE_RECEIPTS')&&economy.includes('claimMiniTreasure')&&economy.includes('state.rewards.claimed.push(receipt)')&&economy.includes(economy.includes('MAKAR_ANALYTICS_V1')?"this.commitWallet(state,'treasure')?credited:undefined":'this.commitWallet(state)?credited:undefined'));
 assert(game.includes('!this.attempt.practice')&&game.includes('!realTreasureCompletion(spec.id)')&&game.includes('newTreasure&&reward&&realTreasureCompletion(spec.id)')&&game.includes('this.treasureDialog?.cancel()'));
 assert(view.includes('opt.claim(boardState.open)')&&view.includes('skip.onclick=()=>close(true)')&&game.includes("miniTreasureQueue.add('home',{coins:credited})"));
 // Bundle the real installed Economy source (not a mock), including its existing
 // storage CAS and reload sanitizer. Nothing is written to the player's storage.
 const {build}=await import('esbuild');
 const bundled=await build({entryPoints:['src/match3/Economy.ts'],bundle:true,platform:'node',format:'esm',write:false,logLevel:'silent'});
 const {Economy}=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].contents).toString('base64'));
 const entries=new Map();let fail=false;
 const storage={getItem:k=>entries.get(k)??null,setItem:(k,v)=>{if(fail)throw Error('storage failure');entries.set(k,v);}};
 const now=()=>1700000000000;
 let wallet=new Economy(storage,now);
 const win=level=>{const a=wallet.begin(level);assert(a);assert(wallet.finish(a,true,{difficulty:'easy',first:true,stars:1,chapter:false}));const complete=JSON.parse(storage.getItem('makar.campaign.completed.v2')||'[]');storage.setItem('makar.campaign.completed.v2',JSON.stringify([...complete,level]));};
 const simple=['drain','gold','chest'],advanced=['drain','gold','gold2','chest'];
 assert.equal(wallet.claimMiniTreasure(5,simple),undefined);win(5);
 const before=wallet.snapshot();assert.equal(wallet.claimMiniTreasure(5,['spill']),undefined);
 assert.equal(wallet.claimMiniTreasure(5,simple),10);
 assert.equal(wallet.snapshot().coins,before.coins+10);assert.equal(wallet.snapshot().lives,before.lives);
 assert.equal(wallet.claimMiniTreasure(5,simple),undefined);
 wallet=new Economy(storage,now);assert.equal(wallet.claimMiniTreasure(5,simple),undefined);assert.equal(wallet.snapshot().coins,before.coins+10);
 win(15);const balance=wallet.snapshot().coins;fail=true;assert.equal(wallet.claimMiniTreasure(15,advanced),undefined);assert.equal(wallet.snapshot().coins,balance);
 fail=false;assert.equal(wallet.claimMiniTreasure(15,advanced),15);
 wallet=new Economy(storage,now);assert.equal(wallet.snapshot().coins,balance+15);assert.equal(wallet.claimMiniTreasure(15,advanced),undefined);
 console.log('Actual Economy mini receipts: atomic balances, failed storage retry, persistent single claim, original lives preserved.');

}
console.log('Mini Treasure V1 PASS: 40 deterministic rooms, conservation of coins, success and failure paths, authentic completion, rewards 10/15, 70 per 30, no repeated reward sequence.');

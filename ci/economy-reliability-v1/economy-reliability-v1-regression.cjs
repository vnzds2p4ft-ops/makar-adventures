// Live settlement V2, exact displayed difficulty eligibility, storage faults and
// executed recovery methods. All storage is isolated; no actual player data.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{stripTypeScriptTypes}=require('node:module');
const root=process.env.LEVEL_BALANCE_ROOT||path.resolve(__dirname,'..');
function pure(name,bindings={}){
 let s=fs.readFileSync(path.join(root,'src/match3',name+'.ts'),'utf8');
 const names=[...new Set([...s.matchAll(/^export\s+(?:const|let|class|function)\s+(\w+)/gm)].map(m=>m[1]))];
 s=s.replace(/^import\s[\s\S]*?;\s*$/gm,'').replace(/^export\s+/gm,'');
 return new Function(...Object.keys(bindings),stripTypeScriptTypes(s,{mode:'transform'})+'\nreturn {'+names.join(',')+'};')(...Object.values(bindings));
}
const events=pure('Events'),painting=pure('PaintingAdventure'),treasure=pure('TreasureModel'),balance=pure('LevelBalanceV1'),curve=pure('DifficultyCurveV1',balance);
const {Economy,ECONOMY_KEY,campaignRewardTier11}=pure('Economy',{...events,...painting,...treasure,...curve});
const clock=()=>Date.UTC(2026,11,28,12);
function context(initial){
 let raw=initial?JSON.stringify(initial):null,readBlocked=false,writeBlocked=false,attempted=0,writes=0;
 const store={getItem(k){assert.equal(k,ECONOMY_KEY);if(readBlocked)throw Error('read denied');return raw;},setItem(k,v){assert.equal(k,ECONOMY_KEY);attempted++;if(writeBlocked)throw Error('quota');raw=v;writes++;}};
 return {store,newWallet:()=>new Economy(store,clock),raw:()=>raw,attempted:()=>attempted,writes:()=>writes,blockWrite:x=>writeBlocked=x,blockRead:x=>readBlocked=x};
}
const details=(difficulty='medium',stars=3,chapter=false)=>({difficulty,first:true,stars,chapter,campaignReward:true,settlementVersion:2});
const bases={normal:50,hard:100,expert:200};
const tiers={normal:0,hard:0,expert:0};let eligible=0;
for(let id=1;id<=200;id++){
 const t=context(),w=t.newWallet(),tier=curve.difficultyTierV1(id),hard=tier!=='normal';
 tiers[tier]++;
 // Deliberately contradict the old mechanical flag: visible tier controls event.
 const ticket=w.begin(id),r=w.finish(ticket,true,details(hard?'easy':'hard',1,id===30));
 assert.deepEqual(r,{coins:bases[tier]+10+(id===30?500:0),stars:1,newStars:1});
 assert.equal(w.snapshot().events.counts.secret,Number(hard));eligible+=Number(hard);
 assert.equal(t.newWallet().snapshot().bestStars[id],1);
 assert.equal(w.finish(ticket,true,details()),undefined);
 const replay=w.begin(id);
 assert.deepEqual(w.finish(replay,true,{...details(hard?'easy':'hard'),first:false,chapter:id===30}),{coins:20,stars:3,newStars:2});
 assert.equal(w.snapshot().events.counts.secret,hard?2:0);
 assert.equal(w.claimEvent('secret'),hard);
 assert.equal(w.claimEvent('secret'),false);
}
assert.deepEqual(tiers,{normal:140,hard:48,expert:12});assert.equal(eligible,60);
{
 const t=context({coins:3000,lives:4,crystals:3}),w=t.newWallet(),before=w.snapshot(),ticket=w.begin(30);
 const won=details('hard',2,true);
 const raw=t.raw();
 t.blockWrite(true);
 assert.equal(w.finish(ticket,true,won),undefined);assert.deepEqual(w.snapshot(),before);assert.equal(t.raw(),raw);
 assert.equal(w.begin(31),undefined,'cannot start a new board while awaiting the write');
 assert.equal(w.buyContinue(ticket,1),false,'cannot buy more turns after a won board');
 assert.equal(w.losesLifeOnExit(ticket),false);
 assert.equal(w.finish(ticket,false),undefined,'loss cannot replace a pending win');
 assert.equal(w.claimDaily(),false);
 for(let retry=0;retry<3;retry++){assert.equal(w.finish(ticket,true,{...won,stars:3}),undefined);assert.deepEqual(w.snapshot(),before);}
 t.blockWrite(false);t.blockRead(true);assert.equal(w.finish(ticket,true,won),undefined);t.blockRead(false);
 assert.deepEqual(w.snapshot(),before);
 // Separate tab claims a legitimate reward before the retry. Retain it.
 const other=t.newWallet();assert.equal(other.claimDaily(),true);assert.equal(other.snapshot().coins,3050);
 const expected=bases[curve.difficultyTierV1(30)]+20+500;
 // Altered details cannot change the original recorded grade or legacy policy.
 const r=w.finish(ticket,true,{difficulty:'easy',first:false,stars:1,chapter:false});
 assert.deepEqual(r,{coins:expected,stars:2,newStars:2});
 const saved=t.newWallet().snapshot();
 assert.equal(saved.coins,3050+expected);assert.equal(saved.bestStars[30],2);
 assert.equal(saved.profile.wins,before.profile.wins+1);assert.equal(saved.lives,before.lives);
 assert.equal(saved.events.counts.secret,curve.difficultyTierV1(30)==='normal'?0:1);
 assert.equal(w.finish(ticket,true,won),undefined);
 const re=w.begin(30);assert.equal(w.finish(re,true,won).coins,0,'no replay mint');
}
{
 const t=context({coins:3000,lives:4}),w=t.newWallet(),before=w.snapshot(),ticket=w.begin(8);
 t.blockWrite(true);assert.equal(w.finish(ticket,true,details()),undefined);
 w.abandon(ticket); // Explicit discard / technical navigation cleanup: no life or victory credit.
 t.blockWrite(false);assert.deepEqual(w.snapshot(),before);
 const fresh=w.begin(8);assert.ok(fresh);assert.equal(w.finish(fresh,true,details()).coins,130);
 assert.equal(w.snapshot().lives,4);
}
{
 const t=context({coins:3000,lives:4}),w=t.newWallet(),before=w.snapshot(),q=w.begin(0);
 t.blockWrite(true);assert.ok(w.buyContinue(q,1));assert.equal(w.finish(q,true,details()),undefined);
 t.blockWrite(false);assert.deepEqual(w.snapshot(),before);
 const invalid=w.begin(201);assert.equal(w.finish(invalid,true,details()),undefined);w.cancel(invalid);assert.deepEqual(w.snapshot(),before);
 const noStore=new Economy(undefined,clock),p=noStore.begin(1);assert.equal(noStore.finish(p,true,details()),undefined);assert.equal(noStore.snapshot().coins,0);noStore.cancel(p);
}
// Execute the real early result path and the actual modal methods using
// controlled wallet failures and tiny UI objects, not a duplicate implementation.
const game=fs.readFileSync(path.join(root,'src/screens/GameScreen.ts'),'utf8');
const from=game.indexOf('const reward = this.attempt',game.indexOf('private finishCompletedLevel')),to=game.indexOf('this.attempt = undefined;',from);
assert.ok(from>=0&&to>from);
const part=game.slice(from,to)+'this.attempt = undefined; return true;';
assert.match(part,/settlementVersion:\s*2/);
assert.match(game.slice(to,to+900),/unlockAfter\(spec\.id\)/,'campaign unlock only after success guard');
const begin=game.indexOf('    private clearVictorySaveRecovery()'),end=game.indexOf('    private offerExtraMoves()',begin);
assert.ok(begin>=0&&end>begin);
let qa=false,completed=false,closed=0,navigated=0,stops=0;
const t=context({coins:500,lives:5}),wallet=t.newWallet();
const bindings={economy:wallet,playtestActive:()=>qa,isCompleted:()=>completed,chapterSize:30,fitWindowText(){},navigation:{width:390,height:844,showScreen(){navigated++;}},HomeScreen:class {}};
const prefix=part;
const run=new Function(...Object.keys(bindings),'spec','grade','won',prefix);
const uiBody=stripTypeScriptTypes('class Recovery {'+game.slice(begin,end)+'}',{mode:'transform'});
const Recovery=new Function(...Object.keys(bindings),uiBody+'\nreturn Recovery;')(...Object.values(bindings));
const ui=new Recovery();
const button=()=>({text:'',setText(v){this.text=v;}});
const makeWindow=()=>({visible:false,interactiveChildren:false,resize(){},show(){return Promise.resolve();}});
Object.assign(ui,{attempt:wallet.begin(1),victorySaveWindow:makeWindow(),victorySaveMessage:{},victorySaveDetail:{},victorySaveExit:button(),
 premium:{closeTools(){closed++;},select(){},interactiveChildren:true},toolHighlight:{clear(){}},
 match3:{stopPlaying(){stops++;},board:{getAnimationEpoch:()=>1}},gameContainer:{interactiveChildren:true},
 obstaclesV2:{active:false},addChild(){},
 finishCompletedLevel(won){const r=run.call(this,...Object.values(bindings),{id:1,hard:false,obstacles:[]},1,won);if(r){completed=true;return r;}}
});
(async()=>{
 t.blockWrite(true);assert.equal(ui.finishCompletedLevel(true),undefined);assert.equal(completed,false);assert.ok(ui.attempt);
 assert.equal(ui.victorySaveWindow.visible,true);assert.equal(ui.gameContainer.interactiveChildren,false);assert.equal(ui.premium.interactiveChildren,false);
 await Promise.resolve();assert.equal(ui.victorySaveWindow.interactiveChildren,true);
 ui.retryVictorySave();assert.equal(completed,false);assert.equal(ui.victorySaveWindow.interactiveChildren,true);
 ui.exitVictorySave();assert.equal(ui.victorySaveExitArmed,true);assert.equal(navigated,0);assert.ok(ui.attempt);
 t.blockWrite(false);ui.retryVictorySave();assert.equal(completed,true);assert.equal(ui.victorySaveWindow.visible,false);assert.equal(ui.attempt,undefined);
 assert.equal(wallet.snapshot().coins,560);assert.equal(wallet.snapshot().lives,5);
 assert.equal(ui.victorySaveExitArmed,false);ui.retryVictorySave();assert.equal(wallet.snapshot().coins,560);
 completed=false;ui.attempt=wallet.begin(1);t.blockWrite(true);ui.finishCompletedLevel(true);await Promise.resolve();
 ui.exitVictorySave();assert.equal(navigated,0);ui.exitVictorySave();assert.equal(navigated,1);assert.equal(ui.attempt,undefined);assert.equal(ui.victorySaveWindow.visible,false);
 t.blockWrite(false);assert.equal(wallet.snapshot().lives,5);
 assert.ok(closed>=2&&stops>=2);
 console.log('Economy Reliability 1.0 PASS: 200 exact visible difficulty tiers, 60 eligible; blocked/read-denied storage, stable retry, cross-tab refresh, duplicate protection, no life loss on discard, real result recovery methods.');
})().catch(e=>{console.error(e);process.exitCode=1;});

/* Real screen/engine/HUD/economy methods, in a renderer-free integration fixture. */
const assert=require('node:assert/strict');
const {extract,method,compile,U,L,actualDefinition}=require('../level-final-qa-v1/audit.cjs');
const {runtimeModule}=require('../obstacle-balance-v1/probe.cjs');
const {Economy,gradeWin}=runtimeModule('Economy');
const {campaignSize,chapterSize}=runtimeModule('Campaign');
const activeTools=[0,1,2,3], storageKey='makar.tools.beta508';
let checks=0;
const eq=(a,b,m)=>{checks++;assert.deepEqual(a,b,m);};
const ok=(a,m)=>{checks++;assert.ok(a,m);};
const nop=()=>{}, drain=()=>new Promise(r=>setImmediate(r)), memory=()=>{let block=false;const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>{if(block)throw Error('blocked write');m.set(k,String(v));},removeItem:k=>m.delete(k),block:v=>block=v};};
const action=extract('match3/Match3Actions.ts','Match3Actions','useTool',U);
const swap=extract('match3/Match3Actions.ts','Match3Actions','swapPieces',U);
const handle=extract('screens/GameScreen.ts','GameScreen','handleToolTarget',{feedback:nop});
const complete=extract('screens/GameScreen.ts','GameScreen','onProcessComplete');
const hasTool=extract('ui/PremiumHud.ts','PremiumHud','hasTool');
const consume=extract('ui/PremiumHud.ts','PremiumHud','consume',{activeTools,storageKey});
const setTestMode=extract('ui/PremiumHud.ts','PremiumHud','setTestMode');
const hint=extract('ui/PremiumHud.ts','PremiumHud','select',{activeTools,names:['Кирка','Духовая трубка','Обелиск энергии','Телепорт'],matteGameplayEnabled:()=>true});
function hud(){
 const store=memory();global.localStorage=store;
 return {store,inventory:[2,2,2,3,0,0,0,1],testMode:false,hasTool,consume,setTestMode,menuOpen:false,hint:{},interactiveChildren:true,closeTools(){},select(index){this.selected=index;},refreshAbilityCounter(slot){this.refreshed=slot;}};
}
const graphic={clear(){return this;},roundRect(){return this;},stroke(){return this;}};
const first={row:0,column:0},second={row:2,column:2};
const key=p=>p.row*3+p.column;
function fixture(a,b,blocked='',delay){
 const premium=hud(),events=[];
 const grid=[[a,2,3],[2,3,1],[3,1,b]];
 let epoch=1;
 const pieces=grid.flatMap((r,row)=>r.map((type,column)=>({type,row,column,getGridPosition(){return {row:this.row,column:this.column};},isLocked(){return blocked==='locked'&&key(this)===8;},animateSwap:async()=>{if(delay)await delay;events.push('animation');}})));
 const board={grid,pieces,commonTypes:[1,2,3],getAnimationEpoch:()=>epoch,getPieceByPosition:p=>pieces.find(x=>key(x)===key(p)),getViewPositionByGridPosition:p=>({x:p.column*50,y:p.row*50}),isFrozen:p=>blocked==='frozen'&&key(p)===8,isProtectedBonus:p=>blocked==='protected'&&key(p)===8,bringToFront:nop};
 const game={board,special:{isSpecial:t=>t>=6&&t<=12,preferredPositions:[]},onMove:()=>events.push('move'),process:{start:()=>events.push('settle')},config:{tileSize:50},stopPlaying:()=>events.push('stop')};
 const actions={match3:game,busy:false,canUseTool(){return !this.busy;},useTool:action,swapPieces:swap,showToolEffect:(kind)=>events.push(kind)};
 game.actions=actions;
 const screen={premium,selectedTool:3,toolActionGeneration:0,toolBusy:false,finished:false,portraitPaused:false,match3:game,toolHighlight:graphic,observeBoard:nop,react:()=>events.push('reaction')};
 return {screen,premium,events,grid,advanceEpoch:()=>{epoch++;}};
}
async function selectPair(f,to=second){ok(handle.call(f.screen,first));ok(handle.call(f.screen,to));await drain();}
async function tools(){
 for(const [a,b] of [[1,2],...Array.from({length:7},(_,i)=>[[1,i+6],[i+6,1]]).flat()]){
  const f=fixture(a,b);await selectPair(f);
  eq(f.grid[0][0],b);eq(f.grid[2][2],a);
  eq(f.events,[7,'animation','animation','settle','reaction']);
  eq(f.premium.inventory[3],2);eq(f.premium.inventory[7],1);eq(JSON.parse(f.premium.store.getItem(storageKey))[3],2);
  eq(f.screen.selectedTool,-1);eq(f.premium.refreshed,3);ok(!f.screen.toolBusy);ok(f.premium.interactiveChildren);
 }
 for(const [a,b,blocked] of [[1,8,'frozen'],[1,8,'protected'],[1,2,'locked'],[6,12,'']]){
  const f=fixture(a,b,blocked);await selectPair(f);
  eq(f.events,[]);eq(f.grid[0][0],a);eq(f.grid[2][2],b);eq(f.premium.inventory[3],3);eq(f.premium.store.getItem(storageKey),null);ok(!f.screen.toolBusy);eq(f.screen.selectedTool,3);
 }
 const wrong=fixture(1,2);await selectPair(wrong,first);eq(wrong.events,[]);eq(wrong.premium.inventory[3],3);
 const empty=fixture(1,2);empty.premium.inventory[3]=0;ok(handle.call(empty.screen,first));eq(empty.screen.selectedTool,-1);eq(empty.events,[]);eq(empty.premium.consume(3),false);eq(empty.premium.consume(-1),false);eq(empty.premium.consume(8),false);eq(empty.premium.consume(NaN),false);
 const hintHud={hint:{},syncMenuVisuals:nop,quickPlates:[]};hint.call(hintHud,3);ok(hintHud.hint.text.includes('Телепорт'));ok(hintHud.hint.text.includes('бонус'));
 const f=fixture(1,8);f.premium.setTestMode(true);await selectPair(f);eq(f.premium.inventory[3],98);eq(f.premium.store.getItem(storageKey),null);f.premium.setTestMode(false);eq(f.premium.inventory[3],3);
 // Force a late result while entering a later scene, including practice mode.
 let release;const delayed=fixture(1,8,'',new Promise(r=>release=r));
 handle.call(delayed.screen,first);handle.call(delayed.screen,second);ok(delayed.screen.toolBusy);
 const hide=extract('screens/GameScreen.ts','GameScreen','hide',{economy:{cancel:nop},document:{documentElement:{classList:{remove:nop},style:{removeProperty:nop}}},setCuePause:nop,gsap:{to:async()=>{}}});
 Object.assign(delayed.screen,{attempt:{},clearVictorySaveRecovery:nop,clearMoveCountdown:nop,tutorial:{},clearVictory:nop,continueOffer:{},resetSmartHint:nop,vfx:{clearVisuals:nop},clearCelebration:nop,gameContainer:{}});
 await hide.call(delayed.screen);
 ok(delayed.screen.finished);ok(!delayed.premium.interactiveChildren);eq(delayed.screen.attempt,undefined);
 // The real onProcessComplete path must no longer deliver a stale result.
 delayed.screen.obstaclesV2={adapter:{finish:nop}};delayed.screen.level={outcome(){throw Error('late result processed');}};complete.call(delayed.screen);
 delayed.premium.setTestMode(true);delayed.screen.finished=false;delayed.screen.portraitPaused=false;delayed.screen.selectedTool=2;delayed.premium.interactiveChildren=false;delayed.screen.toolBusy=true;release();await drain();
 eq(delayed.premium.inventory[3],99);eq(delayed.screen.selectedTool,2);ok(delayed.screen.toolBusy);ok(!delayed.premium.interactiveChildren);
 // The production board reset also independently cancels an old action.
 let resume;const reset=fixture(1,8,'',new Promise(r=>resume=r));handle.call(reset.screen,first);handle.call(reset.screen,second);reset.advanceEpoch();reset.screen.toolBusy=true;resume();await drain();eq(reset.premium.inventory[3],3);ok(reset.screen.toolBusy);ok(!reset.events.includes('settle'));
 const failure=fixture(1,8);failure.screen.match3.actions.useTool=async()=>{throw Error('test render failure');};
 const warn=console.warn;try{console.warn=nop;await selectPair(failure);}finally{console.warn=warn;}
 eq(failure.premium.inventory[3],3);ok(!failure.screen.toolBusy);ok(failure.premium.interactiveChildren);
 ok(method('screens/GameScreen.ts','GameScreen','prepare').body.includes('++this.toolActionGeneration'));
}
function results(){
 const storage=memory(),economy=new Economy(storage,()=>1780000000000);
 let qa=false,unlock=[],progress=[],preview=[],recoveries=0,shown=[];
 const finish=extract('screens/GameScreen.ts','GameScreen','finishCompletedLevel',{
  economy,gradeWin,chapterSize,campaignSize,playtestMax:200,playtestActive:()=>qa,
  isCompleted:id=>unlock.includes(id),puzzleCompletedCount:()=>unlock.length,previewCompletedCount:x=>x,
  treasureReward:()=>0,realTreasureCompletion:()=>false,advancePlaytest:id=>preview.push(id),unlockAfter:id=>unlock.push(id),
  notePuzzleWin:(a,b,id)=>progress.push(id),isAtlantisCompletion:()=>false,feedback:nop
 });
 function screen(id){
  const level=new L.MakarLevel();level.reset({...actualDefinition(1).spec,id});level.remaining=level.remaining.map(()=>0);
  return {level,missionGameplay:new (runtimeModule('MissionGameplay').MissionGameplay)(),attempt:economy.begin(qa?0:id),living:{reset:nop,play:nop},refreshPortrait:nop,obstaclesV2:{active:false},resultStars:{children:[{},{},{}]},next:{},retry:{},premium:{closeTools:nop,select:nop},toolHighlight:graphic,match3:{stopPlaying:nop},gameContainer:{},worldTransition:{preloadPaintings:nop},clearVictorySaveRecovery:nop,showVictorySaveRecovery(){recoveries++;},showVictory(...args){shown.push(args);}};
 }
 const start=economy.snapshot();
 const practice=screen(0);ok(practice.attempt.practice);finish.call(practice,true);eq(recoveries,0);eq(shown.length,1);eq(shown[0][0],0);eq(shown[0][2],undefined);eq(economy.snapshot(),start);eq(unlock,[]);eq(progress,[]);ok(practice.retry.visible);eq(practice.attempt,undefined);
 qa=true;const previewScreen=screen(7);finish.call(previewScreen,true);eq(preview,[7]);eq(unlock,[]);eq(economy.snapshot(),start);qa=false;
 const ordinary=screen(1);ok(ordinary.attempt);storage.block(true);finish.call(ordinary,true);eq(recoveries,1);ok(ordinary.attempt);eq(shown.length,2);eq(unlock,[]);eq(economy.snapshot(),start);
 storage.block(false);finish.call(ordinary,true);eq(ordinary.attempt,undefined);eq(unlock,[1]);eq(shown.length,3);ok(shown[2][2]>0);eq(economy.snapshot().coins,start.coins+shown[2][2]);eq(economy.snapshot().lives,start.lives);ok(ordinary.next.visible);
 const replay=screen(1);const after=economy.snapshot();finish.call(replay,true);ok(shown[3][2]>=0);eq(economy.snapshot().coins,after.coins+shown[3][2]);eq(economy.snapshot().lives,after.lives);
 const loss=screen(2),before=economy.snapshot();finish.call(loss,false);eq(loss.attempt,undefined);eq(economy.snapshot().lives,before.lives-1);eq(shown.length,4);
 const practiceLoss=screen(0),afterLoss=economy.snapshot();finish.call(practiceLoss,false);eq(economy.snapshot(),afterLoss);eq(recoveries,1);
}
(async()=>{await tools();results();console.log('Gameplay Integration 1.0 PASS: '+checks+' actual screen/action/HUD/wallet checks; seven bonus types in both orders, invalid moves, inventory isolation, cancellation, practice, real wins and save retry.');})().catch(e=>{console.error(e);process.exitCode=1;});

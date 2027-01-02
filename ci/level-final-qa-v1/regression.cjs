/* Production preparation, recovery, turn settlement and campaign receipts.
   Rendering stand-ins and offline screening do not constitute device playtesting. */
const assert=require('node:assert/strict'),fs=require('node:fs');
const A=require('./audit.cjs'),{runtimeModule,hash}=require('../obstacle-balance-v1/probe.cjs');
const {R,U,H,P,F,S,C,L,pos,key,rng,extract,open,actualDefinition,actualPreview}=A;
const {replay}=require('./fresh-screen.cjs');
const evidence=require('./fresh-evidence.json');
let checks=0,receipts=0,recovered=0,finalTurns=0,replays=0,manual=new Set(require('../level-playtest-v1/decision.json').manual);
const eq=(a,b,m)=>{checks++;assert.deepEqual(a,b,m);},ok=(a,m)=>{checks++;assert.ok(a,m);};
const zero=()=>{},noop=()=>Promise.resolve(),point=()=>({scale:{set:zero},text:''});
const {Economy,ECONOMY_KEY,gradeWin}=runtimeModule('Economy'),{CampaignProgress}=runtimeModule('CampaignProgress');
const {selectOnboardingLesson,acknowledgeOnboardingLesson}=runtimeModule('LevelOnboardingV1');
const {LIVE_TUTORIAL_KEY}=runtimeModule('LiveTutorial');
const memory=()=>{const values=new Map();return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k),values};};
const boardRecover=extract('match3/Match3Board.ts','Match3Board','recoverIfStuck',{...U,...R});
const actMove=extract('screens/GameScreen.ts','GameScreen','onMove',{spentMoveWarning:()=>undefined,feedback:zero});
const actPop=extract('screens/GameScreen.ts','GameScreen','onPop',{feedback:zero,specialCue:()=>undefined,tileCue:()=>undefined});
const complete=extract('screens/GameScreen.ts','GameScreen','onProcessComplete');
const tutorialAnalytics=[];
const dismiss=extract('screens/GameScreen.ts','GameScreen','dismissTutorial',{acknowledgeOnboardingLesson,economy:{analyticsTutorial:action=>tutorialAnalytics.push(action)}});
const checkpoint=extract('match3/Match3Process.ts','Match3Process','processCheckpoint',{...U});
function withGoals(level){level.remaining=level.remaining.map(()=>0);}
function ui(h){
 const calls={turn:0,freeze:0,win:0,loss:0,start:0};
 Object.assign(h,{
  finished:false,guideFirstMove:true,onboardingBonuses:['special-blast'],comboLabel:point(),comboBaseScale:1,
  resetSmartHint:zero,observeBoard:zero,clearMoveCountdown:zero,react:zero,updateHud:()=>{h.hudDirty=false;},
  vfx:{onMove:zero,onPop:zero},goalIcons:[],goalPulseTimes:[],
  offerExtraMoves:()=>{h.finished=true;calls.loss++;},finishCompletedLevel:won=>{eq(won,true);calls.win++;},
 });
 h.obstacles.markFreezeMove=()=>{calls.freeze++;};
 h.obstacles.finishFreezeMove=zero;h.obstacles.finishHoneyMove=zero;
 const turn=h.obstaclesV2.completeTurn;
 h.obstaclesV2.completeTurn=()=>{calls.turn++;return turn();};
 return calls;
}
const validMove={from:{row:4,column:2},to:{row:4,column:3},valid:true};
const invalidMove={...validMove,valid:false};
function installDeadFixture(h){
 const b=h.board;
 b.grid=b.grid.map((r,i)=>r.map((v,j)=>v===U.VOID_CELL?v:1+(i+j)%4));
 const mask=b.grid.map(r=>r.map(v=>v===U.VOID_CELL?'0':'1').join(''));
 b.pieces=pos.flatMap(p=>{const type=b.grid[p.row][p.column];return type<0?[]:[{...p,type,animateSwap:noop}];});
 b.getPieceByPosition=p=>b.pieces.find(q=>key(p)===key(q));
 b.getViewPositionByGridPosition=p=>({x:p.column*50,y:p.row*50});
 b.spawnPiece=async(p,type)=>{const q=b.getPieceByPosition(p);ok(q);q.type=type;b.grid[p.row][p.column]=type;};
 b.shouldRecoverBoard=()=>h.level.outcome()==='playing';
 return mask;
}
async function auditRecovery(id){
 const h=open(id,7981371+id*41),b=h.board,mask=installDeadFixture(h);
 const fixed=p=>!!b.isFrozen(p),blocked=p=>fixed(p)&&!b.iceMatchable(p),before=U.match3CloneGrid(b.grid),field=h.adapter.field.snapshot(),legacy=JSON.stringify(h.obstacles.cells);
 eq(R.hasPlayableMove(b.grid,b.commonTypes,fixed,blocked),false,'dead board fixture '+id);
 const goals=[...h.level.remaining],moves=h.level.moves;
 h.level.moves=0;await boardRecover.call(b);eq(b.grid,before,'paused terminal board is preserved '+id);h.level.moves=moves;
 const old=Math.random;Math.random=rng(7318751+id*37);
 try{await boardRecover.call(b);}finally{Math.random=old;}
 ok(R.hasPlayableMove(b.grid,b.commonTypes,fixed,blocked),'live recovery '+id);
 eq(U.match3GetGroups(b.grid,b.commonTypes,[],3,blocked,p=>!fixed(p)).length,0,'no spontaneous match '+id);
 eq(h.level.moves,moves);eq(h.level.remaining,goals);eq(h.adapter.field.snapshot(),field);eq(JSON.stringify(h.obstacles.cells),legacy);
 for(const p of pos){const v=b.grid[p.row][p.column];if(mask[p.row][p.column]==='0'||fixed(p))eq(v,before[p.row][p.column]);if(v>0)eq(b.getPieceByPosition(p)?.type,v,'sprite and logical tile agree '+id);}
 eq(new Set(b.pieces.map(key)).size,b.pieces.length);recovered++;
}
async function auditFinalTurn(id){
 const h=open(id,839721+id),calls=ui(h),b=h.board,l=h.level;
 if(!b.settleV2Turn){eq(h.adapter.mode,undefined);return;}
 const before=l.moves;
 actMove.call(h,invalidMove);eq(l.moves,before);eq(calls.freeze,0);eq(await b.settleV2Turn(),false);
 // A loss candidate is not yet a settled loss, even with zero moves.
 l.moves=1;actMove.call(h,validMove);eq(l.moves,0);eq(calls.freeze,1);eq(h.guideFirstMove,false);eq(h.onboardingBonuses,undefined);
 const n=calls.turn;await b.settleV2Turn();eq(calls.turn,n+1,'last accepted move settles environment '+id);
 // Re-entry after the movement-created cascade only settles the egg if pending.
 await b.settleV2Turn();const after=h.adapter.field.snapshot();eq(await b.settleV2Turn(),false);eq(h.adapter.field.snapshot(),after);
 // If all goals are already collected, no fresh environmental action.
 withGoals(l);const t=calls.turn;eq(await b.settleV2Turn(),false);eq(calls.turn,t);
 complete.call(h);complete.call(h);eq(calls.win,1);eq(calls.loss,0);finalTurns++;
}
async function auditLastCascade(){
 // Level 167 has the actual magic vortex. The only remaining goal may be
 // completed by a cascade after its final-turn pull, before the loss offer.
 const h=open(167,9300281),b=h.board,calls=ui(h),l=h.level;
 const source=h.adapter.field.snapshot().find(o=>o.kind==='magicVortex');
 ok(source,'magic vortex fixture');
 // Real field phase/target selection. Simulate only the renderer's board removal.
 let removed=0;
 h.obstaclesV2.completeTurn=async()=>{
  const result=h.adapter.completeTurn(()=>false,()=>false,p=>{
   if(!b.grid[p.row]||b.grid[p.row][p.column]<=0)return false;
   b.grid[p.row][p.column]=0;removed++;return true;
  });return result;
 };
 // The production fixture starts in warning; if not, let one real turn arm it.
 if(source.phase!=='warning'){h.adapter.beginTurn();await b.settleV2Turn();}
 // The fresh board is settled and goals remain.
 // Remove the other vortex and leave the warning source at one stage,
 // using actual direct-impact rules and actual goal routing.
 for(const o of h.adapter.field.snapshot().filter(o=>o.kind==='magicVortex')){
  for(let i=0;i<o.value-(key(o)===key(source)?1:0);i++)h.adapter.hit(o,true,new Set());
 }
 eq(l.remaining[0],1);eq(h.adapter.field.snapshot().filter(o=>o.kind==='magicVortex').length,1);
 // Damage resets the warning phase; the preceding accepted turn arms it.
 if(h.adapter.field.snapshot()[0].phase!=='warning'){
  actMove.call(h,validMove);eq(await b.settleV2Turn(),false);
 }
 eq(h.adapter.field.snapshot()[0].phase,'warning');
 const chip=l.spec.goals[1].name;
 for(let i=0;i<l.spec.goals[1].count;i++)actPop.call(h,{isSpecial:false,piece:{name:chip,column:3}});
 eq(l.remaining,[1,0]);l.moves=1;
 actMove.call(h,validMove);
 let round=0,stop=0,recovery=0,epoch=1;
 b.getAnimationEpoch=()=>epoch;b.recoverIfStuck=async()=>{recovery++;};
 const process={match3:h.match3,processing:true,runProcessRound(){round++;},stop(){stop++;this.processing=false;complete.call(h);}};
 await checkpoint.call(process);
 ok(removed>0,'real vortex absorbed on last move');eq(round,1,'last move starts a new cascade');eq(stop,0);eq(calls.loss,0);
 // Control the renderer-free refill to produce a real matching group next
 // to the last vortex. The production match handler must collect that goal.
 const group=[{row:source.row-1,column:source.column-2},{row:source.row-1,column:source.column-1},{row:source.row-1,column:source.column}];
 for(const p of group)b.grid[p.row][p.column]=1;
 ok(U.match3GetGroups(b.grid,b.commonTypes).some(g=>group.every(p=>g.cells.some(q=>key(p)===key(q)))));
 b.onV2Match(group,new Set(),'piece-dragon');
 eq(l.remaining,[0,0]);eq(h.adapter.field.snapshot().filter(o=>o.kind==='magicVortex').length,0);
 const fresh=open(167,9300281);b.grid=fresh.board.grid;
 await checkpoint.call(process);
 eq(l.outcome(),'win');eq(stop,1);eq(recovery,1);eq(calls.win,1);eq(calls.loss,0);
 // A final move with an unmet goal and no pending work really loses.
 const z=open(1,175311),zc=ui(z);z.level.moves=1;actMove.call(z,validMove);
 complete.call(z);eq(zc.win,0);eq(zc.loss,1);
}
async function auditTutorial(){
 const s=memory(),{spec,encounter}=actualDefinition(2),lesson=selectOnboardingLesson(spec,encounter,s);
 ok(lesson);const host={tutorialLesson:lesson,attempt:{},tutorial:{visible:true,interactiveChildren:true,hide:noop},tutorialStore:()=>s,finished:false,resetSmartHint:zero,started:0,startLevelPlay(){this.started++;}};
 await dismiss.call(host,true);eq(host.started,1);eq(host.guideFirstMove,false);eq(host.onboardingBonuses,undefined);eq(selectOnboardingLesson(spec,encounter,s),undefined);await dismiss.call(host,false);eq(host.started,1);eq(tutorialAnalytics,['skipped']);
 const d=actualDefinition(3),l=selectOnboardingLesson(d.spec,d.encounter,s);ok(l);
 let release;host.tutorialLesson=l;host.attempt={};host.tutorial.visible=host.tutorial.interactiveChildren=true;host.tutorial.hide=()=>new Promise(r=>release=r);
 const delayed=dismiss.call(host,false);host.attempt={};release();await delayed;eq(host.started,1,'stale tutorial never starts replacement attempt');eq(tutorialAnalytics,['skipped','accepted']);
}
async function main(){
 const seeds=+(process.env.QA_OPENING_SEEDS||32);ok(Number.isInteger(seeds)&&seeds>0);const opening=A.auditOpenings(seeds);eq(opening.bad,[]);eq([opening.total,opening.active,opening.voids,opening.vines,opening.treasure],[200,18455,1345,14,3].map(n=>n*seeds));
 eq(evidence.length,200);let wins=0,cap=0,unresolved=0,zeroOpen=0;
 const storage=memory();global.localStorage=storage;
 let wallet=new Economy(storage,()=>1780000000000);
 eq(C.unlockedLevel(),1);eq(C.completedCount(),0);
 for(let id=1;id<=200;id++){
  const {spec,encounter}=actualDefinition(id),d=A.expectedDefinition(id),r=evidence[id-1];
  eq(r.id,id);eq(r.hash,hash(d));eq(r.moves,d.moves);eq(spec.moves,d.moves);eq(r.r.length,6);
  const i=(id*11)%6;eq(replay(d,Math.floor(i/2),i%2),r.r[i],'fresh independent replay '+id);replays++;
  const n=r.r.filter(a=>a[0]==='win'&&a[1]<=spec.moves).length;wins+=n;
  if(n<=2)manual.add(id);
  for(const a of r.r){if(a[0]==='cap'){cap++;manual.add(id);}if(!['win','cap'].includes(a[0]))unresolved++;if(!a[3])zeroOpen++;}
  const l=new L.MakarLevel();l.reset(spec);const initial=[...l.remaining];
  l.spendMove(false);eq(l.moves,spec.moves);eq(l.remaining,initial);eq(l.collect('not-a-goal'),-1);eq(l.remaining,initial);
  for(const [i,g] of spec.goals.entries()){
   ok(Number.isInteger(g.count)&&g.count>0);
   if(g.name.startsWith('obstacle-v2-')){
    const kind=P.v2GoalKind(g.name);ok(kind&&encounter);
    const items=encounter.items.filter(o=>o.kind===kind||F.seekerGoalKind(o.kind)===kind);
    ok(items.length,'unavailable goal '+id+' '+g.name);
    if(kind==='magicWater'){const cells=pos.filter(p=>spec.mask?.[p.row]?.[p.column]!=='0').length;ok(g.count<=cells-items.length);}
    else if(kind==='pairedRune')ok(g.count<=items.length/2);
    else if(kind==='treasury')ok(g.count<=items.filter(o=>o.kind==='treasury').length);
    else if(!['windTotem','stormCrystal','shockTotem','lightningOrb'].includes(kind))ok(g.count<=items.length,'obstacle goal ceiling '+id+' '+kind);
   }else if(g.name.startsWith('obstacle-'))ok(g.count<=spec.obstacles.filter(o=>o.kind===g.name.slice(9)).length,'legacy goal ceiling '+id+' '+g.name);
   else ok(A.cfg.campaignTileNames.includes(g.name),'unknown goal '+id);
   for(let j=0;j<g.count;j++)eq(l.collect(g.name),i);
   eq(l.collect(g.name),-1);eq(l.remaining[i],0);
  }
  l.moves=1;l.spendMove(true);l.spendMove(true);eq(l.moves,0);eq(l.outcome(),'win','winning last move '+id);l.reset(spec);eq(l.remaining,initial);eq(l.moves,spec.moves);
  // Real campaign + wallet integration, with storage restore between chapters.
  eq(C.unlockedLevel(),id);C.chooseLevel(id+1);eq(C.selectedLevel().id,id);
  const before=wallet.snapshot(),ticket=wallet.begin(id);ok(ticket);eq(wallet.snapshot().lives,before.lives);
  const grade=gradeWin(0,spec.moves),details={difficulty:spec.hard?'hard':spec.obstacles.length||encounter?'medium':'easy',first:!C.isCompleted(id),campaignReward:true,settlementVersion:2,stars:grade,chapter:id===30};
  const reward=wallet.finish(ticket,true,details);ok(reward);eq(wallet.finish(ticket,true,details),undefined);eq(wallet.snapshot().lives,before.lives);
  C.unlockAfter(id);eq(C.completedCount(),id);eq(C.unlockedLevel(),Math.min(200,id+1));eq(C.isCompleted(id),true);
  eq(CampaignProgress.restoreRecords(CampaignProgress.readRecords(storage,ECONOMY_KEY)).state.count,id);
  const after=wallet.snapshot();eq(after.bestStars[id],grade);eq(after.coins,before.coins+reward.coins);
  if([30,60,90,120,150,200].includes(id)){
   wallet=new Economy(storage,()=>1780000000000);eq(wallet.snapshot().bestStars[id],grade);
   const practice=wallet.begin(0),snapshot=wallet.snapshot();ok(practice);eq(wallet.finish(practice,true),undefined);eq(wallet.snapshot(),snapshot);
  }
  receipts++;
  await auditRecovery(id);await auditFinalTurn(id);
 }
 eq([wins,cap,unresolved,zeroOpen,replays,receipts,recovered,finalTurns],[1084,8,0,0,200,200,200,105]);
 for(const mode of P.obstaclePreviewModes){const x=actualPreview(mode),p=P.obstaclePreview(mode);eq(x.spec.mask,Array(11).fill('111111111'));eq(x.spec.moves,p.moves);eq(x.spec.goals,p.goals);eq(x.spec.obstacles,[]);eq(x.modeV2,mode);}
 await auditLastCascade();await auditTutorial();
 eq([...manual].sort((a,b)=>a-b),[17,20,46,73,77,80,113,134,157,188,200]);
 console.log('Level Final QA 1.0: '+checks+' additional checks; '+opening.total+' actual V4 initial boards; '+recovered+' real recovery callbacks; '+finalTurns+' final V2 turn paths; '+receipts+' sequential campaign wallet receipts; 1200 historical V3 offline simulations (1084 within budget, 8 capped, 0 unresolved), '+replays+' independent replays. 11 device-priority boards. No human/GPU coverage.');
}
main().catch(e=>{console.error(e);process.exitCode=1;});

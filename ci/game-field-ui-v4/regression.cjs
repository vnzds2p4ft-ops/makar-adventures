// Game Field V4: real campaign migration, recovery, gravity and live action tests.
// No real-time sleeps: gates prove that actions are admitted BEFORE the owning effect completes.
const assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module'),ts=require('typescript');
const transpile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
Module._extensions['.ts']=(m,f)=>m._compile(transpile(fs.readFileSync(f,'utf8')),f);
const original=Module._load;Module._load=function(request,parent,main){if(request.endsWith('/utils/gameFeedback'))return {feedback(){}};return original.call(this,request,parent,main);};
const {Match3Actions}=require('../src/match3/Match3Actions.ts'),{Match3Process}=require('../src/match3/Match3Process.ts'),{Match3Special}=require('../src/match3/Match3Special.ts'),{ObstacleState}=require('../src/match3/ObstacleState.ts'),{MakarLevel}=require('../src/match3/MakarLevel.ts');
const U=require('../src/match3/Match3Utility.ts'),L=require('../src/match3/LiveSwap.ts');
const {ObstaclePreviewAdapter}=require('../src/match3/ObstaclePreview2509.ts');
const {supportsStaticV2Parallel,staticV2MatchFootprint}=require('../src/match3/ParallelObstaclePolicy.ts');
const {campaignObstacleEncounter}=require('../src/match3/ObstacleCampaign.ts');
const at=(row,column)=>({row,column}),key=p=>p.row+':'+p.column,same=(a,b)=>key(a)===key(b);
const names={1:'piece-dragon',2:'piece-frog',3:'piece-newt',4:'piece-snake',5:'special-row',6:'special-column',7:'special-blast',8:'special-snitch-green',9:'special-snitch-gold',10:'special-colour'};
const source=ts.createSourceFile('src/match3/Match3Board.ts',fs.readFileSync('src/match3/Match3Board.ts','utf8'),ts.ScriptTarget.Latest,true);
function boardMethod(name,bindings={}){
 const m=source.statements.find(x=>ts.isClassDeclaration(x)&&x.name?.text==='Match3Board').members.find(x=>ts.isMethodDeclaration(x)&&x.name.getText(source)===name);
 const code=transpile('async function run('+m.parameters.map(p=>p.getText(source)).join(',')+') '+m.body.getText(source));
 return new Function(...Object.keys(bindings),code+';return run;')(...Object.values(bindings));
}
const pop=boardMethod('popPiece',U),pops=boardMethod('popPieces'),merge=boardMethod('mergeBonusSources',{...U,Cache:{has:()=>true}}),spawn=boardMethod('spawnPiece',{...U,feedback(){}});
const gate=()=>{let release;const promise=new Promise(r=>release=r);return{promise,release}};
const flush=async()=>{for(let i=0;i<150;i++)await Promise.resolve();};
let n=0;function check(v,msg){assert.ok(v,msg);n++;}
function fixture({specials=[],items=[],moves=12,edit=()=>{},parallel=true,mask=Array(11).fill('111111111'),v2Items=[],mode='crate',targetCells=[]}={}){
 const grid=Array.from({length:11},(_,r)=>Array.from({length:9},(_,c)=>mask&&mask[r][c]==='0'?-1:1+(r*2+c)%4));
 edit(grid);for(const [p,t] of specials)grid[p.row][p.column]=t;
 const pieces=[],events=[],charges=new Map(),swaps=new Map(),falls=new Map(),removed=new Set();let serial=0,epoch=1,live=true,admit=true;
 const level=new MakarLevel();level.reset({id:1,hard:false,moves,goals:[{name:'piece-dragon',count:100},{name:'piece-frog',count:100}],obstacles:items});
 const obs=new ObstacleState();obs.reset(items);
 const adapter=new ObstaclePreviewAdapter(changes=>{
   for(const change of changes){
     events.push(['v2',change.kind,key(change.cell),change.before,change.after]);
     const piece=board.getPieceByPosition(change.cell);
     if(piece && !board.isFrozen(change.cell))piece.unlock();
   }
 });
 adapter.reset(mode,v2Items,mask);
 const flights=[];
 const game={config:{tileSize:64},isPlaying:()=>live,onMove(d){if(d.valid){level.spendMove(true);adapter.beginTurn();events.push(['move',key(d.from),key(d.to)])}},onPop(d){level.collect(d.piece.name);events.push(['pop',d.piece.id,d.type])},onMatch(d){events.push(['match',d.matches.flat().map(key)])},stats:{registerPop(){},registerMatch(){}}};
 const board={grid,pieces,rows:11,columns:9,typesMap:names,commonTypes:[1,2,3,4],animationEpoch:epoch,getAnimationEpoch(){return this.animationEpoch;},
  getPieceByPosition:p=>pieces.find(q=>same(p,q))??null,getTypeByPosition:p=>Math.max(0,grid[p.row]?.[p.column]||0),
  getViewPositionByGridPosition:p=>({x:p.column*64,y:p.row*64}),bringToFront(){},isFrozen:p=>obs.isFrozen(p)||adapter.field.isBlocked(p),iceMatchable:p=>adapter.field.isMatchableCover(p),parallelMatchFootprint:c=>adapter.parallelMatchFootprint(c),protected:new Set(),isProtectedBonus(p){return this.protected.has(key(p))},setBonusProtection(p,b){if(b)this.protected.add(key(p));else this.protected.delete(key(p));},
  specialVisual(){},
  beforeGravity:async()=>{},canRefillBeforeDevices:()=>adapter.supportsParallelLocalActions(),
  targetPriority(t,p){const i=targetCells.findIndex(q=>same(p,q));return i<0?0:10000-i;},
  flySnitch(name,origin,target,epoch){const g=gate();flights.push({g,target:{...target}});events.push(['flight',key(target)]);return g.promise.then(()=>epoch===board.animationEpoch);},
  settleEarlyColumn:async(o,c,e)=>{events.push(['legacy-refill',c]);if(e===board.animationEpoch)await process.refillSettledColumn(c);},
  onV2Match(ps,batch,name){events.push(['v2-batch',ps.map(key),name]);adapter.match(ps,batch,name);},
  canDynamicColour:()=>false,waitForSpecial:async(ms,e)=>e===board.animationEpoch,
  async popRocketWave(o,ps){await board.popPieces(ps.filter(p=>!same(p,o)),true);},
  async popSpearComboWave(o,ps){await board.popPieces(ps.filter(p=>!same(p,o)),true);},
  popPiece:pop,popPieces:pops,mergeBonusSources:merge,spawnPiece:spawn,match3:game,
  onCellHit(p,s,b,device){adapter.hit(p,s,b,device);for(const o of obs.hit(p,s,b).destroyed){board.getPieceByPosition(o)?.unlock();events.push(['obstacle',key(o)]);}},
  createPiece(p,t){const id=++serial;const q={id,row:p.row,column:p.column,type:t,name:names[t],x:p.column*64,y:p.row*64,alpha:1,visible:true,scale:{set(){}},locked:board.isFrozen(p),forming:false,
    getGridPosition(){return at(this.row,this.column)},isLocked(){return this.locked||this.forming},lock(){this.locked=true},unlock(){this.locked=false},canFallWhileForming(){return this.forming&&!this.locked},
    async animateSwap(x,y){this.lock();const h=swaps.get(id);if(h)await h.promise;this.x=x;this.y=y;this.unlock()},
    async animateCharge(){this.lock();const h=charges.get(id);if(h)await h.promise;},
    async animateMatchAnticipation(){},async animateMatchGather(){},async animatePop(){this.lock()},
    async animateMergeInto(x,y){this.x=x;this.y=y;const h=charges.get(id);if(h)await h.promise;},async animateMergedBonus(){},
    async animateBonusBirth(){this.forming=true;events.push(['birth',key(this),t]);},
    async animateSpawn(){},
    async animateFall(x,y){this.lock();events.push(['fall',id,this.column]);const h=falls.get(this.column);if(h)await h.promise;this.x=x;this.y=y;this.forming=false;this.unlock()}};
   pieces.push(q);return q;},
  disposePiece(p){assert(!removed.has(p.id),'duplicate disposal '+p.id);removed.add(p.id);assert(pieces.includes(p));pieces.splice(pieces.indexOf(p),1)}
 };
 game.board=board;for(let r=0;r<11;r++)for(let c=0;c<9;c++)if(grid[r][c]>0)board.createPiece(at(r,c),grid[r][c]);
 const process=new Match3Process(game);process.start=()=>{events.push(['checkpoint']);};game.process=process;
 const spec=new Match3Special(game);for(const [t,name] of Object.entries(names))spec.addSpecialHandler(name,+t);game.special=spec;
 const actions=new Match3Actions(game);game.actions=actions;board.parallelActionAllowed=c=>adapter.canParallelAction(c);actions.allowParallelLocal=()=>parallel&&(adapter.supportsParallelLocalActions()||(!process.isProcessing()&&adapter.supportsGuardedParallelActions()));actions.allowLiveSwap=()=>admit&&level.outcome()==='playing';
 return {board,grid,pieces,events,level,obs,adapter,flights,actions,process,game,charges,swaps,falls,
  hold(p){const h=gate();charges.set(board.getPieceByPosition(p).id,h);return h;},
  holdSwap(p){const h=gate();swaps.set(board.getPieceByPosition(p).id,h);return h;},
  reset(){board.animationEpoch++;actions.setup({freeMoves:false});process.reset()},pause(){admit=false;},resume(){admit=true;},stop(){live=false;},
  count(k){return events.filter(e=>e[0]===k).length},
  integrity(){for(let r=0;r<11;r++)for(let c=0;c<9;c++){const found=pieces.filter(p=>p.row===r&&p.column===c);assert.equal(found.length,grid[r][c]>0?1:0,'sprite/grid cell '+r+':'+c);if(found.length)assert.equal(found[0].type,grid[r][c]);}const ids=events.filter(e=>e[0]==='pop').map(e=>e[1]);assert.equal(new Set(ids).size,ids.length,'no duplicate pop/goal receipt');}
 };
}

const {V3_BOARD,V4_BOARD,v4Mask,v4Cell,v4Items,v4FieldItems,isV4Mask,fieldMaskGeometry,adaptGameFieldV4,balanceGameFieldV4}=require('../src/match3/GameFieldV4.ts');
const {validBoardMask,boardShapes}=require('../src/match3/BoardShape.ts');
const {hasPlayableMove,recoverDeadBoard}=require('../src/match3/BoardRecovery.ts');
const {TreasureGridReserve}=require('../src/match3/TreasureRegionV2.ts');
const {obstaclePreview,obstaclePreviewModes,hazardDemoBonuses}=require('../src/match3/ObstaclePreview2509.ts');
const {validateLevel}=require('../src/match3/Campaign.ts');
const {applyLevelPlaytestV1}=require('../src/match3/LevelPlaytestV1.ts');
const {definition}=require('../../ci/level-playtest-v1/screen.cjs');
const {guardedV2Footprint}=require('../src/match3/GuardedParallelPolicy.ts');
const {fieldRay}=require('../src/match3/ObstacleField2508.ts');
const {qaBonusCells}=require('../src/match3/TestBonusSetup.ts');
const {match3GetConfig}=require('../src/match3/Match3Config.ts');
const full=Array(11).fill('111111111'),active=p=>p.row>=0&&p.row<11&&p.column>=0&&p.column<9;
const common=[1,2,3,4];
const coords4=Array.from({length:99},(_,i)=>at(i/9|0,i%9));
const maskOf=g=>g.map(row=>row.map(t=>t<0?'0':'1').join(''));
const seeded=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
(async()=>{
 const oldRandom=Math.random;let shaped=0,encounters=0,activeCount=0,openings=0,recovered=0;
 try{
 check(match3GetConfig().rows===11&&match3GetConfig().columns===9,'default V4 11 rows, 9 columns');
 check(v4Mask().join('')==='1'.repeat(99),'full 99 cells');
 check(fieldMaskGeometry(boardShapes.ring)===V3_BOARD&&fieldMaskGeometry(full)===V4_BOARD,'native and legacy geometry recognized');
 check(!validBoardMask(Array(11).fill('1111111')),'ragged/wrong-width invalid');
 check(!validBoardMask(Array(11).fill('000000000')),'empty invalid');
 for(const [name,mask] of Object.entries(boardShapes)){
  const next=v4Mask(mask);
  check(validBoardMask(next),'valid expanded shape '+name);
  for(let r=0;r<9;r++)for(let c=0;c<7;c++)check(next[r+1][c+1]===mask[r][c],'original topology '+name);
  assert.deepEqual(v4Mask(next),next);
 }
 check(v4Mask(boardShapes.islands)[5]==='000000000','disconnected island separation preserved');
 check(guardedV2Footprint([{...at(5,2),kind:'turtle',value:1,direction:'right'}],[],active,9).some(p=>same(p,at(5,8))),'turtle guard reaches new edge');
 check(v4FieldItems([{...at(2,0),kind:'rayIdol',value:2,direction:'right'}],full)[0].column===0,'edge idol moves to new left edge');
 check(v4FieldItems([{...at(2,6),kind:'rayIdol',value:2,direction:'left'}],full)[0].column===8,'edge idol moves to new right edge');
 check(fieldRay(at(0,0),'right',active).length===8&&fieldRay(at(0,0),'down',active).length===10,'full width and height rays');

 // Final authored definitions with historical calibration, exactly as GameScreen resolves them.
 for(let id=1;id<=200;id++){
  const d=definition(id),authored=applyLevelPlaytestV1(d,d.encounter),before=JSON.stringify(d);
  const {spec,encounter}=adaptGameFieldV4(authored,d.encounter);
  check(JSON.stringify(d)===before,'no original definition mutation '+id);
  check(validBoardMask(spec.mask)&&isV4Mask(spec.mask),'native valid shape '+id);
  check(spec.id===id&&spec.moves===authored.moves&&spec.hard===authored.hard,'identity/difficulty/moves preserved '+id);
  assert.deepEqual(spec.goals,authored.goals);
  const balanced=balanceGameFieldV4(spec,encounter);
  check(balanced.moves===authored.moves && balanced.goals.length===authored.goals.length,'V4 balance retains moves and goal types '+id);
  for(const [i,g] of balanced.goals.entries()){
   const original=authored.goals[i];
   assert.equal(g.name,original.name);
   const factor=id<=10||encounter?.intro||authored.obstacles.some(o=>o.kind==='vine')||!g.name.startsWith('piece-')?1:encounter?1.10:1.15;
   check(g.count===Math.min(999,Math.ceil(original.count*factor)),'V4 chip-only calibration '+id);
  }
  if(authored.mask)shaped++;
  const count=spec.mask.join('').replace(/0/g,'').length;activeCount+=count;
  check(count>=(authored.mask?.join('').replace(/0/g,'').length??63),'playable area not shrunk '+id);
  for(const [i,o] of spec.obstacles.entries()){
   assert.deepEqual(o,v4Cell(authored.obstacles[i]));
   check(spec.mask[o.row][o.column]==='1','legacy obstacle playable '+id);
  }
  if(encounter){encounters++;assert.deepEqual(encounter.items,v4FieldItems(d.encounter.items,spec.mask));}
  const legacy=new ObstacleState();legacy.reset(spec.obstacles);
  const v2=new ObstaclePreviewAdapter(()=>{});v2.reset(encounter?.mode,encounter?.items,spec.mask);
  const field=v2.field;
  const fixed=p=>legacy.isFrozen(p)||field.isBlocked(p),blocked=p=>fixed(p)&&!legacy.iceMatchable(p)&&!field.isMatchableCover(p);
  for(const p of field.treasureAreaCells())check(spec.mask[p.row][p.column]==='1','treasure region active '+id);
  for(let k=0;k<3;k++){
   Math.random=seeded(2227017+id*79+k);
   let g=U.match3CreateGrid(11,9,common,spec.mask);
   const reserve=new TreasureGridReserve();reserve.reserve(g,field.treasureAreaCells());
   const beforeMask=maskOf(g);
   check(!U.match3GetMatches(g,undefined,3,common,blocked,p=>!fixed(p)).length,'no initial matches '+id);
   const rec=recoverDeadBoard(g,common,Math.random,fixed,blocked);
   if(rec){g=rec.grid;recovered++;}
   check(hasPlayableMove(g,common,fixed,blocked),'valid opening '+id);openings++;
   check(JSON.stringify(maskOf(g))===JSON.stringify(beforeMask),'recovery retains mask '+id);
   const frozen=coords4.filter(p=>g[p.row][p.column]>0&&fixed(p)).map(p=>[p,g[p.row][p.column]]);
   const removable=coords4.filter(p=>g[p.row][p.column]>0&&!fixed(p)&&((p.row*9+p.column+k)%5===0));
   for(const p of removable)g[p.row][p.column]=0;
   const number=g.flat().filter(t=>t>0).length;
   const changes=U.match3ApplyGravity(g,undefined,fixed,p=>legacy.gravityBypass(p));
   check(changes.every(([a,b])=>active(a)&&active(b)&&Array.from({length:b.row-a.row+1},(_,j)=>a.row+j).every(r=>beforeMask[r][a.column]==='1')),'gravity cannot cross holes '+id);
   check(g.flat().filter(t=>t>0).length===number,'gravity conserves pieces '+id);
   for(const [p,v] of frozen)check(g[p.row][p.column]===v,'locked/fixed piece preserved '+id);
   U.match3FillUp(g,common);check(!U.match3GetEmptyPositions(g).length,'all active empties refill '+id);
   check(JSON.stringify(maskOf(g))===JSON.stringify(beforeMask),'refill retains permanent + treasure voids '+id);
  }
 }
 // Native authored V4 custom levels pass validation without shifting twice;
 // historical 7x9 custom levels still migrate centrally.
 const custom={id:0,hard:false,moves:20,goals:[{name:'piece-dragon',count:18},{name:'piece-frog',count:18}],obstacles:[{row:10,column:8,kind:'ice',hp:1}],mask:full};
 const parsed=validateLevel(custom);
 assert.deepEqual(adaptGameFieldV4(parsed).spec.obstacles,custom.obstacles);
 assert.throws(()=>validateLevel({...custom,mask:undefined}),'legacy dimension rejects V4 coord without V4 mask');
 check(adaptGameFieldV4(adaptGameFieldV4(parsed).spec).spec.obstacles[0].row===10,'native migration idempotent');
 // Every isolated V2 preview, including linked keys/regions, gets the same coordinate migration.
 const model=new ObstaclePreviewAdapter(()=>{});
 for(const mode of obstaclePreviewModes){
  model.reset(mode,undefined,full);
  const template=obstaclePreview(mode);
  for(const o of v4FieldItems(template.items,full))check(!!model.field.obstacleAt(o,o.kind),'translated QA item '+mode+' '+o.kind);
  for(const b of hazardDemoBonuses(mode))assert.deepEqual(model.authoredCell(b.cell),v4Cell(b.cell));
 }
 model.reset('turtle',[{...at(10,7),kind:'turtle',value:1,direction:'right'}],full);
 model.beginTurn();check(model.completeTurn(()=>true),'turtle moves at new bottom row');
 check(!!model.field.turtleAt(at(10,8)),'turtle reaches ninth column');
 model.reset('egg',[{...at(10,8),kind:'dinoEgg',value:1}],full);
 model.beginTurn();model.beginTurn();model.completeTurn(()=>false);model.completeTurn(()=>false);
 check(!model.hasPendingTurns(),'queued environment tickets on newly added row/column');
 check(qaBonusCells(U.match3CreateGrid(11,9,common,full),5,()=>false).length===5,'QA bonus placement on native field');

 // Real action/special/board methods and controlled visual clocks.
 const a=at(0,0),b=at(10,8),c=at(0,8);
 const f=fixture({specials:[[a,7],[b,7],[c,7]],v2Items:[{...at(5,4),kind:'dinoEgg',value:1}],mode:'egg'});
 const ga=f.hold(a),gb=f.hold(b),gc=f.hold(c);
 const primary=f.actions.actionTap(a);
 await f.actions.actionTap(b);await f.actions.actionTap(c);
 check(f.count('move')===3,'three disjoint charged bonuses on native V4');
 check(f.count('checkpoint')===0,'next moves accepted before first animation completed');
 ga.release();gb.release();gc.release();await primary;f.integrity();
 check(f.level.moves===9,'three spent moves, no duplicate receipts');
 // Horizontal and vertical full-span bonus taps reach the last new cells.
 const h=fixture({specials:[[at(10,0),5]]});
 const hi=h.board.getPieceByPosition(at(10,8)).id;
 await h.actions.actionTap(at(10,0));h.integrity();
 check(h.events.some(e=>e[0]==='pop'&&e[1]===hi),'horizontal spear reaches last column');
 const v=fixture({specials:[[at(0,8),6]]});
 const vi=v.board.getPieceByPosition(at(10,8)).id;
 await v.actions.actionTap(at(0,8));v.integrity();
 check(v.events.some(e=>e[0]==='pop'&&e[1]===vi),'vertical spear reaches last row');

 // Double scarab impacts on opposite V4 edges: a newly settled column
 // admits a swipe while the distant scarab is still airborne.
 const left=at(0,0),right=at(10,8),source=at(3,3),rightBonus=at(5,8);
 const scarab=fixture({specials:[[source,9],[rightBonus,7]],mode:'moss',v2Items:[{row:10,column:2,kind:'moss',value:2}],
   targetCells:[left,right],edit:grid=>{grid[4][0]=2;grid[5][0]=1;grid[6][0]=1;grid[4][1]=1;}});
 const owner=scarab.actions.actionTap(source);await flush();
 check(scarab.flights.length===2,'double scarab on native V4');
 check(same(scarab.flights[0].target,left)&&same(scarab.flights[1].target,right),'opposite V4 edges are distinct targets');
 check(L.liveWindowCells(scarab.actions.localWindow).some(p=>p.column===8),'ninth column protected');
 scarab.flights[0].g.release();await flush();await flush();
 check(!L.liveWindowCells(scarab.actions.localWindow).some(p=>p.column===0),'first target column released after impact');
 check(L.liveWindowCells(scarab.actions.localWindow).some(p=>p.column===8),'remote target column remains reserved');
 await scarab.actions.actionTap(rightBonus);check(scarab.count('move')===1,'pending target column cannot be activated');
 await scarab.actions.actionMove(at(4,0),at(4,1));await flush();
 check(scarab.count('move')===2,'independent move while second scarab airborne');
 check(scarab.count('checkpoint')===0,'primary effect still in flight');
 scarab.flights[1].g.release();await owner;
 check(scarab.level.moves===10&&scarab.count('checkpoint')===1,'two moves and one checkpoint after both flights');
 check(!scarab.actions.localWindow,'no stranded reservation');scarab.integrity();

 // Use the actual UI layout's pure geometry (without loading Pixi assets).
 const lf=ts.createSourceFile('src/ui/AdventureCraftedField.ts',fs.readFileSync('src/ui/AdventureCraftedField.ts','utf8'),ts.ScriptTarget.Latest,true);
 const fn=lf.statements.find(s=>ts.isFunctionDeclaration(s)&&s.name?.text==='craftedGameplayLayout');
 const text=transpile(fn.getText(lf));const module={exports:{}};new Function('exports','module',text)(module.exports,module);
 for(const [w,h] of [[375,667],[390,844],[402,874],[420,912],[430,932]]){
  const l=module.exports.craftedGameplayLayout(w,h,450,550,{horizontal:17,vertical:17},true);
  check((450+17)*l.boardScale<=w,'frame inside viewport '+w);
  check(l.boardY-283.5*l.boardScale>=l.top-.01,'board beneath HUD '+w);
  check(l.boardY+283.5*l.boardScale<=l.bottom+.01,'board above tools '+w);
  if(h>=844)check((450+17)*l.boardScale>=w*.97,'near edge-to-edge on tall phones '+w);
 }
 console.log('V4 campaign: 200 levels, '+encounters+' V2 encounters, '+shaped+' masks, '+openings+' valid seeded openings, '+recovered+' opening recoveries, mean active cells '+(activeCount/200).toFixed(1));
 console.log('Game Field V4: '+n+' assertions passed (including live actions + geometry; no physical device test).');
 }finally{Math.random=oldRandom;}
})().catch(e=>{console.error(e);process.exitCode=1;});

// Parallel Gameplay 2.1: actual guarded action/process/device regression.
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
function fixture({specials=[],items=[],moves=12,edit=()=>{},parallel=true,mask,v2Items=[],mode='crate',targetCells=[]}={}){
 const grid=Array.from({length:9},(_,r)=>Array.from({length:7},(_,c)=>mask&&mask[r][c]==='0'?-1:1+(r*2+c)%4));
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
 const board={grid,pieces,rows:9,columns:7,typesMap:names,commonTypes:[1,2,3,4],animationEpoch:epoch,getAnimationEpoch(){return this.animationEpoch;},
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
 game.board=board;for(let r=0;r<9;r++)for(let c=0;c<7;c++)if(grid[r][c]>0)board.createPiece(at(r,c),grid[r][c]);
 const process=new Match3Process(game);process.start=()=>{events.push(['checkpoint']);};game.process=process;
 const spec=new Match3Special(game);for(const [t,name] of Object.entries(names))spec.addSpecialHandler(name,+t);game.special=spec;
 const actions=new Match3Actions(game);game.actions=actions;board.parallelActionAllowed=c=>adapter.canParallelAction(c);actions.allowParallelLocal=()=>parallel&&(adapter.supportsParallelLocalActions()||(!process.isProcessing()&&adapter.supportsGuardedParallelActions()));actions.allowLiveSwap=()=>admit&&level.outcome()==='playing';
 return {board,grid,pieces,events,level,obs,adapter,flights,actions,process,game,charges,swaps,falls,
  hold(p){const h=gate();charges.set(board.getPieceByPosition(p).id,h);return h;},
  holdSwap(p){const h=gate();swaps.set(board.getPieceByPosition(p).id,h);return h;},
  reset(){board.animationEpoch++;actions.setup({freeMoves:false});process.reset()},pause(){admit=false;},resume(){admit=true;},stop(){live=false;},
  count(k){return events.filter(e=>e[0]===k).length},
  integrity(){for(let r=0;r<9;r++)for(let c=0;c<7;c++){const found=pieces.filter(p=>p.row===r&&p.column===c);assert.equal(found.length,grid[r][c]>0?1:0,'sprite/grid cell '+r+':'+c);if(found.length)assert.equal(found[0].type,grid[r][c]);}const ids=events.filter(e=>e[0]==='pop').map(e=>e[1]);assert.equal(new Set(ids).size,ids.length,'no duplicate pop/goal receipt');}
 };
}

const { supportsGuardedV2Parallel, guardedV2Footprint } = require('../src/match3/GuardedParallelPolicy.ts');
(async()=>{
 const oldRandom=Math.random;let rng=20270102;Math.random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296};
 try {
 const egg={row:4,column:3,kind:'dinoEgg',value:1},crawler={row:4,column:1,kind:'turtle',value:1,direction:'right'};
 const chameleon={row:4,column:3,kind:'chameleon',value:2,color:'coral'};
 const vortex={row:4,column:3,kind:'magicVortex',value:2,direction:'right',phase:'warning'};
 const active=p=>p.row>=0&&p.row<9&&p.column>=0&&p.column<7;
 check(supportsGuardedV2Parallel([egg]),'egg is guarded');
 check(supportsGuardedV2Parallel([crawler]),'crawler is guarded');
 check(!supportsGuardedV2Parallel([egg,{row:0,column:0,kind:'ancientStatue',value:3}]),'global rewards stay exclusive');
 check(guardedV2Footprint([crawler],[],active).some(p=>same(p,at(4,6))),'whole turtle path reserved');
 check(guardedV2Footprint([vortex],[],active).some(p=>same(p,at(2,3))),'future rotating hazard direction reserved');
 check(!guardedV2Footprint([egg],[],active).some(p=>same(p,at(0,0))),'remote cells available');
 let staticCount=0,guardCount=0,v2=0;
 for(let i=1;i<=200;i++){const e=campaignObstacleEncounter(i);if(e){v2++;if(supportsStaticV2Parallel(e.items))staticCount++;else if(supportsGuardedV2Parallel(e.items))guardCount++;}}
 console.log('Campaign V2 schedule: '+staticCount+' static + '+guardCount+' guarded / '+v2+' encounters.');
 const events=[];const model=new ObstaclePreviewAdapter(cs=>events.push(...cs));
 model.reset('egg',[egg]);
 model.beginTurn();model.beginTurn();model.beginTurn();
 check(!model.supportsGuardedParallelActions(),'fourth action cannot enter batch');
 for(let i=0;i<3;i++){check(model.hasPendingTurns(),'each paid turn remains pending');check(!model.completeTurn(()=>true),'egg phase is not movement');}
 check(!model.hasPendingTurns(),'all three tickets drained');
 check(events.filter(c=>c.kind==='dinoEgg').length===3,'egg changes once per paid turn');
 model.completeTurn(()=>true);check(events.filter(c=>c.kind==='dinoEgg').length===3,'extra checkpoint cannot advance egg');
 model.reset('turtle',[crawler,egg]);events.length=0;
 // Different column for egg to avoid crawler blocking its path.
 model.reset('turtle',[crawler,{...egg,row:6}]);model.beginTurn();model.beginTurn();
 check(model.completeTurn(()=>true),'first crawler ticket moves');
 check(model.hasPendingTurns(),'first crawler still owns egg phase');
 check(!model.completeTurn(()=>true),'settle egg before second crawler ticket');
 check(events.filter(c=>c.kind==='turtle').length===1,'second crawl not yet executed');
 check(model.completeTurn(()=>true),'second crawler ticket moves');
 model.completeTurn(()=>true);
 check(!model.hasPendingTurns(),'second crawler ticket settled');
 check(events.filter(c=>c.kind==='turtle').length===2,'two crawls, not one');
 check(events.filter(c=>c.kind==='dinoEgg').length===2,'two egg phases, not one');
 model.reset('chameleon',[chameleon]);events.length=0;
 model.beginTurn();model.beginTurn();model.beginTurn();
 for(let i=0;i<3;i++)model.completeTurn(()=>false);
 check(model.field.snapshot()[0].color==='gold','chameleon advances three distinct phases');
 check(events.filter(c=>c.kind==='chameleon').length===3,'three color notices');
 model.reset('regen',[{row:4,column:3,kind:'regeneratingCrystal',value:1,regenWait:0}]);
 model.beginTurn();model.beginTurn();model.completeTurn(()=>false);model.completeTurn(()=>false);
 check(model.field.snapshot()[0].value===2,'regeneration credits two undamaged paid moves');
 model.beginTurn();model.finish();check(!model.hasPendingTurns(),'finish discards stale tickets');
 model.beginTurn();model.reset();check(!model.hasPendingTurns(),'level reset discards stale tickets');

 const top=at(0,0),bottom=at(8,6),third=at(0,6),near=at(4,5);
 const f=fixture({specials:[[top,7],[bottom,7],[third,7],[near,7]],v2Items:[egg],mode:'egg'});
 const a=f.hold(top),b=f.hold(bottom),c=f.hold(third);
 const primary=f.actions.actionTap(top);
 await f.actions.actionTap(near);check(f.count('move')===1,'guarded splash rejected before spending');
 await f.actions.actionTap(bottom);await f.actions.actionTap(third);
 check(f.count('move')===3,'three independent bonuses accepted during first bonus charge');
 check(f.count('checkpoint')===0,'primary visual still unfinished');
 check(!f.board.canRefillBeforeDevices(),'guarded device keeps gravity exclusive');
 a.release();b.release();c.release();await primary;
 check(f.level.moves===9,'exact paid moves');
 check(f.adapter.hasPendingTurns(),'ordinary charge completion does not lose device tickets');
 f.integrity();
 // Run real checkpoint after model mock board has been filled; verify it
 // continues on a non-moving pending ticket instead of stopping at first one.
 f.board.grid.forEach((row,r)=>row.forEach((t,c)=>{if(t===0){row[c]=1+(r*2+c)%4;f.board.createPiece(at(r,c),row[c]);}}));
 f.board.settleV2Turn=async()=>f.adapter.completeTurn(()=>true);
 f.board.hasPendingV2Turns=()=>f.adapter.hasPendingTurns();
 f.board.recoverIfStuck=async()=>{};
 f.process.processing=true;
 let rounds=0;
 f.process.runProcessRound=()=>{rounds++;};
 const checkpoint=f.process.processCheckpoint.bind(f.process);
 await checkpoint();await checkpoint();await checkpoint();
 check(rounds===2,'checkpoint continues for remaining nonmoving device turns');
 check(!f.adapter.hasPendingTurns(),'real checkpoint drained paid turns');
 check(f.count('v2')>=3,'device phases emitted');
 const g=fixture({specials:[[near,7],[bottom,7]],v2Items:[egg],mode:'egg'});
 const h=g.hold(near);const guardedOwner=g.actions.actionTap(near);
 await g.actions.actionTap(bottom);check(g.count('move')===1,'primary touching guard stays exclusive');
 h.release();await guardedOwner;g.integrity();
 console.log('Parallel Gameplay 2.1: '+n+' checks passed.');
 } finally { Math.random=oldRandom; }
})().catch(e=>{console.error(e);process.exitCode=1;});

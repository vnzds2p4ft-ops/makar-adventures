// Parallel Gameplay 3.0: actual V4 actions, pop handlers, targeting and shared leases.
// No real-time sleeps: gates prove that actions are admitted BEFORE the owning effect completes.
const assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module'),ts=require('typescript');
const transpile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
Module._extensions['.ts']=(m,f)=>m._compile(transpile(fs.readFileSync(f,'utf8')),f);
const original=Module._load;Module._load=function(request,parent,main){if(request.endsWith('/utils/gameFeedback'))return {feedback(){}};return original.call(this,request,parent,main);};
const {Match3Actions}=require('../src/match3/Match3Actions.ts'),{Match3Process}=require('../src/match3/Match3Process.ts'),{Match3Special}=require('../src/match3/Match3Special.ts'),{ObstacleState}=require('../src/match3/ObstacleState.ts'),{MakarLevel}=require('../src/match3/MakarLevel.ts');
const U=require('../src/match3/Match3Utility.ts'),L=require('../src/match3/LiveSwap.ts');
const {ObstaclePreviewAdapter}=require('../src/match3/ObstaclePreview2509.ts');
const {prepareScarab}=require('../src/match3/ParallelScarabV3.ts');
const {obstacleAcceptsHit}=require('../src/match3/ObstacleState.ts');
const at=(row,column)=>({row,column}),key=p=>p.row+':'+p.column,same=(a,b)=>key(a)===key(b);
const names={1:'piece-dragon',2:'piece-frog',3:'piece-newt',4:'piece-snake',5:'special-row',6:'special-column',7:'special-blast',8:'special-snitch-green',9:'special-snitch-gold',10:'special-colour'};
const source=ts.createSourceFile('src/match3/Match3Board.ts',fs.readFileSync('src/match3/Match3Board.ts','utf8'),ts.ScriptTarget.Latest,true);
function boardMethod(name,bindings={}){
 const m=source.statements.find(x=>ts.isClassDeclaration(x)&&x.name?.text==='Match3Board').members.find(x=>ts.isMethodDeclaration(x)&&x.name.getText(source)===name);
 const code=transpile('async function run('+m.parameters.map(p=>p.getText(source)).join(',')+') '+m.body.getText(source));
 return new Function(...Object.keys(bindings),code+';return run;')(...Object.values(bindings));
}
const pop=boardMethod('popPiece',U),pops=boardMethod('popPieces'),merge=boardMethod('mergeBonusSources',{...U,Cache:{has:()=>true}}),spawn=boardMethod('spawnPiece',{...U,feedback(){}});
const legacyFile='src/ui/ObstacleLayer.ts';
const legacyAst=ts.createSourceFile(legacyFile,fs.readFileSync(legacyFile,'utf8'),ts.ScriptTarget.Latest,true);
const legacyClass=legacyAst.statements.find(s=>ts.isClassDeclaration(s)&&s.name?.text==='ObstacleLayer');
const legacyMethod=legacyClass.members.find(m=>ts.isMethodDeclaration(m)&&m.name.getText(legacyAst)==='cascadeImpactFootprint');
const legacy= new Function('obstacleAcceptsHit',transpile('function run('+legacyMethod.parameters.map(p=>p.getText(legacyAst)).join(',')+') '+legacyMethod.body.getText(legacyAst))+';return run;')(obstacleAcceptsHit);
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
  getViewPositionByGridPosition:p=>({x:p.column*64,y:p.row*64}),bringToFront(){},isFrozen:p=>obs.isFrozen(p)||adapter.field.isBlocked(p),iceMatchable:p=>adapter.field.isMatchableCover(p),parallelMatchFootprint:c=>[...legacy.call({state:obs},c),...adapter.parallelMatchFootprint(c)],parallelImpactFootprint:c=>[...legacy.call({state:obs},c,true),...adapter.parallelSpecialFootprint(c)],protected:new Set(),isProtectedBonus(p){return this.protected.has(key(p))},setBonusProtection(p,b){if(b)this.protected.add(key(p));else this.protected.delete(key(p));},
  specialVisual(){},
  beforeGravity:async()=>{},canRefillBeforeDevices:()=>adapter.supportsParallelLocalActions(),
  targetPriority(t,p){const i=targetCells.findIndex(q=>same(p,q));return i<0?0:10000-i;},
  flySnitch(name,origin,target,epoch){const g=gate();flights.push({g,target:{...target},origin:{...origin},name});events.push(['flight',key(target)]);return g.promise.then(()=>epoch===board.animationEpoch);},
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
    async settleFormationInPlace(){this.forming=false;},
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


const fullCol=c=>Array.from({length:11},(_,r)=>at(r,c));
const has=(ps,p)=>ps.some(q=>same(p,q));
const colSet=ps=>new Set(ps.map(p=>p.column));
(async()=>{
 const random=Math.random;let seed=273722;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 try{
 const a=at(1,1),b=at(9,7),c=at(5,4),ta=at(10,2),tb=at(1,6),tc=at(1,8);
 const f=fixture({specials:[[a,8],[b,9],[c,7]],targetCells:[ta,tb,tc]});
 const ga=f.hold(a),gb=f.hold(b),gc=f.hold(c);
 const owner=f.actions.actionTap(a);await flush();
 check(f.count('move')===1&&f.flights.length===0,'primary scarab is still charging');
 check(f.actions.preparedScarabs.size===1&&f.actions.localWindow,'preplanned before takeoff');
 const pa=f.actions.getPreparedScarab(a,1,8);
 check(pa.targets.length===1&&same(pa.targets[0].position,ta),'original target priority preserved');
 check(has(pa.cells,at(0,0))&&has(pa.cells,at(10,2)),'source and actual destination columns protected immediately');
 await f.actions.actionTap(b);await flush();
 check(f.count('move')===2&&f.flights.length===0,'secondary double scarab accepted while primary charges');
 const pb=f.actions.getPreparedScarab(b,1,9);
 check(pb.targets.length===2&&!same(pb.targets[0].position,pb.targets[1].position),'distinct secondary targets');
 check(pb.targets.every(t=>!same(t.position,ta)),'secondary volley cannot steal primary target');
 check(pb.cells.every(p=>!has(pa.cells,p)),'complete primary and secondary footprints disjoint');
 await f.actions.actionTap(c);await flush();
 check(f.count('move')===3&&f.count('checkpoint')===0,'third independent bonus accepted while both scarabs charge');
 await f.actions.actionTap(b);
 check(f.count('move')===3,'repeat tap cannot spend a second move');
 f.pause();await f.actions.actionTap(c);check(f.count('move')===3,'pause denies live tap');f.resume();
 ga.release();gb.release();await flush();check(f.flights.length===3,'one single and two double scarabs in flight simultaneously');
 check(new Set(f.flights.map(q=>key(q.target))).size===3,'three physically distinct targets');
 check(f.flights.filter(q=>same(q.origin,b)).every(q=>pb.targets.some(t=>same(q.target,t.position))),'actual handler uses the pre-reserved targets exactly');
 f.flights[0].g.release();await flush();
 check(f.count('checkpoint')===0,'primary impact does not end outstanding gestures');
 for(const flight of f.flights)flight.g.release();gc.release();await owner;await flush();f.integrity();
 check(f.level.moves===9&&f.count('checkpoint')===1,'three move receipts exactly one final checkpoint');
 check(!f.actions.localWindow&&!f.actions.preparedScarabs.size,'every plan and owner released');

 // Primary area effect and secondary scarab are safe even with a linked key
 // in the prospective neighbour set. Actual legacy hit footprint includes its lock.
 const linked=fixture({specials:[[a,7],[b,9]],items:[{...b,kind:'key',hp:1},{row:0,column:0,kind:'lock',hp:1}],targetCells:[tb,tc]});
 const hold=linked.hold(a),work=linked.actions.actionTap(a);await flush();
 check(linked.actions.localWindow&&has(L.liveWindowCells(linked.actions.localWindow),at(0,0)),'bomb owns adjacent footprint');
 await linked.actions.actionTap(b);await flush();
 check(linked.count('move')===1&&linked.actions.preparedScarabs.size===0,'linked lock conflict rejects secondary before debit');
 check(linked.grid[b.row][b.column]===9&&linked.obs.isFrozen(at(0,0)),'rejected scarab and remote lock untouched');
 hold.release();await work;linked.integrity();

 // A process-owned gravity window permits the same independent scarab
 // tap, using the entry rather than a global primary flag.
 const spare=at(4,6),falling=fixture({specials:[[b,9],[spare,6]],targetCells:[tb,tc]});
 const spearId=falling.board.getPieceByPosition(spare).id;
 falling.process.processing=true;
 const motion=gate(),gravity=falling.process.withLiveWindow(()=>motion.promise,fullCol(0));
 const charge=falling.hold(b);
 await falling.actions.actionTap(b);await flush();
 check(falling.count('move')===1&&falling.actions.preparedScarabs.size===1,'secondary accepted during process-owned gravity');
 check(falling.process.liveReservedCells.some(p=>p.column===0)&&falling.process.liveReservedCells.some(p=>p.column===7),'falling and effect columns both owned');
 check(falling.board.earlyRefillOrigin===undefined,'secondary flight never overwrites global primary arming');
 charge.release();await flush();check(falling.flights.length===2,'both scarabs launch while unrelated gravity held');
 const [first,second]=falling.flights;
 first.g.release();await flush();await flush();
 check(!falling.process.liveReservedCells.some(p=>p.column===first.target.column),'first secondary target column released on its own impact');
 check(falling.process.liveReservedCells.some(p=>p.column===second.target.column),'other secondary target remains protected while still airborne');
 check(falling.count('checkpoint')===0,'unrelated fall still owns the process');
 const spear=falling.pieces.find(p=>p.id===spearId);
 check(spear&&spear.column===first.target.column&&!spear.isLocked(),'newly settled column contains a stable spear');
 const spearCharge=falling.hold(spear.getGridPosition());
 await falling.actions.actionTap(spear.getGridPosition());await flush();
 check(falling.count('move')===2,'actual new tap admitted in released secondary column while other scarab airborne');
 check(falling.process.liveReservedCells.some(p=>p.column===second.target.column),'new action still cannot own pending flight column');
 spearCharge.release();
 second.g.release();await flush();
 check(!falling.actions.preparedScarabs.size,'secondary lease released after both hits');
 motion.release();await gravity;falling.integrity();
 check(!falling.process.liveReservedCells.length,'process owner drains without lock leak');

 // The static V2 special footprint is direct; don't over-reserve on
 // nearby crate/seed matches that the actual bonus never damages.
 const nearby=fixture({mode:'crate',v2Items:[{...at(5,6),kind:'crate',value:2}]});
 check(has(nearby.adapter.parallelMatchFootprint([at(5,5)]),at(5,6)),'match footprint includes neighboring crate');
 check(!has(nearby.adapter.parallelSpecialFootprint([at(5,5)]),at(5,6)),'special footprint does not include untouched neighbor');
 nearby.adapter.hit(at(5,5),true);
 check(nearby.adapter.field.obstacleAt(at(5,6),'crate').value===2,'real special hit does not change neighboring crate');
 // A neighboring special is an unknown chain, never speculated.
 const chain=fixture({specials:[[a,8],[at(1,2),7],[b,9]]});
 const ch=chain.hold(a),chainOwner=chain.actions.actionTap(a);await flush();
 check(!chain.actions.localWindow&&!chain.actions.preparedScarabs.size,'chain retains existing exclusive path');
 await chain.actions.actionTap(b);check(chain.count('move')===1,'cannot run through an unbounded chain');
 chain.reset();ch.release();await chainOwner;check(!chain.actions.preparedScarabs.size,'reset removes outstanding claims');
 // Devices still use guarded/exclusive turn ordering; no new targeted tap.
 const device=fixture({specials:[[a,7],[b,9]],v2Items:[{...at(5,4),kind:'turtle',value:1,direction:'right'}],mode:'turtle'});
 const dh=device.hold(a),devOwner=device.actions.actionTap(a);await flush();
 await device.actions.actionTap(b);check(device.count('move')===1&&!device.actions.preparedScarabs.size,'moving device guard preserved');
 dh.release();await devOwner;
 // Exhaustion (one paid move remains) cannot spend beyond the budget.
 const last=fixture({specials:[[a,8],[b,9]],moves:1,targetCells:[ta]});
 const lh=last.hold(a),lastOwner=last.actions.actionTap(a);await flush();await last.actions.actionTap(b);
 check(last.level.moves===0&&last.count('move')===1,'last move gate denies second tap');
 last.reset();lh.release();await lastOwner;
 // A preflight claim does not consume the cell, and repeated release is idempotent.
 const lease=fixture({specials:[[b,9]],targetCells:[tb,tc]});
 const stable=p=>!!lease.board.getPieceByPosition(p)&&!lease.board.getPieceByPosition(p).isLocked();
 const pre=prepareScarab(lease.board,b,1,[],stable,false);
 check(pre&&lease.grid[b.row][b.column]===9&&lease.count('move')===0,'preflight has no mutation or payment');
 pre.release();pre.release();
 const again=prepareScarab(lease.board,b,1,[],stable,false);
 check(again&&again.targets.map(t=>key(t.position)).join()===pre.targets.map(t=>key(t.position)).join(),'idempotent reject/release restores exact target availability');again.release();

 // Legacy-only automatic match: collateral owned before pop; a reserved
 // remote lock cannot admit an independent gesture during match animation.
 const legacyOnly=fixture({items:[{...at(8,0),kind:'key',hp:1},{...at(10,8),kind:'lock',hp:1}],edit:g=>{g[8][0]=1;g[9][0]=1;g[10][0]=1;}});
 legacyOnly.board.onV2Match=undefined;
 legacyOnly.process.processing=true;
 const hit=gate(),oldPop=legacyOnly.board.popPieces;
 legacyOnly.board.popPieces=async(...args)=>{await hit.promise;return oldPop.apply(legacyOnly.board,args);};
 const matching=legacyOnly.process.processRegularMatches();await flush();
 check(has(legacyOnly.process.liveReservedCells,at(10,8)),'legacy-only cascade owns remote linked lock');
 check(!legacyOnly.process.tryDuringFall(async()=>{},[at(10,8)]),'remote collateral cannot be claimed by independent action');
 hit.release();await matching;legacyOnly.integrity();
 check(!legacyOnly.process.liveReservedCells.length,'legacy full-batch continuation drains correctly');

 console.log('Parallel Gameplay 3.0: '+n+' assertions; real V4 paid gestures, prepared single/double scarabs, concurrent charge/flight/gravity, disjoint claims, linked locks, device/last-move/reset safety.');
 }finally{Math.random=random;}
})().catch(e=>{console.error(e);process.exitCode=1;});

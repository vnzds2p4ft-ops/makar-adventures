// Parallel Gameplay 2.0: actual action/process/special/obstacle models with controlled sprite clocks.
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
 const actions=new Match3Actions(game);game.actions=actions;actions.allowParallelLocal=()=>parallel&&adapter.supportsParallelLocalActions();actions.allowLiveSwap=()=>admit&&level.outcome()==='playing';
 return {board,grid,pieces,events,level,obs,adapter,flights,actions,process,game,charges,swaps,falls,
  hold(p){const h=gate();charges.set(board.getPieceByPosition(p).id,h);return h;},
  holdSwap(p){const h=gate();swaps.set(board.getPieceByPosition(p).id,h);return h;},
  reset(){board.animationEpoch++;actions.setup({freeMoves:false});process.reset()},pause(){admit=false;},resume(){admit=true;},stop(){live=false;},
  count(k){return events.filter(e=>e[0]===k).length},
  integrity(){for(let r=0;r<9;r++)for(let c=0;c<7;c++){const found=pieces.filter(p=>p.row===r&&p.column===c);assert.equal(found.length,grid[r][c]>0?1:0,'sprite/grid cell '+r+':'+c);if(found.length)assert.equal(found[0].type,grid[r][c]);}const ids=events.filter(e=>e[0]==='pop').map(e=>e[1]);assert.equal(new Set(ids).size,ids.length,'no duplicate pop/goal receipt');}
 };
}

(async()=>{
 const oldRandom=Math.random;
 let rng=20270102;Math.random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296};
 try{
  const crate={row:1,column:1,kind:'crate',value:2},moss={row:2,column:2,kind:'moss',value:2};
  const staticItems=[crate,moss];
  check(supportsStaticV2Parallel(staticItems),'static obstacles are eligible');
  check(!supportsStaticV2Parallel([{row:5,column:2,kind:'turtle',value:1,direction:'right'}]),'per-turn devices remain exclusive');
  check(!supportsStaticV2Parallel([{row:2,column:2,kind:'ancientStatue',value:1}]),'global reward stays exclusive');
  const fp=staticV2MatchFootprint([at(2,1),at(2,2),at(2,3)],staticItems);
  check(fp.some(p=>same(p,crate))&&fp.length===4,'include adjacent crate; deduplicate direct ground layer');
  const model=new ObstaclePreviewAdapter(()=>{});
  model.reset('turtle',[{row:5,column:2,kind:'turtle',value:1,direction:'right'}]);
  check(!model.supportsParallelLocalActions(),'dynamic eligibility is captured at reset');
  model.field.reset([]);
  check(!model.supportsParallelLocalActions(),'do not change capability during a live turn');
  model.reset('crate',staticItems);check(model.supportsParallelLocalActions(),'new static board is eligible');
  let enabled=0,v2=0;
  for(let i=1;i<=200;i++){const e=campaignObstacleEncounter(i);if(e){v2++;if(supportsStaticV2Parallel(e.items))enabled++;}}
  console.log('Campaign V2 schedule: '+enabled+'/'+v2+' V2 encounters now qualify for parallel local actions (first 200 levels).');

  const top=at(0,0),bottom=at(8,6);
  const f=fixture({specials:[[top,7],[bottom,7]],v2Items:[crate],edit:g=>{
      g[2][1]=1;g[3][1]=1;g[4][1]=2;g[4][2]=1;g[5][2]=3;
  }});
  const a=f.hold(top),b=f.hold(bottom);const primary=f.actions.actionTap(top);
  const from=at(4,1),to=at(4,2);
  const plainPlan=L.planLocalSwap(f.grid,f.board.commonTypes,f.board.typesMap,from,to,p=>!f.board.isFrozen(p),()=>true,p=>f.board.isFrozen(p),p=>!f.board.isFrozen(p));
  check(!!plainPlan,'the independent-looking swap really creates a match');
  check(!plainPlan.cells.some(p=>same(p,crate)),'ordinary plan does not contain adjacent crate');
  await f.actions.actionMove(from,to);
  check(f.count('move')===1,'collateral obstacle owned by primary blocks only the conflicting move');
  await f.actions.actionTap(bottom);check(f.count('move')===2,'disjoint V2 bonus accepted before first charge ends');
  a.release();b.release();await primary;
  check(f.events.filter(e=>e[0]==='v2'&&e[1]==='crate').length===1,'crate damaged exactly once');
  check(f.level.moves===10,'exactly two valid moves spent');
  f.integrity();

  // Two separate match batches retain separate colors, and their footprint
  // is published while the first group is still waiting on a render gate.
  const g=fixture({v2Items:[{row:1,column:3,kind:'crate',value:2}],edit:grid=>{
    grid[2][0]=grid[2][1]=grid[2][2]=1;
    grid[7][4]=grid[7][5]=grid[7][6]=2;
  }});
  const groupGate=gate(),oldPops=g.board.popPieces.bind(g.board);
  let first=true;
  g.board.popPieces=async(...args)=>{const x=oldPops(...args);if(first){first=false;await groupGate.promise;}await x;};
  g.process.processing=true;
  const resolving=g.process.processRegularMatches();await flush();
  check(g.events.filter(e=>e[0]==='v2-batch').length>=2,'separate V2 match batches, not flattened color footprint');
  const colors=new Set(g.events.filter(e=>e[0]==='v2-batch').map(e=>e[2]));
  check(colors.has('piece-dragon')&&colors.has('piece-frog'),'actual group colors preserved');
  check(g.process.liveReservedCells.length>0,'live window published while match animations are pending');
  groupGate.release();await resolving;g.process.processing=false;g.integrity();

  // Real double-scarab handler: settle the left landing, continue on that
  // column before the right flight ends, retain the pending right target.
  const source=at(3,3),left=at(0,0),right=at(8,6),rightBonus=at(5,6);
  const h=fixture({specials:[[source,9],[rightBonus,7]],v2Items:[{row:8,column:2,kind:'moss',value:2}],
    targetCells:[left,right],edit:grid=>{grid[4][0]=2;grid[5][0]=1;grid[6][0]=1;grid[4][1]=1;}});
  const owner=h.actions.actionTap(source);await flush();
  check(h.flights.length===2,'two actual scarabs airborne');
  check(same(h.flights[0].target,left)&&same(h.flights[1].target,right),'distinct planned target cells');
  check(L.liveWindowCells(h.actions.localWindow).some(p=>p.column===6),'right target protected during left landing');
  h.flights[0].g.release();await flush();await flush();
  check(!L.liveWindowCells(h.actions.localWindow).some(p=>p.column===0),'left column released after first impact');
  check(L.liveWindowCells(h.actions.localWindow).some(p=>p.column===6),'right column remains reserved');
  await h.actions.actionTap(rightBonus);check(h.count('move')===1,'pending target column cannot be activated');
  await h.actions.actionMove(at(4,0),at(4,1));await flush();
  check(h.count('move')===2,'independent swipe admitted during second scarab flight');
  check(h.count('checkpoint')===0,'primary effect not yet finished');
  h.flights[1].g.release();await owner;
  check(h.level.moves===10&&h.count('checkpoint')===1,'two moves and exactly one final checkpoint');
  check(!h.actions.localWindow,'no stranded reservation');h.integrity();

  // A dynamic V2 device still uses its existing per-turn checkpoint.
  const d=fixture({specials:[[top,7],[bottom,7]],v2Items:[{row:4,column:3,kind:'turtle',value:1,direction:'right'}],mode:'turtle'});
  const hold=d.hold(top),task=d.actions.actionTap(top);
  await d.actions.actionTap(bottom);check(d.count('move')===1,'per-turn turtle cannot silently collapse two turns');
  hold.release();await task;
  // Epoch cancellation while a flight and its local settlement are in progress.
  const canceled=fixture({specials:[[source,9]],v2Items:[moss],targetCells:[left,right]});
  const old=canceled.actions.actionTap(source);await flush();
  check(canceled.flights.length===2,'cancel fixture has two actual flights');
  canceled.flights[0].g.release();await flush();canceled.reset();canceled.flights[1].g.release();await old;
  check(!canceled.actions.localWindow&&canceled.count('checkpoint')===0,'old epoch cannot start gravity or retain ownership');

  // Actual full checkpoint on 12 seeded V2 fields with three actions,
  // local destruction, independently ordered charges, falling and cascades.
  const permutations=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
  for(let i=0;i<12;i++){
    let seed=20272000+i;
    Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const initial=U.match3CreateGrid(9,7,[1,2,3,4]);
    const z=fixture({specials:[[top,7],[at(4,3),5],[bottom,7]],v2Items:[{...crate,value:1},{row:7,column:5,kind:'iceV2',value:1}],edit:grid=>initial.forEach((row,r)=>row.forEach((v,c)=>grid[r][c]=v))});
    z.board.recoverIfStuck=async()=>{};
    z.board.settleV2Turn=async()=>z.adapter.completeTurn(()=>false);
    z.process.start=Match3Process.prototype.start.bind(z.process);
    const end=gate();let completions=0;
    z.game.onProcessComplete=()=>{completions++;end.release();};
    const holds=[z.hold(top),z.hold(at(4,3)),z.hold(bottom)];
    const own=z.actions.actionTap(top);
    await z.actions.actionTap(at(4,3));await z.actions.actionTap(bottom);
    assert.equal(z.count('move'),3,'seed '+i+': three disjoint static V2 moves');
    for(const j of permutations[i%6]){holds[j].release();await flush();}
    await own;
    let timeout;try{await Promise.race([end.promise,new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('V2 cascade timed out '+i)),3000)})]);}finally{clearTimeout(timeout);}
    assert.equal(completions,1);assert.equal(z.level.moves,9);
    assert(!U.match3GetEmptyPositions(z.grid).length);
    assert(!U.match3GetMatches(z.grid,undefined,3,[1,2,3,4],p=>z.board.isFrozen(p)&&!z.board.iceMatchable(p)).length);
    z.integrity();
  }
  check(true,'12 V2 seeded full settlements, six independent charge release orders');
 }finally{Math.random=oldRandom;}
 console.log(n+' Parallel Gameplay 2.0 integration assertions passed (real rules and actions; simulated visual timing).');
})().catch(e=>{console.error(e);process.exitCode=1});

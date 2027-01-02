// Game Feel 2.0: actual travel, collision-safe formation, inner inlets, and
// live cascade ownership. No renderer timing sleeps or physical device claims.
const assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module'),ts=require('typescript');
const transpile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
Module._extensions['.ts']=(m,f)=>m._compile(transpile(fs.readFileSync(f,'utf8')),f);
const original=Module._load;
Module._load=function(request,parent,main){if(request.endsWith('/utils/gameFeedback'))return {feedback(){}};return original.call(this,request,parent,main);};
const M=require('../src/match3/GameplayMotion.ts'),F=require('../src/match3/FallPhysicsV2.ts'),U=require('../src/match3/Match3Utility.ts');
const {Match3Process}=require('../src/match3/Match3Process.ts'),L=require('../src/match3/LiveSwap.ts');
const {BOMB_LIFT_MS,bombFallDuration}=require('../src/ui/BombFormationMotion.ts');
const {obstacleAcceptsHit}=require('../src/match3/ObstacleState.ts');
const at=(row,column)=>({row,column}),same=(a,b)=>a.row===b.row&&a.column===b.column;
const gate=()=>{let release;const promise=new Promise(r=>release=r);return{release,promise};};
const flush=async()=>{for(let i=0;i<180;i++)await Promise.resolve();};
const tile=50,common=[1,2,3,4],eps=.003;
let n=0;function check(value,message){assert.ok(value,message);n++;}
const near=(a,b)=>Math.abs(a-b)<eps;
function method(name,bindings={}){
 const file='src/match3/Match3Piece.ts',src=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true);
 const cls=src.statements.find(x=>ts.isClassDeclaration(x)&&x.name?.text==='Match3Piece');
 const m=cls.members.find(x=>ts.isMethodDeclaration(x)&&x.name.getText(src)===name);
 const js=transpile('async function run('+m.parameters.map(p=>p.getText(src)).join(',')+') '+m.body.getText(src));
 return new Function(...Object.keys(bindings),js+';return run;')(...Object.values(bindings));
}
const duration=(d,reduced=false)=>M.fallDuration(d*tile,tile,reduced);
for(const reduced of [false,true]){
 for(let d=1;d<=11;d++){
  const seconds=duration(d,reduced);
  check(seconds<= (reduced?.24:.38),'V4 full-height fall remains bounded');
  for(let f=0;f<=120;f++){
   const t=f/120*seconds,expected=Math.min(d,(t/duration(1,reduced))**M.FALL_POWER);
   check(near(d*M.fallTravel(t/seconds),expected),'common accelerating V4 curve');
  }
 }
 for(const delayed of [false,true]){
  for(let front=1;front<=11;front++)for(let rear=1;rear<=11;rear++)for(let gap=1;gap<=11;gap++){
   if(gap+front-rear<1)continue;
   const batch=new F.FallBatch(tile),a=batch.add(1,0,front*tile,delayed?Math.max(duration(front,reduced),.57):duration(front,reduced));
   const b=batch.add(1,-gap*tile,(rear-gap)*tile,duration(rear,reduced));
   check(near(a.yAt(a.duration),front*tile)&&near(b.yAt(b.duration),(rear-gap)*tile),'exact destination at contact');
   let previous=-gap*tile;
   const d=Math.max(a.duration,b.duration);
   for(let i=0;i<=90;i++){
    const t=d*i/90,ay=a.yAt(t),by=b.yAt(t);
    check(ay-by>=tile-eps,'no rear overlap, even behind slower bonus');
    check(by>=previous-eps,'continuous forward-only follower');
    check(near(by,-gap*tile+rear*tile*b.ease(Math.min(1,t/b.duration))),'renderer easing matches physical clock');
    previous=by;
   }
   check(b.duration<=Math.max(a.duration,duration(rear,reduced))+.001,'formation constraint does not prolong entire column arbitrarily');
  }
 }
}
for(let run=0;run<30;run++){
 const batch=new F.FallBatch(tile),tracks=[];
 for(let i=0;i<11;i++){
  // Randomized monotonic stack: all land with exactly one tile of clearance.
  const distance=1+(run+i)%4,from=-i*tile-(i?Math.max(0,distance-1)*tile:0),to=(1-i)*tile;
  if(tracks.length&&tracks.at(-1).fromY-from<tile)continue;
  tracks.push(batch.add(0,from,to,i===0?.57:duration((to-from)/tile)));
 }
 for(let i=1;i<tracks.length;i++)for(let j=0;j<70;j++){
  const t=j/100;check(tracks[i-1].yAt(t)-tracks[i].yAt(t)>=tile-eps,'full deforming stack does not overtake');
 }
}
check(duration(1)===.128&&duration(1,true)===.078,'approved short-drop cadence');
check(M.fallTravel(.5)>.20&&M.fallTravel(.5)<.22,'substantially earlier movement, still accelerating');
for(let y=-500;y<=0;y++)check(y<=-tile*.35?F.fallEntryAlpha(y,0,tile)===0:F.fallEntryAlpha(y,0,tile)>=0&&F.fallEntryAlpha(y,0,tile)<=1,'internal inlet alpha bounded and hidden above its own segment');
check(F.fallEntryAlpha(0,0,tile)===1&&F.fallEntryAlpha(50,0,tile)===1,'inner inlet fully opaque at contact');

function fixture({edit=()=>{},slow=[],fixed=[],formation=[],parallel=true,devices=false}={}){
 const grid=Array.from({length:11},(_,r)=>Array.from({length:9},(_,c)=>1+(r*2+c)%4));edit(grid);
 const pieces=[],events=[],tracks=[],gates=new Map(slow.map(c=>[c,gate()]));let epoch=1,alive=true,serial=0,calls=0;
 const has=(ps,p)=>ps.some(q=>same(q,p));const frozen=p=>has(fixed,p);
 const game={config:{tileSize:tile},isPlaying:()=>alive,actions:{allowParallelLocal:()=>parallel},special:{specialTypes:{}},
  stats:{registerMatch:d=>events.push(['match',d.matches]),registerPop(){}},onMatch(){},onPop(){}};
 const board={grid,pieces,commonTypes:common,typesMap:{1:'piece-dragon',2:'piece-frog',3:'piece-newt',4:'piece-snake'},rows:11,columns:9,
  getAnimationEpoch:()=>epoch,getPieceByPosition:p=>pieces.find(q=>same(p,q)),getViewPositionByGridPosition:p=>({x:p.column*tile,y:p.row*tile}),
  isFrozen:frozen,iceMatchable:()=>false,isProtectedBonus:()=>false,parallelMatchFootprint:c=>c,canRefillBeforeDevices:()=>!devices,beforeGravity:async()=>{},specialVisual(){},
  async popPieces(ps){events.push(['pop',ps.map(p=>({...p}))]);for(const p of ps){const found=board.getPieceByPosition(p);if(found&&!frozen(p)){grid[p.row][p.column]=0;pieces.splice(pieces.indexOf(found),1);}}},
  createPiece(p,t){
   const q={id:++serial,row:p.row,column:p.column,type:t,x:p.column*tile,y:p.row*tile,alpha:1,locked:frozen(p),forming:has(formation,p),
    lock(){this.locked=true},unlock(){this.locked=false},isLocked(){return this.locked||this.forming},canFallWhileForming(){return this.forming},
    gravityFallDuration(distance){return this.forming?Math.max(M.fallDuration(distance,tile),.57):M.fallDuration(distance,tile);},
    async animateFall(x,y,ready,track){this.lock();events.push(['fall',this.column,this.id]);tracks.push({piece:this,track,column:this.column,source:this.y,target:y});
     if(ready)await ready;const hold=gates.get(this.column);if(hold)await hold.promise;this.x=x;this.y=y;this.forming=false;this.unlock();},
    async settleFormationInPlace(){this.forming=false;},waitForFormation(){return undefined;}};
   pieces.push(q);return q;
  },
  async spawnPiece(p,t){grid[p.row][p.column]=t;return board.createPiece(p,t);},disposePiece(p){pieces.splice(pieces.indexOf(p),1);}
 };
 game.board=board;for(let r=0;r<11;r++)for(let c=0;c<9;c++)if(grid[r][c]>0)board.createPiece(at(r,c),grid[r][c]);
 const process=new Match3Process(game);game.process=process;process.processing=true;
 function integrity(){for(let r=0;r<11;r++)for(let c=0;c<9;c++){const found=pieces.filter(p=>same(p,at(r,c)));assert.equal(found.length,grid[r][c]>0?1:0,'sprite/grid one-to-one');if(found.length)assert.equal(found[0].type,grid[r][c]);}}
 return{board,process,game,grid,pieces,events,tracks,gates,integrity,reset(){epoch++;alive=false;process.reset();},popCount:()=>events.filter(e=>e[0]==='pop').length};
}
(async()=>{
 // Test the actual legacy footprint method, not a second handwritten rule.
 const legacyFile='src/ui/ObstacleLayer.ts',legacyAst=ts.createSourceFile(legacyFile,fs.readFileSync(legacyFile,'utf8'),ts.ScriptTarget.Latest,true);
 const legacyClass=legacyAst.statements.find(s=>ts.isClassDeclaration(s)&&s.name?.text==='ObstacleLayer');
 const legacyMethod=legacyClass.members.find(m=>ts.isMethodDeclaration(m)&&m.name.getText(legacyAst)==='cascadeImpactFootprint');
 const legacyCode=transpile('function run('+legacyMethod.parameters.map(p=>p.getText(legacyAst)).join(',')+') '+legacyMethod.body.getText(legacyAst));
 const footprint=new Function('obstacleAcceptsHit',legacyCode+';return run;')(obstacleAcceptsHit);
 const legacy={state:{cells:[{row:8,column:0,kind:'key',hp:1},{row:10,column:8,kind:'lock',hp:1},{row:9,column:1,kind:'crate',hp:1},{row:4,column:2,kind:'vine',hp:3}]}};
 const cells=[at(8,0),at(9,0),at(10,0)];
 const collateral=footprint.call(legacy,cells);
 check(collateral.some(p=>same(p,at(10,8)))&&collateral.some(p=>same(p,at(9,1))),'key reserves distant lock and matched column reserves adjacent legacy obstacle');
 check(!collateral.some(p=>same(p,at(4,2))),'unrelated legacy cell is not reserved');
 // Stable deterministic random stream for fixture refills.
 const realRandom=Math.random;let seed=719271;
 Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 try{
 // Exercise the real Match3Piece renderer method with a deterministic tween.
 let activeTween;let reduced=false;
 const fall=method('animateFall',{...M,...F,reducedEffects:()=>reduced,resolveAndKillTweens(){},easeSoftLanding:M.fallTravel,FORMATION_DROP_MIN_SECONDS:.2,
   bombFallDuration,beginFormationFall(){},gsap:{to(position,opts){let done;const promise=new Promise(r=>done=r);const start=position.y;
      activeTween={opts,drive(p){position.y=start+(opts.y-start)*opts.ease(p);opts.onUpdate?.call({progress:()=>p});},done};return promise;}}});
 const actor=()=>{const q={position:{x:0,y:-100},row:4,column:2,shadowSize:50,alpha:1,animationVersion:1,fallAnimationId:0,
    lock(){this.locked=true},unlock(){this.locked=false},beginFeel(){return 1},finishFeel(){this.landed=true},updateShadow(){}};
    Object.defineProperty(q,'y',{get:()=>q.position.y});return q;};
 const a=actor(),track=new F.FallBatch(50).add(2,-100,50,duration(3),0),ready=gate();
 const pending=fall.call(a,0,50,ready.promise,track);
 check(a.locked&&a.alpha===0,'inlet hidden immediately while formation waits');ready.release();await flush();
 activeTween.drive(.2);check(a.alpha===0&&a.locked,'not visible in the preceding segment');
 activeTween.drive(.995);check(a.alpha===1,'fully visible inside its own segment');
 activeTween.drive(1);activeTween.done();await pending;
 check(a.y===50&&a.alpha===1&&!a.locked&&a.landed,'contact restores exact destination and immediately releases input');
 const old=actor(),oldPending=fall.call(old,0,50,undefined,track),oldTween=activeTween;
 old.animationVersion++;old.alpha=.37;oldTween.drive(1);oldTween.done();await oldPending;
 check(old.alpha===.37&&old.locked&&!old.landed,'cancelled tween cannot revive or unlock recycled piece');

 // Real process applies gravity and incoming pieces synchronously using ONE
 // batch, so an ordinary chip cannot pass through a forming special.
 const f=fixture({edit:g=>{g[10][0]=0;g[8][1]=-1;g[9][1]=0;g[10][1]=0;},formation:[at(9,0)]});
 await f.process.refillIndependentColumns([0,1],1);f.integrity();
 const falling=f.tracks.filter(t=>t.column===0).sort((a,b)=>b.source-a.source);
 check(falling.length===11,'one complete V4 stack including new chip');
 check(falling[0].track.duration===.57,'approved formation retains its long motion');
 for(let i=1;i<falling.length;i++)for(let j=0;j<=60;j++)check(falling[i-1].track.yAt(j/100)-falling[i].track.yAt(j/100)>=tile-eps,'existing and incoming actual process tracks never overlap');
 check(f.tracks.filter(t=>t.column===1).every(t=>t.track.entryY===9*tile),'new chips only enter their own lower island');
 check(f.grid[8][1]===-1,'permanent gap untouched');

 // A static V4 column generates a vertical cascade while a distant column
 // is held mid-fall. Reuse the actual early-cascade selection & claims.
 const make=devices=>fixture({devices,slow:[8],edit:g=>{
   for(let r=0;r<=4;r++)g[r][0]=2+(r%3);
   g[5][0]=1;g[6][0]=0;g[7][0]=1;g[8][0]=0;g[9][0]=1;g[10][0]=0;
   g[10][8]=0;
 }});
 const e=make(false),work=e.process.withLiveWindow(w=>e.process.settleGravityWindow(w));await flush();
 check(e.popCount()>0,'landed vertical cascade starts before unrelated long column lands');
 check(e.events.filter(x=>x[0]==='pop').flatMap(x=>x[1]).every(p=>p.column!==8),'unlanded column never participates');
 check(e.process.liveReservedCells.some(p=>p.column===8),'distant falling column remains reserved');
 check(!e.process.tryDuringFall(async()=>{},[at(10,8)]),'cannot play into a mid-air column');
 let accepted=0;check(e.process.tryDuringFall(async()=>{accepted++},[at(0,7)]),'independent action accepted while distant column falls');
 e.gates.get(8).release();await work;e.integrity();
 check(accepted===1&&!e.process.liveReservedCells.length,'one accepted action and no stranded reservation');
 const d=make(true),device=d.process.withLiveWindow(w=>d.process.settleGravityWindow(w));await flush();
 check(d.popCount()===0,'device-owned board defers auto cascade to full checkpoint');
 d.gates.get(8).release();await device;d.integrity();
 const linked=make(false);
 linked.board.earlyCascadeFootprint=ps=>footprint.call(legacy,ps);
 const linkedWork=linked.process.withLiveWindow(w=>linked.process.settleGravityWindow(w));await flush();
 check(linked.popCount()===0,'remote linked lock in a falling column blocks premature cascade');
 linked.gates.get(8).release();await linkedWork;linked.integrity();
 const r=make(false),cancel=r.process.withLiveWindow(w=>r.process.settleGravityWindow(w));await flush();r.reset();const pops=r.popCount();r.gates.get(8).release();await cancel;
 check(r.popCount()===pops&&!r.process.liveReservedCells.length,'reset cancels further cascade decisions safely');
 console.log('Game Feel 2.0: '+n+' assertions; shared V4 drop, formation followers, internal inlets, landed-column cascades, linked obstacle guards, independent moves, device and epoch safety.');
 }finally{Math.random=realRandom;}
})().catch(e=>{console.error(e);process.exitCode=1;});

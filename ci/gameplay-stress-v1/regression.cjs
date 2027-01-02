/* Renderer-free stress: actual async queue, process, reservations, impacts and obstacle rules. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const A=require('../level-final-qa-v1/audit.cjs'),{runtimeModule}=require('../obstacle-balance-v1/probe.cjs');
const {U,S,root,src}=A,live=runtimeModule('LiveSwap'),{AsyncQueue}=runtimeModule('../utils/asyncUtils');
const ts=require('node:module').createRequire(path.join(root,'package.json'))('typescript');
const file=path.join(src,'match3/Match3Process.ts'),sf=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true);
const c=sf.statements.find(n=>ts.isClassDeclaration(n)&&n.name?.text==='Match3Process');
const bindings={...U,...live,AsyncQueue,...runtimeModule('FallPhysicsV2'),...runtimeModule('GameplayMotion')};
const Process=new Function(...Object.keys(bindings),ts.transpileModule(c.getText(sf).replace(/^export\s+/,''),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText+';return Match3Process;')(...Object.values(bindings));
const p=(row,column)=>({row,column}),key=q=>q.row+':'+q.column;
const gate=()=>{let release;const promise=new Promise(r=>release=r);return{promise,release}};
const flush=async()=>{for(let i=0;i<40;i++)await Promise.resolve()};
const patterned=()=>Array.from({length:11},(_,r)=>Array.from({length:9},(_,c)=>1+(r+c)%4));
let checks=0;const eq=(a,b,m)=>{checks++;assert.deepEqual(a,b,m)},ok=(v,m)=>{checks++;assert.ok(v,m)};
async function queueResets(){
 const q=new AsyncQueue();
 for(let i=0;i<120;i++){
  const old=gate(),fresh=gate(),events=[];
  const past=q.add(()=>old.promise);await q.add(async()=>events.push('stale'));
  q.clear();
  const active=q.add(async()=>{events.push('new-active');await fresh.promise});
  await q.add(async()=>events.push('new-later'));
  old.release();await past;eq(events,['new-active'],'old worker cannot steal new work');ok(q.isProcessing());
  fresh.release();await active;eq(events,['new-active','new-later']);eq(q.isProcessing(),false);
 }
 await assert.rejects(q.add(async()=>{throw Error('injected queue error')}));eq(q.isProcessing(),false);
 let count=0;await q.add(async()=>{count++});eq(count,1);
}
async function liveResets(){
 let epoch=1;const game={board:{getAnimationEpoch:()=>epoch},isPlaying:()=>true,actions:{allowParallelLocal:()=>false}},proc=new Process(game);
 for(let i=0;i<100;i++){
  proc.processing=true;
  const primary=gate(),secondary=gate(),other=gate(),next=gate();
  const old=proc.withLiveWindow(()=>primary.promise,[p(1,1)]);const oldWindow=proc.fallWindow;
  ok(proc.tryDuringFall(()=>secondary.promise,[p(2,2)]));
  eq(proc.tryDuringFall(()=>Promise.resolve(),[p(2,2)]),false,'overlapping hit rejected');
  ok(proc.tryDuringFall(()=>other.promise,[p(3,3)]));
  eq(proc.tryDuringFall(()=>Promise.resolve(),[p(4,4)]),false,'parallel cap');
  epoch++;proc.reset();proc.processing=true;
  const current=proc.withLiveWindow(()=>next.promise,[p(10,8)]),newWindow=proc.fallWindow;
  primary.release();secondary.release();other.release();await old;
  ok(oldWindow.closed);eq(oldWindow.entries.size,0);ok(proc.fallWindow===newWindow,'old cleanup must not remove new reservation');
  eq(proc.liveReservedCells,[p(10,8)]);
  next.release();await current;eq(proc.liveReservedCells,[]);eq(proc.fallWindow,undefined);
 }
}
async function earlyFailure(){
 let epoch=1;const board={grid:patterned(),commonTypes:[1,2,3,4],getAnimationEpoch:()=>epoch,getPieceByPosition:()=>({isLocked:()=>false})};
 const proc=new Process({board,config:{tileSize:50},isPlaying:()=>true}),landing=gate(),events=[];
 const oldWarn=console.warn;let warns=0;console.warn=()=>warns++;
 try{
  let batch;
  proc.applyGravity=async (c,b)=>{ok(b instanceof bindings.FallBatch,'real V4 fall batch');batch=b;events.push('gravity'+c);if(c===1)throw Error('injected tween failure')};
  proc.refillGrid=async (c,b)=>{eq(b,batch,'gravity and refill share the same physical clock');events.push('refill'+c);if(c===1)await landing.promise};
  let firstDone=false,secondDone=false;
  const first=proc.refillSettledColumn(1).then(()=>{firstDone=true},e=>{firstDone=true;throw e});
  const second=proc.refillSettledColumn(2).then(()=>{secondDone=true},e=>{secondDone=true;throw e});
  // Attach rejection observers before flushing the pre-fix failing path.
  const outcome=Promise.allSettled([first,second]);
  await flush();eq(events,['gravity1','refill1']);eq(firstDone,false,'await outstanding sibling before fallback');eq(secondDone,false);
  landing.release();eq((await outcome).map(x=>x.status),['fulfilled','fulfilled'],'optional refill must not abort the bonus');
  eq(events,['gravity1','refill1'],'remaining speculative work deferred');eq(warns,1);ok(proc.early.failed);eq(proc.early.columns.size,0);
  epoch++;proc.reset();await proc.refillSettledColumn(3);eq(events.slice(-2),['gravity3','refill3']);eq(proc.early.failed,undefined);
 }finally{landing.release();console.warn=oldWarn;}
}
async function longCascades(rounds){
 const matched=()=>{const g=patterned();g[4].splice(1,3,4,4,4);return g};
 let refill=0,starts=0,ends=0,devices=0,settlements=0,recovery=0,matchRounds=0,moveEvents=0,checkpoint=0;
 const done=gate(),board={grid:matched(),commonTypes:[1,2,3,4],getAnimationEpoch:()=>1,
  async popPieces(cells){eq(new Set(cells.map(key)).size,cells.length,'unique impacts per clear');for(const q of cells)board.grid[q.row][q.column]=0},
  async beforeGravity(){devices++},syncV2Hazards(){checkpoint++},
  async settleV2Turn(){if(++settlements===1){board.grid=matched();return true}return false},
  async recoverIfStuck(){recovery++}
 };
 const game={board,config:{tileSize:50},isPlaying:()=>true,actions:{allowParallelLocal:()=>false},special:{process:async()=>{}},stats:{registerMatch(){matchRounds++}},
 onMove(){moveEvents++},onProcessStart(){starts++},onProcessComplete(){ends++;done.release()}};
 const proc=new Process(game);
 proc.applyGravity=async()=>{U.match3ApplyGravity(board.grid)};
 proc.refillGrid=async()=>{board.grid=++refill<rounds?matched():patterned()};
 await proc.start();
 let timer;try{await Promise.race([done.promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('cascade stalled')),5000)})])}finally{clearTimeout(timer)}
 eq([starts,ends,devices,settlements,recovery,matchRounds,moveEvents,checkpoint],[1,1,1,2,1,rounds+1,0,rounds+1]);
 eq(U.match3GetEmptyPositions(board.grid).length,0);eq(U.match3GetMatches(board.grid,undefined,3,board.commonTypes).length,0);eq(proc.isProcessing(),false);
}
function mixedImpacts(){
 const names=['special-row','special-column','special-blast','special-tnt'];
 let cases=0;
 for(let seed=0;seed<12;seed++)for(const a of names)for(const b of names){
  const grid=patterned();for(let r=0;r<11;r++)for(let c=0;c<9;c++)if((r*9+c+seed)%7===0)grid[r][c]=-1;
  const origin=p(seed%11,seed%9),other=p(Math.min(10,origin.row+1),origin.column);grid[origin.row][origin.column]=1;grid[other.row][other.column]=1;
  const cells=live.areaImpactCells(grid,origin,a,b,other);
  eq(new Set(cells.map(key)).size,cells.length);ok(cells.every(q=>grid[q.row][q.column]>=0));ok(cells.some(q=>key(q)===key(origin)));
  const target=p(cells[0].row,cells[0].column),state=new S.ObstacleState();
  state.reset([{...target,kind:'vine',hp:3}]);
  const batch=new Set();for(const q of [...cells,...cells])state.hit(q,true,batch);
  const mixed=new S.ObstacleState();
  const kinds=['ice','vine','crate','flower','vegetation','honey','chain','stone','shell','lock','colorLock','generator'];
  const layout=cells.slice(0,kinds.length).map((q,i)=>({...q,kind:kinds[i],hp:2}));
  mixed.reset(layout);
  const mixedBatch=new Set();
  for(const q of [...cells,...cells])mixed.hit(q,true,mixedBatch);
  eq(mixed.cells.length,layout.length,'no two hits on solid cover in one combined wave');
  for(const o of mixed.cells)eq(o.hp,['lock','colorLock','generator'].includes(o.kind)?2:1,'mixed obstacle impact contract');
  eq(state.cells[0]?.hp,2,'duplicate combined impact may remove only one layer');
  const near=p(target.row+1,target.column);eq(state.hit(near,false,new Set()).damaged.length,0,'adjacent ordinary match cannot damage vine');
  state.hit(target,false,new Set());eq(state.cells[0]?.hp,1);eq(state.hit(target,true,new Set()).destroyed.length,1);eq(state.hit(target,true,new Set()).destroyed.length,0);
  cases++;
 }
 return cases;
}
(async()=>{await earlyFailure();await queueResets();await liveResets();for(const n of [24,48,72,96])await longCascades(n);const pairs=mixedImpacts();console.log(JSON.stringify({checks,queueResets:120,liveResets:100,cascadeRuns:4,cascadeWaves:244,areaPairScenarios:pairs,earlyFailure:true}));})().catch(e=>{console.error(e);process.exitCode=1});

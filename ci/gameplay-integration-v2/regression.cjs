/* Real production methods with deterministic rejection/epoch gates; renderer stand-ins, not GPU/FPS. */
const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript'),Module=require('node:module');
const transpile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
Module._extensions['.ts']=(m,f)=>m._compile(transpile(fs.readFileSync(f,'utf8')),f);
const F=require('../src/match3/FallPhysicsV2.ts'),M=require('../src/match3/GameplayMotion.ts'),U=require('../src/match3/Match3Utility.ts'),{Match3Process}=require('../src/match3/Match3Process.ts');
const gate=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return{resolve,reject,promise};};
const flush=async()=>{for(let i=0;i<100;i++)await Promise.resolve();};
let checks=0;const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
function method(file,klass,name,bindings){
 const sf=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true),cl=sf.statements.find(s=>ts.isClassDeclaration(s)&&s.name?.text===klass),m=cl.members.find(s=>ts.isMethodDeclaration(s)&&s.name.getText(sf)===name);
 return new Function(...Object.keys(bindings),transpile('async function run('+m.parameters.map(p=>p.getText(sf)).join(',')+') '+m.body.getText(sf))+';return run;')(...Object.values(bindings));
}
async function rejectedFalls(){
 let tween,warning=0;
 const gsap={to(){tween=gate();return tween.promise;}};
 const native=method('src/match3/Match3Piece.ts','Match3Piece','animateFall',{...F,...M,reducedEffects:()=>false,resolveAndKillTweens(){},gsap,easeSoftLanding:M.fallTravel,bombFallDuration:x=>x,FORMATION_DROP_MIN_SECONDS:.2,beginFormationFall(){}});
 function actor(){
  const q={position:{x:0,y:-50,set(x,y){this.x=x;this.y=y}},shadowSize:50,animationVersion:1,fallAnimationId:0,alpha:1,birthActive:false,
   lock(){this.locked=true},unlock(){this.locked=false},stopBirth(){this.birthActive=false;this.birthMotion=undefined},resetFeel(){this.feelMotion=undefined},beginFeel(){return 1},finishFeel(){},updateShadow(){this.shadowUpdates=(this.shadowUpdates||0)+1}};
  Object.defineProperty(q,'y',{get:()=>q.position.y});return q;
 }
 const warn=console.warn;console.warn=()=>warning++;
 try{
  for(let i=0;i<24;i++){
   const a=actor(),track=new F.FallBatch(50).add(3,-50,100,M.fallDuration(150,50),0),ready=gate();
   if(i%2===0){const p=native.call(a,150,100,ready.promise,track);ok(a.locked);ready.reject(Error('formation'));await p;}
   else {const p=native.call(a,150,100,undefined,track);ok(a.locked);tween.reject(Error('tween'));await p;}
   eq([a.position.x,a.position.y,a.alpha,a.locked,a.fallTargetY],[150,100,1,false,undefined]);eq(a.shadowUpdates,1);
  }
  // A stale reject after reset/pool reuse must never move, reveal or unlock the replacement.
  for(let i=0;i<12;i++){
   const a=actor(),ready=gate(),p=native.call(a,10,100,ready.promise);
   a.animationVersion++;a.position.set(999,999);a.alpha=.4;a.locked=true;
   ready.reject(Error('stale'));await p;eq([a.position.x,a.position.y,a.alpha,a.locked],[999,999,.4,true]);
  }
  eq(warning,24);
 }finally{console.warn=warn;}
}
async function siblingDrain(){
 const board={grid:[[1,0],[0,1]],getAnimationEpoch:()=>1};
 const proc=new Match3Process({board,config:{tileSize:50},isPlaying:()=>true});
 for(let n=0;n<32;n++){
  const slow=gate(),failed=gate();let complete=false;
  const p=proc.drainFallTasks([failed.promise,slow.promise]).then(()=>{complete=true;return 'success'},()=>{complete=true;return 'failure'});
  failed.reject(Error('injected'));await flush();eq(complete,false,'sibling owns its column until it lands');
  slow.resolve();eq(await p,'failure');ok(complete);
 }
 const slow=gate(),fail=gate();proc.fallAndRefill=c=>c===1?fail.promise:slow.promise;
 let finished=false;
 const p=proc.refillIndependentColumns([1,2],1).catch(()=>{finished=true;});
 fail.reject(Error('column'));await flush();eq(finished,false);slow.resolve();await p;ok(finished);
 // Ensure both actual generation phases call the shared draining path.
 const src=fs.readFileSync('src/match3/Match3Process.ts','utf8');
 eq((src.match(/await this\.drainFallTasks\(animPromises\)/g)||[]).length,2);
}
(async()=>{await rejectedFalls();await siblingDrain();console.log('Gameplay Integration QA 2.0: '+checks+' checks, 24 failed visual falls, 12 stale failures, 32 nested sibling drains, actual V4 native methods.');})().catch(e=>{console.error(e);process.exitCode=1});

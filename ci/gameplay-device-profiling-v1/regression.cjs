/** Actual QA model and DOM wiring under deterministic fake ticker/browser. No measured device FPS. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const root=path.resolve(__dirname,'../../puzzling-potions'),ts=Module.createRequire(path.join(root,'package.json'))('typescript');
const transpile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
require.extensions['.ts']=(m,f)=>m._compile(transpile(fs.readFileSync(f,'utf8')),f);
const {DeviceProfile,PROFILE_TIMELINE_LIMIT,readHeapUsedBytes}=require(path.join(root,'src/utils/DeviceProfile.ts'));
const {installPerformanceProbe}=require(path.join(root,'src/utils/PerformanceProbe.ts'));
const {extract}=require('../level-final-qa-v1/audit.cjs');
let checks=0;const eq=(a,b,m)=>{checks++;assert.deepEqual(a,b,m)},ok=(x,m)=>{checks++;assert.ok(x,m)};
const load=n=>({pieces:n,formationNodes:0,effectLayerNodes:n*3,vectorEffects:2,fragmentSprites:n,pooledSprites:5,goalFlights:0,cascadeRound:3});
const sample=(n,heap=null)=>({phase:'idle',level:17,epoch:4,heapUsedBytes:heap,canvasWidth:1000,canvasHeight:1700,load:load(n),recentFrames:{count:5,fps:60,p95:17,max:22,slow:0}});
function model(){
 const profile=new DeviceProfile();
 for(const n of [16,16,20,60,100])profile.frame(n,'idle');
 profile.frame(30,'action');profile.frame(42,'cascade');profile.frame(16,'idle');
 profile.frame(-1,'idle');profile.frame(NaN,'idle');profile.frame(Infinity,'idle');
 const r=profile.report();
 eq(r.foreground.frames,8);eq(r.foreground.elapsedMs,300);eq(r.foreground.p95UpperMs,100);
 eq(r.foreground.framesOver33_33Ms,3);eq(r.foreground.framesOver50Ms,2);eq(r.foreground.framesOver100Ms,0);
 eq(r.phases.action.frames,1);eq(r.phases.cascade.frames,1);eq(r.phases.idle.frames,6);
 eq(r.operations.completed,1);eq(r.operations.maxCompletedMs,72);
 profile.frame(500,'action');profile.breakSegment();profile.visit();profile.skipInterval();profile.frame(17,'idle');
 eq(profile.report().operations.interrupted,1);eq(profile.report().operations.completed,1);
 eq(profile.report().segments.gameplayVisits,1);eq(profile.report().segments.skippedIntervals,1);
 const overflow=new DeviceProfile();overflow.frame(250,'cascade');eq(overflow.report().foreground.p95UpperMs,250);
 overflow.frame(250.001,'cascade');eq(overflow.report().foreground.p95UpperMs,null);ok(overflow.report().foreground.p95Above250Ms);
 eq(readHeapUsedBytes({}),null);eq(readHeapUsedBytes({memory:{usedJSHeapSize:4000}}),4000);
 eq(readHeapUsedBytes({memory:{usedJSHeapSize:0}}),null);eq(readHeapUsedBytes({get memory(){throw Error()}}),null);
 eq(new DeviceProfile().report().heap.source,'unavailable');
 eq(new DeviceProfile().report().foreground.fps,null);
 for(let i=0;i<5000;i++){profile.frame(17,'idle');profile.sample(sample(i+1,i%2?1000+i:null))}
 const d=profile.report();
 eq(d.samplesCaptured,5000);eq(d.samplesRetained,PROFILE_TIMELINE_LIMIT);
 eq(d.timeline[0].load.pieces,4701);eq(d.timeline.at(-1).load.pieces,5000);
 eq(d.sampledLoadPeaks.pieces,5000);eq(d.heap.samples,2500);eq(d.heap.firstBytes,1001);eq(d.heap.lastBytes,5999);
 const pristine=JSON.stringify(profile.report());d.timeline[0].load.pieces=0;d.timeline[0].recentFrames.fps=1;d.sampledLoadPeaks.pieces=0;eq(JSON.stringify(profile.report()),pristine,'export cannot mutate internal state');
 // Two million synthetic frames: fixed histograms and no growing per-frame event log.
 const stress=new DeviceProfile();
 for(let i=0;i<2_000_000;i++)stress.frame(i%40===0?48:16.66,i%4?'cascade':'action');
 const sr=stress.report();eq(sr.foreground.frames,2_000_000);eq(sr.foreground.framesOver33_33Ms,50_000);
 eq(sr.timeline.length,0);ok(JSON.stringify(sr).length<7000,'bounded export without timeline');
}
function realSource(){
 const phase=extract('screens/GameScreen.ts','GameScreen','profilePhase',{});
 let processing=false,playing=true,busy=false;
 const s={portraitPaused:false,finished:false,awaitingContinue:false,toolBusy:false,match3:{isPlaying:()=>playing,process:{isProcessing:()=>processing},actions:{canUseTool:()=>!busy}}};
 eq(phase.call(s),'idle');busy=true;eq(phase.call(s),'action');processing=true;eq(phase.call(s),'cascade');
 s.finished=true;eq(phase.call(s),'result');s.portraitPaused=true;eq(phase.call(s),'paused');s.portraitPaused=false;s.finished=false;s.awaitingContinue=true;eq(phase.call(s),'result');
 s.awaitingContinue=false;processing=false;busy=false;playing=false;eq(phase.call(s),'paused');
 const fx=extract('ui/GameEffects.ts','GameEffects','profileLoad',{}),layer=n=>({children:Array(n)});
 const result=fx.call({fragmentLayer:layer(4),softLayer:layer(3),rocketLayer:layer(2),sphereLayer:layer(5),phoenixLayer:layer(6),
  pulses:[1,2],shards:[1],beams:[1,2,3],colourMarks:new Map([['a',1]]),fragments:[1,2,3],spritePool:[1,2],goalFlights:new Set([1])});
 eq(result,{effectLayerNodes:20,vectorEffects:7,fragmentSprites:3,pooledSprites:2,goalFlights:1});
 const reads=fs.readFileSync(path.join(root,'src/main.ts'),'utf8');ok(reads.includes("getUrlParam('perf') === '1' && playtestAvailable()"),'explicit QA gate');
}
async function wiring(){
 class Element {
  constructor(tag){this.tag=tag;this.children=[];this.style={};this.events=new Map();}
  setAttribute(){} appendChild(e){e.parent=this;this.children.push(e);return e}
  append(...elements){for(const e of elements)this.appendChild(e)}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(e=>e!==this)}
  addEventListener(k,fn){this.events.set(k,fn)}
  click(){this.events.get('click')?.();if(this.tag==='a')anchors.push({href:this.href,download:this.download})}
 }
 const documentEvents=new Map(),windowEvents=new Map(),anchors=[],blobs=new Map(),revoked=[];
 const doc={body:new Element('body'),createElement:tag=>new Element(tag),addEventListener:(k,f)=>documentEvents.set(k,f),removeEventListener:(k,f)=>{if(documentEvents.get(k)===f)documentEvents.delete(k)}};
 const saved={document:global.document,addEventListener:global.addEventListener,removeEventListener:global.removeEventListener,performance:global.performance,createObjectURL:URL.createObjectURL,revokeObjectURL:URL.revokeObjectURL};
 let callback,now=0,route={route:'game'},foreground=true,epoch=1,phase='idle',useMemory=false,blobId=0;
 let calls=0;
 const game={profilePhase:()=>phase,profileEpoch:()=>epoch,profileLevel:()=>20,profileLoad:()=>{calls++;return load(12)}};
 const ticker={add:f=>callback=f,remove:f=>{if(callback===f)callback=undefined}};
 const step=(delta=17)=>{now+=delta;callback?.({elapsedMS:delta})};
 try{
  global.document=doc;global.addEventListener=(k,f)=>windowEvents.set(k,f);global.removeEventListener=(k,f)=>{if(windowEvents.get(k)===f)windowEvents.delete(k)};
  Object.defineProperty(global,'performance',{configurable:true,writable:true,value:{now:()=>now,get memory(){return useMemory?{usedJSHeapSize:10485760}:undefined}}});
  URL.createObjectURL=blob=>{const id='blob:test'+(++blobId);blobs.set(id,blob);return id};
  URL.revokeObjectURL=id=>{revoked.push(id);blobs.delete(id)};
  const stop=installPerformanceProbe(ticker,()=>route,()=>foreground,()=>route?game:undefined,()=>({width:1125,height:2436}));
  const panel=doc.body.children[0],controls=panel.children[1],toggle=controls.children[0],download=controls.children[1];
  step(8000);step(17);phase='action';step(17);step(33);step(60);phase='cascade';step(17);
  // Genuine 1000 ms foreground frame must be included; background gap must not.
  step(1000);foreground=false;documentEvents.get('visibilitychange')();step(20000);
  foreground=true;step(50000);useMemory=true;phase='idle';step(17);
  epoch++;step(10000);step(17);
  toggle.click();step(8000);toggle.click();step(10000);step(17);
  phase='paused';step(7000);phase='idle';step(9000);step(17);
  download.click();eq(anchors[0].download,'makar-device-profile.json');
  const report=JSON.parse(await blobs.get(anchors[0].href).text());
  eq(report.foreground.frames,10);eq(report.foreground.maxFrameMs,1000);eq(report.segments.gameplayVisits,2);
  eq(report.heap.source,'performance.memory.usedJSHeapSize');eq(report.heap.lastBytes,10485760);
  ok(report.timeline.some(x=>x.recentFrames?.max===1000));ok(report.timeline.some(x=>x.heapUsedBytes===null));ok(report.timeline.some(x=>x.heapUsedBytes===10485760));
  ok(report.operations.interrupted>=1);eq(report.timeline.at(-1).canvasWidth,1125);ok(calls<=8,'sample no faster than configured refresh plus segment resets');
  download.click();eq(revoked.length,1);
  const warn=console.warn;console.warn=()=>{};
  try{
   game.profileLoad=()=>{throw Error('injected telemetry failure')};
   step(1200);ok(panel.children[0].textContent.includes('приостановлена'),'telemetry failure is contained');
   step(5000);eq(toggle.textContent,'Продолжить запись');
  }finally{console.warn=warn;}
  stop();eq(revoked.length,2);eq(doc.body.children.length,0);eq(callback,undefined);eq(documentEvents.size,0);eq(windowEvents.size,0);
 }finally{Object.assign(global,{document:saved.document,addEventListener:saved.addEventListener,removeEventListener:saved.removeEventListener});Object.defineProperty(global,'performance',{configurable:true,writable:true,value:saved.performance});URL.createObjectURL=saved.createObjectURL;URL.revokeObjectURL=saved.revokeObjectURL}
}
(async()=>{model();realSource();await wiring();console.log('Gameplay Device Profiling 1.0 PASS: '+checks+' checks, 2,000,000 synthetic frames, 5,000 samples, bounded local export and actual phase/FX source wiring. NOT device measurements.');})().catch(e=>{console.error(e);process.exitCode=1});

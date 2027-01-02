const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require(process.env.TYPESCRIPT_PATH||'typescript');
Module._extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {scarabVolleySlots}=require('../src/ui/ScarabVolleyMotion.ts');
const {createScarabFlight,scarabPlaybackTime,SEPARATE_END,FACE_AT,FACE_END,ATTACK_AT,SOLO_HOVER_SCALE}=require('../src/ui/ScarabV7Motion.ts');
const {createScarabFlight:oldFlight}=require('../../ci/scarab-v7/src/ScarabV7Motion.ts');
const {phoenixVolleySlots,phoenixDepartureDelay}=require('../src/ui/BonusMotion.ts');
const atlas=JSON.parse(fs.readFileSync(path.join(process.cwd(),process.argv.includes('--dist')?'dist':'public','adventure-crafted/bonuses/atlas8.json')));
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++;};
if(process.argv.includes('--dist')){
 const dir=path.join(process.cwd(),'dist','assets');
 check(fs.readdirSync(dir).filter(f=>f.endsWith('.js')).some(f=>{
  const s=fs.readFileSync(path.join(dir,f),'utf8');return s.includes('scarabStation')&&s.includes('scanRadius')&&s.includes('visualDelayMs');
 }),'actual production bundle includes live lane departure ordering');
}
const tile=50,cell=(r,c,rows,cols)=>({x:(c+.5-cols/2)*tile,y:(r+.5-rows/2)*tile});
function flight(start,target,rows,cols,station,reduced=false) {
 return createScarabFlight(start,target,tile,-rows*tile/2+tile*.42,rows*tile/2-tile*.42,-cols*tile/2+tile*.42,cols*tile/2-tile*.42,1,reduced,station);
}
function poseBounds(p,colour){
 const [x1,y1,x2,y2]=atlas.flight[colour].bounds[p.index],s=tile*2.1*p.scale/144;
 const points=[[x1,y1],[x1,y2],[x2,y1],[x2,y2]].map(([x,y])=>{
  const dx=(p.flipX?72-x:x-72)*s,dy=(y-56)*s;
  return [p.x+dx*Math.cos(p.heading)-dy*Math.sin(p.heading),p.y+dx*Math.sin(p.heading)+dy*Math.cos(p.heading)];
 });
 return [Math.min(...points.map(x=>x[0])),Math.min(...points.map(x=>x[1])),Math.max(...points.map(x=>x[0])),Math.max(...points.map(x=>x[1]))];
}
const overlap=(a,b)=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]));
let groups=0;
for(const rows of [3,5,9,11])for(const cols of [3,5,7,9]){
 const width=cols*tile,height=rows*tile,all=Array.from({length:rows*cols},(_,i)=>cell(Math.floor(i/cols),i%cols,rows,cols));
 for(const start of [all[0],all[cols-1],all[Math.floor(all.length/2)],all.at(-1)]){
  const options=all.filter(t=>Math.hypot(start.x-t.x,start.y-t.y)>1);
  for(const count of [2,3,4,5,Math.min(8,options.length)]){
   for(const reverse of [false,true]){
    const targetList=(reverse?options.slice().reverse():options).slice(0,count);
    const slots=scarabVolleySlots(start,targetList,tile,width,height);
    check(new Set(slots.map(s=>JSON.stringify(s))).size===count,'unique fitted lanes including edges');
    const paths=slots.map((s,i)=>flight(start,targetList[i],rows,cols,s));
    for(let i=0;i<count;i++){
     const p=paths[i],legacy=flight(start,targetList[i],rows,cols);
     check(p.contactTime===legacy.contactTime&&p.strikeAt===legacy.strikeAt,'preserve exact pre-existing impact clock');
     assert.deepEqual([p.sample(0).x,p.sample(0).y],[start.x,start.y]);
     const sp=p.sample(SEPARATE_END), face=p.sample(FACE_AT);
     check(sp.index===22&&face.index===36&&Math.abs(face.heading)<1e-9,'lateral branch before native front frame');
     check(Math.abs(sp.x-face.x)<1e-8&&sp.scale<=1.000001&&face.scale<=1.300001,'fully separated before camera approach, capped size');
     const visualDelay=slots[i].visualDelayMs,oldDelay=phoenixDepartureDelay(i,count);
     const stagger=oldDelay-visualDelay,base=p.contactTime*1000;
     check(visualDelay>=0&&visualDelay<=380,'bounded visual launch interval');
     check(Math.abs(visualDelay+base+stagger-(base+oldDelay))<1e-8,'unchanged global target deadline after lane reorder');
     for (const ms of [166,SEPARATE_END*1000,FACE_AT*1000,FACE_END*1000])
      check(Math.abs(scarabPlaybackTime(ms,base,p.contactTime,p.attackAt,stagger)-scarabPlaybackTime(ms,base,p.contactTime,p.attackAt,0))<1e-8,'V2 split and front turn timing unchanged');
     check(Math.abs(scarabPlaybackTime(base+stagger,base,p.contactTime,p.attackAt,stagger)-p.contactTime)<1e-8,'old global contact deadline');
     if(stagger>0)check(Math.abs(scarabPlaybackTime(p.attackAt*1000+stagger/2,base,p.contactTime,p.attackAt,stagger)-p.attackAt)<1e-8,'positive correction retained at target lock');
     if(stagger<0)check(Math.abs(scarabPlaybackTime(p.attackAt*1000+stagger,base,p.contactTime,p.attackAt,stagger)-p.attackAt)<1e-8,'negative correction compresses later scan only');
     const end=p.sample(p.contactTime);assert.deepEqual([end.x,end.y,end.contact],[targetList[i].x,targetList[i].y,true]);
     const reduced=flight(start,targetList[i],rows,cols,slots[i],true);check(reduced.contactTime===.3,'reduced timing preserved');
     assert.deepEqual([reduced.sample(.3).x,reduced.sample(.3).y],[targetList[i].x,targetList[i].y]);
     let prev=p.sample(0);
     for(let f=1;f<=Math.ceil(p.contactTime*120);f++){
      const q=p.sample(f/120);
      check(Number.isFinite(q.x+q.y+q.scale+q.heading)&&q.index>=0&&q.index<=124&&q.scale>0,'finite native frame and scale');
      check(Math.hypot(q.x-prev.x,q.y-prev.y)<tile*1.5,'continuous trajectory');
      check(q.x>=-width/2&&q.x<=width/2&&q.y>=-height/2&&q.y<=height/2,'centres remain inside field');
      prev=q;
     }
    }
    // Check actual V8 silhouette rectangle, not just separate center points.
    // Check the actual staggered wall-clock window after every beetle
    // has turned front and before the earliest attack.
    const delays=slots.map(s=>s.visualDelayMs);
    const offsets=delays.map((ms,i)=>phoenixDepartureDelay(i,count)-ms);
    const from=Math.max(...delays)+FACE_AT*1000;
    const until=Math.min(...paths.map((p,i)=>delays[i]+p.attackAt*1000+Math.min(0,offsets[i])));
    for(let t=from;t<=until;t+=1000/60){
     const poses=paths.map((p,i)=>p.sample(scarabPlaybackTime(t-delays[i],p.contactTime*1000,p.contactTime,p.attackAt,offsets[i])));
     const bounds=poses.map((p,i)=>poseBounds(p,i%2?'coral':'aqua'));
     for(let i=0;i<count;i++){
      if(count<=5)check(bounds[i][0]>=-width/2-1&&bounds[i][2]<=width/2+1&&bounds[i][1]>=-height/2-1&&bounds[i][3]<=height/2+1,'actual model visible inside field in grouped hover');
      for(let j=i+1;j<count;j++){
       check(Math.hypot(poses[i].x-poses[j].x,poses[i].y-poses[j].y)>tile*.25,'no stacked models in scan');
       if(count<=5)check(overlap(bounds[i],bounds[j])<1,'no overlapping V8 alpha bounding rectangles in grouped scan');
      }
     }
    }
    groups++;
   }
  }
 }
 // Solo trajectory and clock unchanged; only perspective scale and shadow height intentionally reduced.
 for(const a of [all[0],all[Math.floor(all.length/2)],all.at(-1)])for(const b of [all[0],all.at(-1)])for(const reduced of [true,false]){
  const old=oldFlight(a,b,tile,-height/2+tile*.42,height/2-tile*.42,-width/2+tile*.42,width/2-tile*.42,1,reduced);
  const now=flight(a,b,rows,cols,undefined,reduced);
  assert.equal(now.contactTime,old.contactTime);
  for(let i=0;i<=Math.ceil(now.contactTime*120);i++){
   const a=now.sample(i/120),b=old.sample(i/120);
   for(const k of ['x','y','groundX','heading','index','progress','contact'])assert.equal(a[k],b[k]);
   check(a.scale<=b.scale+1e-9&&a.height<=b.height+1e-9,'solo exits close-up; unchanged path');
   check(a.scale<=1.461,'solo maximum camera scale reduced from 1.83');
   if(reduced)assert.deepEqual({...a,flipX:undefined},{...b,flipX:undefined});
  }
 }
}
const center={x:0,y:0}, targetsPair=[{x:-100,y:-100},{x:100,y:-100}];
const pairSlots=scarabVolleySlots(center,targetsPair,tile,350,450);
const pair=pairSlots.map((slot,i)=>flight(center,targetsPair[i],9,7,slot));
assert.deepEqual(pairSlots.map(s=>s.visualDelayMs),[0,110]);
assert.deepEqual(scarabVolleySlots(center,targetsPair.slice().reverse(),tile,350,450).map(s=>s.visualDelayMs),[110,0]);
check(pair[0].sample(.10).x<0&&pairSlots[1].visualDelayMs>100,'first left has flown before second right starts');
for(let f=1;f<=14;f++){
 const a=pair[0].sample(f/60),b=pair[1].sample(f/60);
 check(a.x<0&&b.x>0&&a.flipX&&!b.flipX,'each unchanged V2 path goes in opposite directions independently');
 check(a.heading<0&&b.heading>0,'real direction of travel before turning to camera');
 check(a.scale<=1.001&&b.scale<=1.001,'no close-up during separation');
}
check(Math.abs(pair[0].sample(FACE_AT).heading)+Math.abs(pair[1].sample(FACE_AT).heading)<1e-8,'turn toward viewer only after separation');
const s=ts.createSourceFile('board.ts',fs.readFileSync('src/match3/Match3Board.ts','utf8'),ts.ScriptTarget.Latest,true);
const klass=s.statements.find(x=>ts.isClassDeclaration(x)&&x.name?.text==='Match3Board');
function method(name,bindings){
 const m=klass.members.find(x=>ts.isMethodDeclaration(x)&&x.name.getText(s)===name);
 const code=ts.transpileModule((m.modifiers?.some(x=>x.kind===ts.SyntaxKind.AsyncKeyword)?'async ':'')+'function run('+m.parameters.map(p=>p.getText(s)).join(',')+') '+m.body.getText(s),{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
 return new Function(...Object.keys(bindings),code+';return run;')(...Object.values(bindings));
}
const point=()=>({x:0,y:0,set(x,y=x){this.x=x;this.y=y}});
class Container{constructor(){this.position=point();this.scale=point();this.scale.set(1);this.children=[];this.alpha=1}addChild(...nodes){for(const c of nodes){this.children.push(c);c.parent=this}}destroy(opts){this.destroyed=true;if(opts?.children)for(const c of [...this.children])c.destroy(opts);if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this);}}
class Sprite extends Container{constructor(t){super();this.texture=t;this.anchor=point()}static from(t){return new Sprite(t)}}
const frames=Array.from({length:125},(_,i)=>({i}));
const load=Module._load;Module._load=function(r,p,m){
 if(r==='pixi.js')return {Container,Sprite,Texture:{from:k=>k}};
 if(r==='./ScarabV7Art')return {getScarabV7:()=>frames};
 if(r==='./BonusArt214')return {approvedBonusAlias:n=>n};
 if(r==='./BonusEnergyVfx')return {energyFrame:()=>({ion:true}),bonusEnergyColour:()=>0x45bdb6};
 return load.call(this,r,p,m);
};
const {playScarabV7}=require('../src/ui/ScarabV7Flight.ts');
(async()=>{
 // Exercise actual board batch and entrypoint, not only the pure planner.
 const collect=method('collectPhoenixStation',{phoenixVolleySlots,phoenixDepartureDelay,scarabVolleySlots,reducedEffects:()=>false});
 async function exercise(targets){
  const requests=[],parent=new Container(),landings=[],delayed=[];
  const fly=method('flySnitch',{getScarabV7:()=>frames,playScarabV7:h=>{requests.push(h);return Promise.resolve(true);},reducedEffects:()=>false,feedback(){}});
  let release,waits=0;
  const host={tileSize:50,animationEpoch:1,match3:parent,getWidth:()=>350,getHeight:()=>450,collectPhoenixStation:collect,getViewPositionByGridPosition:p=>cell(p.row,p.column,9,7),waitForSpecial:ms=>{
   waits++;
   if(ms===1&&waits===1)return new Promise(r=>release=r);
   return new Promise(r=>delayed.push({ms,resolve:r}));
  },getSpecialFrameDelta:()=>16,specialVisual:(_,p)=>landings.push(p)};
  const jobs=targets.map(p=>fly.call(host,'special-snitch-gold',{row:4,column:3},p,1));
  check(waits===1,'all share the same takeoff batch');
  release(true);await Promise.resolve();await Promise.resolve();await Promise.resolve();
  check(requests.length===1,'only one visual model starts immediately');
  check(requests[0].station.side<0&&requests[0].station.visualDelayMs===0,'actual initial model is leftmost lane');
  check(delayed.length===targets.length-1,'later visual models await their own departure');
  delayed.sort((a,b)=>a.ms-b.ms);
  assert.deepEqual(delayed.map(d=>d.ms),Array.from({length:targets.length-1},(_,i)=>phoenixDepartureDelay(i+1,targets.length)));
  for(const d of delayed){d.resolve(true);await Promise.resolve();await Promise.resolve();}
  await Promise.all(jobs);
  const expected=targets.map(host.getViewPositionByGridPosition);
  for(const r of requests){
   const index=expected.findIndex(t=>t.x===r.target.x&&t.y===r.target.y);
   check(index>=0&&r.stagger+r.station.visualDelayMs===phoenixDepartureDelay(index,targets.length),'actual host preserves selected target and old hit schedule');
  }
  check(requests.length===targets.length&&new Set(requests.map(r=>JSON.stringify(r.station))).size===targets.length,'all actual V8 entrypoints receive unique stations');
  if(targets.length===2)check(requests[1].station.side>0&&requests[1].station.visualDelayMs===110,'right one actually launches 110 ms later');
  return requests;
 }
 // Reverse input target order deliberately: left-first order must come
 // from the assigned lane, not from this list.
 await exercise([{row:2,column:6},{row:2,column:0}]);
 const requests=await exercise([{row:2,column:0},{row:2,column:6},{row:8,column:3},{row:0,column:0},{row:6,column:6}]);
 // Real renderer host, simulated frames: each flyer owns its root and exact
 // landing, simultaneous frames show genuine independent position and trail.
 const active=()=>true, root=new Container(), waitsByFlight=[],arrivals=[];let observedFormation=false;
 const runs=requests.map((r,i)=>{
  let elapsed=0;
  return playScarabV7({...r,parent:root,active,wait:async()=>{elapsed+=16;waitsByFlight[i]=elapsed;
   if(!observedFormation&&elapsed>850&&elapsed<910&&root.children.length===5){
    const models=root.children.map(r=>r.children.find(c=>Number.isInteger(c.texture?.i)));
    if(models.every(Boolean)){
      const positions=models.map(m=>JSON.stringify(m.position));
      check(new Set(positions).size===5,'actual simultaneous model sprites occupy five independent positions');
      observedFormation=true;
    }
   }
   return true},delta:()=>16,launch(){},land(){arrivals.push(i);}});
 });
 await Promise.all(runs);
 assert.equal(root.children.length,0);assert.equal(new Set(arrivals).size,5);check(observedFormation,'real renderer formation observed');
 const cancelRoot=new Container();let t=0,land=0;
 assert.equal(await playScarabV7({...requests[0],parent:cancelRoot,active,wait:async()=>++t<10,delta:()=>16,land:()=>land++,launch(){}}),false);
 assert.equal(cancelRoot.children.length,0);assert.equal(land,0);
 console.log('[Scarab Departure V3 PASS] '+checks+' checks; '+groups+' group layouts, actual V8 alpha bounds, original landing clocks, real board handoff, flight cancellation and cleanup.');
})().catch(e=>{console.error(e);process.exitCode=1;});

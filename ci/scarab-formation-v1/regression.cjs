const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require(process.env.TYPESCRIPT_PATH||'typescript');
Module._extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {scarabVolleySlots}=require('../src/ui/ScarabVolleyMotion.ts');
const {createScarabFlight,DEPLOY,ATTACK_AT}=require('../src/ui/ScarabV7Motion.ts');
const {createScarabFlight:oldFlight}=require('../../ci/scarab-v7/src/ScarabV7Motion.ts');
const {phoenixVolleySlots,phoenixDepartureDelay}=require('../src/ui/BonusMotion.ts');
const atlas=JSON.parse(fs.readFileSync(path.join(process.cwd(),process.argv.includes('--dist')?'dist':'public','adventure-crafted/bonuses/atlas8.json')));
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++;};
if(process.argv.includes('--dist')){
 const dir=path.join(process.cwd(),'dist','assets');
 check(fs.readdirSync(dir).filter(f=>f.endsWith('.js')).some(f=>{
  const s=fs.readFileSync(path.join(dir,f),'utf8');return s.includes('scarabStation')&&s.includes('scanRadius');
 }),'actual production bundle includes live formation handoff and scan radius');
}
const tile=50,cell=(r,c,rows,cols)=>({x:(c+.5-cols/2)*tile,y:(r+.5-rows/2)*tile});
function flight(start,target,rows,cols,station,reduced=false) {
 return createScarabFlight(start,target,tile,-rows*tile/2+tile*.42,rows*tile/2-tile*.42,-cols*tile/2+tile*.42,cols*tile/2-tile*.42,1,reduced,station);
}
function poseBounds(p,colour){
 const [x1,y1,x2,y2]=atlas.flight[colour].bounds[p.index],s=tile*2.1*p.scale/144;
 const points=[[x1,y1],[x1,y2],[x2,y1],[x2,y2]].map(([x,y])=>{
  const dx=(x-72)*s,dy=(y-56)*s;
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
    // Actual departures are staggered; use shared global time after all have deployed.
    const delays=paths.map((_,i)=>phoenixDepartureDelay(i,count)/1000);
    for(let t=DEPLOY+delays.at(-1);t<=ATTACK_AT;t+=1/60){
     const poses=paths.map((p,i)=>p.sample(t-delays[i]));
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
 // Solo motions must be bit-for-bit identical for both motion settings.
 for(const a of [all[0],all[Math.floor(all.length/2)],all.at(-1)])for(const b of [all[0],all.at(-1)])for(const reduced of [true,false]){
  const old=oldFlight(a,b,tile,-height/2+tile*.42,height/2-tile*.42,-width/2+tile*.42,width/2-tile*.42,1,reduced);
  const now=flight(a,b,rows,cols,undefined,reduced);
  assert.equal(now.contactTime,old.contactTime);
  for(let i=0;i<=Math.ceil(now.contactTime*120);i++)assert.deepEqual(now.sample(i/120),old.sample(i/120));
 }
}
const s=ts.createSourceFile('board.ts',fs.readFileSync('src/match3/Match3Board.ts','utf8'),ts.ScriptTarget.Latest,true);
const klass=s.statements.find(x=>ts.isClassDeclaration(x)&&x.name?.text==='Match3Board');
function method(name,bindings){
 const m=klass.members.find(x=>ts.isMethodDeclaration(x)&&x.name.getText(s)===name);
 const code=ts.transpileModule((m.modifiers?.some(x=>x.kind===ts.SyntaxKind.AsyncKeyword)?'async ':'')+'function run('+m.parameters.map(p=>p.getText(s)).join(',')+') '+m.body.getText(s),{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
 return new Function(...Object.keys(bindings),code+';return run;')(...Object.values(bindings));
}
const point=()=>({x:0,y:0,set(x,y=x){this.x=x;this.y=y}});
class Container{constructor(){this.position=point();this.children=[];this.alpha=1}addChild(...nodes){for(const c of nodes){this.children.push(c);c.parent=this}}destroy(opts){this.destroyed=true;if(opts?.children)for(const c of [...this.children])c.destroy(opts);if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this);}}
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
 const requests=[],parent=new Container(),landings=[];
 const fly=method('flySnitch',{getScarabV7:()=>frames,playScarabV7:h=>{requests.push(h);return Promise.resolve(true);},reducedEffects:()=>false,feedback(){}});
 let release,waits=0;
 const host={tileSize:50,animationEpoch:1,match3:parent,getWidth:()=>350,getHeight:()=>450,collectPhoenixStation:collect,getViewPositionByGridPosition:p=>cell(p.row,p.column,9,7),waitForSpecial:(ms)=>{waits++;return ms===1&&waits===1?new Promise(r=>release=r):Promise.resolve(true);},getSpecialFrameDelta:()=>16,specialVisual:(_,p)=>landings.push(p)};
 const targets=[{row:2,column:0},{row:2,column:6},{row:8,column:3},{row:0,column:0},{row:6,column:6}];
 const jobs=targets.map(p=>fly.call(host,'special-snitch-gold',{row:4,column:3},p,1));
 check(waits===1,'all five share the same takeoff batch');
 release(true);await Promise.all(jobs);
 check(requests.length===5&&new Set(requests.map(r=>JSON.stringify(r.station))).size===5,'actual primary V8 entry receives distinct assigned stations');
 assert.deepEqual(requests.map(r=>r.target),targets.map(host.getViewPositionByGridPosition));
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
 console.log('[Scarab Formation V1 PASS] '+checks+' checks; '+groups+' group layouts, actual V8 alpha bounds, original landing clocks, real board handoff, flight cancellation and cleanup.');
})().catch(e=>{console.error(e);process.exitCode=1;});

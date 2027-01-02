// Export the actual V3 timing, including both target order and spatial launch order.
const fs=require('node:fs'),ts=require(process.cwd()+'/node_modules/typescript'),root=process.cwd();
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {scarabVolleySlots}=require(root+'/src/ui/ScarabVolleyMotion.ts');
const {createScarabFlight,scarabPlaybackTime,SEPARATE_END,FACE_END,ATTACK_AT}=require(root+'/src/ui/ScarabV7Motion.ts');
const {phoenixDepartureDelay}=require(root+'/src/ui/BonusMotion.ts');
const {scarabTrailSample}=require(root+'/src/ui/SpecialEffectsV1Motion.ts');
const tile=82,cols=7,rows=9,width=cols*tile,height=rows*tile,start={x:0,y:tile};
const data={tile,cols,rows,scenes:[]};
for(const [title,count,slow] of [
 ['V3 · левый, затем правый',2,false],
 ['V3 · замедленный разлёт',2,true],
 ['V3 · групповой вылет',5,false],
]){
 // Intentionally right target first: launch order must be left first.
 const targets=[{x:2*tile,y:-tile},{x:-2*tile,y:-2*tile},{x:0,y:-3*tile},{x:-3*tile,y:3*tile},{x:3*tile,y:3*tile}].slice(0,count);
 const slots=scarabVolleySlots(start,targets,tile,width,height);
 const paths=targets.map((t,i)=>createScarabFlight(start,t,tile,-height/2+tile*.42,height/2-tile*.42,-width/2+tile*.42,width/2-tile*.42,1,false,slots[i]));
 const delays=slots.map(s=>s.visualDelayMs/1000),offsets=delays.map((v,i)=>phoenixDepartureDelay(i,count)-v*1000);
 const duration=Math.max(...paths.map((p,i)=>p.contactTime+delays[i]+offsets[i]/1000))+.38;
 const frames=Array.from({length:Math.ceil(duration*30)+(slow?30:0)},(_,i)=>{
  const realTime=i/30, time=slow?(realTime<1.5?realTime/3:realTime-1):realTime;
  const phase=time<delays.slice().sort((a,b)=>a-b)[1]?'Первым вылетает левый':time<=SEPARATE_END+Math.max(...delays)?'Следом вылетают остальные':time<=FACE_END+Math.max(...delays)?'Разворот к игроку':time<ATTACK_AT?'Поиск цели':'Атака';
  return {phase:slow&&realTime<1.5?phase+' · ⅓ скорости':phase,poses:paths.map((p,j)=>{
   const age=time-delays[j],deadline=p.contactTime+offsets[j]/1000;
   const active=age>=0&&age<deadline,landed=age>=deadline;
   const t=scarabPlaybackTime(Math.max(0,age)*1000,p.contactTime*1000,p.contactTime,p.attackAt,offsets[j]);
   return {...p.sample(t),active,landed,trail:active?Array.from({length:4},(_,q)=>{const sample=scarabTrailSample(t,p.attackAt,p.contactTime,q);return {...sample,...p.sample(sample.time)};}):[]};
  })};
 });
 data.scenes.push({title,count,useNew:true,start,targets,frames});
}
console.log(JSON.stringify(data));

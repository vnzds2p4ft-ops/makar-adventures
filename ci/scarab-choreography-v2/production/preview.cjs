// Render exact phase samples from the previous formation and V2, using game atlases.
const fs=require('node:fs'),ts=require(process.cwd()+'/node_modules/typescript'),root=process.cwd();
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {scarabVolleySlots}=require(root+'/src/ui/ScarabVolleyMotion.ts');
const {createScarabFlight,scarabPlaybackTime,SEPARATE_END,FACE_AT,FACE_END,ATTACK_AT}=require(root+'/src/ui/ScarabV7Motion.ts');
const {createScarabFlight:oldFlight}=require(root+'/../ci/scarab-formation-v1/src/ScarabV7Motion.ts');
const {scarabVolleySlots:oldSlots}=require(root+'/../ci/scarab-formation-v1/src/ScarabVolleyMotion.ts');
const {phoenixDepartureDelay}=require(root+'/src/ui/BonusMotion.ts');
const {scarabTrailSample}=require(root+'/src/ui/SpecialEffectsV1Motion.ts');
const tile=82,cols=7,rows=9,width=cols*tile,height=rows*tile,start={x:0,y:tile};
const data={tile,cols,rows,scenes:[]};
for(const [title,count,useNew,slow] of [
 ['V1 · прежний полёт',2,false,false],
 ['V2 · левый и правый разлёт',2,true,false],
 ['V2 · замедленный разлёт',2,true,true],
 ['V2 · двойной аквамариновый',5,true,false],
]){
 const targets=[{x:-2*tile,y:-2*tile},{x:2*tile,y:-tile},{x:0,y:-3*tile},{x:-3*tile,y:3*tile},{x:3*tile,y:3*tile}].slice(0,count);
 const slots=(useNew?scarabVolleySlots:oldSlots)(start,targets,tile,width,height);
 const paths=targets.map((t,i)=>(useNew?createScarabFlight:oldFlight)(start,t,tile,-height/2+tile*.42,height/2-tile*.42,-width/2+tile*.42,width/2-tile*.42,1,false,slots[i]));
 const delays=targets.map((_,i)=>phoenixDepartureDelay(i,count)/1000);
 const duration=Math.max(...paths.map((p,i)=>p.contactTime+delays[i]))+.38;
 const sourceFrames=Math.ceil(duration*30);
 const frames=Array.from({length:slow?sourceFrames+24:sourceFrames},(_,i)=>{
  const realTime=i/30;
  const time=slow?(realTime<1.6?realTime/2:realTime-.8):realTime;
  const phase=!useNew?'Старая последовательность':time<=SEPARATE_END?'1. Разлёт в стороны':time<=FACE_END?'2. Разворот к игроку':time<ATTACK_AT?'3. Поиск своих целей':'4. Атака по целям';
  return {phase:slow&&realTime<1.6?phase+' · ½ скорости':phase,poses:paths.map((p,j)=>{
   const age=useNew?time:time-delays[j];
   const deadline=p.contactTime+(useNew?delays[j]:0);
   const active=age>=0&&age<deadline,landed=age>=deadline;
   const t=useNew?scarabPlaybackTime(Math.max(0,age)*1000,p.contactTime*1000,p.contactTime,p.attackAt,delays[j]*1000):Math.max(0,age);
   const pose=p.sample(t);
   return {...pose,active,landed,trail:active?Array.from({length:4},(_,q)=>{const sample=scarabTrailSample(t,p.attackAt,p.contactTime,q);return {...sample,...p.sample(sample.time)};}):[]};
  })};
 });
 data.scenes.push({title,count,useNew,start,targets,frames});
}
console.log(JSON.stringify(data));

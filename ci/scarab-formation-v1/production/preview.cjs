// Use the actual motion functions and original V8 atlas frames, not live game footage.
const fs=require('node:fs'),ts=require(process.cwd()+'/node_modules/typescript'),root=process.cwd();
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {scarabVolleySlots}=require(root+'/src/ui/ScarabVolleyMotion.ts');
const {createScarabFlight}=require(root+'/src/ui/ScarabV7Motion.ts');
const {createScarabFlight:old}=require(root+'/../ci/scarab-v7/src/ScarabV7Motion.ts');
const {phoenixDepartureDelay}=require(root+'/src/ui/BonusMotion.ts');
const {scarabTrailSample}=require(root+'/src/ui/SpecialEffectsV1Motion.ts');
const tile=82,cols=7,rows=9,width=cols*tile,height=rows*tile,start={x:0,y:tile};
const data={tile,cols,rows,scenes:[]};
for(const [title,count,useNew] of [['До · одинаковая траектория',2,false],['После · раздельные траектории',2,true],['Двойной аквамариновый · 5 целей',5,true]]){
 const targets=[{x:-2*tile,y:-2*tile},{x:2*tile,y:-tile},{x:0,y:-3*tile},{x:-3*tile,y:3*tile},{x:3*tile,y:3*tile}].slice(0,count);
 const slots=useNew?scarabVolleySlots(start,targets,tile,width,height):[];
 const paths=targets.map((t,i)=>(useNew?createScarabFlight:old)(start,t,tile,-height/2+tile*.42,height/2-tile*.42,-width/2+tile*.42,width/2-tile*.42,1,false,slots[i]));
 const delays=targets.map((_,i)=>phoenixDepartureDelay(i,count)/1000);
 const duration=Math.max(...paths.map((p,i)=>p.contactTime+delays[i]))+.48;
 const frames=Array.from({length:Math.ceil(duration*30)},(_,i)=>{
  const time=i/30;
  return paths.map((p,j)=>{
   const age=time-delays[j],active=age>=0&&age<p.contactTime,landed=age>=p.contactTime;
   const pose=p.sample(Math.max(0,age));return {...pose,active,landed,trail:useNew&&active?Array.from({length:4},(_,q)=>{const sample=scarabTrailSample(age,p.attackAt,p.contactTime,q);return {...sample,...p.sample(sample.time)};}):[]};
  });
 });
 data.scenes.push({title,count,useNew,start,targets,frames});
}
console.log(JSON.stringify(data));

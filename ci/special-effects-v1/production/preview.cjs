// Sample the real pose functions; separate asset-compositing preview, not live game footage.
const fs=require('node:fs'),ts=require(process.cwd()+'/node_modules/typescript'),p=process.cwd();
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {standaloneBlastPlan,standaloneBlastPose}=require(p+'/src/match3/BombWaveMotion.ts');
const {sphereComboWavePose}=require(p+'/src/match3/SphereComboMotion.ts');
const {createScarabFlight}=require(p+'/src/ui/ScarabV7Motion.ts');
const {specialBurstPose,specialFrameIndex,scarabTrailSample}=require(p+'/src/ui/SpecialEffectsV1Motion.ts');
const cell=72,pad=108,top=146, center={x:360,y:398};
const path=createScarabFlight({x:216,y:470},{x:504,y:398},cell,top+cell*.42,top+7*cell-cell*.42,pad+cell*.42,pad+7*cell-cell*.42,1,false);
const data={};
for(const name of ['bomb','tnt']){
 const plan=standaloneBlastPlan(cell,cell*(name==='bomb'?Math.SQRT2:2*Math.SQRT2),name);
 data[name]=Array.from({length:Math.ceil(plan.duration/1000*60)+1},(_,i)=>{
 const ms=i*1000/60;
 return {...standaloneBlastPose(ms,cell,plan.diameter,plan.duration,name==='tnt',false),frame:specialFrameIndex('fire',Math.min(1,ms/plan.duration*1.28))};
 });
}
data.sphere=Array.from({length:35},(_,i)=>({...sphereComboWavePose(i*1000/60,cell,cell*3*Math.SQRT2,3*Math.SQRT2*43,false),frame:specialFrameIndex('ion',Math.min(1,i*1000/60/170))}));
data.scarab=Array.from({length:Math.ceil(path.contactTime*60)+1},(_,i)=>{
 const time=Math.min(path.contactTime,i/60);
 return {...path.sample(time),trail:Array.from({length:4},(_,j)=>{const b=scarabTrailSample(time,path.attackAt,path.contactTime,j);return {...b,...path.sample(b.time)};})};
});
data.formation=Array.from({length:12},(_,i)=>({...specialBurstPose('formation',Math.min(1,i*1000/60/185),.85,false),frame:specialFrameIndex('ion',1-Math.min(1,i*1000/60/185))}));
data.merge=Array.from({length:12},(_,i)=>({...specialBurstPose('merge',Math.min(1,i*1000/60/190),.82,false),frame:specialFrameIndex('ion',Math.min(1,i*1000/60/190))}));
data.land=Array.from({length:16},(_,i)=>({...specialBurstPose('land',Math.min(1,i*1000/60/245),.64,false),frame:specialFrameIndex('ion',Math.min(1,i*1000/60/245))}));
console.log(JSON.stringify(data));

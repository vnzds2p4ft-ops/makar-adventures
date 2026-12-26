const assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module');
let ts;try{ts=require(process.env.TYPESCRIPT_PATH||'typescript');}catch(e){if(process.env.TYPESCRIPT_PATH||e.code!=='MODULE_NOT_FOUND')throw e;}
if(ts)Module._extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {ICE_FRAGMENT_LIMIT,iceFracturePlan,iceFragmentPose}=require('../src/ui/IceFractureMotion.ts');
let checks=0;const ok=x=>{assert.ok(x);checks++;};const eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
eq(ICE_FRAGMENT_LIMIT,48);
for(const destroyed of [false,true]){
 const plan=iceFracturePlan(destroyed,4,4);
 eq(plan.length,destroyed?10:5);eq(plan,iceFracturePlan(destroyed,4,4));ok(JSON.stringify(plan)!==JSON.stringify(iceFracturePlan(destroyed,5,4)));
 for(const p of plan){
  ok(p.frame>=0&&p.frame<=3);ok(p.size>0&&p.size<.30&&p.life+p.delay<450);
  for(let t=0;t<=450;t+=15){const pose=iceFragmentPose(p,t);ok([pose.x,pose.y,pose.size,pose.rotation,pose.alpha].every(Number.isFinite));ok(pose.alpha>=0&&pose.alpha<=1&&Math.abs(pose.x)<1.3&&Math.abs(pose.y)<1.3);}
  eq(iceFragmentPose(p,450).done,true);eq(iceFragmentPose(p,450).alpha,0);
 }
}
for(const name of ['iceV2-1.webp','iceV2-2.webp','ice-shards.webp']){
 const b=fs.readFileSync('public/adventure-crafted/obstacles2509/'+name);
 eq(b.subarray(0,4).toString(),'RIFF');eq(b.subarray(8,12).toString(),'WEBP');eq(b.subarray(12,16).toString(),'VP8X');ok(b[20]&0x10);
 eq(b.readUIntLE(24,3)+1,192);eq(b.readUIntLE(27,3)+1,192);ok(b.length>1000&&b.length<24000);
 if(process.argv.includes('--dist'))eq(fs.readFileSync('dist/adventure-crafted/obstacles2509/'+name).equals(b),true);
}
console.log('Ice Production 2.0: '+checks+' deterministic fragment timing, geometry bounds and packed alpha assets.');

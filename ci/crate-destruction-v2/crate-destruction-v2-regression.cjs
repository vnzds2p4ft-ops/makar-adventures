const assert=require('node:assert/strict');
const fs=require('node:fs');
const Module=require('node:module');
let ts;
try {ts=require(process.env.TYPESCRIPT_PATH||'typescript');} catch(e) {if(process.env.TYPESCRIPT_PATH||e.code!=='MODULE_NOT_FOUND')throw e;}
if(ts)Module._extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {CRATE_IMPACT_MS,CRATE_DEBRIS_LIMIT,crateImpactPose,crateBurstPlan,crateDebrisPose}=require('../src/ui/CrateDestructionMotion.ts');
let n=0;
const eq=(a,b)=>{assert.deepEqual(a,b);n++;};const ok=x=>{assert.ok(x);n++;};
eq(crateBurstPlan(0,0,0,0),[]);eq(crateBurstPlan(2,2,0,0),[]);eq(crateBurstPlan(4,3,0,0),[]);eq(crateBurstPlan(2,3,0,0),[]);
const counts=[],wood=[];
for(let hp=3;hp>=1;hp--){
  const specs=crateBurstPlan(hp,hp-1,5,5);
  counts.push(specs.length);wood.push(specs.filter(p=>p.frame>=0).length);
  eq(specs,crateBurstPlan(hp,hp-1,5,5));ok(JSON.stringify(specs)!==JSON.stringify(crateBurstPlan(hp,hp-1,5,6)));
  for(const p of specs){
    ok(p.frame>=-1&&p.frame<=5&&p.size>0&&p.life+p.delay<=560);
    for(let ms=0;ms<=600;ms+=20){
      const pose=crateDebrisPose(p,ms);ok([pose.x,pose.y,pose.rotation,pose.size,pose.alpha].every(Number.isFinite));
      ok(pose.alpha>=0&&pose.alpha<=1&&Math.abs(pose.x)<1.5&&Math.abs(pose.y)<1.5);
    }
    eq(crateDebrisPose(p,p.life+p.delay).alpha,0);eq(crateDebrisPose(p,p.life+p.delay).done,true);
    eq(crateDebrisPose(p,0).done,false);
  }
}
eq(counts,[7,8,14]);eq(wood,[5,6,10]);eq(CRATE_DEBRIS_LIMIT,56);
const start=crateImpactPose(0),end=crateImpactPose(CRATE_IMPACT_MS);
eq(start.x,1);eq(start.y,1);eq(end.x,1);eq(end.y,1);ok(Math.abs(end.rotation)<1e-10);
ok(crateImpactPose(30).x>1&&crateImpactPose(30).y<1);
const atlas=fs.readFileSync('public/adventure-crafted/obstacles2509/crate-fragments.webp');
eq(atlas.subarray(0,4).toString(),'RIFF');eq(atlas.subarray(8,12).toString(),'WEBP');eq(atlas.subarray(12,16).toString(),'VP8X');
ok(atlas[20]&0x10);eq(atlas.readUIntLE(24,3)+1,384);eq(atlas.readUIntLE(27,3)+1,256);ok(atlas.length>1000&&atlas.length<40000);
console.log('Crate Destruction 2.0: '+n+' deterministic motion, stage topology, bounds, timing and atlas assertions.');

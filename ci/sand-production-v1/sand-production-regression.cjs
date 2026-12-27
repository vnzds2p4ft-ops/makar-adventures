const assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module'),ts=require(process.env.TYPESCRIPT_PATH||'typescript');
Module._extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {SandSettle,sandGrains,sandDustPose,SAND_DUST_LIMIT,SAND_SETTLE_MS}=require('../src/ui/SandProductionMotion.ts');
const {ObstacleField2508}=require('../src/match3/ObstacleField2508.ts');
for(const fps of [20,30,60,120]){
 const d=new SandSettle(2);assert.equal(d.fullAlpha,1);assert.equal(d.active,false);d.impact(true);let last=1;
 while(d.active){d.tick(1000/fps,true);assert.ok(d.fullAlpha<=last&&d.fullAlpha>=0);last=d.fullAlpha;}
 assert.equal(d.stage,1);assert.equal(d.fullAlpha,0);assert.equal(d.age,SAND_SETTLE_MS);
}
const instant=new SandSettle(2);instant.impact(false);assert.equal(instant.fullAlpha,0);
const restore=new SandSettle(1);assert.equal(restore.fullAlpha,0);assert.equal(restore.active,false);
const rapid=new SandSettle(2);rapid.impact(true);rapid.tick(40,true);const prev=rapid.fullAlpha;rapid.impact(true);assert.equal(rapid.fullAlpha,prev);rapid.tick(0,false);assert.equal(rapid.fullAlpha,0);
assert.ok(sandGrains(2,1,50).length>sandGrains(1,1,50).length);assert.equal(SAND_DUST_LIMIT,96);
for(const st of [1,2])for(const grain of sandGrains(st,17,70)){
 let previous=grain.y;assert.ok(grain.x>=-35&&grain.x<=35&&grain.y>=0&&grain.y<35);
 for(let t=0;t<=1000;t+=7){
  const p=sandDustPose(grain,t);assert.ok(p.y>=previous-1e-8);assert.ok(p.alpha>=0&&p.alpha<=1&&p.r>0&&Number.isFinite(p.x+p.y));previous=p.y;
 }
 assert.equal(sandDustPose(grain,1000).done,true);assert.equal(sandDustPose(grain,1000).alpha,0);
}
const f=new ObstacleField2508(p=>p.row<8&&p.column<8),c={row:3,column:3};
f.reset([{...c,kind:'sand',value:2}]);assert.equal(f.isBlocked(c),false);
const near=[{row:2,column:1},{row:2,column:2},{row:2,column:3}];
assert.deepEqual(f.apply({id:'near',type:'match',cells:near,color:'leaf'}),[]);
const hit={id:'group',type:'match',cells:[{row:3,column:1},{row:3,column:2},c,c],color:'aqua'};
assert.equal(f.apply(hit)[0].after,1);assert.deepEqual(f.apply(hit),[]);assert.equal(f.isBlocked(c),false);
assert.equal(f.apply({id:'bonus',type:'bonus',cells:[c]}).filter(ch=>ch.kind==='sand')[0].after,0);assert.equal(f.snapshot().length,0);assert.equal(f.isBlocked(c),false);
const path='adventure-crafted/sand-production-v1/atlas.webp',b=fs.readFileSync('public/'+path);assert.equal(b.subarray(0,4).toString(),'RIFF');assert.equal(b.subarray(8,12).toString(),'WEBP');assert.ok(b.length>6000&&b.length<100000);
if(process.argv.includes('--dist'))assert.ok(fs.readFileSync('dist/'+path).equals(b));
console.log('Sand Production 1.0: two-layer fixed art, direct hits, no duplicate credit, downward gravity, reduced effects, atlas PASS');

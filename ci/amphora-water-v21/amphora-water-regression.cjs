const assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module'),ts=require(process.env.TYPESCRIPT_PATH||'typescript');
Module._extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {AmphoraDrain,amphoraLevel,clipAmphoraWater}=require('../src/ui/AmphoraWaterMotion.ts');
for(const ms of [8,16,33,50]){
 const d=new AmphoraDrain(3);assert.equal(d.level,.96);assert.equal(d.active,false);
 for(const stage of [2,1]){
  d.impact(stage,true);let old=d.level,drops=0,flow=1;
  while(d.active){const sample=d.tick(ms);assert.ok(sample.level<=old&&sample.level>=amphoraLevel(stage)-1e-9);assert.ok(sample.flow<=flow);drops+=sample.droplets;old=sample.level;flow=sample.flow;}
  assert.equal(d.level,amphoraLevel(stage));assert.equal(d.tick(ms).droplets,0);assert.ok(drops>0);
 }
}
const d=new AmphoraDrain(3);d.impact(2,true);d.tick(50);const partial=d.level;d.impact(1,true);assert.equal(d.level,partial);d.tick(1);assert.ok(d.level<partial);d.settle();assert.equal(d.level,.40);
const reduced=new AmphoraDrain(3);reduced.impact(2,false);assert.equal(reduced.level,.72);assert.equal(reduced.active,false);
const square=[{x:0,y:0},{x:1,y:0},{x:1,y:1},{x:0,y:1}];assert.equal(clipAmphoraWater(square,1).surface,0);assert.equal(clipAmphoraWater(square,0).points.length,0);
for(const level of [.25,.5,.75]){const {points,surface}=clipAmphoraWater(square,level);assert.equal(surface,1-level);assert.ok(points.every(p=>p.x>=0&&p.x<=1&&p.y>=surface&&p.y<=1));}
const path='adventure-crafted/amphora-water-v21/atlas.webp',b=fs.readFileSync('public/'+path);
assert.equal(b.subarray(0,4).toString(),'RIFF');assert.equal(b.subarray(8,12).toString(),'WEBP');assert.ok(b.length>20000&&b.length<200000);
if(process.argv.includes('--dist'))assert.ok(fs.readFileSync('dist/'+path).equals(b));
console.log('Amphora Water 2.1: monotonic liquid level, finite leaks at 20–125 FPS, fast hits, reduced effects, clipping and atlas PASS');

const assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module'),ts=require(process.env.TYPESCRIPT_PATH||'typescript');
Module._extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {CrystalGrowth,crystalTint,crystalExtent,crystalEnergyPose,crystalFlightPose,CRYSTAL_CHARGE_MS,CRYSTAL_FLIGHT_MS}=require('../src/ui/CrystalGrowthMotion.ts');
const {ObstacleField2508,fieldColors}=require('../src/match3/ObstacleField2508.ts');
assert.equal(new Set(Object.values(crystalTint)).size,4);
for(const ms of [8,16,33,50]){
 const g=new CrystalGrowth(0);
 for(const stage of [1,2,3]){
  g.impact(stage,true);let old=g.span;
  while(g.active){g.tick(ms);assert.ok(g.span>=old&&g.span<=crystalExtent(stage)+1e-9);old=g.span;}
  assert.equal(g.stage,stage);assert.ok(Math.abs(g.span-crystalExtent(stage))<1e-9);
 }
}
const g=new CrystalGrowth(0);g.impact(1,true);g.tick(80);const partial=g.span;g.impact(2,true);assert.equal(g.span,partial);g.tick(20);assert.ok(g.span>partial);g.impact(3,false);assert.equal(g.span,crystalExtent(3));
const start={x:50,y:70},end={x:30,y:-100};
for(let dt=0;dt<=700;dt+=10){
 const p=crystalFlightPose(start,end,dt,50,.70);assert.ok(Number.isFinite(p.x+p.y+p.span+p.alpha)&&p.span>0&&p.alpha>=0&&p.alpha<=1);
}
const final=crystalFlightPose(start,end,CRYSTAL_CHARGE_MS+CRYSTAL_FLIGHT_MS,50,.70);
assert.ok(final.done&&Math.abs(final.x-end.x)<1e-9&&Math.abs(final.y-end.y)<1e-9);
assert.equal(crystalFlightPose(start,undefined,700,50,.70).alpha,0);
assert.equal(crystalEnergyPose(start,end,190,50,1).done,true);
assert.equal(crystalEnergyPose(start,end,190,50,1).alpha,0);
assert.equal(fieldColors.length,4);
for(const color of fieldColors){
 const f=new ObstacleField2508(p=>p.row<8&&p.column<8),cell={row:4,column:3};
 f.reset([{...cell,kind:'magicCrystal',value:0,color}]);
 const group=[{row:4,column:0},{row:4,column:1},{row:4,column:2}];
 const wrong=fieldColors.find(c=>c!==color);
 assert.equal(f.apply({id:'wrong',type:'match',cells:group,color:wrong})[0].action,'reject');
 assert.equal(f.apply({id:'bonus',type:'bonus',cells:[cell]})[0].action,'reject');
 assert.equal(f.apply({id:'remote',type:'match',cells:group.map(p=>({...p,row:0})),color}).length,0);
 assert.equal(f.isBlocked(cell),true);
 for(let stage=1;stage<=3;stage++){
  const event={id:'charge-'+stage,type:'match',cells:group,color},[change]=f.apply(event);
  assert.equal(change.color,color);assert.equal(change.after,stage);assert.deepEqual(change.crystalMatches,group);
  assert.equal(change.action,stage===3?'collect':'charge');
  assert.equal(f.apply(event).length,0);
  assert.equal(f.isBlocked(cell),stage!==3);
 }
 assert.equal(f.snapshot().length,0);
}
const path='adventure-crafted/crystal-growth-v1/atlas.webp',b=fs.readFileSync('public/'+path);
assert.equal(b.subarray(0,4).toString(),'RIFF');assert.equal(b.subarray(8,12).toString(),'WEBP');assert.ok(b.length>10000&&b.length<250000);
if(process.argv.includes('--dist'))assert.ok(fs.readFileSync('dist/'+path).equals(b));
console.log('Crystal Growth 1.0: four colors, staged growth, rapid hits, reduced effects, exact flight and atlas PASS');

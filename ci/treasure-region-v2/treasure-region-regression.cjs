const assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module'),ts=require(process.env.TYPESCRIPT_PATH||'typescript');
Module._extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {makeTreasureRegion,treasureRegionCells,TreasureGridReserve}=require('../src/match3/TreasureRegionV2.ts');
const {obstaclePreview}=require('../src/match3/ObstaclePreview2509.ts');
const {campaignObstacleEncounter}=require('../src/match3/ObstacleCampaign.ts');
const field=require('../src/match3/ObstacleField2508.ts');
const p=(row,column)=>({row,column});
for(const [w,h,quota] of [[3,3,12],[3,4,15],[4,3,15],[4,4,18]]){
 const region=makeTreasureRegion(0,0,w,h,'gold');
 assert.equal(region.value,quota);assert.equal(treasureRegionCells(region).length,w*h);
}
const Model=field.ObstacleField2508;
assert.ok(Model);
const model=new Model(p=>p.row<9&&p.column<7,()=>false);
const zone=makeTreasureRegion(0,0,3,3,'gold'),other=makeTreasureRegion(5,4,3,3,'aqua');
model.reset([zone,other]);
assert.equal(model.treasureAreaCells().length,18);
const cells=[p(4,0),p(4,1),p(4,2)];
const match=(id,color='gold',positions=cells,type='match')=>model.apply({id,type,color,cells:positions});
assert.equal(match('wrong','leaf').length,0);
assert.equal(match('bonus','gold',treasureRegionCells(zone),'bonus').length,0);
assert.equal(match('dup','gold',[cells[0],cells[0],cells[1]]).length,0);
assert.equal(match('blocked','gold',treasureRegionCells(zone)).length,0);
assert.equal(match('one')[0].after,9);assert.equal(match('one').length,0);
assert.equal(match('two')[0].after,6);assert.equal(match('three')[0].after,3);
const opened=match('four')[0];assert.equal(opened.action,'collect');assert.equal(opened.treasureReleased.length,9);
assert.equal(model.isBlocked(p(1,1)),false);assert.equal(model.isBlocked(p(6,5)),true);
assert.equal(match('again').length,0);assert.equal(model.snapshot()[0].value,12);
assert.throws(()=>model.reset([zone,makeTreasureRegion(1,1,3,3,'aqua')]));
assert.throws(()=>model.reset([makeTreasureRegion(7,6,3,3,'gold')]));
const grid=Array.from({length:9},()=>Array(7).fill(1));grid[8][0]=-1;
const reserve=new TreasureGridReserve();reserve.reserve(grid,[...treasureRegionCells(zone),...treasureRegionCells(other)]);
assert.equal(grid[0][0],-1);assert.equal(grid[6][5],-1);assert.equal(reserve.release(grid,[...opened.treasureReleased,p(8,0)]),9);
assert.equal(grid[0][0],0);assert.equal(grid[6][5],-1);assert.equal(grid[8][0],-1);assert.equal(reserve.release(grid,opened.treasureReleased),0);
const {match3ApplyGravity,match3FillUp}=require('../src/match3/Match3Utility.ts');
match3ApplyGravity(grid);match3FillUp(grid,[1,2,3,4]);
assert.ok(opened.treasureReleased.every(p=>grid[p.row][p.column]>0));assert.equal(grid[6][5],-1);assert.equal(grid[8][0],-1);
for(const id of [34,158]){const e=campaignObstacleEncounter(id);assert.ok(e.items.some(o=>o.zoneWidth===(id===34?3:4)));new Model(p=>p.row<9&&p.column<7,()=>false).reset(e.items);}
assert.ok(obstaclePreview('mixed2').items.some(o=>o.zoneWidth===4&&o.zoneHeight===3));
for(const color of ['gold','aqua','leaf','coral'])for(const state of ['closed','open']){
 const name='adventure-crafted/treasure-region-v2/chest-'+color+'-'+state+'.webp';
 const b=fs.readFileSync('public/'+name);assert.equal(b.subarray(8,12).toString(),'WEBP');assert.ok(b.length>10000);
 if(process.argv.includes('--dist'))assert.ok(fs.readFileSync('dist/'+name).equals(b));
}
console.log('Treasure Region V2: quotas, exact matching, independent regions, validation, temporary grid voids, campaign and textures passed');

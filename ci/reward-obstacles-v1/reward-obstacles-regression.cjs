const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),ts=require('typescript');
const root=path.resolve(__dirname,'..');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {discSchedule,planDiscCharges,DISC_CHARGES,statueWaveDelay,rewardCellKey}=require('../src/match3/RewardObstacleRules.ts');
for(let i=0;i<DISC_CHARGES;i++){
 const shot=discSchedule(i);assert.ok(shot.impact>shot.launch);
 if(i){const previous=discSchedule(i-1);assert.ok(shot.launch>previous.launch && shot.launch<previous.impact);assert.equal(previous.impact-shot.launch,80);}
}
const cells=Array.from({length:49},(_,i)=>({row:Math.floor(i/7),column:i%7,priority:i===17?10000:0}));
const charges=planDiscCharges(cells,{row:3,column:3});
assert.equal(charges.length,4);assert.equal(charges[0][0].priority,10000);
assert.equal(new Set(charges.flat().map(rewardCellKey)).size,8);
for(const [a,b] of charges)assert.equal(Math.abs(a.row-b.row)+Math.abs(a.column-b.column),1);
assert.equal(planDiscCharges([{row:0,column:0,priority:-10000}],{row:0,column:0}).length,0);
assert.equal(statueWaveDelay({row:1,column:1},{row:1,column:1},4),0);
assert.equal(statueWaveDelay({row:5,column:1},{row:1,column:1},4),350);
const board=fs.readFileSync(path.join(root,'src/match3/Match3Board.ts'),'utf8');
const wave=board.slice(board.indexOf('public async popOrdinaryReward'),board.indexOf('public async popPiece('));
assert.ok(wave.includes('commonTypes.includes')&&wave.includes('isFrozen')&&wave.includes('isProtectedBonus')&&wave.includes('match3SetPieceType'));
assert.ok(!wave.includes('onCellHit')&&!wave.includes('special.trigger')&&!wave.includes('onV2Match'));
const processSource=fs.readFileSync(path.join(root,'src/match3/Match3Process.ts'),'utf8');
assert.ok(processSource.indexOf('await this.match3.board.resolveV2Rewards?.()')<processSource.indexOf('await this.match3.board.beforeCascadeGravity?.()'));
const asset=path.join(root,process.argv.includes('--dist')?'dist':'public','adventure-crafted/reward-obstacles-v1/atlas.webp');
assert.ok(fs.statSync(asset).size>50000);
console.log('Reward Obstacles: 4 sequential overlapping flights, eight distinct target cells, isolated statue wave and atlas verified.');

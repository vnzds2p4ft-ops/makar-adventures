const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{stripTypeScriptTypes}=require('node:module');
const ci=process.env.LEVEL_BALANCE_CI || path.resolve(__dirname,'../../ci/level-balance-v1');
const root=process.env.LEVEL_BALANCE_ROOT || path.resolve(__dirname,'..');
const {definition,hash,C,F,O,P,runtimeModule}=require(path.resolve(ci,'probe.cjs'));
const evidence=JSON.parse(fs.readFileSync(path.join(ci,'evidence.json'),'utf8'));
const plan=JSON.parse(fs.readFileSync(path.join(ci,'calibration.json'),'utf8'));
function pure(file,bindings={}){
 let s=fs.readFileSync(file,'utf8');const names=[...s.matchAll(/^export\s+(?:const|let|class|function)\s+(\w+)/gm)].map(m=>m[1]);
 s=s.replace(/^import\s[\s\S]*?;\s*$/gm,'').replace(/^export\s*\{[^}]+\}\s*from[^;]+;/gm,'').replace(/^export\s+/gm,'');
 return new Function(...Object.keys(bindings),stripTypeScriptTypes(s,{mode:'transform'})+'\nreturn {'+names.join(',')+'}')(...Object.values(bindings));
}
const {applyLevelBalanceV1,levelBalanceV1}=runtimeModule('LevelBalanceV1')??pure(path.join(root,'src/match3/LevelBalanceV1.ts'));
const {MakarLevel}=runtimeModule('MakarLevel')??pure(path.join(root,'src/match3/MakarLevel.ts'),{firstLevel:C.firstLevel});
assert.equal(C.campaignSize,200);assert.equal(levelBalanceV1.length,200);assert.equal(plan.length,200);assert.equal(evidence.levels.length,200);
let encounters=0,adjustedMoves=0,adjustedGoals=0,validated=0,runCount=0,success=0,unresolved=0;
for(let id=1;id<=200;id++){
 const p=plan[id-1],e=evidence.levels[id-1],d=definition(id);
 assert.equal(p.id,id);assert.equal(e.id,id);assert.equal(hash(C.campaignLevel(id)),e.baseHash,'archived baseline changed '+id);
 const mode=d.encounter?.mode;
 assert.equal(mode??null,p.mode,'encounter schedule changed '+id);
 assert.equal(d.moves,p.beforeMoves,'original budget changed '+id);
 assert.deepEqual(d.goals,p.beforeGoals,'original goals changed '+id);
 if(d.encounter){
  encounters++;
  const field=new F.ObstacleField2508(pos=>pos.row>=0&&pos.row<9&&pos.column>=0&&pos.column<7);
  field.reset(d.encounter.items);
  assert.equal(hash(d.encounter.items),e.v2ItemsHash,'field layout changed '+id);
  assert.ok(d.goals.every(g=>P.v2GoalKind(g.name)||F.fieldColorForChip(g.name)));
  assert.equal(new Set(d.goals.map(g=>g.name)).size,d.goals.length);
  assert.ok(d.goals.length>=1&&d.goals.length<=4);
 }
 const before=JSON.stringify(d);const output=applyLevelBalanceV1(d,mode);
 assert.equal(output.moves,p.moves,'live budget '+id);
 assert.deepEqual(output.goals,p.goals,'live goals '+id);
 assert.equal(JSON.stringify(d),before,'mutation '+id);
 assert.deepEqual(output,{...d,moves:p.moves,goals:p.goals});
 assert.ok(output.moves>=10&&output.moves<=48);
 assert.ok(output.goals.every((g,i)=>g.count>0&&g.name===d.goals[i].name&&(g.count===d.goals[i].count||g.name.startsWith('piece-'))));
 if(!d.encounter)C.validateLevel(output);
 if(output.moves!==d.moves)adjustedMoves++;
 if(JSON.stringify(output.goals)!==JSON.stringify(d.goals))adjustedGoals++;
 const counter=new MakarLevel();counter.reset(output);assert.equal(counter.moves,p.moves);
 assert.deepEqual(counter.remaining,p.goals.map(g=>g.count));counter.spendMove(false);assert.equal(counter.moves,p.moves);
 counter.spendMove(true);assert.equal(counter.moves,p.moves-1);
 for(const g of output.goals)for(let n=0;n<g.count;n++)counter.collect(g.name);
 assert.equal(counter.outcome(),'win');validated++;
 // Guard against accidentally applying the table to another encounter or custom board.
 assert.equal(applyLevelBalanceV1(d,'not-this-mode'),d);
 const custom={...d,id:0};assert.equal(applyLevelBalanceV1(custom),custom);
 const wrong={...d,moves:d.moves+1};assert.equal(applyLevelBalanceV1(wrong,mode),wrong);
 const stats=e.finalParrot||e.followup||e.holdout;
 const count=Object.values(stats).reduce((n,s)=>n+s.trials,0),pass=Object.values(stats).reduce((n,s)=>n+s.withinBudget,0);
 assert.ok(count>=16&&pass/count>=.75,'screening follow-up needed '+id);
 for(const s of Object.values(stats)){
   assert.ok(s.minOpenings>0&&s.withinBudget<=s.completedByCap&&s.completedByCap+s.unresolved===s.trials);
   unresolved+=s.unresolved;
 }
 runCount+=count;success+=pass;
}
assert.equal(encounters,105);assert.equal(validated,200);assert.equal(adjustedMoves,168);assert.equal(adjustedGoals,15);
assert.deepEqual(O.campaignObstacleEncounter(73).items.map(o=>o.value),[2,2]);
assert.deepEqual(O.campaignObstacleEncounter(80).items.map(o=>o.value),[3,2]);
assert.deepEqual(P.obstaclePreview('parrot').items.map(o=>o.value),[3,3],'QA preset unchanged');
const game=fs.readFileSync(path.join(root,'src/screens/GameScreen.ts'),'utf8');
assert.match(game,/const (?:spec|levelBalanceSpec)\s*=\s*preview\s*\?\s*\{[^}]*moves:\s*preview\.moves[^}]*\}\s*:\s*encounter\s*\?\s*applyLevelBalanceV1\(/s);
assert.match(game,/applyLevelBalanceV1\(\s*\{[^}]*moves:\s*encounter\.moves[^}]*\}\s*,\s*encounter\.mode\s*,?\s*\)\s*:\s*applyLevelBalanceV1\(selected\)/s);
assert.match(game,/this\.level\.reset\(spec\)/);
console.log('Level Balance 1.0: '+validated+' level definitions, '+encounters+' V2 fields, '+adjustedMoves+' budgets, '+adjustedGoals+' chip-goal adjustments; screening '+success+'/'+runCount+', '+unresolved+' capped/unresolved (not human win rates).');

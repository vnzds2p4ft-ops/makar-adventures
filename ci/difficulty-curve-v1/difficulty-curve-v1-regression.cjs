const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{stripTypeScriptTypes}=require('node:module');
const root=process.env.LEVEL_BALANCE_ROOT||path.resolve(__dirname,'..');
const ci=process.env.DIFFICULTY_CURVE_CI||path.resolve(__dirname,'../../ci/difficulty-curve-v1');
const v1ci=process.env.LEVEL_BALANCE_CI||path.resolve(ci,'../level-balance-v1');
const {definition,hash,C,O,P,runtimeModule}=require(path.join(v1ci,'probe.cjs'));
const read=(p)=>JSON.parse(fs.readFileSync(p,'utf8'));
const plan=read(path.join(ci,'curve.json')),evidence=read(path.join(ci,'evidence.json')).levels,prior=read(path.join(v1ci,'calibration.json')),priorEvidence=read(path.join(v1ci,'evidence.json')).levels;
function pure(name,bindings={}){
 let s=fs.readFileSync(path.join(root,'src/match3',name+'.ts'),'utf8');
 const names=[...s.matchAll(/^export\s+(?:const|let|class|function)\s+(\w+)/gm)].map(m=>m[1]);
 s=s.replace(/^import\s[\s\S]*?;\s*$/gm,'').replace(/^export\s*\{[^}]+\}\s*from[^;]+;/gm,'').replace(/^export\s+/gm,'');
 return new Function(...Object.keys(bindings),stripTypeScriptTypes(s,{mode:'transform'})+'\nreturn {'+names.join(',')+'}')(...Object.values(bindings));
}
const base=runtimeModule('LevelBalanceV1')??pure('LevelBalanceV1');
const {difficultyCurveV1,difficultyTierV1,difficultyColorV1,applyDifficultyCurveV1}=runtimeModule('DifficultyCurveV1')??pure('DifficultyCurveV1',base);
const {MakarLevel}=runtimeModule('MakarLevel')??pure('MakarLevel',{firstLevel:C.firstLevel});
assert.equal(plan.length,200);assert.equal(evidence.length,200);assert.equal(difficultyCurveV1.length,200);assert.equal(C.campaignSize,200);
const counts={normal:0,hard:0,expert:0},totals=Object.fromEntries(Object.keys(counts).map(t=>[t,{attempts:0,pass:0,cap:0}]));
const colors={normal:'green',hard:'yellow',expert:'orange'};
let last=-1,changed=0,ups=0,downs=0,intros=0;const capped=[];
for(let id=1;id<=200;id++){
 const p=plan[id-1],old=prior[id-1],e=evidence[id-1],oe=priorEvidence[id-1],raw=definition(id),mode=raw.encounter?.mode;
 assert.equal(p.id,id);assert.equal(e.id,id);assert.equal(e.tier,p.tier);assert.equal(e.moves,p.moves);
 assert.deepEqual(difficultyCurveV1[id-1],[p.tier,p.previousMoves,p.moves]);
 assert.equal(difficultyTierV1(id),p.tier);assert.equal(difficultyColorV1(id),colors[p.tier]);
 assert.equal(hash(C.campaignLevel(id)),e.baselineHash);assert.equal(e.baselineHash,oe.baseHash);
 assert.equal(mode??null,p.mode);assert.equal(p.mode,old.mode);assert.equal(p.mechanicalHard,raw.hard);
 assert.equal(e.v2ItemsHash,oe.v2ItemsHash);if(mode)assert.equal(hash(raw.encounter.items),e.v2ItemsHash);
 const v1=base.applyLevelBalanceV1(raw,mode);assert.equal(v1.moves,p.previousMoves);assert.deepEqual(v1.goals,p.goals);
 const saved=JSON.stringify(v1);const final=applyDifficultyCurveV1(v1,mode);
 assert.equal(final.moves,p.moves);assert.deepEqual(final,{...v1,moves:p.moves});assert.equal(JSON.stringify(v1),saved);
 assert.equal(final.hard,raw.hard,'legacy mechanical hard flag must not change');
 assert.equal(final.id,id);assert.ok(final.moves>=9&&final.moves<=48);
 assert.deepEqual(final.goals,v1.goals);assert.equal(applyDifficultyCurveV1({...v1,id:0},mode).moves,v1.moves);
 assert.equal(applyDifficultyCurveV1(v1,'wrong-mode'),v1);
 const wrong={...v1,moves:v1.moves+1};assert.equal(applyDifficultyCurveV1(wrong,mode),wrong);
 const wrongGoal={...v1,goals:v1.goals.map((g,k)=>k===0?{...g,count:g.count+1}:g)};assert.equal(applyDifficultyCurveV1(wrongGoal,mode),wrongGoal);
 if(id<=5||p.intro){assert.equal(p.tier,'normal');assert.ok(final.moves>=v1.moves);if(id<=5)assert.equal(final.moves,v1.moves);}
 if(p.intro)intros++;
 if(p.tier!=='normal'){assert.ok(id-last>=2,'no adjacent challenge levels');last=id;assert.ok(final.moves<=v1.moves);}
 counts[p.tier]++;if(final.moves!==v1.moves)changed++;if(final.moves>v1.moves)ups++;if(final.moves<v1.moves)downs++;
 const level=new MakarLevel();level.reset(final);assert.equal(level.moves,final.moves);assert.deepEqual(level.remaining,final.goals.map(g=>g.count));
 level.spendMove(false);assert.equal(level.moves,final.moves);level.spendMove(true);assert.equal(level.moves,final.moves-1);
 for(const g of final.goals)for(let i=0;i<g.count;i++)level.collect(g.name);assert.equal(level.outcome(),'win');
 const selected=e.followup||e.initial;assert.ok(selected.seedOffset===751337||selected.seedOffset===911729);
 const stats=Object.values(selected.stats),n=stats.reduce((s,x)=>s+x.trials,0),pass=stats.reduce((s,x)=>s+x.withinBudget,0);
 assert.ok(n>=16&&pass/n>=({normal:.75,hard:.65,expert:.60}[p.tier]),'probe needs follow-up level '+id);
 for(const x of stats){assert.ok(x.minOpenings>0&&x.withinBudget<=x.completedByCap&&x.completedByCap+x.unresolved===x.trials);if(x.unresolved)capped.push([id,x.unresolved]);totals[p.tier].cap+=x.unresolved;}
 totals[p.tier].attempts+=n;totals[p.tier].pass+=pass;
}
assert.deepEqual(counts,{normal:140,hard:48,expert:12});assert.equal(intros,47);assert.deepEqual([changed,ups,downs],[64,8,56]);
assert.deepEqual(capped,[[77,1]],'documented screen-model unresolved case, not a proven impossible game');
for(const id of [30,150,200])assert.equal(difficultyTierV1(id),'expert');
for(const id of [0,201,1.2,NaN,Infinity]){assert.equal(difficultyTierV1(id),undefined);assert.equal(difficultyColorV1(id),undefined);}
const rates=Object.fromEntries(Object.entries(totals).map(([t,n])=>[t,n.pass/n.attempts]));
assert.ok(rates.normal>rates.hard+.05&&rates.hard>rates.expert+.05);
assert.deepEqual(P.obstaclePreview('parrot').items.map(o=>o.value),[3,3]);assert.deepEqual(O.campaignObstacleEncounter(73).items.map(o=>o.value),[2,2]);
const game=fs.readFileSync(path.join(root,'src/screens/GameScreen.ts'),'utf8'),home=fs.readFileSync(path.join(root,'src/ui/AdventureCraftedHomeState.ts'),'utf8');
assert.match(game,/const levelBalanceSpec\s*=\s*preview\s*\?\s*\{[^}]*moves:\s*preview\.moves[^}]*\}\s*:\s*encounter\s*\?\s*applyLevelBalanceV1\(/s);
assert.match(game,/const spec\s*=\s*preview\s*\?\s*levelBalanceSpec\s*:\s*applyDifficultyCurveV1\(\s*levelBalanceSpec,\s*encounter\?\.mode\s*,?\s*\)/s);
assert.match(game,/this\.level\.reset\(spec\)/);
assert.match(home,/difficulty:\s*difficultyColorV1\(level\)\s*\?\?/);
assert.match(game,/difficulty:\s*spec\.hard\s*\?\s*['"]hard['"]\s*:\s*(?:\(\s*)?spec\.obstacles\.length\s*\|\|\s*this\.obstaclesV2\.active/s,'Economy 1.0 original mechanical settlement tier is preserved');
console.log('Difficulty Curve 1.0: '+JSON.stringify(counts)+'; '+changed+' move budgets; selected model screening '+JSON.stringify(totals)+' (not human pass rates), QA isolation and original economic tiers preserved.');

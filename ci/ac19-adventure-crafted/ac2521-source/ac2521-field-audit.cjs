// AC.25.21: actual mechanic methods plus deterministic model stress, not a device or win-rate simulation.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const ts = require(process.env.TYPESCRIPT_PATH || 'typescript');
const transpile = s => ts.transpileModule(s, {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
Module._extensions['.ts'] = (m,f) => m._compile(transpile(fs.readFileSync(f,'utf8')),f);
const util = require('../src/match3/Match3Utility.ts');
const live = require('../src/match3/LiveSwap.ts');
const {ObstaclePreviewAdapter,obstaclePreviewModes,obstaclePreview,creditedGoal} = require('../src/match3/ObstaclePreview2509.ts');
const {fieldChipForColor,fieldColors} = require('../src/match3/ObstacleField2508.ts');
const {obstacleRule} = require('../src/match3/ObstacleRules2508.ts');
const {BOMB_WAVE_CELL_MS}=require('../src/match3/BombWaveMotion.ts');
const key=p=>p.row+':'+p.column, pos=(row,column)=>({row,column});
const norm=ps=>ps.map(key).sort().join(',');
const common=[1,2,3,4], names={8:'special-blast',9:'special-tnt'};
let checks=0, footprints=0, turns=0, gravityCases=0;
const eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const ok=(a,m)=>{assert.ok(a,m);checks++;};
const source=(file,c)=>{const ast=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true);return {ast,cls:ast.statements.find(s=>ts.isClassDeclaration(s)&&s.name?.text===c)};};
function method(file,c,name,bindings={}){
 const {ast,cls}=source(file,c),m=cls.members.find(x=>ts.isMethodDeclaration(x)&&x.name.getText(ast)===name);
 const async=m.modifiers?.some(x=>x.kind===ts.SyntaxKind.AsyncKeyword)?'async ':'';
 return new Function(...Object.keys(bindings),transpile(async+'function run('+m.parameters.map(p=>p.getText(ast)).join(',')+') '+m.body.getText(ast))+';return run;')(...Object.values(bindings));
}
const combo=method('src/match3/Match3Combo.ts','Match3Combo','trigger',{...util,bonusComboName:(a,b)=>a+'+'+b,feedback(){},comboSoundCue:n=>n});
const single=method('src/match3/specials/Match3SpecialBlast.ts','Match3SpecialBlast','trigger',{BOMB_WAVE_CELL_MS});
const repeat=method('src/ui/ObstaclePreviewLayer2509.ts','ObstaclePreviewLayer2509','repeatHeldHit',{markKey:(p,k)=>key(p)+':'+k});
const pop=method('src/match3/Match3Board.ts','Match3Board','popPiece',{...util});
const cells=grid=>grid.flatMap((line,row)=>line.flatMap((v,column)=>v<0?[]:[pos(row,column)]));
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
const sizes=[[5,5],[9,7],[9,9],[10,10]];
async function auditFootprints(){
 for(const [rows,cols] of sizes) for(const holes of [false,true]){
  const grid0=Array.from({length:rows},(_,r)=>Array.from({length:cols},(_,c)=>holes&&(r*7+c*11)%13===0?-1:1));
  for(const origin of cells(grid0)){
   for(const t of [8,9]){
    const hits=[],visuals=[],radius=t===8?1:2;
    const board={grid:grid0,typesMap:names,getAnimationEpoch:()=>1,waitForSpecial:async()=>true,
      specialVisual:(n,o,ps)=>visuals.push(...ps.filter(p=>util.match3IsValidPosition(grid0,p))),
      popPiece:async p=>{if(util.match3IsValidPosition(grid0,p))hits.push(p);}};
    await single.call({match3:{board},pieceType:t},t,origin);
    const expected=cells(grid0).filter(p=>Math.max(Math.abs(p.row-origin.row),Math.abs(p.column-origin.column))<=radius&&key(p)!==key(origin));
    eq(norm(hits),norm(expected),'single actual damage');eq(norm(visuals),norm(expected),'single visible footprint');
    eq(norm(live.areaImpactCells(grid0,origin,names[t])),norm([...expected,origin]),'single reserved footprint');footprints++;
   }
   for(const other of [pos(origin.row-1,origin.column),pos(origin.row+1,origin.column),pos(origin.row,origin.column-1),pos(origin.row,origin.column+1)]){
    if(!util.match3IsValidPosition(grid0,other))continue;
    for(const a of [8,9])for(const b of [8,9]){
     const grid=grid0.map(r=>r.slice());grid[origin.row][origin.column]=grid[other.row][other.column]=0;
     const count=Number(a===9)+Number(b===9), radius=2+count;
     const start=(x,y,n)=>x===y?x-(x>(n-1)/2?3:2):Math.min(x,y)-2;
     const top=start(origin.row,other.row,rows),left=start(origin.column,other.column,cols);
     const expected=cells(grid).filter(p=>count?Math.max(Math.abs(p.row-origin.row),Math.abs(p.column-origin.column))<=radius:p.row>=top&&p.row<top+6&&p.column>=left&&p.column<left+6);
     const hits=[],visuals=[],windows=[];
     const board={grid,typesMap:names,commonTypes:common,getAnimationEpoch:()=>1,
      specialVisual:(n,o,ps)=>visuals.push(...ps),popBombComboWave:async(o,ps)=>hits.push(...ps)};
     await combo.call({match3:{board,actions:{openFixedComboWindow:(o,ps)=>windows.push(...ps)}}},a,b,origin,other);
     const affected=expected.filter(p=>grid[p.row][p.column]>0);
     for(const actual of [hits,visuals,windows])eq(norm(actual),norm(affected),'combined damage/visual/reservation agrees');
     eq(norm(live.areaImpactCells(grid,origin,names[a],names[b],other)),norm(expected),'exact shared bounds');
     if(!count)eq(norm(live.areaImpactCells(grid,other,names[b],names[a],origin)),norm(expected),'6x6 reverse swipe symmetry');
     footprints++;
    }
   }
  }
 }
}
async function auditCarrier(){
 ok(/board\.repeatV2HeldHit\s*=\s*modeV2\s*\?/.test(fs.readFileSync('src/screens/GameScreen.ts','utf8')),'carrier protection wired for all previews');
 // Reproduce two deliveries from ONE wave against the same one-HP obstacle.
 // After the first impact the original carrier must survive this wave; the next
 // distinct wave can pop it. Execute real Match3Board.popPiece and layer guard.
 for(const [mode,kind,cell] of [['crate','crate',pos(3,1)],['ice','iceV2',pos(3,2)],['amphora','sealedAmphora',pos(3,1)],['egg','dinoEgg',pos(3,1)],['coconut','coconut',pos(3,1)],['pearl','pearlShell',pos(5,1)],['statue','ancientStatue',pos(5,5)]]){
  const a=new ObstaclePreviewAdapter(()=>{});a.reset(mode);
  const grid=Array.from({length:9},()=>Array(7).fill(1));let consumed=0,pops=0;
  const piece={name:'piece-dragon',animatePop:async()=>{},animateMatchAnticipation:async()=>{}};
  const layer={active:true,hasHazards:false,adapter:a,heldHitBatches:new WeakMap(),isFrozen:p=>a.field.isBlocked(p),bonusAt:()=>false};
  const board={grid,animationEpoch:1,isProtectedBonus:()=>false,isFrozen:layer.isFrozen,getPieceByPosition:()=>piece,
   repeatV2HeldHit:(p,b)=>repeat.call(layer,p,b),onCellHit:(p,s,b)=>a.hit(p,s,b),disposePiece:()=>consumed++,
   match3:{special:{isSpecial:()=>false},process:{getProcessRound:()=>0},stats:{registerPop:()=>pops++}}};
  ok(a.field.snapshot().some(o=>key(o)===key(cell)&&o.kind===kind&&o.value===1),'one HP fixture');
  const wave=new Set();
  await pop.call(board,cell,true,false,undefined,wave);
  eq(a.field.isBlocked(cell),false,'first impact unlocks');
  await pop.call(board,cell,true,false,undefined,wave);
  eq(grid[cell.row][cell.column],1,'same wave cannot consume exposed carrier '+mode);
  eq(consumed,0);eq(pops,0);
  await pop.call(board,cell,true,false,undefined,new Set());
  eq(grid[cell.row][cell.column],0,'new wave may consume exposed carrier '+mode);
  eq(consumed,1);eq(pops,1);
 }
}
async function auditModels(){
 eq(obstaclePreviewModes.length,59);eq(obstaclePreviewModes.filter(m=>!m.startsWith('mixed')).length,47);
 const seenKinds=new Set();
 for(const mode of obstaclePreviewModes)for(let seed=1;seed<=6;seed++){
  const random=rng(seed*991+mode.split('').reduce((n,c)=>n+c.charCodeAt(0),0));
  const changes=[],a=new ObstaclePreviewAdapter(cs=>changes.push(...cs));a.reset(mode);
  const spec=obstaclePreview(mode),goals=new Map(spec.goals.map(g=>[g.name,g.count])),credit=new Map();
  spec.items.forEach(o=>seenKinds.add(o.kind));
  for(let turn=0;turn<24;turn++){
   const grid=Array.from({length:9},()=>Array.from({length:7},()=>1+Math.floor(random()*4)));
   const fixed=p=>a.field.isBlocked(p),blocked=p=>fixed(p)&&!a.field.isMatchableCover(p);
   const groups=util.match3GetGroups(grid,common,[],3,blocked,p=>!fixed(p));
   a.beginTurn();
   for(const g of groups){
    const batch=new Set(), chip=fieldChipForColor(fieldColors[grid[g.cells[0].row][g.cells[0].column]-1]);
    a.match(g.cells,batch,chip);
    const snapshot=JSON.stringify(a.field.snapshot());
    a.match(g.cells,batch,chip);
    for(const p of g.cells)a.hit(p,false,batch);
    eq(JSON.stringify(a.field.snapshot()),snapshot,'match group and per-cell duplicate suppression');
   }
   const origin=pos(Math.floor(random()*9),Math.floor(random()*7)),target=live.areaImpactCells(grid,origin,names[turn%2?8:9],turn%3?undefined:names[8]);
   a.bonusPlan(origin,target);
   const batch=new Set();for(const p of target)a.hit(p,true,batch);
   const after=JSON.stringify(a.field.snapshot());for(const p of target)a.hit(p,true,batch);
   eq(JSON.stringify(a.field.snapshot()),after,'duplicate bonus footprint is inert');
   // Real device impacts are model-confirmed, but graphics and moving carriers are not simulated here.
   const all=[...a.takeRays(),...a.takeStrikes()];a.takeGusts();
   await a.withDeviceImpact(async()=>{for(const ray of all){const b=new Set();for(const p of ray.cells)a.hit(p,true,b);}});
   for(const bird of a.field.readySeekers()){
    const t=a.field.seekerTarget(bird,kind=>(credit.get('obstacle-v2-'+kind)||0)<(goals.get('obstacle-v2-'+kind)||0),()=>true);
    if(t)a.completeSeeker(bird,t);
   }
   a.completeTurn(()=>true,()=>false,()=>true);
   const settled=JSON.stringify(a.field.snapshot());
   eq(a.completeTurn(()=>true,()=>true,()=>true),false,'settled advance once');
   eq(JSON.stringify(a.field.snapshot()),settled);
   const snapshot=a.field.snapshot(), slots=new Set();
   for(const o of snapshot){
    const slot=key(o)+':'+obstacleRule(o.kind).layer;
    ok(!slots.has(slot),'no overlapping same-layer obstacles');slots.add(slot);
    ok(o.row>=0&&o.row<9&&o.column>=0&&o.column<7,'in-bounds obstacle');ok(Number.isInteger(o.value)&&o.value>=0,'valid stage');
   }
   for(const c of changes.splice(0)){
    const goal=creditedGoal(c);if(goal)credit.set(goal,(credit.get(goal)||0)+1);
   }
   for(const [goal,n] of credit)if(goals.has(goal)&&!['magicWater','ancientAltar','rayIdol','windTotem','stormCrystal','shockTotem','lightningOrb'].some(k=>goal==='obstacle-v2-'+k))ok(n<=goals.get(goal),'finite goal cannot duplicate '+goal);
   a.finish();turns++;
   // Use actual gravity on this mixed-layout occupancy; fixed carriers and holes
   // must not move, surviving multiset is preserved before refill.
   for(const p of cells(grid))if(!fixed(p)&&random()<.22)grid[p.row][p.column]=0;
   const before=grid.map(r=>r.slice()), multiset=g=>g.flat().filter(x=>x>0).sort().join(',');
   util.match3ApplyGravity(grid,undefined,fixed);
   eq(multiset(grid),multiset(before),'gravity conserves carriers');
   for(const p of cells(grid))if(fixed(p))eq(grid[p.row][p.column],before[p.row][p.column],'fixed carrier survives gravity');
   gravityCases++;
  }
 }
 eq(seenKinds.size,49,'47 modes include key and exposed-fill subtypes');
}
(async()=>{await auditCarrier();await auditFootprints();await auditModels();
console.log('AC.25.21: '+checks+' assertions; '+footprints+' single/combined footprint cases, '+turns+' deterministic model turns, '+gravityCases+' gravity cases across 59 previews. Carrier duplicate-hit guard verified.');})().catch(e=>{console.error(e);process.exitCode=1;});

const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const root=path.resolve(__dirname,'..');
const old=require.extensions['.ts'];
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {ObstaclePreviewAdapter,obstaclePreview,obstaclePreviewModes,creditedGoal}=require('../src/match3/ObstaclePreview2509.ts');
const {ObstacleField2508,fieldColors,fieldChipForColor}=require('../src/match3/ObstacleField2508.ts');
const {ObstacleState}=require('../src/match3/ObstacleState.ts');
const {obstacleKinds}=require('../src/match3/Campaign.ts');
const {obstacleRule}=require('../src/match3/ObstacleRules2508.ts');
const {campaignObstacleEncounter}=require('../src/match3/ObstacleCampaign.ts');
if(old)require.extensions['.ts']=old;else delete require.extensions['.ts'];
const p=(row,column)=>({row,column}),key=q=>q.row+':'+q.column;
const all=Array.from({length:63},(_,i)=>p(Math.floor(i/7),i%7));
let checks=0,scenarios=0,legalPairs=0,legacyPairs=0,encounters=0;
function eq(a,b,m){assert.deepEqual(a,b,m);checks++;}
function ok(a,m){assert.ok(a,m);checks++;}
const waves=[
 ['spear-row',q=>q.row===3],
 ['spear-column',q=>q.column===3],
 ['bomb',q=>Math.abs(q.row-3)<=1&&Math.abs(q.column-3)<=1],
 ['tnt',q=>Math.abs(q.row-3)<=2&&Math.abs(q.column-3)<=2],
 ['phoenix-cross-and-target',q=>Math.abs(q.row-3)+Math.abs(q.column-3)<=1||q.row===3&&q.column===0||q.row===3&&q.column===6],
 ['sphere-color',q=>(q.row+q.column)%4===0],
 ['sphere-sphere',()=>true],
 ['spear-spear',q=>Math.abs(q.row-3)<=1||Math.abs(q.column-3)<=1],
 ['bomb-tnt',q=>Math.abs(q.row-3)<=3&&Math.abs(q.column-3)<=3],
 ['spear-tnt',q=>Math.abs(q.row-3)<=2||Math.abs(q.column-3)<=2],
 ['device-wave',q=>q.row===3||q.column===3],
].map(([name,has])=>({name,cells:all.filter(has),device:name==='device-wave'}));
const specimens=new Map(), seen=new Set();
for(const mode of obstaclePreviewModes)for(const o of obstaclePreview(mode).items){seen.add(o.kind);if(!specimens.has(o.kind))specimens.set(o.kind,o);}
const linked=new Set(['gemChest','treasury','treasuryKey','pairedRune','atlantisHeart']);
function place(o,side){
 const column=side===0?1:5;
 if(o.kind==='rayIdol')return {...o,row:3,column:side===0?0:6,direction:side===0?'right':'left'};
 return {...o,row:3,column};
}
function validate(a){
 const items=a.field.snapshot(),slots=new Set();
 for(const o of items){
  ok(o.row>=0&&o.row<9&&o.column>=0&&o.column<7,'in field');
  ok(Number.isInteger(o.value)&&o.value>=0,'valid HP/charge');
  const slot=key(o)+':'+obstacleRule(o.kind).layer;
  ok(!slots.has(slot),'no duplicate slot');slots.add(slot);
 }
 for(const o of items)if(obstacleRule(o.kind).layer==='solid'){
    ok(!slots.has(key(o)+':cover')&&!slots.has(key(o)+':ground'),'no solid overlaps');
 }
}
function runWave(a,wave){
 const batch=new Set();
 for(const q of wave.cells)a.hit(q,true,batch,wave.device);
 const snapshot=a.field.snapshot();
 for(const q of wave.cells)a.hit(q,true,batch,wave.device);
 eq(a.field.snapshot(),snapshot,'same footprint never damages twice');
 validate(a);scenarios++;
}
const simple=[...specimens.values()].filter(o=>!linked.has(o.kind));
for(let i=0;i<simple.length;i++)for(let j=i;j<simple.length;j++){
 const items=[place(simple[i],0),place(simple[j],1)];
 legalPairs++;
 for(const wave of waves){
  const changes=[],a=new ObstaclePreviewAdapter(cs=>changes.push(...cs));
  a.reset('mixed12',items);
  const nativeOnly=items.filter(o=>['rayIdol','stormCrystal','dinoEgg'].includes(o.kind)).map(o=>a.field.obstacleAt(o,o.kind));
  runWave(a,wave);
  if(wave.device)for(const o of nativeOnly)eq(a.field.obstacleAt(o,o.kind),o,'device is not a genuine bonus');
 }
}
// Regional chests, linked runes/keys and every approved real mixed field use their original layout.
for(let id=1;id<=200;id++){
 const e=campaignObstacleEncounter(id);if(!e)continue;encounters++;
 for(const wave of waves){
    const a=new ObstaclePreviewAdapter(()=>{});
    a.reset(e.mode,e.items);runWave(a,wave);
 }
}
// Original live legacy blockers, including the generator's Eater replacement, retain their native hit/lock rules.
const legacy=obstacleKinds.map(kind=>kind==='generator'?'phoenixEater':kind);
for(let i=0;i<legacy.length;i++)for(let j=i;j<legacy.length;j++){
 legacyPairs++;
 for(const wave of waves.filter(w=>!w.device)){
  const state=new ObstacleState();
  state.reset([legacy[i],legacy[j]].map((kind,k)=>({row:3,column:k?5:1,kind,hp:1,...(kind==='colorLock'?{color:'red'}:{})})));
  const batch=new Set();for(const q of wave.cells)state.hit(q,true,batch);
  const remaining=JSON.stringify(state.cells);
  for(const q of wave.cells)state.hit(q,true,batch);
  eq(JSON.stringify(state.cells),remaining,'legacy repeated wave');
  ok(state.cells.every(o=>o.hp>0),'no negative legacy HP');
  scenarios++;
 }
}
// Layer interaction: a V2 cover and ground occupy different slots, matching stays cell-bound.
const layer=new ObstaclePreviewAdapter(()=>{});
layer.reset('ice',[{...p(3,3),kind:'iceV2',value:2},{...p(3,3),kind:'moss',value:2}]);
const m=new Set();layer.match([p(3,2),p(3,3),p(3,4)],m,'piece-frog');
eq(layer.field.obstacleAt(p(3,3),'iceV2').value,1);
layer.match([p(3,2),p(3,3),p(3,4)],m,'piece-frog');
eq(layer.field.obstacleAt(p(3,3),'iceV2').value,1);
// Actual Board methods (headless, not a mock replacement for their logic).
const source=fs.readFileSync(path.join(root,'src/match3/Match3Board.ts'),'utf8'),ast=ts.createSourceFile('Match3Board.ts',source,ts.ScriptTarget.Latest,true);
const cls=ast.statements.find(node=>ts.isClassDeclaration(node)&&node.name?.text==='Match3Board');
const wanted=['popDevicePieces','popPieces','popPiece'];
const methods=wanted.map(name=>{const node=cls.members.find(n=>ts.isMethodDeclaration(n)&&n.name.getText(ast)===name);assert.ok(node,name);return node.getText(ast);});
const body=ts.transpileModule('class TestedBoard { '+methods.join('\n')+' }',{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
const Board=new Function('match3GetPieceType','match3SetPieceType',body+'\nreturn TestedBoard;')((g,q)=>g[q.row]?.[q.column]??0,(g,q,v)=>{g[q.row][q.column]=v;});
(async()=>{
 const storm=p(3,4),native=p(3,2),protectedAt=p(3,1),idol=p(5,0),wet=p(4,4),dry=p(4,5);
 const changes=[],a=new ObstaclePreviewAdapter(cs=>changes.push(...cs));
 a.reset('mixed12',[{...storm,kind:'stormCrystal',value:2},{...idol,kind:'rayIdol',value:2,direction:'right'},{...wet,kind:'magicWater',value:1}]);
 const board=new Board(),grid=Array.from({length:9},()=>Array(7).fill(1));grid[native.row][native.column]=99;grid[protectedAt.row][protectedAt.column]=99;
 const pieces=new Map(all.map(q=>[key(q),{...q,name:grid[q.row][q.column]===99?'special-row':'piece-frog',visible:true,async animateCharge(){},async animatePop(){}}]));
 let nativeTriggers=0;const hitLog=[];
 Object.assign(board,{grid,animationEpoch:1,typesMap:{1:'piece-frog',99:'special-row'},
  getPieceByPosition:q=>pieces.get(key(q)),
  isProtectedBonus:q=>key(q)===key(protectedAt),
  isFrozen:q=>a.field.isBlocked(q),
  bringToFront(){},disposePiece(piece){pieces.delete(key(piece));},
  onCellHit(q,special,batch,device){hitLog.push({key:key(q),device});a.hit(q,special,batch,device);},
  match3:{special:{isSpecial:t=>t===99,async trigger(){nativeTriggers++;await board.popPieces([storm,idol],true);}},process:{getProcessRound:()=>1},stats:{registerPop(){}}}
 });
 await a.withDeviceImpact(()=>board.popDevicePieces([storm,idol,protectedAt]));
 eq(a.field.obstacleAt(storm,'stormCrystal').value,2);eq(a.field.obstacleAt(idol,'rayIdol').value,2);
 eq(nativeTriggers,0);eq(grid[protectedAt.row][protectedAt.column],99);
 // The device launches a real spear; its own payload is native even while the device promise is pending.
 await a.withDeviceImpact(()=>board.popDevicePieces([native,native,protectedAt]));
 eq(nativeTriggers,1);eq(a.field.obstacleAt(storm,'stormCrystal').value,0);
 eq(a.field.obstacleAt(idol,'rayIdol').value,1);
 eq(a.takeStrikes().length,1);eq(a.takeStrikes().length,0);
 ok(hitLog.some(h=>h.key===key(storm)&&h.device===false));eq(grid[protectedAt.row][protectedAt.column],99);
 a.bonusPlan(wet,[dry]);await a.withDeviceImpact(()=>board.popDevicePieces([dry]));
 eq(a.field.obstacleAt(dry,'magicWater'),undefined,'direct device cannot borrow stale wet bonus plan');
 // Phase ordering: emit mover reservations before evaluating a hazard on the path.
 const pathCell=p(3,2),safeCell=p(1,2);
 const physical=new Set([key(pathCell),key(safeCell)]);
 let moving;
 moving=new ObstaclePreviewAdapter(cs=>{for(const c of cs)if(c.action==='move')for(const q of c.path??[])physical.delete(key(q));});
 moving.reset('turtle',[{...p(3,1),kind:'turtle',value:1,direction:'right'},{...p(2,2),kind:'frostTotem',value:2,direction:'down'}]);
 ok(moving.hasHazards);moving.beginTurn();eq(moving.completeTurn(()=>true,q=>physical.has(key(q))),true);
 eq(moving.field.frozenBonuses().map(f=>key(f.cell)),[key(safeCell)]);
 eq(moving.completeTurn(()=>true,()=>true),false,'no second crawl in one move');
 console.log('Obstacle Interaction 1.0: '+checks+' checks, '+scenarios+' footprint scenarios, '+legalPairs+' V2 pairs, '+legacyPairs+' legacy pairs, '+encounters+' original fields; native bonus provenance and physical hazard timing verified.');
})().catch(error=>{console.error(error);process.exitCode=1;});

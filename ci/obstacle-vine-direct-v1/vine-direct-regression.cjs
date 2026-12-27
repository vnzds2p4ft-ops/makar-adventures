/* Real match resolver and board pop methods; renderer objects are deterministic doubles. */
const assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module'),ts=require('typescript');
const path=require('node:path'),root=path.join(__dirname,'..');
Module._extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const original=Module._load;
Module._load=function(r,p,m){if(r.endsWith('/utils/gameFeedback'))return {feedback(){}};if(r==='../utils/asyncUtils')return {AsyncQueue:class{clear(){} add(){}}};return original.call(this,r,p,m);};
const {ObstacleState}=require('../src/match3/ObstacleState.ts');
const {obstacleRule,acceptsObstacleImpact}=require('../src/match3/ObstacleRules2508.ts');
const {Match3Process}=require('../src/match3/Match3Process.ts');
const {match3GetPieceType,match3SetPieceType,match3GetGroups}=require('../src/match3/Match3Utility.ts');
const pos=(row,column)=>({row,column}),key=p=>p.row+':'+p.column;
let checks=0,scenarios=0;const eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const f=path.join(root,'src/match3/Match3Board.ts'),ast=ts.createSourceFile(f,fs.readFileSync(f,'utf8'),ts.ScriptTarget.Latest,true);
const cls=ast.statements.find(s=>ts.isClassDeclaration(s)&&s.name?.text==='Match3Board');
function method(name){
 const m=cls.members.find(m=>ts.isMethodDeclaration(m)&&m.name.getText(ast)===name);
 const js=ts.transpileModule('async function run('+m.parameters.map(p=>p.getText(ast)).join(',')+') '+m.body.getText(ast),{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
 return new Function('match3GetPieceType','match3SetPieceType',js+';return run;')(match3GetPieceType,match3SetPieceType);
}
const popPiece=method('popPiece'),popPieces=method('popPieces');
function fixture(group,at,carrier,matchType,hp){
 const state=new ObstacleState();state.reset([{...at,kind:'vine',hp}]);
 const grid=Array.from({length:5},()=>Array(5).fill(0));
 for(const p of group)grid[p.row][p.column]=matchType;
 grid[at.row][at.column]=carrier;
 const pieces=grid.flatMap((row,r)=>row.flatMap((type,c)=>type?[{row:r,column:c,type,name:'common',animateMatchAnticipation:async()=>{},animatePop:async()=>{}}]:[]));
 let damage=0,destroyed=0,popped=0;
 const board={grid,commonTypes:[1,2,3,4],typesMap:{},animationEpoch:1,getAnimationEpoch:()=>1,isProtectedBonus:()=>false,isFrozen:p=>state.isFrozen(p),iceMatchable:p=>state.iceMatchable(p),
  getTypeByPosition:p=>grid[p.row]?.[p.column]??0,getPieceByPosition:p=>pieces.find(s=>s.row===p.row&&s.column===p.column),getViewPositionByGridPosition:p=>({x:p.column,y:p.row}),
  bringToFront(){},disposePiece(p){pieces.splice(pieces.indexOf(p),1)},popPiece,popPieces,
  onCellHit(p,special,batch){const result=state.hit(p,special,batch);damage+=result.damaged.length;destroyed+=result.destroyed.length;}};
 const game={board,isPlaying:()=>true,special:{isSpecial:()=>false,specialTypes:[]},stats:{registerMatch(){},registerPop(){popped++;}}};
 board.match3=game;game.process=new Match3Process(game);
 return {board,state,process:game.process,counts:()=>({damage,destroyed,popped})};
}
(async()=>{
 eq(obstacleRule('vine').hit,'direct');eq(obstacleRule('vine').stages,3);eq(obstacleRule('vine').matchesThrough,true);
 eq(obstacleRule('fruitVine').hit,'near','fruit-bearing device rule unchanged');
 for(const special of [false,true])for(let d=0;d<=4;d++)eq(acceptsObstacleImpact('vine',d,special),d===0);
 for(const hp of [1,2,3])for(const color of [1,2,3,4])for(const vertical of [false,true])for(const length of [3,4]){
  const group=Array.from({length},(_,i)=>vertical?pos(i,2):pos(2,i));
  const on=group[1],adj=vertical?pos(on.row,1):pos(1,on.column);
  for(const type of [color,(color%4)+1]){
   // A full three/four-cell match of the same OR a different color, in a
   // parallel adjacent row/column, does not include the wrapped carrier.
   const x=fixture(group,adj,color,type,hp),carrier=x.board.getPieceByPosition(adj);
   await x.process.processRegularMatches();scenarios++;
   eq(x.state.cells[0]?.hp,hp,'neighbor must not loosen a vine');
   eq(x.counts(),{damage:0,destroyed:0,popped:length});
   eq(x.board.getTypeByPosition(adj),color);eq(x.board.getPieceByPosition(adj),carrier);eq(x.state.isFrozen(adj),true);
   const y=fixture(group,adj,color,type,hp);
   await y.board.popPieces(group,true);scenarios++;
   eq(y.state.cells[0]?.hp,hp,'bonus outside wrapped cell cannot damage');
   eq(y.counts(),{damage:0,destroyed:0,popped:length});
  }
  const x=fixture(group,on,color,color,hp),carrier=x.board.getPieceByPosition(on);
  await x.process.processRegularMatches();scenarios++;
  eq(x.state.cells[0]?.hp??0,hp-1,'actual same-color match removes exactly one layer');
  eq(x.counts(),{damage:1,destroyed:Number(hp===1),popped:length-1});
  eq(x.board.getTypeByPosition(on),color);eq(x.board.getPieceByPosition(on),carrier);
  eq(x.state.isFrozen(on),hp>1);
  const y=fixture(group,on,color,color,hp),held=y.board.getPieceByPosition(on);
  await y.board.popPieces(group,true);scenarios++;
  eq(y.state.cells[0]?.hp??0,hp-1,'direct bonus removes exactly one layer');
  eq(y.counts(),{damage:1,destroyed:Number(hp===1),popped:length-1});eq(y.board.getPieceByPosition(on),held);
  eq(y.state.isFrozen(on),hp>1);
  if(length===4){
   const z=fixture(group,on,color,color,hp);
   const groups=match3GetGroups(z.board.grid,z.board.commonTypes,[],3,()=>false,p=>!z.state.isFrozen(p));
   eq(groups.length,1);eq(groups[0].bonus,vertical?'special-column':'special-row');eq(groups[0].cells.some(p=>key(p)===key(on)),true);
  }
 }
 // Stage and goal accounting, including overlapping effects and reset.
 const p=pos(2,2),adj=pos(2,3),state=new ObstacleState();state.reset([{...p,kind:'vine',hp:3}]);
 for(let hp=3;hp>0;hp--){
  const batch=new Set();
  eq(state.hit(adj,false,batch).damaged.length,0);
  eq(state.hit(p,hp%2===0,batch).destroyed.length,Number(hp===1));
  eq(state.hit(p,true,batch).damaged.length,0);
  eq(state.cells[0]?.hp??0,hp-1);
 }
 eq(state.hit(p,true,new Set()).destroyed.length,0);
 state.reset([{...p,kind:'vine',hp:3}]);eq(state.cells[0].hp,3);
 const tutorial=fs.readFileSync(path.join(root,'src/match3/LiveTutorial.ts'),'utf8');
 eq(tutorial.includes('вместе с опутанной фишкой или попади бонусом прямо в неё'),true);
 console.log('Vine Direct 1.0: '+checks+' checks, '+scenarios+' actual match/bonus resolver cases; all four colors, 3–4 cells, all three stages, adjacent exclusions and exact carrier retention.');
})().catch(error=>{console.error(error);process.exitCode=1;});

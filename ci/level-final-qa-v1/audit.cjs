/* Execute the production GameScreen preparation path and Match3Board.setup,
   using real rule modules and a renderer-free fixture. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=process.env.LEVEL_FINAL_ROOT||path.resolve(__dirname,'../../puzzling-potions'),src=path.join(root,'src');
const ts=require('module').createRequire(path.join(root,'package.json'))('typescript');
const {runtimeModule,hash}=require('../obstacle-balance-v1/probe.cjs');
const {definition}=require('../level-playtest-v1/screen.cjs');
const C=runtimeModule('Campaign'),O=runtimeModule('ObstacleCampaign'),P=runtimeModule('ObstaclePreview2509'),F=runtimeModule('ObstacleField2508'),S=runtimeModule('ObstacleState'),U=runtimeModule('Match3Utility');
const cfg=runtimeModule('Match3Config'),R=runtimeModule('BoardRecovery'),H=runtimeModule('SmartHints'),T=runtimeModule('TreasureRegionV2'),Q=runtimeModule('TestBonusSetup');
const playtest=runtimeModule('LevelPlaytestV1'),L=runtimeModule('MakarLevel'),V4=runtimeModule('GameFieldV4');
const {rows,columns}=V4.V4_BOARD;
const source=(f)=>fs.readFileSync(path.join(src,f),'utf8');
const method=(file,klass,name)=>{
 const sf=ts.createSourceFile(file,source(file),ts.ScriptTarget.Latest,true);
 const c=sf.statements.find(n=>ts.isClassDeclaration(n)&&n.name?.text===klass);
 const m=c?.members.find(n=>ts.isMethodDeclaration(n)&&n.name.getText(sf)===name);
 assert(m,'missing production method '+klass+'.'+name);return {body:m.body.getText(sf),args:m.parameters.map(p=>p.getText(sf)).join(','),isAsync:m.modifiers?.some(n=>n.kind===ts.SyntaxKind.AsyncKeyword)};
};
function compile(args,body,bindings={},async=false){
 return new Function(...Object.keys(bindings),ts.transpileModule((async?'async ':'')+'function run('+args+') '+body+'\nreturn run;', {compilerOptions:{module:ts.ModuleKind.None,target:ts.ScriptTarget.ES2022}}).outputText)(...Object.values(bindings));
}
function extract(file,klass,name,bindings){
 const m=method(file,klass,name);return compile(m.args,m.body,bindings,m.isAsync);
}
const prepareBody=method('screens/GameScreen.ts','GameScreen','prepare').body;
let selected,qaMode,qaBonuses=[];
const definitionCode=prepareBody.slice(prepareBody.indexOf('const selected = selectedLevel()'),prepareBody.indexOf('this.tutorial.visible = false;'));
const select=compile('','{'+definitionCode+'return {spec, encounter,modeV2,preview};}',{
 selectedLevel:()=>selected,playtestObstaclePreview:()=>qaMode,
 ...O,...P,...runtimeModule('LevelBalanceV1'),...runtimeModule('DifficultyCurveV1'),...runtimeModule('ObstacleBalanceV1'),...runtimeModule('LevelDesignV1'),...runtimeModule('LevelVarietyV1'),...playtest,...V4,
});
const boardCode=prepareBody.slice(prepareBody.indexOf('this.obstacles.reset([]);'),prepareBody.lastIndexOf('this.updateHud();'));
const bindBoard=compile('spec,encounter,modeV2,qaMode,config','{'+boardCode+'}',{...S,...P});
const setup=extract('match3/Match3Board.ts','Match3Board','setup',{...U,...cfg,...R,...Q});
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const pos=Array.from({length:rows*columns},(_,i)=>({row:i/columns|0,column:i%columns})),key=p=>p.row*columns+p.column;
function makeHost(spec){
 const level=new L.MakarLevel();level.reset(spec);
 const adapter=new P.ObstaclePreviewAdapter(cs=>{for(const c of cs){if(c.treasureReleased)board.treasureReserve.release(board.grid,c.treasureReleased);const name=P.creditedGoal(c);if(name)level.collect(name);}});
 const legacy=new S.ObstacleState(),types=[];
 const board={commonTypes:[],typesMap:{},grid:[],pieces:[],treasureReserve:new T.TreasureGridReserve(),
  piecesMask:{scale:{set(){}},clear(){},rect(){return this},fill(){return this}},piecesContainer:{},formationLayer:{},getWidth(){return columns*50},getHeight(){return rows*50},
  getTypeByPosition(p){return U.match3GetPieceType(this.grid,p)},createPiece(p,t){if(t>0)this.pieces.push({...p,type:t})},
 };
 const special={isSpecialAvailable:n=>n.startsWith('special-'),addSpecialHandler(n,t){types.push(t);},isSpecial:t=>types.includes(t)};
 const match3={board,special,setup(config){board.pieces=[];types.length=0;setup.call(board,config);}};board.match3=match3;
 const obstaclesV2={adapter,reset(mode,items,mask){adapter.reset(mode,items,mask);},isFrozen:p=>adapter.field.isBlocked(p)||adapter.field.isHeld(p,types.includes(board.getTypeByPosition(p))),refresh(){},syncHazards(){},completeTurn(){return Promise.resolve(adapter.completeTurn(()=>true,()=>false,()=>false));},seedHazardBonuses(){}};
 return {level,board,match3,obstacles:legacy,obstaclesV2,adapter,types};
}
function actualDefinition(id){
 selected=C.campaignLevel(id);
 qaMode=undefined;
 return select();
}
function actualPreview(mode){ selected=C.campaignLevel(1);qaMode=mode;try{return select();}finally{qaMode=undefined;} }
function expectedDefinition(id){
 const d=definition(id),p=playtest.applyLevelPlaytestV1(d,d.encounter);
 return p;
}
function open(id,seed){
 const {spec,encounter,modeV2}=actualDefinition(id);
 const host=makeHost(spec),old=Math.random;Math.random=rng(seed);
 try{bindBoard.call(host,spec,encounter,modeV2,undefined,cfg.match3GetConfig({rows,columns,tileSize:50,mask:spec.mask,mode:spec.hard?'hard':'normal'}));}
 finally{Math.random=old;}
 return host;
}
function auditOpenings(seeds=32){
 const bad=[],data=[];
 let total=0,active=0,voids=0,vines=0,treasure=0;
 for(let id=1;id<=200;id++){
  const {spec,encounter}=actualDefinition(id),legacy=expectedDefinition(id),migrated=V4.adaptGameFieldV4(legacy,legacy.encounter),expected=V4.balanceGameFieldV4(migrated.spec,migrated.encounter);
  const sig=s=>[s.id,s.moves,s.hard,s.mask,s.goals,s.obstacles];
  assert.deepEqual(sig(spec),sig(expected),'different actual rules at '+id);
  assert.deepEqual(encounter,migrated.encounter,'different real encounter '+id);
  assert(spec.goals.length>=1&&spec.goals.length<=4&&new Set(spec.goals.map(g=>g.name)).size===spec.goals.length,'invalid HUD goals '+id);
  const row={id,moves:spec.moves,goals:spec.goals.map(g=>g.name),mode:encounter?.mode??'legacy',bad:0};
  for(let i=0;i<seeds;i++){
   const h=open(id,13371217+Math.imul(id,189457)+i*31);const b=h.board,c=h.adapter.field;
   const frozen=p=>!!b.isFrozen(p),blocked=p=>frozen(p)&&!b.iceMatchable(p);
   const expectedVoid=new Set(c.treasureAreaCells().map(key));
   for(const p of pos){
    const v=b.grid[p.row][p.column],hole=spec.mask?.[p.row]?.[p.column]==='0'||expectedVoid.has(key(p));
    if(hole){assert.equal(v,U.VOID_CELL,'bad void '+id);voids++;}else{assert(b.commonTypes.includes(v), 'bad tile '+id);active++;}
   }
   assert.equal(b.pieces.length,b.grid.flat().filter(x=>x>0).length);
   assert(b.grid.every((r,j)=>r.length===columns)&&b.grid.length===rows);
   const groups=U.match3GetGroups(b.grid,b.commonTypes,[],3,blocked,p=>!frozen(p));
   const playable=R.hasPlayableMove(b.grid,b.commonTypes,frozen,blocked);
   const hint=H.findSmartHint(b.grid,b.commonTypes,[],()=>true,()=>0,p=>!frozen(p),false,blocked);
   if(groups.length||!playable||!hint){bad.push({id,i,groups:groups.length,playable,hint:!!hint,grid:b.grid});row.bad++;}
   else {
    assert(hint.to&&!frozen(hint.from)&&!frozen(hint.to));
    const g=U.match3CloneGrid(b.grid);U.match3SwapPieces(g,hint.from,hint.to);
    assert(U.match3GetGroups(g,b.commonTypes,[hint.from,hint.to],3,blocked,p=>!frozen(p)).some(x=>x.cells.some(p=>U.match3ComparePositions(p,hint.from)||U.match3ComparePositions(p,hint.to))));
   }
   total++;if(spec.obstacles.some(o=>o.kind==='vine'))vines++;if(expectedVoid.size)treasure++;
  }
  data.push(row);
 }
 return {total,active,voids,vines,treasure,bad,data};
}
module.exports={actualDefinition,actualPreview,expectedDefinition,open,method,extract,compile,makeHost,bindBoard,rng,pos,key,C,O,P,F,S,U,cfg,R,H,T,Q,L,playtest,root,src,auditOpenings};
if(require.main===module){const r=auditOpenings(+(process.env.QA_SEEDS||32));console.log(JSON.stringify({...r,bad:r.bad.length,badCases:r.bad.slice(0,20),data:undefined},null,2));if(process.env.QA_OUTPUT)fs.writeFileSync(process.env.QA_OUTPUT,JSON.stringify(r,null,2)+'\n');assert.equal(r.bad.length,0);}

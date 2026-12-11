const assert=require('node:assert/strict'),fs=require('node:fs');
const ts=require(process.env.TYPESCRIPT_PATH||'typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {ObstacleState}=require('../src/match3/ObstacleState.ts');
const load=(name)=>require('../src/match3/specials/Match3Special'+name+'.ts')['Match3Special'+name];
const origin={row:3,column:3},key=p=>p.row+':'+p.column,cells=Array.from({length:49},(_,i)=>({row:Math.floor(i/7),column:i%7}));
let n=0;const check=(v,m)=>{assert.ok(v,m);n++;};
function fixture(name){
 const grid=Array.from({length:7},()=>Array(7).fill(2));grid[0][0]=grid[6][6]=1;grid[3][3]=0;
 const state=new ObstacleState();state.reset(cells.map(p=>({...p,kind:'crate',hp:3})));const hits=[],flights=[];
 const board={grid,rows:7,columns:7,typesMap:{6:name},commonTypes:[1,2],selectedColour:1,colourBeamMs:0,getAnimationEpoch:()=>1,getTypeByPosition:p=>grid[p.row]?.[p.column]??0,getPieceByPosition:()=>null,targetPriority:(_t,p)=>p.row===0&&p.column===0?200:p.row===6&&p.column===6?100:0,specialVisual(){},waitForSpecial:async()=>true,flySnitch:async(_n,_o,p)=>{flights.push(key(p));return true;},popPiece:async(p,special)=>{if(!board.getTypeByPosition(p))return;check(special===true,'explicit special hit');hits.push(key(p));state.hit(p,special);grid[p.row][p.column]=0;},popPieces:async(ps,special)=>{for(const p of ps)await board.popPiece(p,special);},popRocketWave:async(o,ps)=>{for(const p of ps)if(key(p)!==key(o))await board.popPiece(p,true);}};
 return {board,state,hits,flights};
}
(async()=>{
 for(const [handler,name,mask] of [['Row','special-row',p=>p.row===3],['Column','special-column',p=>p.column===3],['Blast','special-blast',p=>Math.max(Math.abs(p.row-3),Math.abs(p.column-3))<=1],['Colour','special-colour',p=>key(p)==='0:0'||key(p)==='6:6'],['Advanced','special-snitch-green',p=>Math.abs(p.row-3)+Math.abs(p.column-3)===1||key(p)==='0:0'],['Advanced','special-snitch-gold',p=>Math.abs(p.row-3)+Math.abs(p.column-3)===1||key(p)==='0:0'||key(p)==='6:6']]){
  const f=fixture(name);await new (load(handler))({board:f.board},6).trigger(6,origin);
  const wanted=cells.filter(p=>key(p)!==key(origin)&&mask(p)).map(key).sort();assert.deepEqual(f.hits.sort(),wanted,name+' exact target mask');n++;
  for(const o of f.state.cells)check(o.hp===(wanted.includes(key(o))?2:3),name+' no splash outside mask');
 }
 const state=new ObstacleState();state.reset([{row:3,column:4,kind:'crate',hp:3}]);check(state.hit(origin,true).damaged.length===0,'bonus origin does not hit neighbor');check(state.hit(origin,false).damaged.length===1,'normal match damages neighbor');
 console.log(n+' exact bonus area and obstacle impact assertions passed (mock board, real handlers and obstacle model)');
})().catch(e=>{console.error(e);process.exitCode=1;});

/* Exercise the real production BoardRecovery implementation on every current
 * campaign mask, with actual fixed and matchable cells and treasure regions. */
const assert=require('node:assert/strict');
const {runtimeModule,P}=require('../obstacle-balance-v1/probe.cjs');
const {definition}=require('./screen.cjs');
const {ObstacleState}=runtimeModule('ObstacleState');
const {hasPlayableMove,recoverDeadBoard}=runtimeModule('BoardRecovery');
const U=runtimeModule('Match3Utility');
const types=[1,2,3,4],coords=Array.from({length:63},(_,i)=>({row:i/7|0,column:i%7}));
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
function inspect(id,seed){
 const d=definition(id),old=Math.random;Math.random=rng(seed);
 try{
 const legacy=new ObstacleState();legacy.reset(d.obstacles);
 const adapter=new P.ObstaclePreviewAdapter(()=>{});adapter.reset(d.encounter?.mode,d.encounter?.items,d.mask);
 const field=adapter.field;
 const fixed=p=>legacy.isFrozen(p)||field.isBlocked(p);
 const blocked=p=>fixed(p)&&!legacy.iceMatchable(p)&&!field.isMatchableCover(p);
 const mask=Array.from({length:9},(_,r)=>Array.from({length:7},(_,c)=>d.mask?.[r]?.[c]==='0'?'0':'1'));
 for(const p of field.treasureAreaCells())mask[p.row][p.column]='0';
 const grid=mask.map((row,r)=>row.map((v,c)=>v==='0'?U.VOID_CELL:types[(r+c)%4]));
 const before=JSON.stringify(grid),legacyBefore=JSON.stringify(legacy.cells),fieldBefore=JSON.stringify(field.snapshot());
 assert.equal(U.match3GetMatches(grid,undefined,3,types,blocked,p=>!fixed(p)).length,0,'constructed dead board '+id);
 assert.equal(hasPlayableMove(grid,types,fixed,blocked),false,'constructed no-legal-move '+id);
 const recovered=recoverDeadBoard(grid,types,Math.random,fixed,blocked);
 assert.equal(JSON.stringify(grid),before,'no input mutation '+id);assert.equal(JSON.stringify(legacy.cells),legacyBefore);assert.equal(JSON.stringify(field.snapshot()),fieldBefore);
 if(!recovered)return {id,status:'unresolved',fixed:coords.filter(p=>fixed(p)).length};
 assert.equal(U.match3GetMatches(recovered.grid,undefined,3,types,blocked,p=>!fixed(p)).length,0);
 assert.equal(hasPlayableMove(recovered.grid,types,fixed,blocked),true);
 for(const p of coords){const b=grid[p.row][p.column],a=recovered.grid[p.row][p.column];if(b===U.VOID_CELL||fixed(p))assert.equal(a,b,'fixed/gap preserved '+id);else assert.ok(types.includes(a));}
 if(!recovered.regenerated){
  const multiset=g=>coords.filter(p=>g[p.row][p.column]!==U.VOID_CELL&&!fixed(p)).map(p=>g[p.row][p.column]).sort();
  assert.deepEqual(multiset(recovered.grid),multiset(grid),'shuffle preserves multiset '+id);
 }
 return {id,status:recovered.regenerated?'regenerated':'shuffled',fixed:coords.filter(p=>fixed(p)).length};
 }finally{Math.random=old;}
}
function audit(){const rows=[];for(let id=1;id<=200;id++)for(let i=0;i<2;i++)rows.push(inspect(id,6712933+id*197+i));return rows;}
if(require.main===module){const rows=audit();console.log(JSON.stringify({results:rows.reduce((a,r)=>(a[r.status]=(a[r.status]??0)+1,a),{}),unresolved:rows.filter(r=>r.status==='unresolved')},null,2));}
module.exports={inspect,audit};

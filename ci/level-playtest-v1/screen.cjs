/* Independent fixed seeds on final campaign; actual rule modules with a simplified offline AI.
 * No boosters, purchases, combo merges, or adaptive difficulty. */
const fs=require('node:fs');
const {play,hash,runtimeModule}=require('../obstacle-balance-v1/probe.cjs');
const {current}=require('../level-variety-v1/geometry.cjs');
const {applyLevelVarietyV1}=runtimeModule('LevelVarietyV1');
const policies=['skilled','casual','explorer'];
const streams={audit:{offset:9642721,n:8},confirm:{offset:10654133,n:16},holdout:{offset:12371239,n:16}};
const cap=48;
function definition(id){
 const d=current(id),v=applyLevelVarietyV1(d,d.encounter);
 return {...v.spec,encounter:v.encounter};
}
const seed=(id,offset,i,p)=>(Math.imul(id,130003)+offset+i+policies.indexOf(p)*370361)>>>0;
function replay(d,stream,policy,i){
 const diag={},r=play(d,seed(d.id,streams[stream].offset,i,policy),policy,cap,diag);
 return [r.status==='win'?r.used:r.status==='cap'?0:-1,r.used,r.remaining,r.openings,r.reshuffles,r.maxCascade,diag.recoveryEvents??0,diag.stopReason??null,r.goalsLeft];
}
function run(d,stream){return policies.flatMap(p=>Array.from({length:streams[stream].n},(_,i)=>replay(d,stream,p,i)));}
function scores(rows,moves){
 const n=rows.length/policies.length;
 const wins=rows.filter(r=>r[0]>0&&r[0]<=moves).length;
 return {wins,policyWins:policies.map((p,i)=>rows.slice(i*n,(i+1)*n).filter(r=>r[0]>0&&r[0]<=moves).length),completed:rows.filter(r=>r[0]>0).length,unresolved:rows.filter(r=>r[0]<0).length,zeroOpen:rows.filter(r=>r[3]===0).length,recoveries:rows.reduce((a,r)=>a+r[6],0),maxCascade:Math.max(...rows.map(r=>r[5]))};
}
function main(){
 const first=+(process.env.FIRST||1),last=+(process.env.LAST||200),stream=process.env.STREAM||'audit',rows=[];
 const ids=process.env.PLAYTEST_IDS?process.env.PLAYTEST_IDS.split(',').map(Number):Array.from({length:last-first+1},(_,i)=>i+first);
 for(const id of ids){const d=definition(id),runs=run(d,stream),s=scores(runs,d.moves);rows.push({id,hash:hash(d),moves:d.moves,tier:d.tier,mode:d.encounter?.mode??null,intro:d.encounter?.intro??false,hasVine:d.obstacles.some(o=>o.kind==='vine'),runs,s});console.log(id,d.tier,d.encounter?.mode??'legacy',d.moves,s.wins+'/'+runs.length,s.policyWins.join('/'),'completed',s.completed,'unresolved',s.unresolved,'zero',s.zeroOpen,'recoveries',s.recoveries);}
 fs.writeFileSync(process.env.PLAYTEST_OUTPUT||'/tmp/makar-playtest-audit.json',JSON.stringify({stream,params:streams[stream],cap,policies,rows})+'\n');
}
if(require.main===module)main();
module.exports={definition,seed,replay,run,scores,streams,cap,policies};

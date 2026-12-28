/* Independent fresh seeds, not real player outcomes: existing offline model. */
const fs=require('node:fs'),assert=require('node:assert/strict');
const {play,hash,runtimeModule}=require('../obstacle-balance-v1/probe.cjs');
const {definition}=require('../level-playtest-v1/screen.cjs');
const {applyLevelPlaytestV1}=runtimeModule('LevelPlaytestV1');
const policies=['skilled','casual','explorer'],rows=[];
function replay(s,p,i){
 const seed=(Math.imul(s.id,224737)+16472161+p*687787+i*293)>>>0;
 const a=play(s,seed,policies[p],48);
 return [a.status,a.used,a.remaining,a.openings,a.reshuffles,a.maxCascade];
}
function main(){
const first=+(process.env.FIRST||1),last=+(process.env.LAST||200);
for(let id=first;id<=last;id++){
 const d=definition(id),s=applyLevelPlaytestV1(d,d.encounter),r=[];
 for(let p=0;p<3;p++)for(let i=0;i<2;i++){
  r.push(replay(s,p,i));
 }
 rows.push({id,hash:hash(s),moves:s.moves,r});
 if(id%20===0)console.log(id,rows.reduce((n,x)=>n+x.r.filter(a=>a[0]==='win'&&a[1]<=x.moves).length,0));
}
fs.writeFileSync(process.env.QA_OUTPUT||'/tmp/level-final-fresh.json',JSON.stringify(rows)+'\n');

}
if(require.main===module)main();
module.exports={replay};

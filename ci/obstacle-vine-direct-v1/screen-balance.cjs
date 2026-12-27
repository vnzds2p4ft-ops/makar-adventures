/* Manual reproducible offline diagnostic only. No live rules or budgets are changed.
 * Use after the full installer has run. Existing probe simplifies bonus targeting,
 * cascade ordering and AI player choices; results are not human win rates. */
const {liveDefinition,play,runtimeModule}=require('../obstacle-balance-v1/probe.cjs');
const rules=runtimeModule('ObstacleRules2508'),original=rules.acceptsObstacleImpact;
const seedOffset=837801,cap=48,trialsPerPolicy=4,levels=[];
try{
 for(let id=1;id<=200;id++){
  const d=liveDefinition(id);if(!d.obstacles.some(x=>x.kind==='vine'))continue;
  const stats={old:{won:0,within:0},direct:{won:0,within:0}};
  for(const policy of ['skilled','casual'])for(let i=0;i<trialsPerPolicy;i++){
   const seed=(Math.imul(id,100003)+seedOffset+i+(policy==='casual'?362437:17))>>>0;
   for(const mode of ['old','direct']){
    rules.acceptsObstacleImpact=mode==='old'?(kind,distance,special)=>kind==='vine'?Number.isInteger(distance)&&distance>=0&&(special?distance===0:distance<=1):original(kind,distance,special):original;
    const result=play(d,seed,policy,cap);
    if(result.status==='win'){stats[mode].won++;if(result.used<=d.moves)stats[mode].within++;}
   }
  }
  rules.acceptsObstacleImpact=original;
  levels.push({id,moves:d.moves,goal:d.goals.some(x=>x.name==='obstacle-vine'),trials:trialsPerPolicy*2,...stats});
 }
}finally{rules.acceptsObstacleImpact=original;}
console.log(JSON.stringify({seedOffset,cap,trialsPerPolicy,policies:['skilled','casual'],note:'Offline screening only; not live player data. Original live budgets unchanged; review early levels with wrapped vine goals in Level Design.',levels},null,2));

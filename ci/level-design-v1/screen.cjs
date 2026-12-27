/* Level Design 1.0. Deterministic offline screen of the deployed-candidate
 * definitions. Probe simplifies AI decisions, bonus targeting and cascades;
 * these are not player win rates or device measurements. Reuse identical seeds
 * for before/after budgets; separate tuning and held-out seed streams. */
const fs=require('node:fs'),path=require('node:path');
const {liveDefinition,play,runtimeModule,hash}=require('../obstacle-balance-v1/probe.cjs');
const {applyObstacleBalanceV1}=runtimeModule('ObstacleBalanceV1');
const base=id=>{const d=liveDefinition(id);return applyObstacleBalanceV1(d,d.encounter)};
const cap=48,policyNames=['skilled','casual'];
const streams={tuning:{offset:3167911,trialsPerPolicy:24},holdout:{offset:4072189,trialsPerPolicy:16},campaign:{offset:5182603,trialsPerPolicy:4}};
const seed=(id,offset,i,policy)=>(Math.imul(id,100003)+offset+i+(policy==='casual'?362437:17))>>>0;
function screen(d,stream){
 const {offset,trialsPerPolicy}=streams[stream],rows=[];
 for(const policy of policyNames)for(let i=0;i<trialsPerPolicy;i++){
  const r=play(d,seed(d.id,offset,i,policy),policy,cap);
  rows.push([r.status,r.used,r.remaining,r.openings,r.reshuffles]);
 }
 return rows;
}
function summarize(rows,budget,stream){
 const n=streams[stream].trialsPerPolicy;
 const wins=rows.filter(r=>r[0]==='win'&&r[1]<=budget).length;
 return {wins,skilled:rows.slice(0,n).filter(r=>r[0]==='win'&&r[1]<=budget).length,casual:rows.slice(n).filter(r=>r[0]==='win'&&r[1]<=budget).length,completed:rows.filter(r=>r[0]==='win').length};
}
function targets(d){
 const intro=d.id===8; // first wrapped vine: a comfortable tutorial even with existing hard label
 return intro||d.tier==='normal'?{overall:.90,each:.83}:d.tier==='hard'?{overall:.82,each:.75}:{overall:.75,each:.66};
}
function select(d,rows){
 const t=targets(d),n=streams.tuning.trialsPerPolicy;
 for(let moves=d.moves;moves<=cap;moves++){
  const s=summarize(rows,moves,'tuning');
  if(s.wins>=Math.ceil(t.overall*n*2)&&Math.min(s.skilled,s.casual)>=Math.ceil(t.each*n))return moves;
 }
 return cap;
}
function measure(){
 const affected=[],campaign=[];
 for(let id=1;id<=200;id++){
  const d=base(id);
  const vines=d.obstacles.filter(o=>o.kind==='vine');
  if(vines.length){
   const tuning=screen(d,'tuning'),moves=select(d,tuning);
   const holdout=screen(d,'holdout');
   const row={id,tier:d.tier,hard:d.hard,before:d.moves,moves,goals:d.goals,obstacles:d.obstacles,mask:d.mask??null,
    target:targets(d),tuning,holdout,
    tuningBefore:summarize(tuning,d.moves,'tuning'),tuningAfter:summarize(tuning,moves,'tuning'),
    holdoutBefore:summarize(holdout,d.moves,'holdout'),holdoutAfter:summarize(holdout,moves,'holdout')};
   affected.push(row);console.error('vine',id,d.tier,d.moves,'->',moves,'tuning',row.tuningBefore.wins,'->',row.tuningAfter.wins,'heldout',row.holdoutBefore.wins,'->',row.holdoutAfter.wins,'of',holdout.length);
  }
 }
 fs.writeFileSync(process.env.VINE_SCREEN||path.join(__dirname,'vine-screen.json'),JSON.stringify({cap,streams,policyNames,affected},null,2)+'\n');
 // Screen every current campaign definition on an independent small stream.
 // Do not treat this sample as final tuning of unrelated obstacles.
 const byId=new Map(affected.map(r=>[r.id,r]));
 for(let id=1;id<=200;id++){
  const d=base(id),moves=byId.get(id)?.moves??d.moves,rows=screen(d,'campaign');
  campaign.push({id,tier:d.tier,hard:d.hard,mode:d.encounter?.mode??null,intro:d.encounter?.intro??false,mixed:d.encounter?.mixed??false,
   before:d.moves,moves,obstacleKinds:[...new Set((d.encounter?.items??d.obstacles).map(o=>o.kind))],hash:hash(d),rows,
   beforeScore:summarize(rows,d.moves,'campaign'),afterScore:summarize(rows,moves,'campaign')});
  if(id%20===0)console.error('campaign',id,'/ 200');
 }
 fs.writeFileSync(process.env.CAMPAIGN_SCREEN||path.join(__dirname,'campaign-screen.json'),JSON.stringify({cap,stream:streams.campaign,policyNames,campaign},null,2)+'\n');
}
if(require.main===module)measure();
module.exports={base,screen,summarize,targets,select,streams,cap,seed};

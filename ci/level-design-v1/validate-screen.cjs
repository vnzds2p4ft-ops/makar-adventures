/* Pairwise final independent validation. No proposals are chosen from this stream. */
const fs=require('node:fs'),path=require('node:path');
const {play,hash}=require('../obstacle-balance-v1/probe.cjs');
const {base,cap,seed,screen,summarize}=require('./screen.cjs');
const proposal=JSON.parse(fs.readFileSync(path.join(__dirname,'proposal.json'),'utf8'));
const baseline=JSON.parse(fs.readFileSync(path.join(__dirname,'campaign-screen.json'),'utf8'));
const selected={offset:6292741,trialsPerPolicy:32},policies=['skilled','casual'];
function planned(d){
 const r=proposal[d.id];if(!r)return d;
 return {...d,moves:r.moves,obstacles:r.hp?d.obstacles.map((o,i)=>({...o,hp:r.hp[i]})):d.obstacles};
}
function independent(d){
 return policies.flatMap(policy=>Array.from({length:selected.trialsPerPolicy},(_,i)=>{
  const r=play(d,seed(d.id,selected.offset,i,policy),policy,cap);return [r.status,r.used,r.remaining,r.openings,r.reshuffles];
 }));
}
function score(rows,moves){
 const n=selected.trialsPerPolicy,good=r=>r[0]==='win'&&r[1]<=moves;
 return {wins:rows.filter(good).length,skilled:rows.slice(0,n).filter(good).length,casual:rows.slice(n).filter(good).length,completed:rows.filter(r=>r[0]==='win').length};
}
const affected=[],campaign=[];
for(const r of baseline.campaign){
 const d=base(r.id),p=planned(d);
 const isVine=d.obstacles.some(o=>o.kind==='vine');
 if(isVine){
  const old=independent(d),same=JSON.stringify(p.obstacles)===JSON.stringify(d.obstacles),next=same?old:independent(p);
  const row={id:d.id,tier:d.tier,before:d.moves,moves:p.moves,hard:d.hard,mask:d.mask??null,goals:d.goals,obstacles:d.obstacles,afterObstacles:p.obstacles,
   beforeScore:score(old,d.moves),afterScore:score(next,p.moves),baselineRuns:old,designRuns:same?null:next};
  affected.push(row);console.error('validation',d.id,d.moves,'->',p.moves,row.beforeScore.wins,'->',row.afterScore.wins,'/64',row.afterScore.skilled,row.afterScore.casual);
 }
 const campaignRuns=JSON.stringify(p.obstacles)===JSON.stringify(d.obstacles)?r.rows:screen(p,'campaign');
 campaign.push({id:d.id,tier:d.tier,mode:d.encounter?.mode??null,intro:d.encounter?.intro??false,mixed:d.encounter?.mixed??false,before:d.moves,moves:p.moves,baseHash:hash(d),designHash:hash(p),
  beforeScore:summarize(r.rows,d.moves,'campaign'),afterScore:summarize(campaignRuns,p.moves,'campaign')});
}
// Persist compact per-level evidence and every independent vine trial for audit.
const output={cap,validation: selected,campaignStream:baseline.stream,policyNames:policies,affected,campaign,
 note:'Deterministic sequential match/standard-bonus model, not live player data. Different layouts only at 8 and 17; all obstacle positions, goals, masks, tiers and mechanics unchanged. Separate fixed validation seeds.'};
fs.writeFileSync(path.join(__dirname,'validation.json'),JSON.stringify(output)+'\n');
const {campaign:campaignRows,...vineProof}=output;
fs.writeFileSync(path.join(__dirname,'vine-validation.json'),JSON.stringify(vineProof)+'\n');
const campaignProof={
 schema:['id','tier','mode','intro','mixed','before','moves','baseHash','designHash','beforeWins','afterWins','completed'],
 stream:output.campaignStream,cap:output.cap,policyNames:output.policyNames,
 campaign:campaignRows.map(r=>[r.id,r.tier,r.mode,r.intro,r.mixed,r.before,r.moves,r.baseHash,r.designHash,r.beforeScore.wins,r.afterScore.wins,r.afterScore.completed])
};
fs.writeFileSync(path.join(__dirname,'campaign-validation.json'),JSON.stringify(campaignProof)+'\n');

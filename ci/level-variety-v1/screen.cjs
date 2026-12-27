/* Fixed seed offline paired screening. Actual rule/shape/obstacle model
 * simplifies AI, bonus targeting and cascade ordering; not player data. */
const fs=require('node:fs');
const {play,hash}=require('../obstacle-balance-v1/probe.cjs');
const {draft,cells}=require('./geometry.cjs');
const {seed}=require('../level-design-v1/screen.cjs');
const cap=48,streams={tuning:{offset:7412837,n:12},validation:{offset:8561209,n:16}};
function run(d,stream){
 const {offset,n}=streams[stream];
 return ['skilled','casual'].flatMap(policy=>Array.from({length:n},(_,i)=>{
  const r=play(d,seed(d.id,offset,i,policy),policy,cap);
  return [r.status==='win'?r.used:0,r.openings,r.remaining];
 }));
}
function scores(rows,budget){
 const n=rows.length/2,good=r=>r[0]>0&&r[0]<=budget;
 return [rows.filter(good).length,rows.slice(0,n).filter(good).length,rows.slice(n).filter(good).length,rows.filter(r=>r[0]>0).length];
}
function budget(d,before,after){
 const stats=scores(before,d.moves),n=before.length/2;
 const required=Math.max(stats[0]-1,Math.ceil(n*2*(d.tier==='normal'?.83:d.tier==='hard'?.75:.67)));
 const each=Math.ceil(n*(d.tier==='normal'?.75:.625));
 // Never tighten. A minor, capped move allowance may offset the extra challenge.
 for(let m=d.moves;m<=Math.min(cap,d.moves+4);m++){
  const s=scores(after,m);if(s[0]>=required&&Math.min(s[1],s[2])>=each&&s[3]>=stats[3]-1)return m;
 }
 return undefined;
}
function accepts(d,before,after,moves){
 if(moves===undefined)return false;
 const a=scores(before,d.moves),b=scores(after,moves),n=before.length/2;
 // Reject based on untouched validation only; no retuning on this stream.
 // One small-sample wobble is expected, but do not accept big regressions.
 const floor=Math.ceil(2*n*(d.tier==='normal'?.78:d.tier==='hard'?.69:.59));
 return b[0]>=Math.max(floor,a[0]-3)&&Math.min(b[1],b[2])>=Math.ceil(n*.56)&&b[3]>=a[3]-1;
}
function main(){
 const plans=[];
 for(const p of draft()){
  const {d,candidate}=p;
  const tuningBefore=run(d,'tuning'),tuningAfter=run(candidate,'tuning');
  const moves=budget(d,tuningBefore,tuningAfter);
  // Evaluate heldout only after candidate and budget are frozen.
  const validationBefore=run(d,'validation'),validationAfter=run(candidate,'validation');
  const pass=accepts(d,validationBefore,validationAfter,moves);
  const final=pass?{...candidate,moves}:d;
  const row={id:d.id,kind:p.kind,shape:p.shape,tier:d.tier,before:d.moves,moves:moves??null,accepted:pass,
   baseHash:hash(d),finalHash:hash(final),mask:candidate.mask??null,
   items:candidate.encounter?.items??null,mode:d.encounter?.mode??null,
   tuneBefore:scores(tuningBefore,d.moves),tuneAfter:scores(tuningAfter,moves??d.moves),
   checkBefore:scores(validationBefore,d.moves),checkAfter:scores(validationAfter,moves??d.moves),
   tuningBefore,tuningAfter,validationBefore,validationAfter};
  plans.push(row);
  console.error(d.id,p.shape??'formation',d.moves,'->',moves??'reject',pass?'KEEP':'BASE',row.tuneBefore[0]+'→'+row.tuneAfter[0],row.checkBefore[0]+'→'+row.checkAfter[0],cells(candidate.mask));
 }
 fs.writeFileSync(process.env.VARIETY_SCREEN||'variety-screen.json',JSON.stringify({cap,streams,plans},null,0)+'\n');
}
if(require.main===module)main();
module.exports={run,scores,budget,accepts,streams,cap};

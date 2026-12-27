/* Three streams: flag on audit, freeze minimum allowance on confirm,
 * accept only meaningful improvement on untouched holdout. No lowering budgets. */
const {scores,cap}=require('./screen.cjs');
const target={normal:[.79,.875],hard:[2/3,.75],expert:[.54,.625]};
function passes(row,moves=row.moves){
 const s=scores(row.runs,moves),n=row.runs.length,[all,core]=target[row.tier];
 return s.wins>=Math.ceil(n*all-1e-8)&&s.policyWins[0]+s.policyWins[1]>=Math.ceil(n*2/3*core-1e-8)&&!s.unresolved&&!s.zeroOpen;
}
function propose(row){
 if(passes(row))return null;
 for(let m=row.moves+1;m<=Math.min(cap,row.moves+6);m++)if(passes(row,m))return m;
 return null;
}
function select(audit,confirm,holdout){
 const ids=audit.filter(r=>!passes(r)).map(r=>r.id);
 if(JSON.stringify(ids)!==JSON.stringify(confirm.map(r=>r.id))||JSON.stringify(ids)!==JSON.stringify(holdout.map(r=>r.id)))throw Error('mismatched independent streams');
 return ids.map((id,i)=>{
  const a=audit[id-1],c=confirm[i],h=holdout[i],proposed=propose(c);
  const after=proposed?scores(h.runs,proposed):h.s;
  const accepted=proposed!==null&&after.wins>=h.s.wins+3&&passes(h,proposed);
  return {id,before:a.moves,proposed,accepted,after:accepted?proposed:a.moves,auditBefore:a.s.wins,auditAfter:scores(a.runs,accepted?proposed:a.moves).wins,confirmBefore:c.s.wins,confirmAfter:scores(c.runs,accepted?proposed:c.moves).wins,holdoutBefore:h.s.wins,holdoutAfter:accepted?after.wins:h.s.wins,holdoutProposed:after.wins};
 });
}
module.exports={passes,propose,select};

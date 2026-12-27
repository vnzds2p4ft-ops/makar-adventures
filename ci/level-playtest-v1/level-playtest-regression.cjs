/* Fixed-seed campaign playtest, independent decision proof and production
 * board recovery. Not a substitute for touch/device/user testing. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),ci=path.resolve(root,'../ci/level-playtest-v1');
const {definition,replay,scores,streams,cap,policies}=require(path.join(ci,'screen.cjs'));
const {passes,select}=require(path.join(ci,'decide.cjs'));
const {audit:recovery}=require(path.join(ci,'recovery.cjs'));
const {runtimeModule,hash}=require(path.resolve(ci,'../obstacle-balance-v1/probe.cjs'));
const {applyLevelPlaytestV1,levelPlaytestV1}=runtimeModule('LevelPlaytestV1');
const before=require(path.resolve(ci,'../level-variety-v1/campaign.json'));
const files=[1,2,3,4].map(i=>require(path.join(ci,'audit-'+i+'.json')));
const audit=files.flatMap(f=>f.rows),confirm=require(path.join(ci,'confirm.json')),holdout=require(path.join(ci,'holdout.json'));
const proof=require(path.join(ci,'decision.json'));
let checks=0,replays=0,auditBefore=0,auditAfter=0,completed=0,unresolved=0,recoveries=0,zero=0;
const eq=(a,b,msg)=>{checks++;assert.deepEqual(a,b,msg);};
const ok=(a,msg)=>{checks++;assert.ok(a,msg);};
for(const file of [...files,confirm,holdout]){eq(file.cap,cap);eq(file.policies,policies);eq(file.params,streams[file.stream]);}
eq(audit.length,200);eq(confirm.rows.length,10);eq(holdout.rows.length,10);
const decisions=select(audit,confirm.rows,holdout.rows);
eq(decisions,proof.decisions);
const accepted=decisions.filter(r=>r.accepted);
eq(accepted.map(r=>[r.id,r.before,r.after]),[[48,10,11],[67,9,10],[145,11,13],[189,13,14]]);
eq(levelPlaytestV1.map(r=>[r[0],r[2]]),accepted.map(r=>[r.id,r.after]));
for(let id=1;id<=200;id++){
 const d=definition(id),a=audit[id-1],t=accepted.find(r=>r.id===id),p=applyLevelPlaytestV1(d,d.encounter);
 eq(id,a.id);eq(hash(d),before[id-1][2],'previous stage '+id);eq(hash(d),a.hash);
 eq(a.moves,d.moves);eq(a.tier,d.tier);eq(a.mode,d.encounter?.mode??null);eq(a.intro,d.encounter?.intro??false);
 eq(a.runs.length,24);eq(a.s,scores(a.runs,d.moves));
 eq(p,{...d,moves:t?.after??d.moves});ok(p.moves>=d.moves&&p.moves<=d.moves+6&&p.moves<=cap);
 if(d.encounter?.intro||id<=10||d.obstacles.some(o=>o.kind==='vine'))eq(p,d,'protected lesson/vine '+id);
 if(t){for(const alt of [{...d,moves:d.moves+1},{...d,hard:!d.hard},{...d,mask:['0000000']},{...d,goals:d.goals.map((g,i)=>i===0?{...g,count:g.count+1}:g)}])eq(applyLevelPlaytestV1(alt,d.encounter),alt,'stale guard '+id);
 eq(applyLevelPlaytestV1(p,p.encounter),p);}
 auditBefore+=a.s.wins;auditAfter+=scores(a.runs,p.moves).wins;completed+=a.s.completed;unresolved+=a.s.unresolved;recoveries+=a.s.recoveries;zero+=a.s.zeroOpen;
 const j=(id-1)%3,i=(id-1)%8;
 eq(replay(d,'audit',policies[j],i),a.runs[j*8+i],'audit replay '+id);replays++;
}
let heldBefore=0,heldAfter=0,confirmBefore=0,confirmAfter=0;
for(const file of [confirm,holdout]){
 for(const r of file.rows){
  const d=definition(r.id);eq(r.hash,hash(d));eq(r.runs.length,48);eq(r.s,scores(r.runs,d.moves));
  for(let j=0;j<3;j++){const i=(r.id+j)%16;eq(replay(d,file.stream,policies[j],i),r.runs[j*16+i],file.stream+' replay '+r.id);replays++;}
  eq(r.s.unresolved,0);eq(r.s.zeroOpen,0);
  const t=accepted.find(x=>x.id===r.id);if(t){const after=scores(r.runs,t.after);if(file.stream==='holdout'){heldBefore+=r.s.wins;heldAfter+=after.wins;ok(passes(r,t.after));}else{confirmBefore+=r.s.wins;confirmAfter+=after.wins;}}
 }
}
eq([auditBefore,auditAfter,completed,unresolved,recoveries,zero],[4371,4379,4788,0,1,0]);
eq([confirmBefore,confirmAfter,heldBefore,heldAfter,replays],[115,142,136,155,260]);
const manual=[...new Set([20,...[...audit,...confirm.rows,...holdout.rows].filter(r=>r.s.completed<r.runs.length||r.s.unresolved>0).map(r=>r.id)])].sort((a,b)=>a-b);
eq(manual,proof.manual);
const cases=recovery(),stats={shuffled:0,regenerated:0,unresolved:0};for(const r of cases)stats[r.status]++;
eq(cases.length,400);eq(stats,proof.recovery);eq(stats.unresolved,0);
const game=fs.readFileSync(path.join(root,'src/screens/GameScreen.ts'),'utf8');
ok(/const spec\s*=\s*preview\s*\?\s*variation\.spec\s*:\s*applyLevelPlaytestV1\(variation\.spec,\s*variation\.encounter\)/.test(game));
ok(game.includes('this.level.reset(spec)'));ok(game.includes('this.obstaclesV2.reset(modeV2, encounter?.items, spec.mask)'));
console.log('Level Playtest 1.0: '+checks+' assertions, 5760 seeded recorded sessions, '+replays+' replay checks, '+cases.length+' real dead-board fixtures; baseline '+auditBefore+'/4800 -> '+auditAfter+'/4800; accepted holdout '+heldBefore+'/192 -> '+heldAfter+'/192; 4 calibrated levels, 8 priority device checks. Offline, not human win rates.');

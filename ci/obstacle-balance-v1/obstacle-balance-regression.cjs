/* Audit the runtime stage, historical baseline, progression, and independently seeded model evidence. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.env.OBSTACLE_BALANCE_ROOT||path.resolve(__dirname,'..'),ci=path.resolve(root,'../ci/obstacle-balance-v1');
const {liveDefinition,play,C,F,O,P,runtimeModule}=require(path.join(ci,'probe.cjs'));
const {applyObstacleBalanceV1,obstacleBalanceV1}=runtimeModule('ObstacleBalanceV1');
const {MakarLevel}=runtimeModule('MakarLevel');
const data=JSON.parse(fs.readFileSync(path.join(ci,'evidence.json'),'utf8')), rows=new Map(data.levels.map(r=>[r.id,r]));
const changed=[],intros=new Map(),knownKinds=new Set(),mixes=new Set(),tiers={normal:0,hard:0,expert:0};
let encounters=0,legacy=0,checks=0,priorIntro=0,screened=0,cap=0,before=0,after=0;
const eq=(a,b,msg)=>{checks++;assert.deepEqual(a,b,msg);},ok=(a,msg)=>{checks++;assert.ok(a,msg);};
for(let id=1;id<=200;id++){
 const old=liveDefinition(id),e=old.encounter, snapshot=JSON.stringify(old),actual=applyObstacleBalanceV1(old,e),r=rows.get(id);tiers[old.tier]++;
 eq(JSON.stringify(old),snapshot,'no input mutation '+id);
 if(!e){legacy++;eq(actual,old);ok(!r);C.validateLevel(old);continue;}
 encounters++;
 eq([e.mode,old.moves,old.tier,e.intro,e.mixed,old.goals],[r.mode,r.before,r.tier,r.intro,r.mixed,r.goals],id+' exact baseline');
 eq(actual,{...old,moves:r.moves},id+' final definition');
 eq(applyObstacleBalanceV1(old),old,'isolated QA or unrecognized encounter');
 eq(applyObstacleBalanceV1({...old,id:0},e).moves,old.moves);
 const custom={...old,moves:old.moves+1};eq(applyObstacleBalanceV1(custom,e),custom);
 const wrong={...old,goals:old.goals.map((g,i)=>i===0?{...g,count:g.count+1}:g)};eq(applyObstacleBalanceV1(wrong,e),wrong);
 eq(applyObstacleBalanceV1(old,{...e,items:[]}),old);
 eq(applyObstacleBalanceV1(old,{...e,mode:'unrecognized'}),old);
 ok(actual.moves>=9&&actual.moves<=48);
 const field=new F.ObstacleField2508(p=>p.row>=0&&p.row<9&&p.column>=0&&p.column<7);field.reset(e.items);
 ok(field.snapshot().length===e.items.length);ok(old.goals.length<=4);
 if(e.intro){
  if(priorIntro)ok(id-priorIntro===3||id-priorIntro===4);
  priorIntro=id;ok(!intros.has(e.mode));intros.set(e.mode,id);eq(old.tier,'normal');ok(actual.moves>=old.moves);
  for(const o of e.items)knownKinds.add(o.kind);
 }else if(e.mixed){mixes.add(e.mode);for(const o of e.items)ok(knownKinds.has(o.kind),id+' introduces '+o.kind+' inside a mixed level');}
 else ok(intros.has(e.mode)&&intros.get(e.mode)<id);
 if(r.before!==r.moves){changed.push(id);eq(e.items,r.items);ok(actual.moves!==old.moves);}
 const level=new MakarLevel();level.reset(actual);eq(level.moves,r.moves);eq(level.remaining,actual.goals.map(g=>g.count));
 for(const g of actual.goals)for(let n=0;n<g.count;n++)level.collect(g.name);
 eq(level.outcome(),'win');
 eq(r.tuning.trials,48);eq(r.final.trials,16);
 for(const s of [r.tuning,r.final]){
  ok(s.before>=0&&s.before<=s.trials&&s.after>=0&&s.after<=s.trials);
  ok(s.capped>=0&&s.capped<=s.trials);screened+=s.trials;cap+=s.capped;
 }
 before+=r.final.before;after+=r.final.after;
 // Replay the independent evidence on every changed level and the rejected proposal.
 if(r.before!==r.moves||r.rejected){
  const results=[];
  for(const policy of ['skilled','casual'])for(let i=0;i<8;i++)results.push(play(old,(Math.imul(id,100003)+851729+i+(policy==='casual'?362437:17))>>>0,policy,data.cap));
  const pass=m=>results.filter(x=>x.status==='win'&&x.used<=m).length;
  eq(pass(r.before),r.final.before,'independent baseline replay '+id);eq(pass(r.moves),r.final.after,'independent delta replay '+id);
  if(r.rejected){eq(pass(r.rejected.proposed),r.rejected.validationPass);ok(r.rejected.validationPass<r.rejected.baselinePass);}
  else if(r.moves<r.before)ok(r.final.after/r.final.trials>=.85,'tightening needs held-out floor');
  else ok(r.final.after>=r.final.before&&r.moves>r.before);
 }
}
eq(changed,[33,40,71,83,157,188]);eq(obstacleBalanceV1.map(r=>r[0]),changed);
eq([encounters,legacy,intros.size,mixes.size],[105,95,47,12]);eq(tiers,{normal:140,hard:48,expert:12});
eq(screened,6720);eq(cap,2);eq(before,after,'validation aggregate pass count retained');
const source=fs.readFileSync(path.join(root,'src/screens/GameScreen.ts'),'utf8');
ok(/const curveSpec\s*=\s*preview\s*\?\s*levelBalanceSpec\s*:\s*applyDifficultyCurveV1\(/.test(source));
ok(/const spec\s*=\s*preview\s*\?\s*curveSpec\s*:\s*applyObstacleBalanceV1\(curveSpec,\s*encounter\)/.test(source));
ok(source.includes('this.level.reset(spec)'));ok(source.includes('this.obstaclesV2.reset(modeV2, encounter?.items)'));
console.log('Obstacle Balance 1.0: '+checks+' assertions; '+encounters+' V2 fields and '+legacy+' legacy definitions, '+screened+' seeded screen runs, '+changed.length+' move-only deltas, '+cap+' capped model runs; held-out '+before+'/'+(encounters*16)+' -> '+after+'/'+(encounters*16)+'. Not human win rates; no QA or mechanics changes.');

/* Fixed campaign level-design plan + independent paired simulation evidence. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),ci=path.resolve(root,'../ci/level-design-v1');
const {play,hash,runtimeModule,C,F}=require(path.resolve(ci,'../obstacle-balance-v1/probe.cjs'));
const {base,seed}=require(path.join(ci,'screen.cjs'));
const {applyLevelDesignV1,levelDesignV1}=runtimeModule('LevelDesignV1');
const {MakarLevel}=runtimeModule('MakarLevel'),{ObstacleState}=runtimeModule('ObstacleState');
const {chapterForLevel}=runtimeModule('PaintingAdventure'),{liveTutorialForLevel}=runtimeModule('LiveTutorial');
const v=JSON.parse(fs.readFileSync(path.join(ci,'vine-validation.json'),'utf8'));
const camp=JSON.parse(fs.readFileSync(path.join(ci,'campaign-validation.json'),'utf8'));
const proposal=JSON.parse(fs.readFileSync(path.join(ci,'proposal.json'),'utf8'));
const proof=new Map(v.affected.map(r=>[r.id,r])),q=base(18).encounter;
let checks=0,legacy=0,encounters=0,oldTotal=0,newTotal=0,completed=0,n=0,replays=0,campOld=0,campNew=0;
const changed=[],stages=[],vineIds=[],chapters=Array(6).fill(0),tiers={normal:0,hard:0,expert:0};
const eq=(a,b,msg)=>{checks++;assert.deepEqual(a,b,msg);},ok=(x,msg)=>{checks++;assert.ok(x,msg);};
function score(rows,moves){
 const h=v.validation.trialsPerPolicy,test=r=>r[0]==='win'&&r[1]<=moves;
 return {wins:rows.filter(test).length,skilled:rows.slice(0,h).filter(test).length,casual:rows.slice(h).filter(test).length,completed:rows.filter(r=>r[0]==='win').length};
}
function replay(d,policy,i,expected){
 const r=play(d,seed(d.id,v.validation.offset,i,policy),policy,v.cap);
 eq([r.status,r.used,r.remaining,r.openings,r.reshuffles],expected,'independent replay '+d.id+' '+policy+' '+i);replays++;
}
for(let id=1;id<=200;id++){
 const d=base(id),snapshot=JSON.stringify(d),p=applyLevelDesignV1(d,d.encounter),r=camp.campaign[id-1],row=proof.get(id);
 eq(r[0],id);eq(r[1],d.tier);eq(r[2],d.encounter?.mode??null);eq(r[3],d.encounter?.intro??false);eq(r[4],d.encounter?.mixed??false);
 eq(r[5],d.moves);eq(r[6],p.moves);eq(r[7],hash(d),id+' archived baseline');eq(r[8],hash(p),id+' final authored definition');
 eq(JSON.stringify(d),snapshot,'no mutation');eq(p.hard,d.hard);eq(p.tier,d.tier);eq(p.mask,d.mask);eq(p.goals,d.goals);
 eq(p.encounter,d.encounter);eq(p.obstacles.map(({hp,...o})=>o),d.obstacles.map(({hp,...o})=>o),'same obstacle positions/kinds');
 ok(p.moves>=9&&p.moves<=48);ok(r[10]>=0&&r[10]<=r[11]&&r[11]<=8);campOld+=r[9];campNew+=r[10];tiers[p.tier]++;chapters[chapterForLevel(id)-1]++;
 if(d.encounter){
  encounters++;eq(p,d,'all V2 levels unchanged');
  const field=new F.ObstacleField2508(x=>x.row>=0&&x.row<9&&x.column>=0&&x.column<7);field.reset(d.encounter.items);
  eq(field.snapshot().length,d.encounter.items.length);
 }else{
  legacy++;const validated=C.validateLevel(p);eq(validated.moves,p.moves);eq(validated.obstacles,p.obstacles);
 }
 const counter=new MakarLevel();counter.reset(p);eq(counter.moves,p.moves);eq(counter.remaining,p.goals.map(g=>g.count));
 counter.spendMove(false);eq(counter.moves,p.moves);counter.spendMove(true);eq(counter.moves,p.moves-1);
 for(const g of p.goals)for(let i=0;i<g.count;i++)counter.collect(g.name);
 eq(counter.outcome(),'win');
 if(!d.obstacles.some(o=>o.kind==='vine')){eq(p,d);ok(!row);continue;}
 vineIds.push(id);ok(row);eq(row.before,d.moves);eq(row.moves,p.moves);eq(row.tier,d.tier);eq(row.hard,d.hard);
 eq(row.mask,d.mask??null);eq(row.goals,d.goals);eq(row.obstacles,d.obstacles);eq(row.afterObstacles,p.obstacles);
 const old=row.baselineRuns,next=row.designRuns??old;
 eq(old.length,64);eq(next.length,64);
 eq(score(old,d.moves),row.beforeScore);eq(score(next,p.moves),row.afterScore);
 ok(row.afterScore.wins>=row.beforeScore.wins);ok(row.afterScore.completed===64);
 oldTotal+=row.beforeScore.wins;newTotal+=row.afterScore.wins;completed+=row.afterScore.completed;n+=old.length;
 // Independently reproduce both policies and two samples per policy in the
 // permanent gate, while scoring all 64 recorded trials above.
 for(const [j,policy] of ['skilled','casual'].entries())for(const i of [0,17]){
  const k=j*v.validation.trialsPerPolicy+i;
  replay(d,policy,i,old[k]);if(row.designRuns)replay(p,policy,i,next[k]);
 }
 const planned=proposal[id];
 if(!planned){eq(p,d);continue;}
 changed.push(id);eq(p.moves,planned.moves);ok(p.moves>d.moves);
 // Refuse stale costs, edited goals or cells, different hard flag/mask, custom
 // boards and any supplied encounter. Numbered campaign QA uses the same design.
 for(const bad of [{...d,id:0},{...d,moves:d.moves+1},{...d,hard:!d.hard},{...d,mask:['1111111']},
  {...d,goals:d.goals.map((g,i)=>i===0?{...g,count:g.count+1}:g)},
  {...d,obstacles:d.obstacles.map((o,i)=>i===0?{...o,hp:o.hp===1?2:1}:o)}])eq(applyLevelDesignV1(bad),bad,'reject alternate definition '+id);
 eq(applyLevelDesignV1(d,q),d);eq(applyLevelDesignV1(p),p,'idempotent');
 if(planned.hp){
  stages.push(id);eq(p.obstacles.map(o=>o.hp),planned.hp);ok(p.obstacles.every(o=>o.kind==='vine'&&o.hp>=1&&o.hp<=3));
  const state=new ObstacleState();state.reset(p.obstacles);
  for(const o of p.obstacles){
   ok(state.isFrozen(o));ok(state.iceMatchable(o));
   const adjacent={row:o.row,column:o.column+1};const hit=state.hit(adjacent,false,new Set());
   // A neighboring vine may itself be hit, but cannot damage this carrier.
   ok(!hit.damaged.some(x=>x.row===o.row&&x.column===o.column));
   state.reset(p.obstacles);
  }
 }else eq(p.obstacles,d.obstacles);
}
eq(changed,[8,9,16,17,25,51,91,103]);eq(levelDesignV1.map(r=>r[0]),changed);eq(stages,[8,17]);
eq(vineIds,[8,9,16,17,25,51,52,91,93,94,103,108,120,129]);eq([legacy,encounters],[95,105]);eq(chapters,[30,30,30,30,30,50]);eq(tiers,{normal:140,hard:48,expert:12});
eq([oldTotal,newTotal,completed,n],[618,842,896,896]);eq([campOld,campNew],[1502,1525]);
const intro=applyLevelDesignV1(base(8));
eq(new Set(intro.obstacles.map(o=>o.hp)).size,3);
const lesson=liveTutorialForLevel(intro,C.campaignLevel,{},false,false);
eq(lesson.id,'vine');ok(lesson.text.includes('опутанной фишкой'));
eq(base(9).obstacles.every(o=>o.hp===3),true,'full-strength followup');
const game=fs.readFileSync(path.join(root,'src/screens/GameScreen.ts'),'utf8');
ok(/const obstacleSpec\s*=\s*preview\s*\?\s*curveSpec\s*:\s*applyObstacleBalanceV1\(curveSpec,\s*encounter\)/.test(game));
ok(/const spec\s*=\s*preview\s*\?\s*obstacleSpec\s*:\s*applyLevelDesignV1\(obstacleSpec,\s*encounter\)/.test(game));
ok(game.includes('this.level.reset(spec)'));ok(game.includes('this.obstacles.reset(spec.obstacles)'));
console.log('Level Design 1.0: '+checks+' checks, 200 campaign definitions, 14 vine fields, 8 move changes, 2 stage sets, '+replays+' validation replays, independent vine screen '+oldTotal+'/'+n+' -> '+newTotal+'/'+n+'; campaign screen '+campOld+'/1600 -> '+campNew+'/1600. Offline model, not human win rates.');

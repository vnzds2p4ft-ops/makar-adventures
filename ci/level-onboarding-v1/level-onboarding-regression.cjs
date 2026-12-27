/** Actual campaign introductions, persisted acknowledgements and legal priority hints. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),ci=path.resolve(root,'../ci');
const {runtimeModule,hash}=require(path.join(ci,'obstacle-balance-v1/probe.cjs'));
const {definition}=require(path.join(ci,'level-playtest-v1/screen.cjs'));
const {applyLevelPlaytestV1}=runtimeModule('LevelPlaytestV1');
const {selectOnboardingLesson,acknowledgeOnboardingLesson,v2Onboarding,legacyOnboarding}=runtimeModule('LevelOnboardingV1');
const {loadLiveTutorial,LIVE_TUTORIAL_KEY}=runtimeModule('LiveTutorial');
const {findSmartHint}=runtimeModule('SmartHints'),U=runtimeModule('Match3Utility');
const {ObstacleState}=runtimeModule('ObstacleState'),{recoverDeadBoard}=runtimeModule('BoardRecovery');
const {obstacleRule,acceptsObstacleImpact}=runtimeModule('ObstacleRules2508');
const campaign=require(path.join(ci,'level-variety-v1/campaign.json'));
const changes=require(path.join(ci,'level-playtest-v1/decision.json')).decisions.filter(r=>r.accepted);
const storage=()=>{const values=new Map();return {getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};};
const store=storage(),types=[1,2,3,4],first=new Map(),lessons=[],v2=new Set(),legacy=new Set(),stage=new Set();
let checks=0,hintCases=0,preferredAvailable=0;
const eq=(a,b,m)=>{checks++;assert.deepEqual(a,b,m);},ok=(x,m)=>{checks++;assert.ok(x,m);};
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const expectedStages=[1,2,3,4,5,7,9,11,13,15];
function desiredExists(grid,movable,blocked,desired){
 if(!desired)return false;
 const copy=U.match3CloneGrid(grid);
 for(let row=0;row<9;row++)for(let column=0;column<7;column++){
  const a={row,column};if(!movable(a)||!types.includes(copy[row][column]))continue;
  for(const b of [{row:row+1,column},{row,column:column+1}]){
   if(!types.includes(copy[b.row]?.[b.column])||!movable(b)||copy[row][column]===copy[b.row][b.column])continue;
   U.match3SwapPieces(copy,a,b);
   const found=U.match3GetGroups(copy,types,[a,b],3,blocked,movable).some(g=>g.bonus&&desired.includes(g.bonus)&&g.cells.some(p=>U.match3ComparePositions(p,a)||U.match3ComparePositions(p,b)));
   U.match3SwapPieces(copy,a,b);if(found)return true;
  }
 }
 return false;
}
for(let id=1;id<=200;id++){
 const base=definition(id),d=applyLevelPlaytestV1(base,base.encounter),snapshot=hash(d);
 eq(hash(base),campaign[id-1][2]);eq(d.moves,changes.find(x=>x.id===id)?.after??base.moves);
 eq(selectOnboardingLesson(d,d.encounter,store,true,false),undefined);
 eq(selectOnboardingLesson(d,d.encounter,store,false,true),undefined);
 if(!d.encounter)for(const o of d.obstacles)if(!first.has(o.kind))first.set(o.kind,id);
 const lesson=selectOnboardingLesson(d,d.encounter,store);
 if(d.encounter?.intro){
  ok(lesson,'missing V2 introduction '+id);eq(lesson.id,'campaign-obstacle-'+d.encounter.mode);
  eq(lesson.art.length,1);ok(d.encounter.items.some(o=>o.kind===lesson.art[0].v2));v2.add(d.encounter.mode);
  ok(lesson.text.length<=150);
  const art=lesson.art[0];
  if(art.cue==='bonus'){ok(acceptsObstacleImpact(art.v2,0,true));ok(!acceptsObstacleImpact(art.v2,1,false));}
  if(art.cue==='on'&&!['magicWater','atlantisHeart'].includes(art.v2))eq(obstacleRule(art.v2).hit,'direct');
 }else if(d.encounter)eq(lesson,undefined);
 else if(legacyOnboarding[id]){
  ok(lesson,'missing real legacy first introduction '+id);
  eq(lesson.art.map(x=>x.legacy),legacyOnboarding[id].map(x=>x[1]));
  for(const a of lesson.art){eq(first.get(a.legacy),id,'first actual obstacle '+a.legacy);legacy.add(a.legacy);}
  if(id===54)eq(lesson.acknowledge,['vegetation','generator']);
  if(id===8){ok(lesson.text.includes('Соседняя комбинация не'));eq(lesson.art[0].cue,'on');}
 }else if(expectedStages.includes(id)){ok(lesson,'missing basic lesson '+id);stage.add(id);}
 else eq(lesson,undefined);
 if(lesson){
  ok(lesson.text.length<=200);ok(!lessons.some(x=>x[1]===lesson.id));lessons.push([id,lesson.id]);
  if(lesson.recipe){const g=U.match3GetGroups(lesson.recipe.map(r=>[...r].map(Number)),types);eq(g.length,1);eq(g[0].bonus,lesson.bonus);}
  if(lesson.guideFirstMove){
   const old=Math.random,state=new ObstacleState();state.reset(d.obstacles);
   const movable=p=>!state.isFrozen(p),blocked=p=>state.isFrozen(p)&&!state.iceMatchable(p);
   try{for(let i=0;i<24;i++){Math.random=rng(id*173123+i+23937);
    let grid=U.match3CreateGrid(9,7,types,d.mask);grid=recoverDeadBoard(grid,types,Math.random,p=>!movable(p),blocked)?.grid??grid;
    const before=JSON.stringify(grid),preferred=lesson.preferredBonuses;
    const hint=findSmartHint(grid,types,[],()=>true,()=>0,movable,true,blocked,preferred);
    ok(hint&&hint.to,'no legal tutorial hint '+id);ok(movable(hint.from)&&movable(hint.to));eq(Math.abs(hint.from.row-hint.to.row)+Math.abs(hint.from.column-hint.to.column),1);
    if(desiredExists(grid,movable,blocked,preferred)){ok(preferred.includes(hint.bonus),'ignored available recipe');preferredAvailable++;}
    const swapped=U.match3CloneGrid(grid);U.match3SwapPieces(swapped,hint.from,hint.to);
    ok(U.match3GetGroups(swapped,types,[hint.to,hint.from],3,blocked,movable).some(g=>g.cells.some(p=>U.match3ComparePositions(p,hint.to)||U.match3ComparePositions(p,hint.from))));
    eq(JSON.stringify(grid),before);hintCases++;
   }}finally{Math.random=old;}
  }
  acknowledgeOnboardingLesson(store,lesson);eq(selectOnboardingLesson(d,d.encounter,store),undefined,'no repeated lesson '+id);
 }
 eq(hash(d),snapshot,'read-only lesson '+id);
}
eq([...stage],expectedStages);eq(v2.size,47);eq(Object.keys(v2Onboarding).length,47);eq(legacy.size,12);eq(lessons.length,68);eq(hintCases,144);ok(preferredAvailable>0);
for(const [kind,id] of first)if(kind!=='key')ok(legacy.has(kind),'unknown legacy first '+id+' '+kind);
const visits=storage();visits.setItem(LIVE_TUTORIAL_KEY,JSON.stringify({vegetation:true}));
const d=definition(54),l=selectOnboardingLesson(d,undefined,visits);eq(l.id,'generator');eq(l.acknowledge,['generator']);acknowledgeOnboardingLesson(visits,l);eq(loadLiveTutorial(visits).generator,true);
const old=storage();old.setItem(LIVE_TUTORIAL_KEY,'{"match":true,"colorLock":true}');
eq(selectOnboardingLesson(definition(1),undefined,old),undefined);eq(selectOnboardingLesson(definition(48),undefined,old),undefined);
old.setItem(LIVE_TUTORIAL_KEY,'not-json');ok(selectOnboardingLesson(definition(1),undefined,old));
const firstSwap=[[1,2,1],[3,1,4]];eq(U.match3GetGroups(firstSwap,types).length,0);U.match3SwapPieces(firstSwap,{row:0,column:1},{row:1,column:1});eq(U.match3GetGroups(firstSwap,types).length,1);
const ui=fs.readFileSync(path.join(root,'src/ui/LiveTutorialWindow.ts'),'utf8'),game=fs.readFileSync(path.join(root,'src/screens/GameScreen.ts'),'utf8');
ok(ui.includes('v2GoalTexture(art.v2)'));ok(ui.includes('sample.altarOrder.map(fieldChipForColor)'));ok(ui.includes('drawFirstSwap()'));ok(ui.includes('eaterTexture(3)'));ok(ui.includes('drawOnboardingArt(lesson.art, goalArt, items)'));
ok(game.includes('this.onboardingBonuses'));ok(/if \(tutorialTicket !== this.attempt \|\| this.finished \|\| !this.tutorial.visible\) return/.test(game));ok(game.includes('acknowledgeOnboardingLesson(this.tutorialStore(), lesson)'));
console.log('Level Onboarding 1.0: '+checks+' checks; 68 one-time cards: 10 basic, 11 legacy (12 kinds), 47 V2; '+hintCases+' legal opening hints, '+preferredAvailable+' available exact recipe choices; all 200 definitions unchanged. Visual touch/device QA pending.');

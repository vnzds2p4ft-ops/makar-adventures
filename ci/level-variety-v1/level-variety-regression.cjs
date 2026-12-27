/* Check frozen plans, evidence, original campaign, active mask integration. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),ci=path.resolve(root,'../ci/level-variety-v1');
const {play,hash,runtimeModule,C,F,P}=require(path.resolve(ci,'../obstacle-balance-v1/probe.cjs'));
const {current,draft,on,cells,shapes}=require(path.join(ci,'geometry.cjs'));
const {budget,accepts,scores,streams,cap}=require(path.join(ci,'screen.cjs'));
const {seed}=require(path.resolve(ci,'../level-design-v1/screen.cjs'));
const {applyLevelVarietyV1,levelVarietyV1}=runtimeModule('LevelVarietyV1');
const {validBoardMask}=runtimeModule('BoardShape'),{match3CreateGrid,VOID_CELL}=runtimeModule('Match3Utility'),{MakarLevel}=runtimeModule('MakarLevel');
const evidence=[1,2].map(i=>require(path.join(ci,'evidence-'+i+'.json')));
const proof=new Map(evidence.flatMap(e=>e.plans).map(p=>[p.id,p]));
const previous=require(path.resolve(ci,'../level-design-v1/campaign-validation.json')).campaign;
const campaign=require(path.join(ci,'campaign.json'));
const drafts=new Map(draft().map(p=>[p.id,p]));
let checks=0,plays=0,changed=0,shaped=0,forms=0,allowances=0,lessons=0,vines=0,baseWins=0,newWins=0,baseFull=0,newFull=0,bs=0,ns=0,bmax=0,nmax=0;
const seenBefore=new Set(),seenAfter=new Set();
const eq=(a,b,m)=>{checks++;assert.deepEqual(a,b,m);},ok=(a,m)=>{checks++;assert.ok(a,m);};
const pos=(row,column)=>({row,column});
const unlocated=({row,column,...o})=>o;
function connected(mask){
 const active=Array.from({length:63},(_,i)=>pos(i/7|0,i%7)).filter(p=>on(mask,p)),seen=new Set(),q=[active[0]];
 while(q.length){const p=q.pop(),key=p.row*7+p.column;if(seen.has(key))continue;seen.add(key);
 for(const [dr,dc] of [[0,1],[0,-1],[1,0],[-1,0]]){const n=pos(p.row+dr,p.column+dc);if(on(mask,n))q.push(n);}}
 return seen.size===active.length;
}
for(const e of evidence){eq(e.cap,cap);eq(e.streams,streams);}
for(let id=1;id<=200;id++){
 const d=current(id),snapshot=JSON.stringify(d),r=proof.get(id),variation=applyLevelVarietyV1(d,d.encounter),p={...variation.spec,encounter:variation.encounter};
 eq(hash(d),previous[id-1][8],'prior campaign '+id);eq(campaign[id-1],[id,hash(d),hash(p)],'frozen final '+id);eq(JSON.stringify(d),snapshot);
 eq(p.goals,d.goals);eq(p.obstacles,d.obstacles);eq(p.hard,d.hard);eq(p.tier,d.tier);
 if(d.encounter){eq({...p.encounter,items:undefined},{...d.encounter,items:undefined});eq(p.encounter.items.map(unlocated),d.encounter.items.map(unlocated));
 const f=new F.ObstacleField2508(x=>on(p.mask,x));f.reset(p.encounter.items);eq(f.snapshot().length,p.encounter.items.length);
 }else{eq(p.encounter,undefined);const valid=C.validateLevel(p);eq(valid.moves,p.moves);eq(valid.mask,p.mask);}
 const counter=new MakarLevel();counter.reset(p);eq(counter.moves,p.moves);eq(counter.remaining,p.goals.map(g=>g.count));
 if(d.encounter?.intro){lessons++;eq(hash(p),hash(d));}if(d.obstacles.some(o=>o.kind==='vine')){vines++;eq(hash(p),hash(d));}if(id<=10)eq(hash(p),hash(d));
 if(cells(d.mask)===63){baseFull++;bmax=Math.max(bmax,++bs);}else{bs=0;seenBefore.add(d.mask.join(''));}
 if(cells(p.mask)===63){newFull++;nmax=Math.max(nmax,++ns);}else{ns=0;seenAfter.add(p.mask.join(''));ok(validBoardMask(p.mask));}
 const grid=match3CreateGrid(9,7,[1,2,3,4],p.mask);
 for(let row=0;row<9;row++)for(let column=0;column<7;column++)eq(grid[row][column]===VOID_CELL,!on(p.mask,pos(row,column)),'playable cell '+id);
 if(!r){ok(!drafts.has(id));eq(hash(p),hash(d));continue;}
 const candidate=drafts.get(id).candidate;
 eq(hash(d),r.baseHash);eq(candidate.mask??null,r.mask);eq(candidate.encounter?.items??null,r.items);
 eq(r.tuningBefore.length,24);eq(r.tuningAfter.length,24);eq(r.validationBefore.length,32);eq(r.validationAfter.length,32);
 eq(budget(d,r.tuningBefore,r.tuningAfter)??null,r.moves);
 eq(accepts(d,r.validationBefore,r.validationAfter,r.moves??undefined),r.accepted);
 eq(scores(r.tuningBefore,d.moves),r.tuneBefore);eq(scores(r.tuningAfter,r.moves??d.moves),r.tuneAfter);
 eq(scores(r.validationBefore,d.moves),r.checkBefore);eq(scores(r.validationAfter,r.moves??d.moves),r.checkAfter);
 for(const [j,policy] of ['skilled','casual'].entries()){
  const stream=streams.validation,i=0,k=j*stream.n;
  for(const [level,expected] of [[d,r.validationBefore[k]],[candidate,r.validationAfter[k]]]){
   const result=play(level,seed(id,stream.offset,i,policy),policy,cap);
   eq([result.status==='win'?result.used:0,result.openings,result.remaining],expected,'paired replay '+id+' '+policy);plays++;
  }
 }
 eq(hash(p),r.finalHash);
 if(!r.accepted){eq(hash(p),hash(d));continue;}
 changed++;if(p.mask){shaped++;ok(connected(p.mask));ok(cells(p.mask)>=49);}if(r.items)forms++;if(p.moves>d.moves)allowances++;
 ok(p.moves>=d.moves&&p.moves<=Math.min(cap,d.moves+4));eq(p.moves,r.moves);
 baseWins+=r.checkBefore[0];newWins+=r.checkAfter[0];
 eq(applyLevelVarietyV1(p,p.encounter),{spec:p,encounter:p.encounter},'guard idempotence');
 for(const alternate of [{...d,moves:d.moves+1},{...d,hard:!d.hard},{...d,mask:['1111111']},{...d,goals:d.goals.map((o,i)=>i===0?{...o,count:o.count+1}:o)}])eq(applyLevelVarietyV1(alternate,d.encounter),{spec:alternate,encounter:d.encounter},'guard alternate '+id);
 if(d.encounter){const alternate={...d.encounter,intro:true};eq(applyLevelVarietyV1(d,alternate),{spec:d,encounter:alternate});}
}
eq([proof.size,changed,shaped,forms,allowances,lessons,vines],[67,60,46,33,18,47,14]);eq(levelVarietyV1.map(r=>r[0]),[...proof.values()].filter(r=>r.accepted).map(r=>r.id));
eq([baseFull,newFull,bmax,nmax,seenBefore.size,seenAfter.size],[172,126,83,7,5,19]);eq([baseWins,newWins,plays],[1841,1844,268]);
const Pmod=runtimeModule('ObstaclePreview2509'),adapter=new Pmod.ObstaclePreviewAdapter(()=>{});
const mask=[...shapes.slot],gap=pos(4,3),origin=pos(4,2),target=pos(4,4);
adapter.reset('water',[{...origin,kind:'magicWater',value:1}],mask);
adapter.bonusPlan(origin,[gap,target]);adapter.hit(gap,true);adapter.hit(target,true);
ok(!adapter.field.obstacleAt(gap,'magicWater'));ok(adapter.field.obstacleAt(target,'magicWater'));
const wind={...pos(4,1),kind:'windTotem',value:2,direction:'right'};
adapter.reset('wind',[wind],mask);mask[4]='1111111';adapter.match([pos(4,0)],new Set());
eq(adapter.takeGusts()[0]?.cells,[origin],'ray stops at gap; input mask cloned');
adapter.reset('wind',[wind]);adapter.match([pos(4,0)],new Set());eq(adapter.takeGusts()[0]?.cells,[2,3,4,5,6].map(c=>pos(4,c)));
adapter.reset('storm',[{...origin,kind:'stormCrystal',value:2}],shapes.slot);adapter.hit(origin,true);eq(adapter.takeStrikes()[0]?.cells,[pos(3,1),pos(5,1)]);
assert.throws(()=>adapter.reset('crate',[{...gap,kind:'crate',value:1}],shapes.slot));checks++;
adapter.reset('crate',[{...gap,kind:'crate',value:1}]);ok(adapter.field.obstacleAt(gap,'crate'));
const game=fs.readFileSync(path.join(root,'src/screens/GameScreen.ts'),'utf8');
ok(/const variation\s*=\s*preview\s*\?\s*\{\s*spec:\s*designSpec,\s*encounter\s*\}\s*:\s*applyLevelVarietyV1\(designSpec,\s*encounter\)/.test(game));
ok(game.includes('this.obstaclesV2.reset(modeV2, encounter?.items, spec.mask)'));ok(game.includes('this.level.reset(spec)'));
console.log('Level Variety 1.0: '+checks+' checks, 200 campaign definitions, 60 changed, 46 new silhouettes, 33 formations, 18 move allowances, '+plays+' held-out replays; accepted layouts '+baseWins+'/1920 -> '+newWins+'/1920 offline, not real player win rates.');

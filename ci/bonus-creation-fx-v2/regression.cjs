const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript'),Module=require('node:module');
const tr=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
Module._extensions['.ts']=(m,f)=>m._compile(tr(fs.readFileSync(f,'utf8')),f);
const C=require('../src/ui/BonusCreationV2.ts'),F=require('../src/ui/BonusFormationMotion.ts');
const names=['special-row','special-column','special-blast','special-tnt','special-colour','special-snitch-gold','special-snitch-green'];
let checks=0;const check=(ok,msg)=>{assert.ok(ok,msg);checks++;};
const close=(a,b)=>Math.abs(a-b)<1e-9;
const motion=(name)=>({elapsed:0,turns:0,expectsFall:true,pendingGravity:true,creationV2:C.creationProfile(name),rigid3d:true});
for(const name of names){
 const p=C.creationProfile(name);check(p.duration>=240&&p.duration<=340&&p.peak<=1.2&&p.lift<=.14,'compact profile '+name);
 for(let i=0;i<=100;i++){
  const pose=C.creationPose(p,i/100,false),prev=C.creationPose(p,Math.max(0,(i-1)/100),false);
  check(pose.turns>=prev.turns&&pose.turns<=1&&pose.size<=p.peak+1e-9&&pose.size>=.52&&pose.lift<=p.lift+1e-9&&pose.readyForFall,'one local yaw, no readiness wait');
  check(pose.origin>=0&&pose.origin<=.48+1e-9&&pose.wind===0,'no duplicate smoke or vortex');
 }
 const end=C.creationPose(p,1,false);
 check(end.done&&end.turns===1&&end.size===1&&end.lift===0&&end.tilt===0&&end.glow===0&&end.origin===0,'exact original idle');
 for(const hz of [30,60,90,120]){
  const m=motion(name);let frames=0,pose,last=0;
  do{pose=F.advanceFormation(m,1000/hz,false);check(pose.turns>=last&&pose.readyForFall,'same motion at every frame rate');last=pose.turns;frames++;}while(!pose.done&&frames<100);
  check(pose.done&&frames*1000/hz>=p.duration-1e-8&&frames*1000/hz<p.duration+1000/hz+1e-8,'bounded stationary creation with no gravity decision');
 }
 for(const before of [0,10,50,100,150,200,p.duration-1]){
  if(before>=p.duration)continue;
  for(const duration of [90,160,240,350,560]){
   const m=motion(name);
   for(let t=0;t<before;t+=10)F.advanceFormation(m,Math.min(10,before-t),false);
   const old=F.advanceFormation(m,0,false);
   F.beginFormationFall(m,duration,true);
   const first=F.advanceFormation(m,0,false);
   for(const k of ['turns','size','lift','tilt','origin','glow'])check(close(first[k],old[k]),'translation begins at exact current model pose');
   let last=first.turns;
   for(let i=0;i<=30;i++){
    m.fall.elapsed=duration*i/30;
    const q=F.advanceFormation(m,17,false);
    check(q.turns>=last-1e-9&&q.size<=p.peak+1e-9&&q.readyForFall,'driven pose continuous and compact');last=q.turns;
    if(i<30)check(!q.done,'model remains attached until real translation contact');
    else check(q.done&&q.turns===1&&q.size===1&&q.lift===0&&q.glow===0,'same exact landing at every distance');
   }
  }
 }
 const r=motion(name);let last;
 for(let i=0;i<9;i++){last=F.advanceFormation(r,10,true);check(last.turns===0&&last.lift===0&&last.glow===0&&last.wind===0&&last.origin===0,'reduced motion has no FX');}
 check(last.done&&last.size===1,'reduced stationary birth completes in 90ms');
}
check(C.creationProfile(names[0]).contact[0]>C.creationProfile(names[0]).contact[1]*2&&C.creationProfile(names[1]).contact[1]>C.creationProfile(names[1]).contact[0],'directional spear contact');
check(C.creationProfile(names[5]).colour!==C.creationProfile(names[6]).colour,'two scarab colours remain distinct');
for(const reduced of [false,true]){
 let last={travel:0,scale:1,alpha:1};
 for(let i=0;i<=100;i++){const q=C.creationGatherPose(i/100,reduced);check(q.travel>=last.travel&&q.scale<=last.scale&&q.alpha<=last.alpha&&q.alpha>=0&&q.scale>0,'matched chips flow inward without reverse');last=q;}
 check(last.travel===1&&last.scale<.4&&last.alpha<.6,'exact convergence');
}
function method(file,cls,name,bindings={}){
 const source=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true),klass=source.statements.find(x=>ts.isClassDeclaration(x)&&x.name?.text===cls),m=klass.members.find(x=>ts.isMethodDeclaration(x)&&x.name.getText(source)===name);
 const prefix=m.modifiers?.some(x=>x.kind===ts.SyntaxKind.AsyncKeyword)?'async ':'';
 return new Function(...Object.keys(bindings),tr(prefix+'function run('+m.parameters.map(p=>p.getText(source)).join(',')+') '+m.body.getText(source))+';return run;')(...Object.values(bindings));
}
const file='src/match3/Match3Piece.ts',cls='Match3Piece';
function point(x=0,y=x){return {x,y,set(x,y=x){this.x=x;this.y=y}};}
let reduced=false;
class Sprite{constructor(texture){this.texture=texture;this.anchor=point();this.alpha=1;}destroy(){this.destroyed=true;}}
const layer=()=>({children:[],position:point(),scale:point(1),addChild(c){this.children.push(c);},addChildAt(c,i){this.children.splice(i,0,c);}});
const bindings={...C,...F,bombOrbitAlias:t=>'bomb-'+Math.round(t*96)%96,rigidOrbitAlias:(name,t)=>name+'-'+Math.round(t*96)%96,
 createBirthMesh:()=>undefined,BIRTH_TURN_STEPS:40,BIRTH_VIEW_STRIDE:5,bonusWindBounds:()=>({width:40,height:42,centerX:0,centerY:0}),energySprite:()=>new Sprite('energy'),approvedBonusAlias:()=>true,birthInterpolationAlias:()=>undefined,
 reducedEffects:()=>reduced,Cache:{has:()=>true},Texture:{from:k=>k},pieceArtScale:()=>1,resolveAndKillTweens(){},Sprite,BonusFormationWind:class{draw(){}destroy(){this.destroyed=true}},
 fallDuration:()=>.19,bombFallDuration:()=>.9,BOMB_LIFT_MS:430,easeSoftLanding:'ease'};
const birth=method(file,cls,'animateBonusBirth',bindings),tick=method(file,cls,'tickBirth',bindings),stop=method(file,cls,'stopBirth',bindings),
 wait=method(file,cls,'waitForFormation',bindings),settle=method(file,cls,'settleFormationInPlace',bindings),duration=method(file,cls,'gravityFallDuration',bindings);
const gates=method('src/match3/Match3Process.ts','Match3Process','formationGates');
function piece(name){return {name,shadowSize:48,x:0,y:0,row:3,column:2,image:new Sprite('front'),birthArt:layer(),feelArt:layer(),position:point(),scale:point(1),alpha:1,
 animationVersion:1,fallAnimationId:0,stopBirth:stop,tickBirth:tick,waitForFormation:wait,settleFormationInPlace:settle,gravityFallDuration:duration,
 lock(){this.locked=true;},unlock(){this.locked=false;},beginFeel:()=>1,finishFeel(){},updateShadow(){},resetFeel(){},
 addChildAt(c){c.anchored=true;},resolveBirthHold(){const x=this.releaseBirthHold;this.releaseBirthHold=undefined;x?.();}};}
(async()=>{
 for(const name of names){
  const p=piece(name),front=layer();await birth.call(p,true,front,true,true);
  check(p.birthMotion.creationV2===C.creationProfile(name)&&p.birthActive&&!p.birthWind&&!p.birthLayer&&front.children.length===0,'V4 actual model, no raised foreground or extra wind');
  check(p.birthOrigin.anchored&&p.birthOrigin.alpha===0,'origin starts in actual spawned cell');
  check(p.waitForFormation()===undefined&&p.gravityFallDuration(48)===.19&&!gates.call({match3:{board:{pieces:[p]}}}).size,'no real column readiness gate or stretched natural fall');
  const saved=p.birthTexture;await p.settleFormationInPlace();check(!p.birthMotion.pendingGravity&&p.birthActive,'stationary visual continues independently');
  for(let i=0;i<30;i++)p.tickBirth(16);
  check(!p.birthActive&&p.image.texture===saved&&p.birthArt.scale.x===1&&!p.birthOrigin&&!p.birthGlow,'stationary completion restores actual pooled art');
  await birth.call(p,true,front,true,true);p.tickBirth(48);
  let tween;
  const fall=method(file,cls,'animateFall',{...bindings,gsap:{to(target,opts){tween={target,opts};return new Promise(resolve=>tween.resolve=resolve);}}});
  const action=fall.call(p,0,48);
  check(tween?.opts.duration===.19&&p.birthMotion.fall.driven&&p.locked,'real translation starts immediately with natural duration');
  tween.opts.onUpdate.call({progress:()=>.45});p.tickBirth(16);
  check(close(p.birthMotion.fall.elapsed,p.birthMotion.fall.duration*.45)&&p.birthActive,'real tween playhead drives visual');
  p.position.set(0,48);tween.opts.onUpdate.call({progress:()=>1});tween.resolve();await action;
  check(!p.birthActive&&!p.locked&&p.image.texture===saved,'actual falling piece unlocks and cleans up at contact');
  await birth.call(p,false,front,true,true);const ring=p.birthOrigin;p.stopBirth();p.tickBirth(50);
  check(ring.destroyed&&!p.birthActive&&!p.birthMotion&&p.birthArt.scale.x===1,'cancellation/pool cannot revive old birth');
 }
 const p=piece(names[0]);reduced=true;await birth.call(p,true,layer(),true,true);
 check(!p.birthOrigin&&!p.birthGlow&&!p.birthWind&&p.waitForFormation()===undefined,'reduced renderer has no extras');
 for(let i=0;i<10;i++)p.tickBirth(10);
 check(!p.birthActive,'reduced renderer cleanup');reduced=false;
 // Actual authored match gathering uses a single cancellable piece tween.
 let tween,done;
 const gather=method(file,cls,'animateMatchGather',{...bindings,gsap:{to(target,opts){tween={target,opts};return new Promise(r=>done=r);}}});
 const q=piece(names[2]),job=gather.call(q,96,48,true);
 check(tween.target===q&&close(tween.opts.duration,.108),'actual gather stays on the cancellable piece tween');
 tween.opts.onUpdate.call({progress:()=>.5});check(q.position.x===48&&q.position.y===24&&q.alpha<1,'live chip reaches exact midpoint');
 tween.opts.onUpdate.call({progress:()=>1});done();await job;
 check(q.position.x===96&&q.position.y===48&&!q.matchGlow,'actual gather exact destination');
 const stale=gather.call(q,20,5,true);q.animationVersion++;q.position.set(300,300);tween.opts.onUpdate.call({progress:()=>1});done();await stale;
 check(q.position.x===300&&q.position.y===300,'cancelled gather cannot move a reused piece');
 // Actual board selects compact presentation only for V4, preserving spawn rules.
 const U=require('../src/match3/Match3Utility.ts'),spawn=method('src/match3/Match3Board.ts','Match3Board','spawnPiece',{...U,feedback(){}});
 const calls=[],grid=Array.from({length:11},()=>Array(9).fill(1));grid[4][4]=0;
 const host={rows:11,columns:9,grid,formationLayer:layer(),getPieceByPosition:()=>undefined,createPiece:()=>({name:names[2],animateBonusBirth(...args){calls.push(args);}}),match3:{special:{isSpecial:()=>true}}};
 await spawn.call(host,{row:4,column:4},6,true);
 check(grid[4][4]===6&&calls[0][3]===true,'V4 actual spawn selects new birth, logical payload unchanged');
 host.rows=9;await spawn.call(host,{row:4,column:4},6,true);check(calls[1][3]===false,'legacy geometry retains prior choreography');
 const effects=method('src/ui/GameEffects.ts','GameEffects','specialVisual');
 const visualHost={game:{match3:{board:{rows:11,columns:9,tileSize:48,getViewPositionByGridPosition:p=>({x:p.column*48,y:p.row*48})}}},beam(){throw Error('duplicate gather ray');}};
 for(const name of names)effects.call(visualHost,name,{row:4,column:4},[{row:4,column:5}],true);
 check(true,'V4 match intent creates no ghost overlay or duplicate ray before actual spawn');
 console.log('Bonus Creation FX 2.0: '+checks+' checks — seven original types, 30–120 Hz, real gravity handoffs, no V4 gate, cancellable gather, exact final art, local colour/geometry and reduced motion.');
})().catch(e=>{console.error(e);process.exitCode=1;});

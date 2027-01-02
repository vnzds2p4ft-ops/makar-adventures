const assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module'),ts=require('typescript');
Module._extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const fx=require('../src/ui/ComboFxV2.ts');
const names=['special-row','special-column','special-blast','special-tnt','special-snitch-green','special-snitch-gold','special-colour'],typesMap=Object.fromEntries(names.map((n,i)=>[6+i,n]));
const known=new Set(),origin={row:5,column:4},other={row:5,column:3},tile=44;
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++};
const type=n=>names.indexOf(n)+6,key=p=>p.row+':'+p.column;
for(const a of names)for(const b of names){
 const p=fx.comboFxProfile(a,b),reverse=fx.comboFxProfile(b,a);known.add(p.key);
 check(JSON.stringify(p)===JSON.stringify(reverse),'pair profile symmetric under swipe reversal');
 check(p.scale<=1.51&&fx.comboMergeScale(p,false)===p.scale&&fx.comboMergeScale(p,true)<=1.13,'bounded merged scale');
 check(fx.comboMergeLight(p,false).alpha<=.48,'focal light never floods board');
 for(let load=0;load<12;load++)for(const reduced of [false,true]){
  const budget=fx.comboCueBudget(p,load,reduced);
  check(budget.glints<=8&&budget.arcs<=4&&(!reduced||!budget.glints&&!budget.arcs),'bounded detail');
  if(p.mode==='native')continue;
  for(let i=0;i<=10;i++){
   const q=fx.comboCuePose(p,budget.life*i/10,reduced,budget.life);
   check(Object.values(q).every(Number.isFinite)&&q.coreSize<=1.62&&q.radius<=.76&&q.coreAlpha<=.89&&q.arcAlpha<=.74,'local finite geometry');
   if(i===10)check(q.coreAlpha===0&&q.arcAlpha===0,'terminal cue invisible');
   for(let j=0;j<budget.glints;j++){const v=fx.comboCueGlint(p,budget.life*i/10,budget.life,j,budget.glints);check(Math.hypot(v.x,v.y)<=.831&&v.alpha<=.84,'glint stays close to source');}
  }
 }
}
check(known.size===21,'21 genuine unordered pairs, spear directions share family');
check(!fx.comboFxProfile('bad',names[0]),'unknown name uses previous fallback');
check(fx.comboFxProfile('special-row','special-blast').count===3&&fx.comboFxProfile('special-tnt','special-column').count===5,'three/five ignition styles');
check(fx.comboFxProfile('special-blast','special-colour').strength<fx.comboFxProfile('special-tnt','special-colour').strength,'TNT conversion separate from bomb');
const pos=()=>({set(x,y=x){this.x=x;this.y=y;}});
class Container{constructor(){this.children=[];this.position=pos();this.anchor=pos();this.alpha=1;}addChild(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);}}removeChild(n){this.children=this.children.filter(x=>x!==n);n.parent=undefined;}destroy(o){if(o?.children)for(const n of [...this.children])n.destroy(o);this.parent?.removeChild(this);this.destroyed=true;}}
class Graphics extends Container{clear(){this.commands=0;return this;}}
for(const n of ['moveTo','quadraticCurveTo','stroke','circle','fill'])Graphics.prototype[n]=function(){this.commands++;return this;};
class Sprite extends Container{constructor(t){super();this.texture=t;}}
const load=Module._load;
Module._load=function(r,p,m){
 if(r==='pixi.js')return{Container,Graphics,Sprite};
 if(r==='./BonusEnergyVfx')return{energySprite:()=>new Sprite('glow'),energyFrame:(kind,t)=>kind+':'+t,energyTexture:()=>'glow'};
 if(r.endsWith('/utils/gameFeedback'))return {feedback(){}};
 return load.call(this,r,p,m);
};
const {ComboPairVfx}=require('../src/ui/ComboPairVfx.ts'),{Match3Combo}=require('../src/match3/Match3Combo.ts');
const {match3DoubleBombHits}=require('../src/match3/Match3Utility.ts');
function fixture(a,b,modern=true,fail=false,cancel=false){
 const grid=Array.from({length:11},()=>Array(9).fill(1));grid[origin.row][origin.column]=0;grid[other.row][other.column]=0;grid[3][2]=-1;grid[8][6]=-1;
 const initial=grid.map(r=>r.slice()),events=[],present=[],flights=[],hits=[],spawns=[],cargos=[],waves=[],layer=new Container(),renderer=new ComboPairVfx(layer);
 let epoch=1;const get=p=>grid[p.row]?.[p.column]??0;
 const pop=async p=>{if(get(p)>0){hits.push(p);grid[p.row][p.column]=0;}};
 const board={grid,typesMap,commonTypes:[1],colourBeamMs:32,getAnimationEpoch:()=>epoch,getTypeByPosition:get,
 specialVisual:(name,o,ps)=>events.push({name,o,ps}),
 waitForSpecial:async()=>true,isFrozen:()=>false,isProtectedBonus:()=>false,
 onV2BonusPlan(){},onV2Conversion(){},popPiece:pop,popPieces:async ps=>{for(const p of ps)await pop(p);},
 async flySnitch(n,o,p,e,carry){flights.push({n,o,p,e,carry});if(cancel)epoch++;return !cancel;},
 async spawnPiece(p,t){spawns.push({p,t});grid[p.row][p.column]=t;},
 async popSphereComboWave(o,ps){waves.push({kind:'sphere',ps});for(const p of ps)await pop(p);},
 async popBombComboWave(o,ps){waves.push({kind:'bomb',ps});for(const p of ps)await pop(p);},
 async popSpearComboWave(o,ps,wide,radius){waves.push({kind:'spear',ps,wide,radius});for(const p of ps)await pop(p);}
 };
 if(modern)board.onComboPresentation=(ns,o,e)=>{present.push({ns,o,e});if(fail)throw Error('intentional');return renderer.launch({x:0,y:0},tile,fx.comboFxProfile(...ns),e,false);};
 const combo=new Match3Combo({board,special:{trigger:async(t,p)=>cargos.push({t,p})}});
 return{initial,events,present,flights,hits,spawns,cargos,waves,renderer,layer,run:()=>combo.trigger(type(a),type(b),origin,other)};
}
(async()=>{
 for(const a of names)for(const b of names){
  const f=fixture(a,b);await f.run();const p=fx.comboFxProfile(a,b);
  check(f.present.length===1&&f.present[0].e===1&&key(f.present[0].o)===key(origin),'one real pair activation at consumed destination');
  check(f.layer.children.length===Number(p.mode!=='native'),'one compact opening or native owner only');
  check(f.hits.every(pos=>f.initial[pos.row]?.[pos.column]>0)&&new Set(f.hits.map(key)).size===f.hits.length,'real hits once, no holes or consumed sources');
  if(p.mode==='ignition'){
   check(f.waves.length===1&&f.waves[0].kind==='spear'&&f.waves[0].radius===(p.count-1)/2&&f.waves[0].wide,'previous three/five lane payload');
   check(!f.events.some(e=>e.name==='special-blast'||e.name==='special-tnt'),'no spurious standalone radial center');
  }
  if(p.mode==='flight'||p.mode==='payload'){
   check(f.flights.length===p.count&&new Set(f.flights.map(r=>key(r.p))).size===p.count,'real reserved distinct flyers unchanged');
   check(f.cargos.length===(p.mode==='payload'?p.count:0),'payload only triggers on actual landing');
   if(p.mode==='payload')check(f.flights.every(r=>r.carry&&f.cargos.some(c=>c.t===type(r.carry)&&key(c.p)===key(r.p))),'actual carried bonus at its own target');
  }
  if(p.mode==='conversion')check(f.spawns.length>0&&f.spawns.every(s=>s.t>=6),'real transforms, no fake damage');
  if(p.key==='bomb-bomb')check(f.waves[0].ps.every(pos=>match3DoubleBombHits(f.initial,origin,pos,other)),'native asymmetric six-by-six footprint preserved');
  if(p.key==='sphere-sphere')check(f.waves[0].kind==='sphere'&&f.waves[0].ps.length===95,'native radial footprint preserved');
  f.renderer.tick(250,1);check(!f.layer.children.length,'pair cue expires independently of gameplay');
  f.renderer.destroy();
 }
 const legacy=fixture('special-row','special-tnt',false);await legacy.run();check(legacy.events.some(e=>e.name==='special-tnt')&&legacy.waves.length===1,'no renderer retains existing legacy fallback');
 const stopped=fixture('special-snitch-gold','special-blast',true,false,true);await stopped.run();check(stopped.cargos.length===0,'cancelled epoch never detonates cargo');
 const layer=new Container(),renderer=new ComboPairVfx(layer),p=fx.comboFxProfile('special-tnt','special-row');
 for(let i=0;i<14;i++)renderer.launch({x:i,y:0},tile,p,2,false);
 check(layer.children.length===10&&renderer.live.length===10,'10-effect pool cap');
 renderer.tick(32,2);check(renderer.live.every(c=>c.g.commands<=16),'crowded cues suppress secondary arcs and glints');
 renderer.tick(1,3);check(!layer.children.length&&renderer.idle.length===10,'epoch and pool cleanup');
 renderer.launch({x:0,y:0},tile,p,4,true);check(renderer.live[0].g.commands===0,'reduced cue only quiet core');
 renderer.destroy();check(!layer.children.length&&renderer.idle.length===0,'teardown');
 // Exercise production GameEffects dispatch: modern pair presentation suppresses
 // the legacy generic flash, but a renderer without the hook retains its fallback.
 const ast=ts.createSourceFile('fx.ts',fs.readFileSync('src/ui/GameEffects.ts','utf8'),ts.ScriptTarget.Latest,true);
 const klass=ast.statements.find(x=>ts.isClassDeclaration(x)&&x.name?.text==='GameEffects');
 const method=klass.members.find(x=>ts.isMethodDeclaration(x)&&x.name?.getText(ast)==='specialVisual');
 const raw='function actual('+method.parameters.map(p=>p.getText(ast)).join(',')+')'+method.body.getText(ast);
 const {bonusComboCue}=require('../src/ui/PremiumBonusArt.ts');
 const actual=new Function('bonusComboCue','reducedEffects','enhancedFeedbackAvailable',ts.transpileModule(raw,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText+';return actual;')(bonusComboCue,()=>false,()=>true);
 const flashes=[],board={onComboPresentation:()=>true,rows:11,columns:9,tileSize:tile,getAnimationEpoch:()=>1,getViewPositionByGridPosition:p=>({x:p.column*tile,y:p.row*tile})};
 const ctx={game:{match3:{board}},bonusEnergy:{hasArt:true,burst:(...a)=>flashes.push(a)},shakePower:0,shakeAge:0};
 actual.call(ctx,'special-combo-green-gold',origin,[],false);
 actual.call(ctx,'special-combo-bomb-disco',origin,[],false);
 check(flashes.length===0&&ctx.shakePower===0,'actual modern dispatcher never doubles pair flash or screen shake');
 delete board.onComboPresentation;
 actual.call(ctx,'special-combo-green-gold',origin,[],false);
 check(flashes.length===1,'actual legacy generic cue remains available');
 console.log('Bonus Combinations 2.0: '+checks+' checks — 21 symmetric pair profiles, 49 directed pairs, actual 9×11 impacts, exact payloads and lanes, one visual owner, reduced effects and cleanup.');
})().catch(e=>{console.error(e);process.exitCode=1;});

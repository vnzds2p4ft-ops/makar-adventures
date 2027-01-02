const assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module'),ts=require('typescript');
Module._extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const fx=require('../src/ui/SphereFxV2.ts'),motion=require('../src/match3/SphereComboMotion.ts');
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++;};
const tile=44,origin={row:5,column:4},pt=(r,c)=>({x:(c-4)*tile,y:(r-5)*tile});
for(const travel of [32,48,95,112,180])for(const mode of ['absorb','convert']){
 const life=travel+(mode==='absorb'?128:68);let last=0;
 for(let age=0;age<=life;age++){
  const p=fx.sphereRayPose(age,travel,life,mode);
  check(Object.values(p).every(v=>Number.isFinite(v)&&v>=0&&v<=1.000001),'bounded plasma pose');
  if(age<travel)check(p.tip<1&&p.tip>=last&&p.targetLight===0,'progressive contact, no premature target light');
  if(age===travel)check(p.tip===1&&p.targetLight>0,'actual contact clock');
  if(age>travel)check(p.tip<=last+1e-8,'progressive retraction');
  last=p.tip;
 }
 check(fx.sphereRayPose(life,travel,life,mode).tip===0&&fx.sphereRayPose(life,travel,life,mode).alpha===0,'expired ray');
}
for(const colour of [0xff3344,0x32bc65,0x2d8eff,0xffe156])for(const mode of ['absorb','convert']){
 const p=fx.sphereRayPalette(colour,mode);
 check(p.length===5&&p[0][1]<=.37&&p[4][1]===.052&&p.every((v,i)=>i===0||v[1]<p[i-1][1]),'nested colored volumetric plasma');
}
for(let i=0;i<=12;i++){
 const b=fx.sphereRayBudget(i);check(b.layers===(i>=9?2:i>=5?3:5)&&b.packets>=1&&b.branches<=3,'ray budget');
 for(let j=0;j<40;j++){const l=fx.sphereChargeLighting(i,j/40,false),r=fx.sphereChargeLighting(i,j/40,true);check(l.halo<=.53&&l.plasma<=.38&&r.halo<=.27&&r.plasma<=.10,'bounded accumulated light');}
}
const cells=Array.from({length:99},(_,i)=>({row:Math.floor(i/9),column:i%9})).filter(p=>!(p.row===0&&p.column<3)&&!(p.row===9&&p.column===2));
const wave=motion.sphereComboPlan(origin,cells), extent=wave.travel/motion.SPHERE_COMBO_CELL_MS*tile;
for(const ring of wave.rings)for(const cell of ring.cells){
 const q=fx.sphereComboFocusedPose(ring.delay,tile,extent,wave.travel,false);
 check(Math.abs(q.radius-Math.hypot(cell.row-origin.row,cell.column-origin.column)*tile)<1e-7,'precise radial contact 9x11');
 check(q.coreScale<=tile*1.60&&q.glowSize<=tile*1.7,'compact ignition');
}
const targetPoints=cells.map(p=>pt(p.row,p.column));
const rects=fx.sphereFootprint(pt(5,4),[...targetPoints,targetPoints[0]],tile);
check(rects.length===cells.length&&!rects.some(r=>r.x===pt(0,0).x-tile/2&&r.y===pt(0,0).y-tile/2),'exact masked footprint, no hole or duplicate');
const point=()=>({set(x,y=x){this.x=x;this.y=y;}});
class Container{constructor(){this.children=[];this.position=point();this.anchor=point();this.alpha=1;this.rotation=0;this.y=0;}addChild(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);}}removeChild(n){this.children=this.children.filter(c=>c!==n);n.parent=undefined;}destroy(o){if(o?.children)for(const c of [...this.children])c.destroy(o);this.parent?.removeChild(this);this.destroyed=true;}}
class Sprite extends Container{constructor(t){super();this.texture=t;}}
class Graphics extends Container{
 clear(){this.segs=[];this.circles=[];this.rects=[];this.path=[];return this;}
 moveTo(x,y){this.path=[[x,y]];return this;} lineTo(x,y){this.path.push([x,y]);return this;}
 stroke(opts){this.segs.push({opts,points:[...this.path]});return this;}
 circle(x,y,r){this.circles.push({x,y,r});return this;} fill(){return this;}
 rect(x,y,w,h){this.rects.push({x,y,w,h});return this;}
}
const load=Module._load;
Module._load=function(r,p,m){
 if(r==='pixi.js')return{Container,Sprite,Graphics,Cache:{has:()=>true},Texture:{from:n=>({name:n,width:256,height:256}),EMPTY:null}};
 if(r==='./BonusEnergyVfx')return{energySprite:()=>new Sprite('light'),energyFrame:()=>undefined,energyTexture:()=>undefined};
 if(r==='./BonusArt214')return{approvedBonusAlias:()=> 'approved'};
 return load.call(this,r,p,m);
};
const {SphereAbsorptionVfx}=require('../src/ui/SphereAbsorptionVfx.ts'),{SphereComboVfx}=require('../src/ui/SphereComboVfx.ts');
(async()=>{
 const layer=new Container(),v=new SphereAbsorptionVfx(layer),a=pt(5,4),b=pt(4,8),c=pt(9,0);
 check(v.begin(origin,a,tile,242,7),'original layered orb');
 check(v.lightning(a,b,tile,0xff4b45,240,7,112)&&v.lightning(a,c,tile,0x45fa88,240,7,112)&&v.lightning(a,pt(0,8),tile,0x45aaff,180,7,95,'convert'),'3 real outgoing modes');
 v.tick(40,7);const [hit,blocked,conversion]=v.arcs;
 check(hit.g.segs[0].points.at(-1)[0]<b.x&&conversion.g.segs[0].points.at(-1)[0]<pt(0,8).x,'both progressive paths, not full conversion beam');
 v.tick(72,7);check(hit.g.segs.slice(0,5).every(s=>Math.abs(s.points.at(-1)[0]-b.x)<1e-8&&Math.abs(s.points.at(-1)[1]-b.y)<1e-8),'all five real layers reach exact target');
 v.tick(80,7);v.hit(origin,7,b,0xff4b45);
 check(hit.confirmed&&hit.confirmedAt===192&&hit.life>=288&&!blocked.confirmed&&!conversion.confirmed,'late confirmation only matching actual tile, time for return');
 v.tick(16,7);check(hit.g.circles.length>blocked.g.circles.length,'confirmed return packets only');
 const orb=v.active.get('5:4');check(orb.hits===1&&orb.core.width>orb.base&&orb.ring.width===orb.base,'only one real hit feeds original growing core');
 v.end(origin,7);v.tick(210,7);check(v.clouds.length===0,'no lingering smoke carpet');
 v.tick(700,7);check(v.active.size===0&&v.arcs.length===0&&layer.children.length===0,'all ray and orb nodes expire');
 v.clear();
 for(let i=0;i<12;i++)check(v.lightning(a,pt(i%11,i%9),tile,0xff9b61,240,8,112),'twelve active focused rays');
 check(!v.lightning(a,b,tile,1,240,8,112),'overflow retains cheap local contact path');
 v.tick(112,8);check(v.arcs.every(r=>r.g.segs.length>=2&&r.g.segs.length<=2),'crowded volley keeps 2 essential luminous layers');
 v.tick(1,9);check(v.arcs.length===0&&layer.children.length===0,'epoch cancels all');
 v.destroy();
 const waves=new SphereComboVfx(layer);
 waves.launch(a,tile,extent,wave.travel,9,false,targetPoints);
 const w=waves.active[0];check(w.front.mask===w.mask&&w.mask.rects.length===cells.length,'actual wave renders through exact footprint mask');
 waves.tick(43,9);check(w.front.circles.some(r=>Math.abs(r.r-tile)<1e-8),'actual front at one-cell damage deadline');
 waves.tick(wave.travel+170,9);check(!layer.children.length,'wave pooled on completion');
 waves.launch(a,tile,extent,wave.travel,10,true,targetPoints);waves.tick(43,10);check(waves.active[0].front.circles.length===1,'reduced wave one rim');
 waves.tick(1,11);waves.destroy();check(layer.children.length===0,'wave and mask teardown');
 // The production visual dispatcher must hand both ray kinds the exact travel time;
 // it must also show a local contact if gravity refills the source cell.
 const ast=ts.createSourceFile('fx.ts',fs.readFileSync('src/ui/GameEffects.ts','utf8'),ts.ScriptTarget.Latest,true),klass=ast.statements.find(s=>ts.isClassDeclaration(s)&&s.name?.text==='GameEffects');
 const m=klass.members.find(x=>ts.isMethodDeclaration(x)&&x.name?.getText(ast)==='specialVisual');
 const raw='function actual('+m.parameters.map(p=>p.getText(ast)).join(',')+')'+m.body.getText(ast);
 const calls=[],bursts=[],waveCalls=[],grid=Array.from({length:11},()=>Array(9).fill(1));let reduced=false;
 const bindings={bonusComboCue:()=>undefined,rainbow:[0x123456],pieceColours:{'piece-dragon':0xff0000},reducedEffects:()=>reduced,enhancedFeedbackAvailable:()=>true};
 const actual=new Function(...Object.keys(bindings),ts.transpileModule(raw,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText+';return actual;')(...Object.values(bindings));
 const ctx={game:{match3:{board:{rows:11,columns:9,tileSize:tile,grid,getViewPositionByGridPosition:p=>pt(p.row,p.column),getPieceByPosition:()=>({name:'piece-dragon'}),getAnimationEpoch:()=>3,colourBeamMs:95}}},spheres:{lightning:(...a)=>calls.push(a)},bonusEnergy:{burst:(...a)=>bursts.push(a)},sphereCombo:{launch:(...a)=>waveCalls.push(a)},shakeAge:0,shakePower:0};
 actual.call(ctx,'special-colour-strike',origin,[{row:3,column:8}],false,112);
 actual.call(ctx,'special-colour-hit',origin,[{row:0,column:8}],false,48);
 actual.call(ctx,'special-colour-strike',origin,[origin],false,112);
 check(calls.length===2&&calls[0][6]===112&&calls[0][7]==='absorb'&&calls[1][6]===48&&calls[1][7]==='convert'&&bursts.length===3&&bursts[2][0].x===0,'visual dispatcher preserves both actual clocks and self-target contact');
 reduced=true;actual.call(ctx,'special-colour-strike',origin,[{row:4,column:6}],false,112);
 check(calls.length===2&&bursts.at(-1)[5]===112,'quiet fallback contact on exact clock');
 actual.call(ctx,'special-combo-disco-disco',origin,cells,false,wave.travel);check(waveCalls[0][3]===wave.travel&&waveCalls[0][6].length===cells.length-1,'actual double-sphere target handoff');
 console.log('Sphere FX 2.0: '+checks+' checks — 4 colours, both ray modes, real contact timing, confirmed return, compact charge, V4 masked wave, 12 parallel rays, reduced motion and teardown.');
})().catch(e=>{console.error(e);process.exitCode=1;});

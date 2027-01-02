const assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module'),ts=require('typescript');
const transpile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
Module._extensions['.ts']=(m,f)=>m._compile(transpile(fs.readFileSync(f,'utf8')),f);
const {VisualFocusV2,secondaryGain,combinedVisualLoad,visualEviction,focusMaskRuns}=require('../src/ui/VisualFocusV2.ts');
const {retainInPlace}=require('../src/utils/performancePolicy.ts');
const {atmosphereAlpha,atmosphereLoad}=require('../src/ui/EffectHarmony248.ts');
let checks=0;
const check=(ok,msg)=>{assert.ok(ok,msg);checks++;};
for(const [kind,floor] of Object.entries({fragment:.63,glint:.32,ring:.45,obstacle:.52})){
 let previous=1;
 for(let load=0;load<=80;load++){
  const gain=secondaryGain(kind,load);
  check(gain<=previous+1e-10&&gain>=floor-1e-10,'monotonic, bounded '+kind);
  if(load<=5)check(gain===1,'isolated match unchanged');
  previous=gain;
 }
 check(Math.abs(previous-floor)<1e-10,'crowd floor');
 check(secondaryGain(kind,NaN)===1,'invalid load harmless');
}
check(combinedVisualLoad(3,27,2,3,1)===12,'all effect families counted');
check(combinedVisualLoad(100,200,100,100,100)===80,'bounded combined load');
const focus=new VisualFocusV2(),trail={};
focus.update(26,0,0,0,0);const dim=focus.retain(trail,'glint');
focus.update(0,0,0,0,0);check(focus.retain(trail,'glint')===dim,'old trail never brightens');
check(focus.retain({},'glint')===1,'fresh isolated trail normal');
focus.clear();check(focus.load===0,'focus resets');
check(focus.shake(5,true,false)===0&&focus.shake(5,false,true)===0&&focus.shake(5,false,false)===5,'live field and reduced motion stay fixed');
const p=(age,extra={})=>({age,life:100,...extra});
check(visualEviction([p(80),p(99,{radial:true})],true)===-1,'secondary cannot remove primary or radial');
check(visualEviction([p(80),p(50,{smoke:true}),p(70,{secondary:true})],false)===2,'primary reclaims oldest optional first');
check(visualEviction([p(20),p(80),p(99,{radial:true})],false)===1,'faded tail reclaimed, not radial');
check(visualEviction([p(20),p(99,{radial:true})],false)===-1,'no fresh primary eviction by default');
check(visualEviction([p(20),p(99,{radial:true})],false,true)===0,'capped primary request never evicts radial');
const mask=['011101110','100000001','111111111','000010000','101010101','000000000','111000111','110111011','011111110','010000010','111111111'];
const tile=40;
const covered=(runs,r,c)=>runs.filter(q=>{const x=(c-4)*tile,y=(r-5)*tile;return x>=q.x&&x<q.x+q.width&&y>=q.y&&y<q.y+q.height}).length;
for(const m of [undefined,mask]){const runs=focusMaskRuns(11,9,tile,m);for(let r=0;r<11;r++)for(let c=0;c<9;c++)check(covered(runs,r,c)===(m?.[r]?.[c]==='0'?0:1),'mask exactly authored cells');}
check(focusMaskRuns(0,9,tile).length===0&&focusMaskRuns(11,9,NaN).length===0,'invalid geometry');
class Container{
 constructor(){this.children=[];this.visible=true;this.position={set(){}};this.alpha=1;}
 addChild(...cs){for(const c of cs)this.addChildAt(c,this.children.length);}
 addChildAt(c,i){c.parent?.removeChild(c);this.children.splice(i,0,c);c.parent=this;}
 getChildIndex(c){return this.children.indexOf(c);}
 removeChild(c){this.children=this.children.filter(x=>x!==c);c.parent=undefined;}
 destroy(o){this.parent?.removeChild(this);if(o?.children)for(const c of [...this.children])c.destroy(o);this.destroyed=true;}
}
class Graphics extends Container{
 constructor(){super();this.rects=[];this.clears=0;}
 clear(){this.clears++;this.rects=[];return this;}
 rect(x,y,width,height){this.rects.push({x,y,width,height});return this;}
 fill(){return this;}
}
const load=Module._load;Module._load=function(r,p,m){if(r==='pixi.js')return {Container,Graphics};return load.call(this,r,p,m);};
const {FieldFocusUnderlay}=require('../src/ui/FieldFocusUnderlay.ts');
Module._load=load;
const parent=new Container(),ground=new Container(),chips=new Container(),front=new Container(),air=new Container(),debris=new Container();
parent.addChild(ground,chips,front);
const underlay=new FieldFocusUnderlay(parent,chips,air,debris),clip=parent.children[1],root=parent.children[2];
check(parent.children[0]===ground&&parent.children[3]===chips&&parent.children[4]===front,'under live chips, above ground, foreground intact');
check(root.children[0]===air&&root.children[1]===debris&&root.mask===clip&&!root.visible,'only secondary depth mask');
underlay.sync(1,11,9,tile,mask);check(root.visible&&clip.rects.length===focusMaskRuns(11,9,tile,mask).length,'authored mask present');
const count=clip.clears;underlay.sync(1,11,9,tile,mask);check(clip.clears===count,'no mesh rebuilding each frame');
underlay.sync(2,11,9,tile);check(clip.rects.length===11,'new epoch new mask');
underlay.clear();check(!root.visible&&!clip.rects.length,'clear hides old visual mask');
underlay.sync(2,11,9,tile);check(root.visible&&clip.rects.length===11,'same level reset can rebuild');
underlay.sync(3,0,9,tile);check(!root.visible,'invalid field hidden');
underlay.destroy();check(parent.children.length===3&&air.destroyed&&debris.destroyed&&clip.destroyed,'no underlay leaks');
const src=fs.readFileSync('src/ui/GameEffects.ts','utf8');
function method(name,scope){
 const source=ts.createSourceFile('GameEffects.ts',src,ts.ScriptTarget.ES2022,true);
 const member=source.statements.find(x=>ts.isClassDeclaration(x)&&x.name?.text==='GameEffects').members.find(x=>x.name?.getText(source)===name);
 const code=transpile('function '+member.getText(source).replace(/^(private|public)\s+/,'')+'\nmodule.exports='+name+';');
 const m={exports:{}};new Function('module',...Object.keys(scope),code)(m,...Object.values(scope));return m.exports;
}
const scope={retainInPlace,atmosphereAlpha,atmosphereLoad,reducedEffects:()=>false,effectLimits:{soft:3,pulses:3},Texture:{from:x=>x},tileFragmentPose:()=>({x:0,y:0,rotation:0,alpha:1})};
const soft=method('soft',scope),tickSprites=method('tickSprites',scope);
function particleFixture(){
 return {focus:new VisualFocusV2(),airLayer:new Container(),softLayer:new Container(),softParticles:[],fragments:[],rockets:[],
  takeSprite:()=>new Container(),softTexture:()=>'',recycleSprite:s=>s.parent?.removeChild(s),tickLocalCut:f=>{f.sprite.alpha=.8;}};
}
const a=particleFixture();
soft.call(a,{x:0,y:0},0,20,200,1,true);
soft.call(a,{x:0,y:0},0,20,200,1,false,0,0,0,undefined,true);
soft.call(a,{x:0,y:0},0,20,200,1);
check(a.airLayer.children.length===1&&a.softLayer.children.length===2,'smoke depth separated from exact contact');
a.fragments.push({age:0,life:200,local:{epoch:1},sprite:new Container()});
tickSprites.call(a,20,26,1);
const [smoke,glint,primary]=a.softParticles;
check(glint.sprite.alpha<primary.sprite.alpha&&a.fragments[0].sprite.alpha<.8&&smoke.sprite.alpha<primary.sprite.alpha,'only lingering details reduced');
const b=particleFixture();soft.call(b,{x:0,y:0},0,20,200,1);tickSprites.call(b,20,1,1);
check(primary.sprite.alpha===b.softParticles[0].sprite.alpha,'exact contact unchanged at fixed frame');
const old=glint.focusGain;tickSprites.call(a,20,0,1);check(glint.focusGain===old,'actual sparkle does not rebound');
soft.call(a,{x:0,y:0},0,20,200,1);check(a.softParticles.includes(primary)&&a.softParticles.length===3,'full pool preserves contact');
tickSprites.call(a,250,0,2);check(!a.fragments.length&&!a.softParticles.length&&!a.softLayer.children.length&&!a.airLayer.children.length,'cleanup after cascade');
const screen=fs.readFileSync('src/screens/GameScreen.ts','utf8');
check(/focusUnderlay\?\.sync\(epoch,\s*board\.rows,\s*board\.columns,\s*board\.tileSize,\s*this\.game\.match3\.config\?\.mask\)/.test(src),'actual board mask wired');
check(/this\.game\.match3\.isPlaying\?\.\(\)\s*===\s*true/.test(src),'actual live-game shake guard wired');
check(/this\.obstacles\.tick\(dt,\s*this\.vfx\.obstacleDetailGain\)/.test(screen)&&/this\.obstaclesV2\.tick\(dt,\s*this\.vfx\.obstacleDetailGain\)/.test(screen),'both obstacle systems use focus');
console.log('Gameplay Visual Polish 2.0: '+checks+' checks passed; 9x11 geometry, authored holes, depth order, priority, shared density, live stability and cleanup.');

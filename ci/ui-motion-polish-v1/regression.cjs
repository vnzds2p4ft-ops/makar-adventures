/* Actual TS modules executed with controlled loaders and display doubles. */
const fs=require('node:fs'),assert=require('node:assert/strict'),ts=require(require('node:path').resolve('node_modules/typescript'));
const compiled=file=>{
 const out=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},reportDiagnostics:true});
 assert.deepEqual(out.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error),[],file);
 return out.outputText;
};
function moduleOf(file,deps,globals={}){
 const exports={};
 new Function('require','exports',...Object.keys(globals),compiled(file))(name=>{assert.ok(name in deps,name);return deps[name]},exports,...Object.values(globals));
 return exports;
}
(async()=>{
 const calls=[],pending=new Map();
 function hold(name){calls.push(name);return new Promise((res,rej)=>pending.set(name,{res,rej}));}
 const settle=(name,fail=false)=>{assert.ok(pending.has(name),name);const item=pending.get(name);pending.delete(name);if(fail)item.rej(Error('mock failure'));else item.res()};
 const tick=()=>new Promise(r=>setImmediate(r));
 const dependencies={
  'pixi.js':{Assets:{init:async()=>{},loadBundle:async name=>calls.push(name),load:arr=>hold(arr[0])}},
  '../ui/BonusArt214':{loadBonusEnergy:()=>hold('energy'),loadApprovedBonuses:()=>hold('bonuses')},
  '../ui/ObstacleFrameAssets':{loadObstacleFrames:()=>hold('obstacles')},
  '../ui/AdventureCraftedPopups':{craftedPopupAssets:()=>['popups']},
  '../ui/AdventureCraftedField':{craftedFieldAssets:()=>['field'],craftedFieldRequested:()=>true},
  '../ui/GameplayVisual40':{registerGameplayVisual40:()=>calls.push('registered')},
  '../ui/VictoryMakarArt':{loadVictoryMakarArt:()=>hold('victory')},
  '../ui/AuthorPopupArt':{loadAuthorPopupArt:async()=>{}},
  '../ui/PremiumMatteGameplay':{matteGameplayAssets:()=>['matte']},
 };
 const a=moduleOf('src/utils/assets.ts',dependencies,{document:{baseURI:'http://test/'},fetch:async()=>({ok:true,json:async()=>({bundles:[{name:'preload'},{name:'game'}]})})});
 await a.initAssets();
 const first=a.loadBundles('game'),second=a.loadBundles('game');await tick();
 assert.deepEqual([...pending.keys()],['matte','victory']);
 assert.equal(calls.filter(x=>x==='game').length,1);
 settle('matte');await tick();assert.deepEqual([...pending.keys()],['victory']);
 settle('victory');await tick();assert.deepEqual([...pending.keys()],['energy','field','popups']);
 settle('field');settle('energy');settle('popups');await tick();
 assert.deepEqual([...pending.keys()],['bonuses']);
 settle('bonuses');await tick();assert.deepEqual([...pending.keys()],['obstacles']);
 settle('obstacles');await Promise.all([first,second]);
 assert.ok(a.areBundlesLoaded(['game']));await a.loadBundles('game');assert.equal(calls.filter(x=>x==='game').length,1);
 // Required base failure must drain other tasks before retry; no duplicate bundle.
 const b=moduleOf('src/utils/assets.ts',dependencies,{document:{baseURI:'http://test/'},fetch:async()=>({ok:true,json:async()=>({bundles:[{name:'preload'},{name:'game'}]})})});
 await b.initAssets();let rejected=false;
 const failed=b.loadBundles('game').catch(()=>{rejected=true;});
 await tick();settle('matte',true);await tick();assert.equal(rejected,false);settle('victory');await failed;
 assert.ok(rejected&&!b.areBundlesLoaded(['game']));
 const retry=b.loadBundles('game');await tick();settle('matte');settle('victory');await tick();
 settle('energy',true);settle('field');settle('popups');await tick();
 settle('bonuses');await tick();settle('obstacles');await retry;assert.ok(b.areBundlesLoaded(['game']));
 const pose=moduleOf('src/ui/PuzzleRevealMotion.ts',{});
 const target={x:140,y:230,width:85,height:120};
 assert.equal(pose.puzzleRevealPose(350,target,390,844,.31).y,844*.31);
 assert.equal(pose.puzzleRevealPose(350,target,390,844).y,844*.46);
 assert.equal(pose.puzzleRevealPose(1450,target,390,844,.31).x,target.x);
 assert.ok(pose.puzzleRevealPose(1700,target,390,844,.31).done);
 // Exercise mask insertion and disposal on completion, interruption and failed texture allocation.
 let now=0,seq=0,reveals=0,completes=0;
 const frames=new Map(),textures=[],sprites=[];
 class Container{
  constructor(){this.children=[];this.position={set:(x,y)=>{this.x=x;this.y=y}};this.anchor={set(){}};}
  addChildAt(x,index){this.children.splice(index,0,x);x.parent=this;return x;}
  getChildIndex(x){return this.children.indexOf(x)}
  destroy(){this.destroyed=true;if(this.parent)this.parent.children.splice(this.parent.children.indexOf(this),1);}
 }
 class Sprite extends Container{constructor(texture){super();this.texture=texture;sprites.push(this);}}
 class Texture{static from(canvas){if(canvas.fail)throw Error('mask');const t=new Texture();textures.push(t);return t;}destroy(){this.destroyed=true;}}
 const Flight=moduleOf('src/ui/AdventureCraftedPuzzleFlight.ts',{'pixi.js':{Container,Graphics:Container,Sprite,Texture},'../utils/gameFeedback':{feedback(){}},'./PictureCompleteMotion':{},'./PuzzleRevealMotion':pose},{performance:{now:()=>now},requestAnimationFrame:f=>{frames.set(++seq,f);return seq},cancelAnimationFrame:i=>frames.delete(i)}).AdventureCraftedPuzzleFlight;
 const host=new Container(),hits=new Container();host.addChildAt(hits,0);const flight=new Flight();
 const make=fail=>({...target,canvas:{width:85,height:120},clipMask:{width:390,height:844,fail}});
 const run=ms=>{now=ms;const callbacks=[...frames];frames.clear();callbacks.forEach(([,f])=>f(ms))};
 let art=make(false);flight.play(host,hits,art,390,844,()=>true,()=>reveals++,()=>completes++);
 assert.equal(host.children.length,3);assert.equal(sprites.at(-2).mask,sprites.at(-1));assert.equal(sprites.at(-1).width,390);
 run(470);run(1650);run(1830);
 assert.equal(reveals,1);assert.equal(completes,1);assert.equal(host.children.length,1);assert.equal(frames.size,0);assert.equal(art.clipMask.width,1);assert.ok(textures.every(t=>t.destroyed));
 art=make(false);flight.play(host,hits,art,390,844,()=>true,()=>reveals++,()=>completes++);flight.stop();flight.stop();
 assert.equal(reveals,2);assert.equal(completes,1);assert.equal(host.children.length,1);assert.equal(art.canvas.width,1);assert.equal(art.clipMask.width,1);
 art=make(true);flight.play(host,hits,art,390,844,()=>true,()=>reveals++,()=>completes++);
 assert.equal(reveals,3);assert.equal(completes,2);assert.equal(host.children.length,1);assert.equal(frames.size,0);assert.ok(textures.every(t=>t.destroyed));
 const runtime=fs.readFileSync('public/adventure-crafted/home-v3/runtime.mjs','utf8');
 // The Sapphire Home split keeps characters on Home only, not on the puzzle screen.
 assert.ok(runtime.includes("if(view==='home')draw(ctx,assets['scenes/'+world+'-foreground'],l.sceneFrame)"));
 assert.ok(runtime.includes("if(view==='puzzle')paintHomePuzzle(ctx,l,state,bg)"));
 assert.ok(runtime.includes("m.globalCompositeOperation='destination-out';")&&runtime.includes("for(const box of [l.hud,l.avatar,l.levelBadge,l.banner,l.gear,l.backHome,l.bar,l.lens,puzzleSummaryBox(l)])if(box)m.fillRect(...box)"),'puzzle flight still masks all active control surfaces');
 assert.ok(!runtime.includes("m.globalCompositeOperation='destination-out';draw(m,assets['scenes/'+world+'-foreground'],l.sceneFrame)"),'no invisible Home character mask on Puzzle');
 assert.ok(runtime.includes('Math.sqrt(450000/(l.w*l.h))'));
 assert.ok(runtime.includes('if(!clipMask){art.canvas.width=art.canvas.height=1;return;}'));
 const source=fs.readFileSync('src/ui/AdventureCraftedLoadingTips.ts','utf8'),css=fs.readFileSync('public/adventure-crafted/ui-motion-polish-v1.css','utf8');
 let bytes=0;for(const name of ['spear-horizontal','spear-vertical','bomb','tnt','sphere','phoenix-coral','phoenix-aqua']){
  const p='adventure-crafted/loading-motion-v1/'+name+'.webp',data=fs.readFileSync('public/'+p);bytes+=data.length;
  assert.ok(source.includes('loading-motion-v1/'+name+'.webp'));assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');
 }
 assert.ok(bytes<40000);assert.ok(css.includes('prefers-reduced-motion:reduce'));assert.ok(css.includes('animation:none!important'));
 assert.ok(fs.readFileSync('index.html','utf8').includes('adventure-crafted/ui-motion-polish-v1.css?v=1'));
 console.log('UI Motion 1.0 PASS: shared load, independent phases, required failure drainage, optional fallback, precise placement, mask cleanup/failure, reduced motion, '+bytes+' bytes of original model-tip art.');
})().catch(e=>{console.error(e);process.exitCode=1});

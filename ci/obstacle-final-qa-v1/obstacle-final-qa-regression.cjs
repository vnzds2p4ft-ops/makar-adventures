/* Final QA: real art loaders, actual image dimensions, real model and layer.
 * Deterministic Pixi/board doubles: not an iPhone/GPU session or a human win-rate test. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const ts=require('typescript'),sharp=require('sharp');
const root=path.resolve(__dirname,'..'),src=path.join(root,'src'),dist=process.argv.includes('--dist');
const imageRoot=path.join(root,dist?'dist':'public');
let checks=0,frames=0,fields=0,coldModes=0,legacy=0,credits=0,events=0,canceled=0;
const eq=(a,b,m)=>{checks++;assert.deepEqual(a,b,m);},ok=(a,m)=>{checks++;assert.ok(a,m);};
const compiled=new Map();
Module._extensions['.ts']=(m,f)=>{
 if(!compiled.has(f))compiled.set(f,ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText);
 m._compile(compiled.get(f),f);
};
const p=(row,column)=>({row,column}),key=o=>o.row+':'+o.column+':'+o.kind,cell=o=>p(o.row,o.column);
const valid=o=>o.row>=0&&o.row<9&&o.column>=0&&o.column<7;
const cells=Array.from({length:63},(_,i)=>p(i/7|0,i%7));
const names=['piece-dragon','piece-frog','piece-newt','piece-snake'];
class Container{
 constructor(){this.children=[];this.visible=true;this.alpha=1;this.x=this.y=this.rotation=0;this.position={set:(x=0,y=x)=>{this.x=x;this.y=y;}};this.scale={x:1,y:1,set:(x=1,y=x)=>{this.scale.x=x;this.scale.y=y;}};this.destroyed=false;}
 addChild(...items){for(const i of items){ok(!i.destroyed,'attach only a live render node');if(i.parent)i.parent.removeChild(i);this.children.push(i);i.parent=this;}return items[0];}
 removeChild(i){this.children=this.children.filter(c=>c!==i);i.parent=undefined;return i;}
 setChildIndex(o,i){const at=this.children.indexOf(o);ok(at>=0);this.children.splice(at,1);this.children.splice(i,0,o);}
 destroy(opts){ok(!this.destroyed,'never double-destroy a view');this.destroyed=true;if(opts?.children)for(const c of [...this.children])c.destroy(opts);if(this.parent)this.parent.removeChild(this);}
}
class Text extends Container{constructor(opts){super();this.text=opts.text;this.anchor={set(){}};}}
class Graphics extends Container{}
for(const method of ['roundRect','stroke','fill','circle','moveTo','lineTo','clear','bezierCurveTo','quadraticCurveTo','rect','poly','ellipse','closePath','arc'])Graphics.prototype[method]=function(){return this;};
class Rectangle{constructor(x,y,w,h){Object.assign(this,{x,y,w,h,width:w,height:h});}}
class Texture{
 constructor({source,frame,orig}){this.source=source;this.frame=frame??new Rectangle(0,0,source.width,source.height);this.orig=orig??this.frame;
  this.width=this.orig.width;this.height=this.orig.height;
  if(source.file){frames++;ok(this.frame.x>=0&&this.frame.y>=0&&this.frame.width>0&&this.frame.height>0&&this.frame.x+this.frame.width<=source.width&&this.frame.y+this.frame.height<=source.height,'atlas bounds '+source.file+' '+JSON.stringify(this.frame));}
 }
 static from(){return chipTexture;}
}
const chipTexture=new Texture({source:{width:224,height:224}});
Texture.EMPTY=new Texture({source:{width:1,height:1}});
class Sprite extends Container{constructor(texture){super();this.texture=texture;this.anchor={set(){}};}static from(){return new Sprite(chipTexture);}}
global.document={baseURI:'https://qa.invalid/'};
const metadata=new Map(),assetPaths=new Set(),failure=new Map(),requests=new Map();
let reduced=false;
const Assets={async load(request){
 const f=new URL(typeof request==='string'?request:request.src,document.baseURI).pathname.slice(1),alias=request.alias??f;
 requests.set(alias,(requests.get(alias)??0)+1);
 if(failure.has(alias)){failure.delete(alias);throw Error('QA injected temporary load failure: '+alias);}
 const file=path.join(imageRoot,f);
 ok(fs.existsSync(file),'asset exists: '+f);
 if(!metadata.has(f))metadata.set(f,(async()=>{
  if(dist)ok(fs.readFileSync(file).equals(fs.readFileSync(path.join(root,'public',f))),'dist exact bytes: '+f);
  const v=await sharp(file).metadata();ok(v.width>0&&v.height>0,'image metadata '+f);assetPaths.add(f);return {width:v.width,height:v.height,file:f};
 })());
 return new Texture({source:await metadata.get(f)});
}};
const originalLoad=Module._load;
Module._load=function(r,parent,m){
 if(r==='pixi.js')return {Container,Graphics,Sprite,Text,Rectangle,Texture,Assets};
 if(r==='./PremiumEffects')return {reducedEffects:()=>reduced};
 if(r==='./RigidChipArt')return {rigidChipAlias:()=>undefined};
 if(r==='./SurfaceLighting44')return {surfaceTile44:n=>n};
 if(r==='./BonusArt214')return {approvedBonusAlias:()=>undefined,rigidOrbitAlias:()=>undefined};
 return originalLoad.call(this,r,parent,m);
};
const {ObstaclePreviewAdapter,obstaclePreview,obstaclePreviewModes,creditedGoal,v2GoalKind}=require('../src/match3/ObstaclePreview2509.ts');
const {fieldColors,fieldChipForColor,ObstacleField2508}=require('../src/match3/ObstacleField2508.ts');
const {campaignObstacleEncounter}=require('../src/match3/ObstacleCampaign.ts');
const {campaignLevel,validateLevel}=require('../src/match3/Campaign.ts');
const {MakarLevel}=require('../src/match3/MakarLevel.ts');
const groups={
 'obstacles2509':['magicWater','moss','iceV2','ancientAltar'],
 'obstacle-harmony-v4':['crate'],
 'treasure-region-v2':['gemChest'],
 'crystal-growth-v1':['magicCrystal'],
 'amphora-water-v21':['sealedAmphora'],
 'sand-production-v1':['sand'],
 'frontier-obstacles-v2':['rayIdol','dinoEgg','turtle','coconut'],
 'hazards-2d-v1':['magicTrap','frostTotem','sandVortex','pearlShell'],
 'reward-obstacles-v1':['parrot','seeds','ancientStatue','atlantisHeart','rotatingDisc'],
 'devices-2d-v1':['glowingMushrooms','dinoCage','windTotem','seekerBird','stormCrystal'],
 'ruins-2d-v1':['shockTotem','treasury','treasuryKey','fruitVine','sarcophagus','ancientGolem'],
 'guardians-2d-v1':['iceGuardian','pairedRune','reinforcedChain','sandWorm','lightningOrb'],
 'elemental-2d-v1':['magma','regeneratingCrystal','sandAmphora','sandAmphoraFill','magicBarrier','movingPlatform'],
 'finale-2d-v1':['waterAltar','prismCrystal','movingGuardian','chameleon','magicVortex']
};
const approved=new Map(Object.entries(groups).flatMap(([dir,kinds])=>kinds.map(k=>[k,dir])));
function sourceMatches(texture,kind){return texture?.source?.file?.includes('/'+approved.get(kind)+'/');}
function artSources(node){return [node.texture,...(node.children??[]).flatMap(artSources)].filter(Boolean);}
function cold(){for(const f of Object.keys(require.cache))if(f.startsWith(path.join(src,'ui')+path.sep))delete require.cache[f];requests.clear();}
function makeBoard(){
 const grid=Array.from({length:9},(_,r)=>Array.from({length:7},(_,c)=>1+(r+c)%4));let epoch=1;
 const pieces=grid.flatMap((row,r)=>row.map((type,c)=>({row:r,column:c,type,name:names[type-1],visible:true,locked:false,position:{set(){}},
  isLocked(){return this.locked;},lock(){this.locked=true;},unlock(){this.locked=false;},async animateSwap(){},async animatePop(){}})));
 const b={rows:9,columns:7,tileSize:50,getHeight:()=>450,grid,commonTypes:[1,2,3,4],typesMap:{99:'special-blast',98:'special-row'},
  getViewPositionByGridPosition:q=>({x:q.column*50-150,y:q.row*50-200}),
  getPieceByPosition:q=>pieces.find(x=>x.row===q.row&&x.column===q.column),
  getTypeByPosition:q=>grid[q.row]?.[q.column]??0,getAnimationEpoch:()=>epoch,advanceEpoch:()=>epoch++,
  isProtectedBonus:()=>false,targetPriority:()=>0,waitForSpecial:async(_ms,e)=>e===epoch,
  disposePiece(a){const i=pieces.indexOf(a);if(i>=0)pieces.splice(i,1);},
  releaseTreasureCells(list){for(const q of list)grid[q.row][q.column]=0;},
  async popOrdinaryReward(q){if(this.commonTypes.includes(this.getTypeByPosition(q))&&!this.isFrozen(q))grid[q.row][q.column]=0;}
 };
 return b;
}
function clearCheck(layer){
 eq(layer.active,false);eq(layer.adapter.field.snapshot().length,0);eq(layer.adapter.field.frozenBonuses().length,0);eq(layer.adapter.hasPendingImpacts(),false);
 eq(layer.children.length,0);eq(layer.ground.children.length,0);
 for(const n of ['marks','motions','particles','relics','rewardQueue','treasuryFlights','seekerFlights','crawls','rays','turns','turtleFalls','sandMarks','crystalMarks','amphoraMarks','hazardArt','runeArt','strikeArt','rejections','heldCells']){
  const v=layer[n];eq(v.length??v.size,0,'disposed '+n);
 }
 eq(layer.crateFx.activeCount,0);eq(layer.iceFx.activeCount,0);eq(layer.crystalFx.count,0);eq(layer.amphoraFx.count,0);eq(layer.sandFx.count,0);
}
const levelsByMode=new Map();const allKinds=new Set();
for(let id=1;id<=200;id++){
 const spec=campaignLevel(id);validateLevel(spec);
 const e=campaignObstacleEncounter(id,spec.hard);
 if(!e){legacy++;continue;}
 if(!levelsByMode.has(e.mode))levelsByMode.set(e.mode,[]);
 levelsByMode.get(e.mode).push({...e,id});
}
const footprints=[];
for(const q of cells)for(const d of [[0,1],[1,0]]){
 const group=[q,p(q.row+d[0],q.column+d[1]),p(q.row+2*d[0],q.column+2*d[1])];if(group.every(valid))footprints.push(group);
}
function nearestGroup(field,o){
 const options=footprints.filter(g=>g.every(q=>!field.isBlocked(q)||field.isMatchableCover(q)));
 return options.sort((a,b)=>Math.min(...a.map(q=>Math.abs(q.row-o.row)+Math.abs(q.column-o.column)))-Math.min(...b.map(q=>Math.abs(q.row-o.row)+Math.abs(q.column-o.column))))[0];
}
async function settle(task,layer){
 let done=false,error;task.then(()=>done=true,e=>{error=e;done=true;});
 for(let i=0;!done&&i<150;i++){for(let j=0;j<8;j++)await Promise.resolve();if(!done)layer.tick(50);}
 if(error)throw error;ok(done,'bounded asynchronous render/device settlement');
}
function observeMarks(layer,data){
 const field=layer.adapter.field;
 for(const o of field.snapshot()){
  const m=layer.marks.get(key(o));ok(m&&!m.art.destroyed,data.id+' '+key(o)+' has live mark');
  const textures=[...artSources(m.art),...(m.front?artSources(m.front):[])];
  ok(textures.some(t=>sourceMatches(t,o.kind)),data.id+' '+key(o)+' uses approved art, got '+textures.map(t=>t.source.file).join(','));
  allKinds.add(o.kind);
 }
}
async function runField(mode,data,Layer,art,cancel=false){
 const b=makeBoard(),layer=new Layer(b);b.isFrozen=q=>layer.isFrozen(q);
 b.popDevicePieces=async list=>{const batch=new Set();for(const q of list)if(b.getTypeByPosition(q)>0)layer.adapter.hit(q,true,batch,true);};
 const count=new Map(),level=new MakarLevel(),levelSpec={id:data.id??0,hard:false,obstacles:[],moves:data.moves,goals:data.goals};
 level.reset(levelSpec);
 layer.goalNeeded=kind=>{const i=level.spec.goals.findIndex(g=>g.name==='obstacle-v2-'+kind);return i>=0&&level.remaining[i]>0;};
 layer.onGoal=(name,change)=>{eq(name,creditedGoal(change));count.set(name,(count.get(name)??0)+1);level.collect(name);credits++;};
 layer.reset(mode,data.items);layer.refresh();if(!cancel)fields++;
 const field=layer.adapter.field;
 eq(field.snapshot().length,data.items.length);eq(layer.marks.size,data.items.length);observeMarks(layer,data);
 for(const g of data.goals){const k=v2GoalKind(g.name);if(k){ok(approved.has(k));const icon=art.v2GoalTexture(k);ok(sourceMatches(icon,k),mode+' '+g.name+' cold goal icon '+icon?.source?.file);}}
 const initial=field.snapshot(),refCounts=new Map(),ref=new ObstaclePreviewAdapter(cs=>{for(const c of cs){const g=creditedGoal(c);if(g)refCounts.set(g,(refCounts.get(g)??0)+1);}});
 ref.reset(mode,initial);
 // Each action goes through the real adapter and renderer. A second, independent
 // adapter receives the same batch with the same normalized altar state.
 for(const o of initial){
  for(let n=0;n<4;n++){
   const q=cell(o),batch=new Set(),mirrorBatch=new Set();
   layer.adapter.hit(q,true,batch);ref.hit(q,true,mirrorBatch);
   layer.adapter.hit(q,true,batch);ref.hit(q,true,mirrorBatch);events++;
  }
  const g=nearestGroup(field,o);
  if(g)for(const color of fieldColors){
   const n=fieldChipForColor(color),batch=new Set(),mirrorBatch=new Set();
   layer.adapter.match(g,batch,n);ref.match(g,mirrorBatch,n);
   layer.adapter.match(g,batch,n);ref.match(g,mirrorBatch,n);events++;
  }
 }
 eq(field.snapshot(),ref.field.snapshot(),mode+' deterministic state parity');
 eq([...count].sort(),[...refCounts].sort(),mode+' exact goal credit routing');
 eq(level.remaining,data.goals.map(g=>Math.max(0,g.count-(count.get(g.name)??0))));
 // A third pass on each QA template interrupts the real async device queue
 // while visual fragments and goal flights still exist. Re-entry must sever
 // all stale references before the old promise resumes.
 if(cancel){
  const epoch=b.getAnimationEpoch(),pending=(async()=>{await layer.resolveRays();if(b.getAnimationEpoch()===epoch)await layer.resolveInteractionRewards();})();
  await Promise.resolve();
  b.advanceEpoch();layer.reset();clearCheck(layer);
  const before=[...count];layer.reset(mode,initial);layer.refresh();const fresh=field.snapshot();
  await settle(pending,layer);eq(field.snapshot(),fresh,'old queue never touches new '+mode);
  eq([...count],before,'old queue never credits new '+mode);
  eq(layer.marks.size,fresh.length);
  b.advanceEpoch();layer.reset();clearCheck(layer);canceled++;return;
 }
 // Run queued devices and turn lifecycle through the actual renderer. Recreate
 // the board on every case; intentional stand-ins do not implement full gravity.
 await settle(layer.resolveRays(),layer);await settle(layer.resolveInteractionRewards(),layer);
 layer.adapter.beginTurn();await settle(layer.completeTurn(),layer);await settle(layer.completeTurn(),layer);
 await settle(layer.resolveRays(),layer);await settle(layer.resolveInteractionRewards(),layer);
 for(let i=0;i<26;i++)layer.tick(50);
 for(const q of field.snapshot())ok(layer.marks.has(key(q)),mode+' surviving mark '+key(q));
 eq(level.remaining,data.goals.map(g=>Math.max(0,g.count-(count.get(g.name)??0))));
 const before=[...count];b.advanceEpoch();layer.reset();clearCheck(layer);
 layer.adapter.hit(p(3,3),true,new Set());layer.adapter.beginTurn();await layer.completeTurn();await layer.resolveRays();await layer.resolveInteractionRewards();layer.tick(50);
 eq([...count],before,'retired board cannot report a goal');clearCheck(layer);
}
(async()=>{
 for(const mode of obstaclePreviewModes){
  cold();const art=require('../src/ui/ObstaclePreviewArt2509.ts'),{ObstaclePreviewLayer2509:Layer}=require('../src/ui/ObstaclePreviewLayer2509.ts');
  const template={...obstaclePreview(mode),id:'QA '+mode};
  // Mirrors the production GameScreen.show() dependency for crate art; the
  // remainder must come from that mode's own cold loader alone.
  if(template.items.some(o=>o.kind==='crate'))await require('../src/ui/ObstacleHarmonyV4.ts').loadObstacleHarmonyArt(['crate']);
  await Promise.all([art.loadV2ObstacleArt(mode),art.loadV2ObstacleArt(mode)]);
  coldModes++;
  const loaded=[...requests.entries()];
  await art.loadV2ObstacleArt(mode);eq([...requests.entries()],loaded,'warm loader does not re-request '+mode);
  for(const data of [template,...(levelsByMode.get(mode)??[])])for(const flag of [false,true]){reduced=flag;await runField(mode,data,Layer,art);}
  reduced=false;await runField(mode,template,Layer,art,true);
 }
 eq(coldModes,59);eq(fields,328);eq(canceled,59);eq(legacy,95);eq(allKinds.size,49);
 // A failed image is cosmetic for this entry, but must be retried on the next
 // level. Successful assets are not downloaded again; concurrent requests join.
 cold();const art=require('../src/ui/ObstaclePreviewArt2509.ts'),treasure=require('../src/ui/TreasureRegionArt.ts'),eater=require('../src/ui/PhoenixEaterArt.ts');
 const baseAlias='ac2509-obstacle-moss-1',chestAlias='treasure-region-v2-chest-gold-closed',eaterAlias='phoenix-eater-v12-open';
 for(const n of [baseAlias,chestAlias,eaterAlias])failure.set(n,true);
 const warn=console.warn;console.warn=()=>{};
 try{
  await Promise.all([art.loadV2ObstacleArt('moss'),art.loadV2ObstacleArt('moss'),treasure.loadTreasureRegionArt(),eater.loadPhoenixEaterArt()]);
  eq(art.v2Texture('moss',1),undefined);eq(treasure.treasureRegionTexture('gold'),undefined);eq(eater.eaterTexture(3,true),undefined);
  const before=new Map(requests);
  await Promise.all([art.loadV2ObstacleArt('moss'),art.loadV2ObstacleArt('moss'),treasure.loadTreasureRegionArt(),treasure.loadTreasureRegionArt(),eater.loadPhoenixEaterArt(),eater.loadPhoenixEaterArt()]);
  ok(sourceMatches(art.v2Texture('moss',1),'moss'));ok(sourceMatches(treasure.treasureRegionTexture('gold'),'gemChest'));ok(eater.eaterTexture(3,true)?.source.file.includes('/phoenix-eater-v12/'));
  for(const [alias,n] of before)eq(requests.get(alias),n+([baseAlias,chestAlias,eaterAlias].includes(alias)?1:0),'only missing assets retried: '+alias);
  // The newly fixed mixed-family dependency also survives an atlas outage.
  const guardianAlias='guardians-2d-v1';failure.set(guardianAlias,true);
  await art.loadV2ObstacleArt('mixed8');ok(!sourceMatches(art.v2Texture('iceGuardian',3),'iceGuardian'));
  const beforeAtlas=new Map(requests);
  await Promise.all([art.loadV2ObstacleArt('mixed8'),art.loadV2ObstacleArt('mixed8')]);
  ok(sourceMatches(art.v2Texture('iceGuardian',3),'iceGuardian'));
  for(const [alias,n] of beforeAtlas)eq(requests.get(alias),n+(alias===guardianAlias?1:0),'only interrupted atlas retried: '+alias);
 }finally{console.warn=warn;}
 console.log('Obstacle Final QA 1.0: '+checks+' checks; '+coldModes+' isolated cold modes; '+fields+' level/render cycles (normal + reduced motion); '+canceled+' interrupted/re-entered modes; '+legacy+' legacy level definitions; '+events+' impact batches; '+credits+' goal events; '+assetPaths.size+' actual image files; '+frames+' atlas crops from dimensions; '+(dist?'packaged bytes verified':'public files verified')+'. Headless renderer doubles, not iPhone/GPU.');
})().catch(e=>{console.error(e);process.exitCode=1;});

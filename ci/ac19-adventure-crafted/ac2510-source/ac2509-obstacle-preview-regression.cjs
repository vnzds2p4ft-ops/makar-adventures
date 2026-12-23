const assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module'),path=require('node:path');
const ts=require(process.env.TYPESCRIPT_PATH||'typescript');
Module._extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
let checks=0;
const eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const ok=(a,m)=>{assert.ok(a,m);checks++;};
const names=['crate-1','crate-2','crate-3','magicWater-1','moss-1','moss-2','iceV2-1','iceV2-2','ancientAltar-0','ancientAltar-1','ancientAltar-2','ancientAltar-3','relic-1'];
for(const n of names){
 const bytes=fs.readFileSync('public/adventure-crafted/obstacles2509/'+n+'.webp');
 eq(bytes.subarray(0,4).toString(),'RIFF');eq(bytes.subarray(8,12).toString(),'WEBP');ok(bytes.length>1000);
 if(process.argv.includes('--dist'))eq(fs.readFileSync('dist/adventure-crafted/obstacles2509/'+n+'.webp').equals(bytes),true);
}
const atlas=fs.readFileSync('public/adventure-crafted/obstacles2510/atlas.webp');
eq(atlas.subarray(0,4).toString(),'RIFF');eq(atlas.subarray(8,12).toString(),'WEBP');ok(atlas.length>10000&&atlas.length<700000);
if(process.argv.includes('--dist'))eq(fs.readFileSync('dist/adventure-crafted/obstacles2510/atlas.webp').equals(atlas),true);
if(process.argv.includes('--dist')){console.log('AC.25.09: '+checks+' packaged asset assertions.');process.exit(0);}
const {ObstaclePreviewAdapter, obstaclePreview, obstaclePreviewModes,creditedGoal,v2Goal,validObstaclePreview}=require('../src/match3/ObstaclePreview2509.ts');
const p=(row,column)=>({row,column});
const at=(a,c,k)=>a.field.snapshot().find(o=>o.row===c.row&&o.column===c.column&&o.kind===k);
const fixture=mode=>{const changes=[];const a=new ObstaclePreviewAdapter(cs=>changes.push(...cs));a.reset(mode);return {a,changes};};
for(const mode of obstaclePreviewModes){
 const spec=obstaclePreview(mode);ok(spec.goals.length>0&&spec.goals.length<=4);ok(spec.moves>0&&spec.moves<=35);
 const {a}=fixture(mode);eq(a.field.snapshot().length,spec.items.length);
 for(const goal of spec.goals)ok(goal.name.startsWith('obstacle-v2-')&&goal.count>0);
 eq(validObstaclePreview(mode),mode);
}
eq(validObstaclePreview('garbage'),undefined);
{
 const {a,changes}=fixture('water'),wet=p(4,2),target=p(4,1),future=p(4,0),dry=p(0,0);
 const batch=new Set();
 a.match([wet,target,target],batch);
 eq(a.field.waterCount(),3);a.hit(target,false,batch);eq(a.field.waterCount(),3);
 a.match([wet,target,future],batch);eq(a.field.waterCount(),3);
 a.match([dry,p(0,1),p(0,2)],new Set());eq(a.field.waterCount(),3,'dry disjoint group does not spread');
 a.bonusPlan(dry,[p(1,2)]);a.hit(p(1,2),true);eq(a.field.waterCount(),3);
 a.bonusPlan(wet,[future,p(2,2),p(2,3)]);eq(a.field.waterCount(),3,'planning is not impact');
 a.hit(future,true,new Set());eq(a.field.waterCount(),4);
 a.converted(p(2,2));eq(a.field.waterCount(),5);
 a.finish();a.hit(p(2,3),true);eq(a.field.waterCount(),5,'unconfirmed targets expire');
 eq(changes.filter(c=>creditedGoal(c)===v2Goal('magicWater')).length,3);
 a.reset();a.match([wet,target],new Set());a.hit(target,true);eq(a.field.waterCount(),0);
}
{
 const {a,changes}=fixture('crate'),target=p(5,5);
 const batch=new Set();a.match([p(5,4),p(4,5),p(5,6)],batch);
 eq(at(a,target,'crate').value,2);a.hit(p(5,4),false,batch);eq(at(a,target,'crate').value,2);
 const wave=new Set();a.hit(target,true,wave);a.hit(target,true,wave);eq(at(a,target,'crate').value,1);
 a.hit(target,true);eq(at(a,target,'crate'),undefined);eq(a.field.isBlocked(target),false);
 eq(changes.filter(c=>creditedGoal(c)===v2Goal('crate')).length,1);
}
{
 const {a,changes}=fixture('ice'),c=p(4,4);
 eq(a.field.isMatchableCover(c),true);
 a.match([p(4,3),p(3,4),p(5,4)],new Set());eq(at(a,c,'iceV2').value,2,'adjacency cannot damage V2 ice');
 const batch=new Set();a.match([c,p(4,3),p(4,2)],batch);a.hit(c,false,batch);eq(at(a,c,'iceV2').value,1);
 a.hit(c,true);eq(a.field.isBlocked(c),false);
 eq(changes.filter(c=>creditedGoal(c)===v2Goal('iceV2')).length,1);
}
{
 const {a,changes}=fixture('moss'),c=p(6,3);
 eq(a.field.isBlocked(c),false);
 a.match([p(5,3),p(4,3),p(3,3)],new Set());eq(at(a,c,'moss').value,2);
 a.match([c,p(6,2),p(6,4)],new Set());eq(at(a,c,'moss').value,1);
 a.hit(c,true);eq(at(a,c,'moss'),undefined);eq(changes.filter(x=>creditedGoal(x)===v2Goal('moss')).length,2);
}
{
 const {a,changes}=fixture('altar'),c=p(2,3);
 eq(a.field.isBlocked(c),true);
 a.match([p(2,2),p(2,4),p(3,3)],new Set());eq(at(a,c,'ancientAltar').value,1);
 const batch=new Set();a.hit(c,true,batch);a.hit(c,true,batch);eq(at(a,c,'ancientAltar').value,2);
 a.match([p(1,3),p(1,2),p(1,1)],new Set());eq(at(a,c,'ancientAltar').value,0);
 eq(a.field.isBlocked(c),true);eq(changes.filter(x=>creditedGoal(x)===v2Goal('ancientAltar')).length,1);
}
// AC.25.10: each actual chip color, stage, adjacency, rejection and duplicate event.
const {fieldColors,fieldChipForColor,fieldColorForChip,ObstacleField2508}=require('../src/match3/ObstacleField2508.ts');
for(const color of fieldColors){
 const name=fieldChipForColor(color), other=fieldChipForColor(fieldColors.find(c=>c!==color));
 eq(fieldColorForChip(name),color);eq(fieldColorForChip('special-blast'),undefined);
 const a=new ObstaclePreviewAdapter(()=>{});
 a.reset('mixed2');const c=p(3,3),d=p(6,3);
 a.field.reset([{...c,kind:'gemChest',value:3,color},{...d,kind:'magicCrystal',value:0,color}]);
 const batch=new Set(), near=[p(3,2),p(2,3),p(3,4)];
 a.match(near,new Set(),other);eq(at(a,c,'gemChest').value,3);
 a.match(near,new Set());eq(at(a,c,'gemChest').value,3);
 a.match(near,batch,name);a.match(near,batch,name);eq(at(a,c,'gemChest').value,2);
 const wave=new Set();a.hit(c,true,wave);a.hit(c,true,wave);eq(at(a,c,'gemChest').value,1);
 a.match([p(2,2)],new Set(),name);eq(at(a,c,'gemChest').value,1);
 a.match(near,new Set(),name);eq(at(a,c,'gemChest'),undefined);
 a.hit(d,true);eq(at(a,d,'magicCrystal').value,0);eq(a.priority(d,()=>true),0);
 a.match([p(6,2)],new Set(),other);eq(at(a,d,'magicCrystal').value,0);
 for(let i=1;i<=3;i++){
   const b=new Set();a.match([p(6,2),p(5,3),p(6,4)],b,name);a.match([p(6,2)],b,name);
   eq(at(a,d,'magicCrystal')?.value,i===3?undefined:i);
 }
 eq(a.field.isBlocked(d),false);
}
{
 const {a,changes}=fixture('chest'),c=p(3,2);
 a.match([p(3,1)],new Set(),'piece-frog');eq(changes.at(-1).action,'reject');eq(creditedGoal(changes.at(-1)),undefined);
 a.match([p(3,1)],new Set(),'piece-dragon');eq(at(a,c,'gemChest').value,2);
 a.hit(c,true);a.hit(c,true);eq(changes.filter(c=>creditedGoal(c)===v2Goal('gemChest')).length,1);
}
{
 const {a,changes}=fixture('crystal'),c=p(2,3);
 a.hit(c,true);eq(changes.at(-1).action,'reject');eq(creditedGoal(changes.at(-1)),undefined);
 for(let i=0;i<3;i++)a.match([p(2,2)],new Set(),'piece-newt');
 eq(changes.at(-1).action,'collect');eq(changes.at(-1).after,3);
 eq(changes.filter(c=>creditedGoal(c)===v2Goal('magicCrystal')).length,1);
}
{
 const {a,changes}=fixture('amphora'),c=p(5,5);
 a.match([p(5,4),p(4,5)],new Set());eq(at(a,c,'sealedAmphora').value,2);
 a.hit(c,true);eq(at(a,c,'sealedAmphora').value,1);a.hit(c,true);
 eq(a.field.isBlocked(c),false);eq(changes.filter(c=>creditedGoal(c)===v2Goal('sealedAmphora')).length,1);
}
{
 const {a,changes}=fixture('sand'),c=p(7,3);
 eq(a.field.isBlocked(c),false);
 a.match([p(6,3)],new Set());eq(at(a,c,'sand').value,2);
 const b=new Set();a.match([c,c],b,'piece-dragon');a.hit(c,false,b);eq(at(a,c,'sand').value,1);
 a.hit(c,true);eq(at(a,c,'sand'),undefined);
 eq(changes.filter(c=>creditedGoal(c)===v2Goal('sand')).length,1);
}
{
 const f=new ObstacleField2508(()=>true),c=p(3,3);
 for(const o of [{...c,kind:'gemChest',value:3},{...c,kind:'magicCrystal',value:3,color:'coral'},{...c,kind:'magicCrystal',value:0,color:'bad'},{...c,kind:'sand',value:1,color:'gold'}]) {
   assert.throws(()=>f.reset([o]));checks++;
 }
}
// Source anchors prove the live board commit (and not hints/preview) calls the adapter,
// after the matched ice snapshot. Actual device/browser acceptance is still required.
const board=fs.readFileSync('src/match3/Match3Board.ts','utf8');
const screen=fs.readFileSync('src/screens/GameScreen.ts','utf8');
const processSource=fs.readFileSync('src/match3/Match3Process.ts','utf8');
ok(board.indexOf('const covered = !causedBySpecial')>=0&&board.indexOf('this.onV2Match?.(')>board.indexOf('const covered = !causedBySpecial'));
ok(/this\.typesMap\[this\.getTypeByPosition\(positions\[0\]\)\]/.test(board));
ok(/this\.onV2BonusPlan\(\s*origin,\s*targets\.filter/.test(board));
ok(processSource.includes('await Promise.all(matches.map((group) => this.match3.board.popPieces(group)))'));
ok(screen.includes('const modeV2 = playtestObstaclePreview();'));
ok(screen.includes('this.match3.addChildAt(this.obstaclesV2.ground,'));
ok(screen.includes('this.obstaclesV2.adapter.hit(position, special, batch);'));
ok(screen.includes('economy.begin(playtestActive() ? 0 : this.level.spec.id)'));
ok(screen.includes('await loadV2ObstacleArt(this.obstaclesV2.adapter.mode)'));
ok(screen.includes('this.obstaclesV2.adapter.finish()'));
// Renderer lifecycle with deterministic stand-ins; exercise real class, no fake claims of an iPhone run.
class Container {
 constructor(){this.children=[];this.alpha=1;this.position={set:(x=0,y=x)=>{this.x=x;this.y=y;}};this.scale={set:()=>{}};this.destroyed=false;}
 addChild(...items){for(const i of items){if(i.parent)i.parent.removeChild(i);this.children.push(i);i.parent=this;}return items[0];}
 removeChild(i){this.children=this.children.filter(c=>c!==i);i.parent=undefined;}
 destroy(opts){ok(!this.destroyed,'never double destroy');this.destroyed=true;if(opts?.children)for(const c of [...this.children])c.destroy(opts);if(this.parent)this.parent.removeChild(this);}
}
class Graphics extends Container{}
for(const method of ['roundRect','stroke','fill','circle'])Graphics.prototype[method]=function(){return this;};
class Sprite extends Container{constructor(t){super();this.texture=t;this.anchor={set(){}};}}
class Texture { constructor(opts){this.width=opts.frame.w;this.height=opts.frame.h;this.source=opts.source;this.frame=opts.frame;} static from(){return tex;} }
Texture.EMPTY={width:1,height:1};const tex={width:192,height:192,source:{}};
class Rectangle {constructor(x,y,w,h){Object.assign(this,{x,y,w,h});}}
global.document={baseURI:'https://test.invalid/'};
const load=Module._load;let reduced=false,loads=0;Module._load=function(r,p,m){
 if(r==='pixi.js')return {Container,Graphics,Sprite,Rectangle,Texture,Assets:{async load(){loads++;return tex;}}};
 if(r==='./PremiumEffects')return {reducedEffects:()=>reduced};
 if(r==='./RigidChipArt')return {rigidChipAlias:()=>undefined};
 if(r==='./SurfaceLighting44')return {surfaceTile44:n=>n};
 return load.call(this,r,p,m);
};
const {ObstaclePreviewLayer2509}=require('../src/ui/ObstaclePreviewLayer2509.ts');
const {loadV2ObstacleArt,v2GoalTexture,v2Texture,v2ArtStages2510}=require('../src/ui/ObstaclePreviewArt2509.ts');
(async()=>{
 await loadV2ObstacleArt();await loadV2ObstacleArt();eq(loads,13);eq(v2GoalTexture('ancientAltar'),tex);
 await loadV2ObstacleArt('mixed2');await loadV2ObstacleArt('chest');eq(loads,14);eq(v2ArtStages2510.length,37);
 for(const color of fieldColors){for(let n=0;n<=3;n++){ok(v2Texture('gemChest',n,color));ok(v2Texture('magicCrystal',n,color));}}
 ok(v2Texture('sealedAmphora',3));ok(v2Texture('sand',2));
 const chips=new Map();
 const board={tileSize:50,getHeight:()=>450,getViewPositionByGridPosition:q=>({x:q.column*50-150,y:q.row*50-200}),
  getPieceByPosition:q=>{const k=q.row+':'+q.column;if(!chips.has(k))chips.set(k,{visible:true,locked:false,isLocked(){return this.locked;},lock(){this.locked=true;},unlock(){this.locked=false;}});return chips.get(k);}};
 const layer=new ObstaclePreviewLayer2509(board);
 let goals=0;layer.onGoal=()=>goals++;
 layer.reset('mixed');layer.refresh();ok(layer.ground.children.length>0);ok(layer.children.length>0);
 eq(board.getPieceByPosition(p(3,1)).visible,false);eq(board.getPieceByPosition(p(4,2)).visible,true);
 layer.adapter.match([p(3,2),p(4,2),p(4,3)],new Set());eq(board.getPieceByPosition(p(3,1)).visible,true);
 ok(goals>0);for(let i=0;i<20;i++)layer.tick(28);
 layer.reset('altar');layer.refresh();for(let i=0;i<9;i++)layer.adapter.hit(p(2,3),true,new Set());for(let i=0;i<24;i++)layer.tick(25);
 layer.reset();eq(layer.ground.children.length,0);eq(layer.children.length,0);
 layer.reset('mixed2');layer.refresh();const before=layer.children.length;
 layer.adapter.match([p(2,2)],new Set(),'piece-frog');eq(layer.children.length,before);
 for(let i=0;i<12;i++)layer.tick(25);
 layer.adapter.hit(p(3,2),true);layer.adapter.hit(p(3,2),true);layer.adapter.hit(p(3,2),true);
 for(let i=0;i<3;i++)layer.adapter.match([p(6,2)],new Set(),'piece-snake');
 for(let i=0;i<24;i++)layer.tick(25);
 layer.reset();eq(layer.ground.children.length,0);eq(layer.children.length,0);
 reduced=true;layer.reset('moss');layer.refresh();layer.adapter.hit(p(6,3),true);layer.adapter.hit(p(6,3),true);layer.reset();eq(layer.ground.children.length,0);
 console.log('AC.25.09–10: '+checks+' assertions — registered art, real rule adapter, per-hit goals, water plans, stage transitions, source integration and lifecycle.');
})().catch(e=>{console.error(e);process.exitCode=1;});

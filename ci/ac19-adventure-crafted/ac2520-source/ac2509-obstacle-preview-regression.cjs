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
const atlas2511=fs.readFileSync('public/adventure-crafted/obstacles2511/atlas.webp');
eq(atlas2511.subarray(0,4).toString(),'RIFF');eq(atlas2511.subarray(8,12).toString(),'WEBP');ok(atlas2511.length>10000&&atlas2511.length<700000);
if(process.argv.includes('--dist'))eq(fs.readFileSync('dist/adventure-crafted/obstacles2511/atlas.webp').equals(atlas2511),true);
const atlas2512=fs.readFileSync('public/adventure-crafted/obstacles2512/atlas.webp');
eq(atlas2512.subarray(0,4).toString(),'RIFF');eq(atlas2512.subarray(8,12).toString(),'WEBP');ok(atlas2512.length>10000&&atlas2512.length<700000);
if(process.argv.includes('--dist'))eq(fs.readFileSync('dist/adventure-crafted/obstacles2512/atlas.webp').equals(atlas2512),true);
const atlas2513=fs.readFileSync('public/adventure-crafted/obstacles2513/atlas.webp');
eq(atlas2513.subarray(0,4).toString(),'RIFF');eq(atlas2513.subarray(8,12).toString(),'WEBP');ok(atlas2513.length>10000&&atlas2513.length<700000);
if(process.argv.includes('--dist'))eq(fs.readFileSync('dist/adventure-crafted/obstacles2513/atlas.webp').equals(atlas2513),true);
const atlas2514=fs.readFileSync('public/adventure-crafted/obstacles2514/atlas.webp');
eq(atlas2514.subarray(0,4).toString(),'RIFF');eq(atlas2514.subarray(8,12).toString(),'WEBP');ok(atlas2514.length>10000&&atlas2514.length<700000);
if(process.argv.includes('--dist'))eq(fs.readFileSync('dist/adventure-crafted/obstacles2514/atlas.webp').equals(atlas2514),true);
const atlas2515=fs.readFileSync('public/adventure-crafted/obstacles2515/atlas.webp');
eq(atlas2515.subarray(0,4).toString(),'RIFF');eq(atlas2515.subarray(8,12).toString(),'WEBP');ok(atlas2515.length>10000&&atlas2515.length<700000);
if(process.argv.includes('--dist'))eq(fs.readFileSync('dist/adventure-crafted/obstacles2515/atlas.webp').equals(atlas2515),true);
const atlas2516=fs.readFileSync('public/adventure-crafted/obstacles2516/atlas.webp');
eq(atlas2516.subarray(0,4).toString(),'RIFF');eq(atlas2516.subarray(8,12).toString(),'WEBP');ok(atlas2516.length>10000&&atlas2516.length<700000);
if(process.argv.includes('--dist'))eq(fs.readFileSync('dist/adventure-crafted/obstacles2516/atlas.webp').equals(atlas2516),true);
const atlas2517=fs.readFileSync('public/adventure-crafted/obstacles2517/atlas.webp');
eq(atlas2517.subarray(0,4).toString(),'RIFF');eq(atlas2517.subarray(8,12).toString(),'WEBP');ok(atlas2517.length>10000&&atlas2517.length<700000);
if(process.argv.includes('--dist'))eq(fs.readFileSync('dist/adventure-crafted/obstacles2517/atlas.webp').equals(atlas2517),true);
const atlas2518=fs.readFileSync('public/adventure-crafted/obstacles2518/atlas.webp');
eq(atlas2518.subarray(0,4).toString(),'RIFF');eq(atlas2518.subarray(8,12).toString(),'WEBP');ok(atlas2518.length>10000&&atlas2518.length<700000);
if(process.argv.includes('--dist'))eq(fs.readFileSync('dist/adventure-crafted/obstacles2518/atlas.webp').equals(atlas2518),true);
const atlas2519=fs.readFileSync('public/adventure-crafted/obstacles2519/atlas.webp');
eq(atlas2519.subarray(0,4).toString(),'RIFF');eq(atlas2519.subarray(8,12).toString(),'WEBP');ok(atlas2519.length>10000&&atlas2519.length<700000);
if(process.argv.includes('--dist'))eq(fs.readFileSync('dist/adventure-crafted/obstacles2519/atlas.webp').equals(atlas2519),true);
const atlas2520=fs.readFileSync('public/adventure-crafted/obstacles2520/atlas.webp');
eq(atlas2520.subarray(0,4).toString(),'RIFF');eq(atlas2520.subarray(8,12).toString(),'WEBP');ok(atlas2520.length>10000&&atlas2520.length<700000);
if(process.argv.includes('--dist'))eq(fs.readFileSync('dist/adventure-crafted/obstacles2520/atlas.webp').equals(atlas2520),true);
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
// AC.25.11: directed rays and post-settlement solid movement, all cardinal directions.
const {fieldDirections,fieldRay,fieldStep}=require('../src/match3/ObstacleField2508.ts');
for(const direction of fieldDirections) {
 const c=p(3,3),step=fieldStep(c,direction);
 const cells=fieldRay(c,direction,q=>q.row>=0&&q.row<7&&q.column>=0&&q.column<7);
 eq(cells.length,3);eq(cells[0],step);eq(cells[2],fieldStep(fieldStep(step,direction),direction));
 eq(fieldRay(c,direction,q=>q.row>=0&&q.row<7&&q.column>=0&&q.column<7&&!(q.row===step.row&&q.column===step.column)),[]);
 const {a,changes}=fixture('idol');
 a.field.reset([{...c,kind:'rayIdol',value:0,direction}]);
 a.hit(c,true);eq(at(a,c,'rayIdol').value,0);
 a.match([p(2,2)],new Set());eq(at(a,c,'rayIdol').value,0);
 for(let i=1;i<=3;i++){
  const batch=new Set();a.match([p(3,2),p(3,4),p(2,3)],batch);a.match([p(3,2)],batch);eq(at(a,c,'rayIdol').value,i%3);
 }
 eq(a.takeRays(),[{origin:c,direction,cells:fieldRay(c,direction,q=>q.row>=0&&q.row<9&&q.column>=0&&q.column<7)}]);eq(a.takeRays(),[]);
 eq(changes.filter(c=>creditedGoal(c)===v2Goal('rayIdol')).length,1);eq(a.priority(c,()=>true),0);eq(a.field.isBlocked(c),true);
 for(let i=0;i<3;i++)a.match([p(3,2)],new Set());
 eq(a.takeRays().length,1);a.reset();eq(a.takeRays(),[]);
}
for(const kind of ['dinoEgg','coconut']){
 const {a,changes}=fixture(kind==='dinoEgg'?'egg':'coconut'),c=p(5,5);
 a.match([p(4,4)],new Set());eq(at(a,c,kind).value,3);
 const batch=new Set();a.match([p(5,4),p(4,5),p(5,6)],batch);eq(at(a,c,kind).value,2);
 const wave=new Set();a.hit(c,true,wave);a.hit(c,true,wave);eq(at(a,c,kind).value,1);a.hit(c,true);
 eq(at(a,c,kind),undefined);eq(a.field.isBlocked(c),false);eq(changes.filter(c=>creditedGoal(c)===v2Goal(kind)).length,1);
}
{
 const {a,changes}=fixture('turtle'),c=p(3,2),next=p(3,3);
 eq(a.completeTurn(()=>true),false);eq(at(a,c,'turtle').value,3);
 a.beginTurn();a.beginTurn();eq(a.completeTurn(()=>true),true);eq(at(a,c,'turtle'),undefined);eq(at(a,next,'turtle').value,3);
 eq(a.completeTurn(()=>true),false);eq(at(a,next,'turtle').value,3);
 a.beginTurn();eq(a.completeTurn(()=>false),false);eq(at(a,next,'turtle').direction,'left');eq(changes.at(-1).action,'turn');
 a.beginTurn();eq(a.completeTurn(()=>true),true);eq(at(a,c,'turtle').direction,'left');
 a.match([p(3,3)],new Set());eq(at(a,c,'turtle').value,2);a.hit(c,true);a.hit(c,true);eq(at(a,c,'turtle'),undefined);
 eq(changes.filter(c=>creditedGoal(c)===v2Goal('turtle')).length,1);
 a.finish();eq(a.completeTurn(()=>true),false);
}
{
 const f=new ObstacleField2508(q=>q.row>=0&&q.row<5&&q.column>=0&&q.column<5);
 const t=(r,c,d)=>({...p(r,c),kind:'turtle',direction:d,value:2});
 f.reset([t(2,1,'right'),t(2,3,'left')]);const cs=f.advanceTurtles(()=>true);
 eq(cs.map(c=>c.action),['move','turn']);eq(f.snapshot().filter(x=>x.kind==='turtle').length,2);
 eq(f.isBlocked(p(2,1)),false);eq(f.isBlocked(p(2,2)),true);eq(f.isBlocked(p(2,3)),true);
 f.reset([t(2,1,'right'),{...p(2,2),kind:'sand',value:1}]);eq(f.advanceTurtles(()=>true)[0].action,'turn');
 f.reset([t(2,0,'left')]);eq(f.advanceTurtles(()=>true)[0].action,'turn');eq(f.snapshot()[0].direction,'right');
 for(const o of [{...p(2,2),kind:'turtle',value:3},{...p(2,2),kind:'rayIdol',direction:'up',value:3},{...p(0,0),kind:'rayIdol',direction:'up',value:0}]){
  assert.throws(()=>f.reset([o]));checks++;
 }
}
// AC.25.12: permanent trap, two-turn warning/cooldown, one-move ice, no repeated target.
// AC.25.13: color food, exact growth/collection, segmented destruction, independent runes.
const {heartRunes}=require('../src/match3/ObstacleField2508.ts');
{
 const {a,changes}=fixture('parrot'),c=p(3,2),near=p(3,1),away=p(2,1);
 eq(a.field.isBlocked(c),true);eq(a.priority(c,()=>true),0);
 a.match([away],new Set(),'piece-dragon');eq(at(a,c,'parrot').value,3);
 a.match([near],new Set(),'piece-frog');eq(at(a,c,'parrot').value,3);
 a.hit(c,true);eq(at(a,c,'parrot').value,3);
 const batch=new Set();a.match([near,p(2,2),p(3,3)],batch,'piece-dragon');a.match([near],batch,'piece-dragon');a.hit(near,false,batch);
 eq(at(a,c,'parrot').value,2);a.match([near],new Set(),'piece-dragon');eq(at(a,c,'parrot').value,1);
 a.match([near],new Set(),'piece-dragon');eq(at(a,c,'parrot'),undefined);eq(a.field.isBlocked(c),false);
 a.match([near],new Set(),'piece-dragon');eq(changes.filter(x=>creditedGoal(x)===v2Goal('parrot')).length,1);
}
{
 const {a,changes}=fixture('seeds'),c=p(5,1);
 eq(a.field.isBlocked(c),false);eq(a.priority(c,()=>true),0);
 a.hit(c,true);a.match([c],new Set());eq(at(a,c,'seeds').value,1);
 const b=new Set();a.match([p(5,0),p(4,1),c],b);a.hit(c,false,b);eq(at(a,c,'seeds').value,2);
 a.hit(c,true);eq(at(a,c,'seeds').value,2);
 a.match([c,p(5,0)],new Set());eq(at(a,c,'seeds').value,3);eq(a.priority(c,()=>true),150);
 a.match([p(5,0)],new Set());eq(at(a,c,'seeds').value,3);
 a.match([c],new Set());eq(at(a,c,'seeds'),undefined);
 eq(changes.filter(x=>creditedGoal(x)===v2Goal('seeds')).length,1);
 const d=p(6,5);eq(at(a,d,'seeds').value,3);a.hit(d,true);eq(at(a,d,'seeds'),undefined);
 eq(changes.filter(x=>creditedGoal(x)===v2Goal('seeds')).length,2);
}
{
 const {a,changes}=fixture('statue'),c=p(3,1);
 a.match([p(2,0)],new Set());eq(at(a,c,'ancientStatue').value,3);
 const b=new Set();a.match([p(2,1),p(3,0)],b);a.match([p(3,0)],b);eq(at(a,c,'ancientStatue').value,2);
 const wave=new Set();a.hit(c,true,wave);a.hit(c,true,wave);eq(at(a,c,'ancientStatue').value,1);
 a.hit(c,true);eq(a.field.isBlocked(c),false);
 eq(changes.filter(x=>creditedGoal(x)===v2Goal('ancientStatue')).length,1);
}
{
 const {a,changes}=fixture('heart'),c=p(2,2),up=p(1,2),left=p(2,1),right=p(2,3),down=p(3,2);
 eq(heartRunes(at(a,c,'atlantisHeart')).map(r=>r.cell),[up,left,right]);
 eq(a.priority(c,()=>true),0);
 a.hit(c,true);a.hit(up,true);a.match([down],new Set());eq(at(a,c,'atlantisHeart').value,0);
 const b=new Set();a.match([up,left],b);a.match([left],b);eq(at(a,c,'atlantisHeart').value,1);
 eq(at(a,c,'atlantisHeart').runeMask,1);eq(changes.at(-1).source,up);
 a.match([up],new Set());eq(at(a,c,'atlantisHeart').value,1);
 a.match([right],new Set());eq(at(a,c,'atlantisHeart').value,2);eq(at(a,c,'atlantisHeart').runeMask,5);
 eq(heartRunes(at(a,c,'atlantisHeart')).map(r=>r.charged),[true,false,true]);
 a.match([left],new Set());eq(at(a,c,'atlantisHeart'),undefined);eq(a.field.isBlocked(c),false);
 eq(changes.at(-1).action,'collect');eq(changes.at(-1).source,left);
 a.match([left],new Set());eq(changes.filter(x=>creditedGoal(x)===v2Goal('atlantisHeart')).length,1);
 assert.throws(()=>a.field.reset([{...p(0,2),kind:'atlantisHeart',value:0}]),/runes/);checks++;
 assert.throws(()=>a.field.reset([{...c,kind:'atlantisHeart',value:2,runeMask:1}]),/runes/);checks++;
 assert.throws(()=>a.field.reset([{...c,kind:'atlantisHeart',value:0},{...up,kind:'crate',value:1}]),/blocked/);checks++;
 eq(at(a,p(6,4),'atlantisHeart').value,0,'invalid reset is transactional');
}
// AC.25.14: quarter-turn disk, direct ground layers, cage bar release, queued wind.
const {windShiftPlan}=require('../src/match3/ObstaclePreview2509.ts');
{
 const {a,changes}=fixture('disc'),c=p(3,2);
 eq(a.field.isBlocked(c),true);
 a.match([p(2,1)],new Set());eq(at(a,c,'rotatingDisc').value,4);
 const b=new Set();a.match([p(3,1),p(2,2)],b);a.match([p(3,3)],b);eq(at(a,c,'rotatingDisc').value,3);
 const wave=new Set();a.hit(c,true,wave);a.hit(c,true,wave);eq(at(a,c,'rotatingDisc').value,2);
 a.match([p(3,3)],new Set());eq(at(a,c,'rotatingDisc').value,1);
 a.hit(c,true);eq(a.field.isBlocked(c),false);eq(at(a,c,'rotatingDisc'),undefined);
 a.hit(c,true);eq(changes.filter(x=>creditedGoal(x)===v2Goal('rotatingDisc')).length,1);
}
{
 const {a,changes}=fixture('mushrooms'),c=p(5,1);
 eq(a.field.isBlocked(c),false);eq(a.priority(c,()=>true),150);
 a.match([p(5,0),p(4,1)],new Set());eq(at(a,c,'glowingMushrooms').value,2);
 const b=new Set();a.match([c,p(5,0)],b);a.hit(c,false,b);eq(at(a,c,'glowingMushrooms').value,1);
 const hit=new Set();a.hit(c,true,hit);a.hit(c,true,hit);eq(at(a,c,'glowingMushrooms'),undefined);eq(a.field.isBlocked(c),false);
 eq(changes.filter(x=>creditedGoal(x)===v2Goal('glowingMushrooms')).length,1);
}
{
 const {a,changes}=fixture('cage'),c=p(2,2);
 eq(a.field.isBlocked(c),true);a.match([p(1,1)],new Set());eq(at(a,c,'dinoCage').value,3);
 const b=new Set();a.match([p(1,2),p(2,1)],b);a.match([p(2,1)],b);eq(at(a,c,'dinoCage').value,2);
 a.hit(c,true);eq(at(a,c,'dinoCage').value,1);
 a.hit(c,true);eq(a.field.isBlocked(c),false);
 eq(changes.filter(x=>creditedGoal(x)===v2Goal('dinoCage')).length,1);
}
{
 const {a,changes}=fixture('wind'),c=p(2,1);
 eq(a.priority(c,()=>true),0);eq(a.field.isBlocked(c),true);
 a.hit(c,true);a.match([p(1,0)],new Set());eq(at(a,c,'windTotem').value,0);
 const b=new Set();a.match([p(2,0),p(1,1)],b);a.match([p(2,2)],b);eq(at(a,c,'windTotem').value,1);
 eq(a.takeGusts(),[]);a.match([p(1,1)],new Set());eq(at(a,c,'windTotem').value,2);
 a.match([p(2,0)],new Set());eq(at(a,c,'windTotem').value,0);eq(changes.at(-1).action,'gust');
 eq(a.takeRays(),[]);eq(a.takeGusts(),[{origin:c,direction:'right',cells:[p(2,2),p(2,3),p(2,4),p(2,5),p(2,6)]}]);eq(a.takeGusts(),[]);
 eq(changes.filter(x=>creditedGoal(x)===v2Goal('windTotem')).length,1);
 for(let i=0;i<3;i++)a.match([p(2,0)],new Set());a.finish();eq(a.takeGusts(),[]);
 assert.throws(()=>a.field.reset([{...p(0,0),kind:'windTotem',value:0,direction:'left'}]));checks++;
 const line=[p(0,1),p(0,2),p(0,3),p(0,4)];
 const plan=windShiftPlan(line,q=>q.column===3?undefined:q.column===1?0:2);
 eq(plan,[{from:line[0],to:line[1],payload:0},{from:line[1],to:line[0],payload:2}]);
 eq(windShiftPlan(line,q=>q.column===2?undefined:1),[]);
 eq(windShiftPlan(line,()=>undefined),[]);
}
// AC.25.15: exact seeker collection, confirmed storm charge, shock footprints, linked key masks.
const {strikeCells,seekerCanCollect,seekerGoalKind}=require('../src/match3/ObstacleField2508.ts');
{
 const {a,changes}=fixture('seeker'),bird=p(2,2),bird2=p(6,4),pearl=p(4,1),ripe=p(5,5);
 eq(obstaclePreview('seeker').goals,[{name:v2Goal('pearlShell'),count:2},{name:v2Goal('seeds'),count:1}]);
 eq(a.field.isBlocked(bird),true);eq(a.field.readySeekers(),[]);
 a.hit(bird,true);a.match([p(1,1),bird],new Set());eq(at(a,bird,'seekerBird').value,0);
 const batch=new Set();a.match([p(2,1),p(1,2)],batch);a.match([p(2,3)],batch);eq(at(a,bird,'seekerBird').value,1);
 a.match([p(2,1)],new Set());a.match([p(2,1)],new Set());a.match([p(2,1)],new Set());eq(at(a,bird,'seekerBird').value,3);
 eq(a.field.seekerTarget(bird,()=>false,()=>true),undefined);
 eq(a.field.seekerTarget(bird,()=>true,()=>false),undefined);
 const target=a.field.seekerTarget(bird,()=>true,()=>true);eq([target.row,target.column,target.kind],[4,1,'pearlShell']);
 const alt=a.field.seekerTarget(bird,()=>true,o=>o.kind!=='pearlShell');eq([alt.row,alt.column],[5,5]);
 a.completeSeeker(bird,target);eq(at(a,pearl,'pearlShell'),undefined);eq(a.field.isBlocked(pearl),false);eq(at(a,bird,'seekerBird').value,0);
 a.completeSeeker(bird,target);eq(changes.filter(x=>creditedGoal(x)===v2Goal('pearlShell')).length,1);
 for(let i=0;i<3;i++)a.match([p(7,4)],new Set());
 const next=a.field.seekerTarget(bird2,()=>true,()=>true);eq([next.row,next.column,next.kind],[5,5,'seeds']);
 a.completeSeeker(bird2,next);eq(at(a,ripe,'seeds'),undefined);
 ok(!seekerCanCollect(at(a,p(6,2),'pearlShell')));eq(a.field.readySeekers(),[]);
 eq(changes.filter(x=>creditedGoal(x)===v2Goal('seeds')).length,1);
 eq(changes.filter(x=>creditedGoal(x)===v2Goal('seekerBird')).length,0);
 for(let i=0;i<3;i++)a.match([p(2,1)],new Set());
 eq(a.field.seekerTarget(bird,()=>true,()=>true),undefined);eq(at(a,bird,'seekerBird').value,3,'wait for a real eligible goal');
}
{
 const {a,changes}=fixture('storm'),c=p(3,2),cells=[p(2,1),p(2,3),p(4,1),p(4,3)];
 a.match([p(3,1)],new Set());a.hit(c,false);a.hit(p(3,1),true);a.field.apply({id:'device',type:'bonus',cells:[c],device:true});eq(at(a,c,'stormCrystal').value,0);
 const batch=new Set();a.hit(c,true,batch);a.hit(c,true,batch);eq(at(a,c,'stormCrystal').value,1);
 a.hit(c,true);eq(a.takeStrikes(),[]);a.hit(c,true);eq(at(a,c,'stormCrystal').value,0);
 eq(a.takeStrikes(),[{origin:c,kind:'stormCrystal',cells}]);eq(a.takeStrikes(),[]);
 eq(changes.filter(x=>creditedGoal(x)===v2Goal('stormCrystal')).length,1);
 eq(a.field.markedStrikes().filter(x=>x.origin.row===3).map(x=>x.cell),cells);
 eq(strikeCells({...p(0,0),kind:'stormCrystal'},q=>q.row>0&&q.column>0),[p(1,1)]);
 for(let i=0;i<3;i++)a.hit(c,true);a.finish();eq(a.takeStrikes(),[]);
}
{
 const {a,changes}=fixture('shock'),c=p(3,2),cells=[p(2,1),p(2,2),p(2,3),p(3,1),p(3,3),p(4,1),p(4,2),p(4,3)];
 a.hit(c,true);a.match([p(2,1)],new Set());eq(at(a,c,'shockTotem').value,0);
 const batch=new Set();a.match([p(2,2),p(3,1)],batch);a.match([p(3,3)],batch);eq(at(a,c,'shockTotem').value,1);
 a.match([p(3,1)],new Set());a.match([p(3,1)],new Set());
 eq(a.takeStrikes(),[{origin:c,kind:'shockTotem',cells}]);eq(at(a,c,'shockTotem').value,0);
 eq(changes.filter(x=>creditedGoal(x)===v2Goal('shockTotem')).length,1);
}
{
 const {a,changes}=fixture('treasury'),va=p(5,3),vb=p(2,5),k0=p(2,1),k1=p(4,5),k2=p(7,2),b0=p(1,4),b1=p(6,5),b2=p(7,4);
 eq(a.field.isBlocked(va),true);eq(a.field.isBlocked(k0),false);eq(obstaclePreview('treasury').goals,[{name:v2Goal('treasury'),count:2}]);
 a.hit(va,true);a.match([p(2,0)],new Set());eq(at(a,va,'treasury').keyMask,0);
 a.match([k0,k2],new Set());eq(at(a,va,'treasury').keyMask,5);eq(at(a,vb,'treasury').keyMask,0);
 a.hit(k0,true);eq(at(a,va,'treasury').keyMask,5);
 a.hit(b0,true);eq(at(a,vb,'treasury').keyMask,1);eq(at(a,va,'treasury').keyMask,5);
 a.hit(k1,true);eq(a.field.isBlocked(va),false);eq(a.field.isBlocked(vb),true);
 a.match([b1,b2],new Set());eq(a.field.isBlocked(vb),false);
 eq(changes.filter(x=>creditedGoal(x)===v2Goal('treasury')).length,2);
 eq(changes.filter(x=>creditedGoal(x)===v2Goal('treasuryKey')).length,0);
 eq(changes.filter(x=>x.kind==='treasuryKey'&&x.action==='key').length,6);
 eq(changes.filter(x=>x.kind==='treasury'&&x.action==='collect').map(x=>x.keyMask),[7,7]);
 const stock=obstaclePreview('treasury').items;
 assert.throws(()=>a.field.reset(stock.filter(o=>o.kind!=='treasury')),/Orphan/);checks++;
 assert.throws(()=>a.field.reset(stock.filter(o=>!(o.kind==='treasuryKey'&&o.keyIndex===0))),/Missing/);checks++;
 assert.throws(()=>a.field.reset(stock.map(o=>o.treasuryId==='atlantis-a'&&o.kind==='treasuryKey'?{...o,keyIndex:1}:o)),/Duplicate/);checks++;
 eq(a.field.snapshot(),[],'invalid reset preserves completed field');
}
{
 const {a,changes}=fixture('mixed7'),bird=p(1,3);
 for(let i=0;i<3;i++)a.match([p(1,2)],new Set());
 eq(seekerGoalKind('treasuryKey'),'treasury');
 const target=a.field.seekerTarget(bird,k=>k==='treasury',()=>true);
 eq(target.kind,'treasuryKey');a.completeSeeker(bird,target);
 eq(at(a,p(5,3),'treasury').value,1);
 eq(changes.filter(x=>creditedGoal(x)).length,0,'intermediate key is not a goal');
}
const {hazardCells}=require('../src/match3/ObstacleField2508.ts');
// AC.25.16 — edge-bound fruit growth, bonus-only seals, four armor plates, warning-based ice guardian.
{
 const {a,changes}=fixture('vine'),c=p(5,1);
 eq(a.field.isBlocked(c),false);eq(a.priority(c,()=>true),0);
 a.hit(c,true);a.match([c,p(4,0)],new Set());eq(at(a,c,'fruitVine').value,1);
 const batch=new Set();a.match([p(4,1),p(5,0)],batch);a.match([p(5,2)],batch);eq(at(a,c,'fruitVine').value,2);
 a.match([c,p(4,1)],new Set());eq(at(a,c,'fruitVine').value,3,'maturation and harvest need separate events');
 eq(a.priority(c,()=>true),150);ok(seekerCanCollect(at(a,c,'fruitVine')));
 a.match([p(4,1)],new Set());eq(at(a,c,'fruitVine').value,3);
 const harvest=new Set();a.match([c],harvest);a.hit(c,false,harvest);a.hit(c,true);eq(at(a,c,'fruitVine'),undefined);
 eq(changes.filter(x=>creditedGoal(x)===v2Goal('fruitVine')).length,1);
 a.hit(p(6,5),true);eq(changes.filter(x=>creditedGoal(x)===v2Goal('fruitVine')).length,2);
}
{
 const {a,changes}=fixture('sarcophagus'),c=p(2,2);
 eq(a.field.isBlocked(c),true);a.match([p(2,1),c],new Set());a.hit(c,false);a.hit(p(2,1),true);
 eq(at(a,c,'sarcophagus').value,3);
 const batch=new Set();a.hit(c,true,batch);a.hit(c,true,batch);eq(at(a,c,'sarcophagus').value,2);
 a.hit(c,true);eq(at(a,c,'sarcophagus').value,1);eq(seekerCanCollect(at(a,c,'sarcophagus')),false);
 a.hit(c,true);a.hit(c,true);eq(at(a,c,'sarcophagus'),undefined);eq(a.field.isBlocked(c),false);
 eq(changes.filter(x=>creditedGoal(x)===v2Goal('sarcophagus')).length,1);
}
{
 const {a,changes}=fixture('golem'),c=p(3,2);
 eq(a.field.isBlocked(c),true);a.match([p(2,1),c],new Set());a.hit(c,false);a.hit(p(3,1),true);eq(at(a,c,'ancientGolem').value,4);
 const batch=new Set();a.match([p(3,1),p(2,2)],batch);a.match([p(3,3)],batch);eq(at(a,c,'ancientGolem').value,3);
 a.hit(c,true);eq(at(a,c,'ancientGolem').value,2);a.match([p(3,1)],new Set());eq(at(a,c,'ancientGolem').value,1);
 a.hit(c,true);eq(a.field.isBlocked(c),false);eq(changes.filter(x=>creditedGoal(x)===v2Goal('ancientGolem')).length,1);
}
{
 const {a,changes}=fixture('guardian'),c=p(3,2),c2=p(6,4),right=p(3,3),up=p(2,2),left=p(3,1),down=p(4,2),other=p(6,5);
 eq(a.field.isBlocked(c),true);eq(a.field.warningCells().filter(w=>w.source.row===3).map(w=>w.cell),[right,up,left,down]);
 eq(hazardCells({...p(0,0),kind:'iceGuardian',value:1},q=>q.row<2&&q.column<2),[p(0,1),p(1,0)]);
 a.match([p(2,1),c],new Set());a.hit(c,false);a.hit(right,true);eq(at(a,c,'iceGuardian').value,3);
 a.beginTurn();eq(a.completeTurn(()=>false,q=>[right,up,other].some(s=>s.row===q.row&&s.column===q.column)),false);
 eq(a.field.frozenBonuses().map(f=>f.cell),[right,up,other]);eq(a.field.frozenKind(right),'iceGuardian');
 eq(a.field.isHeld(right,true),true);eq(a.field.isHeld(right,false),false);eq(a.field.warningCells(),[]);
 eq(a.completeTurn(()=>false,()=>true),false);eq(a.field.frozenBonuses().length,3,'no extra hazard advancement in cascade');
 a.match([left],new Set());eq(at(a,c,'iceGuardian').value,2);eq(at(a,c,'iceGuardian').phase,'cooldown');
 eq(a.field.frozenBonuses().map(f=>f.cell),[other],'armor impact releases only its own held specials');
 a.beginTurn();a.completeTurn(()=>false,()=>true);eq(a.field.frozenBonuses(),[]);eq(a.field.warningCells().length,8);
 // Direct confirmed hit on a frozen target thaws it and marks it protected for this accepted move.
 a.beginTurn();a.completeTurn(()=>false,q=>q.row===3&&q.column===3);
 const wave=new Set();a.hit(right,true,wave);a.hit(right,true,wave);eq(a.field.isHeld(right,true),false);
 eq(changes.filter(x=>x.action==='thaw'&&x.cell.row===3&&x.cell.column===3).length,2);
 a.hit(c,true);eq(at(a,c,'iceGuardian').value,1);a.hit(c,true);eq(a.field.isBlocked(c),false);
 eq(changes.filter(x=>creditedGoal(x)===v2Goal('iceGuardian')).length,1);
 eq(at(a,c2,'iceGuardian').value,2);
 assert.throws(()=>a.field.reset([{...c,kind:'iceGuardian',value:2,direction:'up'}]),/direction/);checks++;
 eq(at(a,c2,'iceGuardian').value,2,'transactional reset');
 a.field.reset([{...c,kind:'iceGuardian',value:2},{...right,kind:'crate',value:1}]);
 a.beginTurn();a.completeTurn(()=>false,()=>true);
 eq(a.field.isHeld(right,true),false);
 eq(a.field.frozenBonuses().length,3);
}
{
 const {a}=fixture('mixed8');
 eq(obstaclePreview('mixed8').goals.map(g=>g.name),['fruitVine','sarcophagus','ancientGolem','iceGuardian'].map(v2Goal));
 eq(a.field.snapshot().length,4);
 // Guardian overlap must never double-claim or instantly re-freeze an expired special.
 a.field.reset([{...p(3,2),kind:'iceGuardian',value:3},{...p(3,4),kind:'frostTotem',direction:'left',value:2}]);
 a.beginTurn();a.completeTurn(()=>false,q=>q.row===3&&q.column===3);eq(a.field.frozenBonuses().length,1);
 eq(a.field.frozenKind(p(3,3)),'iceGuardian');
 a.beginTurn();a.completeTurn(()=>false,q=>q.row===3&&q.column===3);eq(a.field.frozenBonuses(),[]);
}
// AC.25.17 — paired rune identities, fully covered chains, real sand-worm moves, marked distant lightning.
{
 const {a,changes}=fixture('runes'),a0=p(2,1),a1=p(6,5),b0=p(2,5),b1=p(6,1);
 eq(obstaclePreview('runes').goals,[{name:v2Goal('pairedRune'),count:2}]);
 eq(a.field.isBlocked(a0),false);eq(a.priority(a0,()=>true),0);
 a.hit(a0,true);a.match([p(2,0)],new Set());eq(at(a,a0,'pairedRune').value,1);
 const batch=new Set();a.match([a0],batch);a.match([a0],batch);eq(at(a,a0,'pairedRune').value,2);
 eq(at(a,a1,'pairedRune').value,1);eq(at(a,b0,'pairedRune').value,1);
 a.match([a0],new Set());a.hit(a0,true);eq(at(a,a0,'pairedRune').value,2);
 eq(changes.filter(x=>creditedGoal(x)).length,0);
 a.match([b0,b1],new Set());eq(at(a,b0,'pairedRune'),undefined);eq(at(a,b1,'pairedRune'),undefined);
 eq(at(a,a0,'pairedRune').value,2);eq(changes.filter(x=>creditedGoal(x)===v2Goal('pairedRune')).length,1);
 a.match([a1],new Set());a.match([a0,a1],new Set());eq(a.field.snapshot(),[]);
 eq(changes.filter(x=>creditedGoal(x)===v2Goal('pairedRune')).length,2);
 eq(changes.filter(x=>x.action==='pair-release').length,2);
 const original=obstaclePreview('runes').items;
 assert.throws(()=>a.field.reset(original.slice(1)),/paired rune members/);checks++;
 assert.throws(()=>a.field.reset(original.map(o=>o.pairId==='tide-pair'?{...o,pairGlyph:0}:o)),/Duplicate paired rune glyph/);checks++;
 assert.throws(()=>a.field.reset(original.map(o=>({...o,value:2}))),/paired rune members/);checks++;
 eq(a.field.snapshot(),[]);
 // A covered rune never activates during the same event that unlocks its cell.
 a.field.reset([...original,{...a0,kind:'reinforcedChain',value:1}]);
 a.match([a0,p(2,0)],new Set());eq(a.field.isBlocked(a0),false);eq(at(a,a0,'pairedRune').value,1);
 a.match([a0],new Set());eq(at(a,a0,'pairedRune').value,2);
}
{
 const {a,changes}=fixture('chains'),c=p(3,2);
 eq(a.field.hasChain(c),true);eq(a.field.isBlocked(c),true);eq(a.field.isMatchableCover(c),false);
 eq(a.field.isHeld(c,true),true);eq(a.field.isHeld(c,false),false);
 a.hit(c,false);a.match([c,p(2,1)],new Set());a.hit(p(3,1),true);eq(at(a,c,'reinforcedChain').value,3);
 const batch=new Set();a.match([p(3,1),p(2,2)],batch);a.match([p(3,3)],batch);eq(at(a,c,'reinforcedChain').value,2);
 const wave=new Set();a.hit(c,true,wave);a.hit(c,true,wave);eq(at(a,c,'reinforcedChain').value,1);
 a.hit(c,true);a.hit(c,true);eq(a.field.hasChain(c),false);eq(a.field.isBlocked(c),false);eq(a.field.isHeld(c,true),false);
 eq(changes.filter(x=>creditedGoal(x)===v2Goal('reinforcedChain')).length,1);
}
{
 const {a,changes}=fixture('worm'),c=p(3,2),to=p(3,3);
 eq(a.field.wormTrails(),[{cell:to,origin:c},{cell:p(6,3),origin:p(6,4)}]);
 a.hit(c,false);a.match([p(2,1)],new Set());eq(at(a,c,'sandWorm').value,3);
 const batch=new Set();a.match([p(3,1),p(2,2)],batch);a.match([p(3,3)],batch);eq(at(a,c,'sandWorm').value,2);
 a.beginTurn();eq(a.completeTurn(()=>true),true);eq(at(a,c,'sandWorm'),undefined);eq(at(a,to,'sandWorm').value,2);
 eq(a.field.isBlocked(c),false);eq(a.field.isBlocked(to),true);
 eq(changes.filter(x=>x.action==='move'&&x.kind==='sandWorm').length,2);
 eq(a.completeTurn(()=>true),false);eq(at(a,to,'sandWorm').direction,'right');
 a.beginTurn();eq(a.completeTurn(()=>false),false);eq(at(a,to,'sandWorm').direction,'left');
 eq(a.field.wormTrails().filter(t=>t.origin.row===3),[{cell:c,origin:to}]);
 a.hit(to,true);a.hit(to,true);eq(a.field.isBlocked(to),false);eq(changes.filter(x=>creditedGoal(x)===v2Goal('sandWorm')).length,1);
 a.field.reset([{...c,kind:'sandWorm',value:2,direction:'right'},{...to,kind:'reinforcedChain',value:1}]);
 eq(a.field.wormTrails(),[]);a.beginTurn();eq(a.completeTurn(()=>true),false);eq(at(a,c,'sandWorm').direction,'left');
 // Two movers cannot take one advertised common cell or pass through each other.
 a.field.reset([{...p(3,1),kind:'sandWorm',value:2,direction:'right'},{...p(3,3),kind:'sandWorm',value:2,direction:'left'}]);
 a.beginTurn();eq(a.completeTurn(()=>true),true);eq(at(a,p(3,2),'sandWorm').value,2);
 eq(at(a,p(3,3),'sandWorm').direction,'right');
}
{
 const {a,changes}=fixture('lightning'),c=p(3,3),cells=[p(3,5),p(1,3),p(3,1),p(5,3)];
 eq(a.field.markedStrikes().filter(x=>x.origin.row===3).map(x=>x.cell),cells);
 a.hit(c,true);a.hit(c,false);a.match([p(2,2),c],new Set());eq(at(a,c,'lightningOrb').value,0);
 const b=new Set();a.match([p(3,2),p(2,3)],b);a.match([p(3,4)],b);eq(at(a,c,'lightningOrb').value,1);
 a.match([p(3,2)],new Set());eq(a.takeStrikes(),[]);a.match([p(3,2)],new Set());
 eq(a.takeStrikes(),[{origin:c,kind:'lightningOrb',cells}]);eq(a.takeStrikes(),[]);eq(at(a,c,'lightningOrb').value,0);
 eq(changes.filter(x=>creditedGoal(x)===v2Goal('lightningOrb')).length,1);
 eq(strikeCells({...p(0,0),kind:'lightningOrb'},q=>q.row<3&&q.column<3),[p(0,2),p(2,0)]);
 for(let i=0;i<3;i++)a.match([p(3,2)],new Set());a.finish();eq(a.takeStrikes(),[]);
}
{
 const {a}=fixture('mixed9');
 eq(obstaclePreview('mixed9').goals.map(g=>g.name),['pairedRune','reinforcedChain','sandWorm','lightningOrb'].map(v2Goal));
 eq(a.field.snapshot().length,5);
 eq(obstaclePreview('mixed9').goals.map(g=>g.count),[1,1,1,2]);
}
// AC.25.18: ground cooling, settled-turn repair, two-stage amphora, colored barrier.
{
 const {a,changes}=fixture('magma'),c=p(5,1);
 eq(a.field.isBlocked(c),false);
 a.match([p(5,0),p(4,1)],new Set());a.hit(c,false);a.hit(p(5,0),true);
 eq(at(a,c,'magma').value,3);
 const batch=new Set();a.match([c,c],batch);a.match([c],batch);a.hit(c,false,batch);
 eq(at(a,c,'magma').value,2);a.hit(c,true);eq(at(a,c,'magma').value,1);
 a.match([c],new Set());eq(at(a,c,'magma'),undefined);eq(at(a,p(5,3),'magma').value,2);
 eq(changes.filter(x=>creditedGoal(x)===v2Goal('magma')).length,1);
 a.field.reset([{...c,kind:'magma',value:1},{...c,kind:'reinforcedChain',value:1}]);
 a.match([c,p(5,0)],new Set());eq(a.field.isBlocked(c),false);eq(at(a,c,'magma').value,1);
 a.match([c],new Set());eq(at(a,c,'magma'),undefined);
}
{
 const {a,changes}=fixture('regeneration'),c=p(3,2),other=p(6,4);
 eq(a.field.isBlocked(c),true);
 a.match([p(2,1),c],new Set());a.hit(c,false);a.hit(p(3,1),true);
 eq(at(a,c,'regeneratingCrystal').value,3);
 a.beginTurn();const b=new Set();a.match([p(3,1)],b);a.match([p(2,2)],b);
 eq(at(a,c,'regeneratingCrystal').value,2);eq(a.completeTurn(()=>false),false);
 eq(at(a,c,'regeneratingCrystal').regenWait,0);eq(at(a,other,'regeneratingCrystal').value,3);
 eq(a.completeTurn(()=>false),false);eq(at(a,c,'regeneratingCrystal').regenWait,0);
 a.beginTurn();a.completeTurn(()=>false);
 eq(at(a,c,'regeneratingCrystal').value,2);eq(at(a,c,'regeneratingCrystal').regenWait,1);
 a.beginTurn();a.completeTurn(()=>false);
 eq(at(a,c,'regeneratingCrystal').value,3);eq(at(a,c,'regeneratingCrystal').regenWait,0);
 ok(changes.some(x=>x.action==='phase'&&x.kind==='regeneratingCrystal'));ok(changes.some(x=>x.action==='regenerate'&&x.kind==='regeneratingCrystal'));
 eq(changes.filter(x=>creditedGoal(x)).length,0);
 a.beginTurn();a.hit(c,true);a.match([p(3,1)],new Set());a.completeTurn(()=>false);
 eq(at(a,c,'regeneratingCrystal').value,1);eq(at(a,c,'regeneratingCrystal').regenWait,0);
 ok(seekerCanCollect(at(a,c,'regeneratingCrystal')));
 a.beginTurn();a.completeTurn(()=>false);eq(at(a,c,'regeneratingCrystal').regenWait,1);
 a.beginTurn();a.hit(c,true);a.completeTurn(()=>false);eq(at(a,c,'regeneratingCrystal'),undefined);eq(a.field.isBlocked(c),false);
 a.beginTurn();a.completeTurn(()=>false);eq(at(a,c,'regeneratingCrystal'),undefined);
 eq(changes.filter(x=>creditedGoal(x)===v2Goal('regeneratingCrystal')).length,1);
 const snapshot=a.field.snapshot();
 assert.throws(()=>a.field.reset([{...c,kind:'regeneratingCrystal',value:2,regenWait:2}]));checks++;
 assert.throws(()=>a.field.reset([{...c,kind:'regeneratingCrystal',value:3,regenWait:1}]));checks++;
 assert.throws(()=>a.field.reset([{...c,kind:'crate',value:2,regenWait:1}]));checks++;
 eq(a.field.snapshot(),snapshot);
}
{
 const {a,changes}=fixture('sandamphora'),c=p(2,2);
 eq(a.field.isBlocked(c),true);a.match([c,p(1,1)],new Set());a.hit(c,false);a.hit(p(2,1),true);
 eq(at(a,c,'sandAmphora').value,2);
 const batch=new Set();a.match([p(2,1)],batch);a.match([p(1,2)],batch);eq(at(a,c,'sandAmphora').value,1);
 a.match([c,p(2,1)],new Set());eq(at(a,c,'sandAmphora'),undefined);eq(at(a,c,'sandAmphoraFill').value,1);
 eq(a.field.isBlocked(c),false);eq(a.priority(c,()=>true),0);eq(changes.filter(x=>creditedGoal(x)).length,0);
 ok(changes.some(x=>x.action==='reveal'&&x.kind==='sandAmphora'));ok(changes.some(x=>x.action==='expose'&&x.kind==='sandAmphoraFill'));
 eq(seekerCanCollect(at(a,c,'sandAmphoraFill')),false);eq(seekerGoalKind('sandAmphoraFill'),'sandAmphora');
 a.hit(c,true);a.match([p(2,1)],new Set());eq(at(a,c,'sandAmphoraFill').value,1);
 a.match([c],new Set());eq(at(a,c,'sandAmphoraFill'),undefined);
 a.match([p(7,2)],new Set());eq(changes.filter(x=>creditedGoal(x)===v2Goal('sandAmphora')).length,2);
 eq(obstaclePreview('sandamphora').goals,[{name:v2Goal('sandAmphora'),count:3}]);
}
{
 const {a,changes}=fixture('barrier'),c=p(3,1);
 eq(a.field.isBlocked(c),true);
 a.match([p(3,0)],new Set(),'piece-frog');a.match([p(2,1)],new Set());a.match([c,p(2,0)],new Set(),'piece-dragon');
 a.hit(p(3,0),true);a.hit(c,false);eq(at(a,c,'magicBarrier').value,3);
 const b=new Set();a.match([p(3,0),p(2,1)],b,'piece-dragon');a.match([p(3,2)],b,'piece-dragon');
 eq(at(a,c,'magicBarrier').value,2);a.hit(c,true);eq(at(a,c,'magicBarrier').value,1);
 a.match([p(3,0)],new Set(),'piece-frog');eq(at(a,c,'magicBarrier').value,1);
 a.match([p(3,0)],new Set(),'piece-dragon');eq(a.field.isBlocked(c),false);
 eq(changes.filter(x=>creditedGoal(x)===v2Goal('magicBarrier')).length,1);
 for(const [q,color] of [[p(3,5),'piece-frog'],[p(6,1),'piece-newt'],[p(6,5),'piece-snake']]){
  const before=at(a,q,'magicBarrier').value;a.match([p(q.row-1,q.column)],new Set(),color);
  eq(at(a,q,'magicBarrier')?.value??0,before-1);
 }
 assert.throws(()=>a.field.reset([{...c,kind:'magicBarrier',value:2}]));checks++;
}
{
 const {a}=fixture('mixed10');eq(a.field.snapshot().length,4);
 eq(obstaclePreview('mixed10').goals.map(g=>g.name),['magma','regeneratingCrystal','sandAmphora','magicBarrier'].map(v2Goal));
 eq(obstaclePreview('mixed10').goals.map(g=>g.count),[1,1,1,1]);
}
// AC.25.19: move real ground platforms, flood only bare ground, cycle prism colors and flank patrol shield.
{
 const {a,changes}=fixture('platform'),c=p(3,1),to=p(3,2);
 eq(a.field.isBlocked(c),false);a.hit(c,false);a.match([p(3,0)],new Set());a.hit(p(3,0),true);
 eq(at(a,c,'movingPlatform').value,2);
 const b=new Set();a.match([c,c],b);a.match([c],b);a.hit(c,false,b);eq(at(a,c,'movingPlatform').value,1);
 const kinds=[];a.beginTurn();eq(a.completeTurn((f,t,k)=>(kinds.push(k),true)),true);
 eq(at(a,c,'movingPlatform'),undefined);eq(at(a,to,'movingPlatform').value,1);eq(a.field.isBlocked(to),false);
 eq(kinds,['movingPlatform','movingPlatform']);eq(a.completeTurn(()=>true),false);
 a.beginTurn();eq(a.completeTurn(()=>false),false);eq(at(a,to,'movingPlatform').direction,'left');
 a.hit(to,true);eq(at(a,to,'movingPlatform'),undefined);eq(changes.filter(x=>creditedGoal(x)===v2Goal('movingPlatform')).length,1);
 a.field.reset([{...c,kind:'movingPlatform',value:1,direction:'right'},{...c,kind:'reinforcedChain',value:1}]);
 a.beginTurn();eq(a.completeTurn(()=>true),false);eq(at(a,c,'movingPlatform').direction,'left');
 a.match([c,p(3,0)],new Set());eq(at(a,c,'movingPlatform').value,1);a.match([c],new Set());eq(at(a,c,'movingPlatform'),undefined);
 a.field.reset([{...p(3,1),kind:'movingPlatform',value:2,direction:'right'},{...p(3,3),kind:'movingGuardian',value:3,direction:'left'}]);
 a.beginTurn();eq(a.completeTurn(()=>true),true);eq(at(a,p(3,2),'movingPlatform').value,2);
 eq(at(a,p(3,3),'movingGuardian').direction,'up');
}
{
 const {a,changes}=fixture('wateraltar'),c=p(3,2);
 eq(a.field.isBlocked(c),true);a.hit(c,true);a.hit(c,false);a.match([c,p(2,1)],new Set());eq(at(a,c,'waterAltar').value,0);
 const batch=new Set();a.match([p(3,1),p(2,2)],batch);a.match([p(3,3)],batch);eq(at(a,c,'waterAltar').value,1);
 a.match([p(3,1)],new Set());eq(at(a,c,'waterAltar').value,2);eq(a.field.waterCount(),0);
 a.match([p(3,3)],new Set());eq(at(a,c,'waterAltar'),undefined);eq(a.field.isBlocked(c),false);
 eq(a.field.waterCount(),4);for(const q of [p(2,2),p(3,1),p(3,3),p(4,2)])eq(at(a,q,'magicWater').value,1);
 eq(changes.filter(x=>creditedGoal(x)===v2Goal('waterAltar')).length,1);eq(changes.filter(x=>x.kind==='magicWater'&&x.source?.row===3).length,4);
 // Two completing altars share a target, but can never overwrite a preexisting ground, cover or free a covered cell into water.
 const a0=p(3,1),a1=p(3,3),shared=p(3,2),wet=p(3,0),covered=p(2,1),moss=p(4,3);
 a.field.reset([{...a0,kind:'waterAltar',value:2},{...a1,kind:'waterAltar',value:2},{...wet,kind:'magicWater',value:1},{...covered,kind:'reinforcedChain',value:1},{...moss,kind:'moss',value:1}]);
 const old=changes.length;a.match([shared,wet,p(2,0)],new Set());
 eq(changes.slice(old).filter(x=>x.kind==='magicWater'&&x.cell.row===3&&x.cell.column===2).length,1);
 eq(at(a,covered,'magicWater'),undefined);eq(at(a,moss,'moss').value,1);eq(at(a,wet,'magicWater').value,1);
 eq(changes.slice(old).filter(x=>creditedGoal(x)===v2Goal('waterAltar')).length,2);
}
{
 const {a,changes}=fixture('prism'),c=p(3,2),adj=p(3,1);
 eq(a.field.isBlocked(c),true);a.hit(c,true);a.hit(c,false);a.match([c,p(2,1)],new Set(),'piece-dragon');
 a.match([adj],new Set(),'piece-frog');eq(at(a,c,'prismCrystal').value,3);
 const batch=new Set();a.match([adj,p(2,2)],batch,'piece-dragon');a.match([adj],batch,'piece-frog');
 eq(at(a,c,'prismCrystal').value,2);eq(at(a,c,'prismCrystal').color,'aqua');
 a.match([adj],new Set(),'piece-dragon');eq(at(a,c,'prismCrystal').value,2);
 a.match([adj],new Set(),'piece-frog');eq(at(a,c,'prismCrystal').color,'leaf');eq(at(a,c,'prismCrystal').value,1);
 eq(a.takeStrikes(),[]);a.match([adj],new Set(),'piece-newt');eq(at(a,c,'prismCrystal'),undefined);eq(a.field.isBlocked(c),false);
 eq(a.takeStrikes(),[{origin:c,kind:'prismCrystal',cells:[p(3,3),p(2,2),p(3,1),p(4,2)]}]);eq(a.takeStrikes(),[]);
 eq(changes.filter(x=>creditedGoal(x)===v2Goal('prismCrystal')).length,1);
 eq(strikeCells({...p(0,0),kind:'prismCrystal'},q=>q.row<4&&q.column<4),[p(0,1),p(1,0)]);
 eq(a.priority(p(6,4),()=>true),0);
 assert.throws(()=>a.field.reset([{...c,kind:'prismCrystal',value:2}]));checks++;
}
{
 const {a,changes}=fixture('patrol'),c=p(3,2),to=p(3,3);
 eq(a.field.isBlocked(c),true);
 a.match([to,p(2,3),c],new Set());a.hit(c,false);a.hit(to,true);eq(at(a,c,'movingGuardian').value,3);
 const b=new Set();a.match([to,p(2,2)],b);a.match([p(3,1)],b);eq(at(a,c,'movingGuardian').value,2);
 a.beginTurn();eq(a.completeTurn(()=>true),true);eq(at(a,c,'movingGuardian'),undefined);eq(at(a,to,'movingGuardian').value,2);
 eq(a.field.isBlocked(c),false);eq(a.field.isBlocked(to),true);
 a.beginTurn();eq(a.completeTurn(()=>false),false);eq(at(a,to,'movingGuardian').direction,'down');
 a.match([p(4,3)],new Set());eq(at(a,to,'movingGuardian').value,2);
 a.beginTurn();a.completeTurn(()=>true);eq(at(a,p(4,3),'movingGuardian').value,2);
 a.match([p(4,2)],new Set());eq(at(a,p(4,3),'movingGuardian').value,1);a.hit(p(4,3),true);
 eq(at(a,p(4,3),'movingGuardian'),undefined);eq(changes.filter(x=>creditedGoal(x)===v2Goal('movingGuardian')).length,1);
}
{
 const {a}=fixture('mixed11');eq(a.field.snapshot().length,4);
 eq(obstaclePreview('mixed11').goals.map(g=>g.name),['movingPlatform','waterAltar','prismCrystal','movingGuardian'].map(v2Goal));
 eq(obstaclePreview('mixed11').goals.map(g=>g.count),[1,1,1,1]);
}
// AC.25.20: camouflage rotates on settled, accepted moves, and a distinct magic vortex pulls ordinary chips only.
{
 const {a,changes}=fixture('chameleon'),c=p(3,2),adj=p(3,1);
 eq(a.field.isBlocked(c),true);eq(at(a,c,'chameleon').color,'leaf');
 a.hit(c,false);a.hit(adj,true);a.match([c,p(2,1)],new Set(),'piece-newt');a.match([adj],new Set(),'piece-dragon');
 eq(at(a,c,'chameleon').value,3);ok(changes.some(x=>x.kind==='chameleon'&&x.action==='reject'));
 a.beginTurn();const b=new Set();a.match([adj,p(2,2)],b,'piece-newt');a.match([adj],b,'piece-newt');
 eq(at(a,c,'chameleon').value,2);eq(at(a,c,'chameleon').color,'leaf');
 eq(a.completeTurn(()=>false),false);eq(at(a,c,'chameleon').color,'gold');eq(at(a,c,'chameleon').value,2);
 eq(a.completeTurn(()=>false),false);eq(at(a,c,'chameleon').color,'gold');
 a.beginTurn();a.completeTurn(()=>false);eq(at(a,c,'chameleon').color,'coral');
 a.beginTurn();a.hit(c,true);eq(at(a,c,'chameleon').value,1);a.completeTurn(()=>false);eq(at(a,c,'chameleon').color,'aqua');
 a.match([adj],new Set(),'piece-dragon');eq(at(a,c,'chameleon').value,1);
 a.match([adj],new Set(),'piece-frog');eq(at(a,c,'chameleon'),undefined);eq(a.field.isBlocked(c),false);
 a.beginTurn();a.completeTurn(()=>false);eq(at(a,c,'chameleon'),undefined);
 eq(changes.filter(x=>creditedGoal(x)===v2Goal('chameleon')).length,1);
 assert.throws(()=>a.field.reset([{...c,kind:'chameleon',value:2}]));checks++;
}
{
 const {a,changes}=fixture('magicvortex'),c=p(3,2),right=p(3,3),left=p(3,1),up=p(2,2),down=p(4,2);
 eq(a.field.isBlocked(c),true);
 eq(a.field.warningCells().filter(x=>x.source.row===3).map(x=>x.cell),[right,left]);
 a.hit(c,false);a.hit(right,true);a.match([c,p(2,1)],new Set());eq(at(a,c,'magicVortex').value,3);
 // Eligibility callback is for ordinary chips only, no use of legacy bonus callback.
 a.beginTurn();eq(a.completeTurn(()=>false,()=>true,q=>q.row===3&&q.column===3),true);
 eq(changes.filter(x=>x.kind==='magicVortex'&&x.action==='absorb').map(x=>x.cell),[right]);
 eq(at(a,c,'magicVortex').phase,'cooldown');eq(a.field.warningCells().filter(x=>x.source.row===3),[]);
 eq(a.completeTurn(()=>false,()=>true,()=>true),false);
 a.beginTurn();eq(a.completeTurn(()=>false,()=>false,()=>false),false);
 eq(at(a,c,'magicVortex').direction,'down');eq(a.field.warningCells().filter(x=>x.source.row===3).map(x=>x.cell),[down,up]);
 a.beginTurn();eq(a.completeTurn(()=>false,()=>false,q=>q.column===2&&(q.row===2||q.row===4)),true);
 eq(changes.filter(x=>x.kind==='magicVortex'&&x.action==='absorb').map(x=>x.cell),[right,down,up]);eq(changes.filter(x=>creditedGoal(x)).length,0);
 // A hit interrupts suction for that move and removes one seal, never two for same group.
 const b=new Set();a.beginTurn();a.match([right,left],b);a.match([up],b);eq(at(a,c,'magicVortex').value,2);
 const before=changes.filter(x=>x.kind==='magicVortex'&&x.action==='absorb'&&x.source.row===3).length;
 a.completeTurn(()=>false,()=>false,()=>true);
 eq(changes.filter(x=>x.kind==='magicVortex'&&x.action==='absorb'&&x.source.row===3).length,before);
 a.hit(c,true);a.hit(c,true);eq(at(a,c,'magicVortex'),undefined);eq(a.field.isBlocked(c),false);
 eq(changes.filter(x=>creditedGoal(x)===v2Goal('magicVortex')).length,1);
}
{
 const {a,changes}=fixture('magicvortex'),c=p(3,1),other=p(3,3),shared=p(3,2),ground=p(3,0),cover=p(3,4);
 a.field.reset([{...c,kind:'magicVortex',value:3,direction:'right'},{...other,kind:'magicVortex',value:3,direction:'left'},{...ground,kind:'magma',value:2},{...cover,kind:'reinforcedChain',value:1}]);
 eq(a.field.warningCells().map(x=>x.cell),[shared,shared]);
 a.beginTurn();eq(a.completeTurn(()=>true,()=>true,()=>true),true);
 eq(changes.filter(x=>x.kind==='magicVortex'&&x.action==='absorb').map(x=>x.cell),[shared]);
 eq(at(a,ground,'magma').value,2);eq(at(a,cover,'reinforcedChain').value,1);
 const f=new ObstacleField2508(q=>q.row>=0&&q.row<4&&q.column>=0&&q.column<4&&!(q.row===0&&q.column===2));
 f.reset([{...p(0,1),kind:'magicVortex',value:1,direction:'right'}]);
 eq(f.warningCells().map(x=>x.cell),[p(0,0)]);
 eq(f.advanceHazards(()=>true,()=>false).filter(x=>x.action==='absorb'),[]);
}
{
 const {a}=fixture('mixed12');eq(a.field.snapshot().length,2);
 eq(obstaclePreview('mixed12').goals.map(g=>g.name),['chameleon','magicVortex'].map(v2Goal));
 eq(obstaclePreview('mixed12').goals.map(g=>g.count),[1,1]);
}
const {hazardDemoBonuses,hazardPreviewModes}=require('../src/match3/ObstaclePreview2509.ts');
for(const mode of hazardPreviewModes) {
 const spec=obstaclePreview(mode),demo=hazardDemoBonuses(mode);
 for(const d of demo) {ok(d.name.startsWith('special-'));ok(d.cell.row>=0&&d.cell.row<9&&d.cell.column>=0&&d.cell.column<7);}
 eq(demo.length,new Set(demo.map(d=>d.cell.row+':'+d.cell.column)).size);
}
{
 const {a,changes}=fixture('trap'),c=p(4,2);
 eq(a.field.isBlocked(c),false);eq(a.field.hasTrap(c),true);eq(a.field.isHeld(c,false),false);eq(a.field.isHeld(c,true),true);
 a.match([p(3,1)],new Set());eq(a.field.hasTrap(c),true);
 a.match([c],new Set());eq(a.field.hasTrap(c),true);
 const batch=new Set();a.match([p(4,1),p(3,2)],batch);a.match([p(4,1)],batch);
 eq(a.field.hasTrap(c),false);eq(a.field.isHeld(c,true),false);
 eq(changes.filter(c=>creditedGoal(c)===v2Goal('magicTrap')).length,1);
 const second=p(6,4);a.hit(second,true);eq(a.field.hasTrap(second),false);
 eq(changes.filter(c=>creditedGoal(c)===v2Goal('magicTrap')).length,2);
}
{
 const {a,changes}=fixture('pearl'),c=p(3,1);
 a.match([p(2,0)],new Set());eq(at(a,c,'pearlShell').value,2);
 const batch=new Set();a.match([p(3,2),p(2,1)],batch);a.match([p(3,2)],batch);
 eq(at(a,c,'pearlShell').value,1);eq(changes.filter(c=>creditedGoal(c)===v2Goal('pearlShell')).length,0);
 a.hit(c,true);eq(at(a,c,'pearlShell'),undefined);eq(changes.filter(c=>creditedGoal(c)===v2Goal('pearlShell')).length,1);
}
{
 const {a,changes}=fixture('frost'),source=p(3,3),target=p(3,4),other=p(3,2),same=(q,c)=>q.row===c.row&&q.column===c.column;
 eq(hazardCells(at(a,source,'frostTotem'),()=>true),[target,other]);
 eq(a.field.warningCells().filter(x=>same(x.source,source)).length,2);
 eq(a.completeTurn(()=>false,()=>true),false);eq(a.field.frozenBonuses().length,0);
 a.beginTurn();eq(a.completeTurn(()=>false,q=>same(q,target)),false);
 eq(a.field.frozenBonuses(),[{cell:target,source}]);eq(a.field.isHeld(target,true),true);eq(a.field.isHeld(target,false),false);
 eq(at(a,source,'frostTotem').phase,'cooldown');eq(a.completeTurn(()=>false,()=>true),false);
 eq(a.field.frozenBonuses().length,1);
 a.beginTurn();a.completeTurn(()=>false,()=>true);eq(a.field.frozenBonuses().length,0);eq(at(a,source,'frostTotem').phase,'warning');
 a.beginTurn();a.completeTurn(()=>false,q=>same(q,target));eq(a.field.isHeld(target,true),true);
 a.hit(target,true);eq(a.field.isHeld(target,true),false);eq(at(a,source,'frostTotem').value,2);
 a.beginTurn();a.completeTurn(()=>false,()=>false);
 a.beginTurn();a.completeTurn(()=>false,q=>same(q,target));eq(a.field.isHeld(target,true),true);
 a.match([p(3,2)],new Set());eq(a.field.isHeld(target,true),false);eq(at(a,source,'frostTotem').value,1);
 a.beginTurn();a.completeTurn(()=>false,()=>true);eq(a.field.frozenBonuses().length,0);
 a.hit(source,true);eq(at(a,source,'frostTotem'),undefined);
 eq(changes.filter(c=>creditedGoal(c)===v2Goal('frostTotem')).length,1);
 a.reset();eq(a.field.frozenBonuses(),[]);
}
{
 const {a,changes}=fixture('vortex'),source=p(4,4),target=p(4,3),same=(q,c)=>q.row===c.row&&q.column===c.column;
 a.beginTurn();eq(a.completeTurn(()=>false,q=>same(q,target)),true);
 eq(changes.filter(x=>x.action==='absorb').map(x=>x.cell),[target]);eq(at(a,source,'sandVortex').phase,'cooldown');
 eq(a.completeTurn(()=>false,()=>true),false);
 eq(changes.filter(x=>creditedGoal(x)===v2Goal('sandVortex')).length,0);
 a.beginTurn();eq(a.completeTurn(()=>false,()=>true),false);
 a.match([p(4,3)],new Set());eq(at(a,source,'sandVortex').phase,'cooldown');
 a.beginTurn();eq(a.completeTurn(()=>false,q=>same(q,target)),false);eq(at(a,source,'sandVortex').phase,'warning');
 a.hit(source,true);eq(at(a,source,'sandVortex'),undefined);
 eq(changes.filter(c=>creditedGoal(c)===v2Goal('sandVortex')).length,1);
}
{
 // Simultaneous target claims: no freeze then absorption of the same bonus,
 // no absorption into trap, no warning into a hole.
 const f=new ObstacleField2508(q=>q.row>=0&&q.row<7&&q.column>=0&&q.column<7&&!(q.row===1&&q.column===1));
 const frost={...p(3,2),kind:'frostTotem',value:2,direction:'right'};
 const vortex={...p(3,4),kind:'sandVortex',value:2,direction:'left'};
 const c=p(3,3);
 f.reset([frost,vortex]);const changes=f.advanceHazards(q=>q.row===3&&q.column===3);
 eq(changes.filter(x=>x.action==='freeze').length,1);eq(changes.filter(x=>x.action==='absorb').length,0);
 f.reset([vortex,frost]);const reverse=f.advanceHazards(q=>q.row===3&&q.column===3);
 eq(reverse.filter(x=>x.action==='absorb').length,1);eq(reverse.filter(x=>x.action==='freeze').length,0);
 f.reset([vortex,{...c,kind:'magicTrap',value:1}]);eq(f.advanceHazards(()=>true).filter(x=>x.action==='absorb').length,0);
 f.reset([frost,{...vortex,phase:'cooldown'}]);f.advanceHazards(q=>q.row===3&&q.column===3);
 f.apply({id:'thaw-before-turn',type:'bonus',cells:[c]});
 eq(f.isHeld(c,true),false);
 eq(f.advanceHazards(q=>q.row===3&&q.column===3).filter(x=>x.action==='absorb').length,0);
 f.reset([vortex,{...c,kind:'magicTrap',value:1}]);
 f.apply({id:'release-before-turn',type:'bonus',cells:[c]});
 eq(f.advanceHazards(()=>true).filter(x=>x.action==='absorb').length,0);
 f.reset([{...p(1,2),kind:'frostTotem',value:1,direction:'left'}]);eq(f.warningCells().map(w=>w.cell),[p(1,3)]);
 assert.throws(()=>f.reset([{...p(0,0),kind:'sandVortex',value:2,direction:'up'}]));checks++;
 assert.throws(()=>f.reset([{...p(2,2),kind:'pearlshell',value:2}]));checks++;
}
{
 const {match3ApplyGravity}=require('../src/match3/Match3Utility.ts');
 const field=new ObstacleField2508(q=>q.row>=0&&q.row<4&&q.column===0);
 field.reset([{...p(1,0),kind:'magicTrap',value:1}]);
 const grid=[[99],[0],[0],[0]];
 const frozen=q=>field.isHeld(q,grid[q.row]?.[q.column]===99);
 eq(match3ApplyGravity(grid,undefined,frozen),[[p(0,0),p(1,0)]]);
 eq(grid,[[0],[99],[0],[0]]);
 eq(match3ApplyGravity(grid,undefined,frozen),[]);
 field.apply({id:'release',type:'bonus',cells:[p(1,0)]});
 eq(match3ApplyGravity(grid,undefined,frozen),[[p(1,0),p(3,0)]]);
 field.reset([{...p(1,0),kind:'magicTrap',value:1}]);
 const common=[[1],[0],[0],[0]];
 eq(match3ApplyGravity(common,undefined,q=>field.isHeld(q,common[q.row]?.[q.column]===99)),[[p(0,0),p(3,0)]]);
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
ok(screen.includes('this.obstaclesV2.adapter.beginTurn()'));
ok(board.includes('this.onV2SetupGrid?.()'));
ok(board.includes('this.repeatV2HeldHit?.(position, obstacleBatch)'));
ok(screen.includes('this.obstaclesV2.seedHazardBonuses()'));
ok(screen.includes('this.obstaclesV2.isFrozen(p)'));
ok(processSource.includes('this.match3.board.syncV2Hazards?.()'));
ok(fs.readFileSync('src/match3/Match3Utility.ts','utf8').includes('if (fixed(position)) break;'));
ok(board.includes('public resolveV2Rays?: () => Promise<void>'));
const rayHook=screen.match(/board\.resolveV2Rays\s*=\s*([\s\S]+?)\?\s*\(\)\s*=>\s*this\.obstaclesV2\.resolveRays\(\)/)?.[1]??'';
ok(/modeV2\s*===\s*['"]prism['"]\s*\|\|\s*modeV2\s*===\s*['"]mixed11['"]/.test(rayHook),'prism routes resolve real queued rays (format-independent)');
ok(/modeV2 === 'wind'\s*\|\|\s*modeV2 === 'mixed6'/.test(screen));
ok(/modeV2 === 'seeker'\s*\|\|\s*modeV2 === 'storm'\s*\|\|\s*modeV2 === 'shock'/.test(screen));
ok(screen.includes('this.obstaclesV2.goalNeeded = (kind) =>'));
ok(/modeV2 === 'lightning'\s*\|\|\s*modeV2 === 'mixed9'/.test(screen));
ok(screen.includes('hazardPreviewModes.includes(modeV2)'));
ok(board.includes('public settleV2Turn?: () => Promise<boolean>'));
ok(processSource.indexOf('await this.match3.board.resolveV2Rays()')<processSource.indexOf('await this.match3.board.beforeGravity?.()'));
ok(processSource.indexOf('await this.match3.board.settleV2Turn()')>processSource.indexOf('if (newMatches.length || emptySpaces.length)'));
// Renderer lifecycle with deterministic stand-ins; exercise real class, no fake claims of an iPhone run.
class Container {
 constructor(){this.children=[];this.alpha=1;this.position={set:(x=0,y=x)=>{this.x=x;this.y=y;}};this.scale={set:()=>{}};this.destroyed=false;}
 addChild(...items){for(const i of items){if(i.parent)i.parent.removeChild(i);this.children.push(i);i.parent=this;}return items[0];}
 removeChild(i){this.children=this.children.filter(c=>c!==i);i.parent=undefined;}
 destroy(opts){ok(!this.destroyed,'never double destroy');this.destroyed=true;if(opts?.children)for(const c of [...this.children])c.destroy(opts);if(this.parent)this.parent.removeChild(this);}
}
class Graphics extends Container{}
for(const method of ['roundRect','stroke','fill','circle','moveTo','lineTo'])Graphics.prototype[method]=function(){return this;};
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
const {loadV2ObstacleArt,v2GoalTexture,v2Texture,v2ArtStages2510,v2ArtStages2511,v2ArtStages2512,v2ArtStages2513,v2ArtStages2514,v2HazardTexture,v2RuneTexture,v2DiscTurnTexture,v2ArtStages2515,v2TreasuryTexture,v2TreasuryKeyTexture,v2SeekerFlightTexture,v2StrikeTexture,v2ArtStages2516,v2GuardianTexture,v2ArtStages2517,v2PairTexture,v2WormTrailTexture,v2ArtStages2518,v2RegeneratingTexture,v2ArtStages2519,v2ArtStages2520}=require('../src/ui/ObstaclePreviewArt2509.ts');
(async()=>{
 await loadV2ObstacleArt();await loadV2ObstacleArt();eq(loads,13);eq(v2GoalTexture('ancientAltar'),tex);
 await loadV2ObstacleArt('mixed2');await loadV2ObstacleArt('chest');eq(loads,14);eq(v2ArtStages2510.length,37);
 for(const color of fieldColors){for(let n=0;n<=3;n++){ok(v2Texture('gemChest',n,color));ok(v2Texture('magicCrystal',n,color));}}
 ok(v2Texture('sealedAmphora',3));ok(v2Texture('sand',2));
 await loadV2ObstacleArt('mixed3');await loadV2ObstacleArt('idol');eq(loads,15);eq(v2ArtStages2511.length,28);
 for(const direction of fieldDirections)for(let i=0;i<4;i++)ok(v2Texture('turtle',i,undefined,direction));
 for(const kind of ['rayIdol','dinoEgg','coconut'])for(let i=0;i<4;i++)ok(v2Texture(kind,i));
 await loadV2ObstacleArt('mixed4');await loadV2ObstacleArt('trap');eq(loads,16);eq(v2ArtStages2512.length,17);
 for(const kind of ['frostTotem','sandVortex'])for(const stage of [1,2])for(const phase of ['warning','cooldown'])ok(v2Texture(kind,stage,undefined,undefined,phase));
 for(const kind of ['magicTrap','pearlShell'])for(const stage of [0,1,2])ok(v2Texture(kind,stage));
 for(const name of ['freeze','frostWarning','vortexWarning'])ok(v2HazardTexture(name));
 await loadV2ObstacleArt('mixed5');await loadV2ObstacleArt('heart');eq(loads,17);eq(v2ArtStages2513.length,18);
 for(const kind of ['parrot','seeds','ancientStatue','atlantisHeart'])for(let i=0;i<4;i++)ok(v2Texture(kind,i,kind==='parrot'?'coral':undefined));
 ok(v2RuneTexture(false));ok(v2RuneTexture(true));for(const kind of ['parrot','seeds','ancientStatue','atlantisHeart'])ok(v2GoalTexture(kind)!==Texture.EMPTY);
 await loadV2ObstacleArt('mixed6');await loadV2ObstacleArt('wind');eq(loads,18);eq(v2ArtStages2514.length,36);
 for(let after=0;after<4;after++){eq(v2DiscTurnTexture(after,0),v2Texture('rotatingDisc',after+1));eq(v2DiscTurnTexture(after,1),v2Texture('rotatingDisc',after));for(let f=1;f<6;f++)ok(v2DiscTurnTexture(after,(f+.1)/6));}
 for(const kind of ['rotatingDisc','glowingMushrooms','dinoCage','windTotem'])for(let i=0;i<=(kind==='rotatingDisc'?4:kind==='glowingMushrooms'?2:3);i++)ok(v2Texture(kind,i));
 for(const kind of ['rotatingDisc','glowingMushrooms','dinoCage','windTotem'])ok(v2GoalTexture(kind)!==Texture.EMPTY);
 await loadV2ObstacleArt('seeker');await loadV2ObstacleArt('mixed7');eq(loads,19);eq(v2ArtStages2515.length,26);
 for(const kind of ['seekerBird','stormCrystal','shockTotem'])for(let i=0;i<4;i++)ok(v2Texture(kind,i));
 for(let i=0;i<8;i++)ok(v2TreasuryTexture(i));
 for(let i=0;i<3;i++)ok(v2TreasuryKeyTexture(i));
 ok(v2SeekerFlightTexture());ok(v2StrikeTexture('stormCrystal'));ok(v2StrikeTexture('shockTotem'));ok(v2GoalTexture('treasury')!==Texture.EMPTY);
 await loadV2ObstacleArt('guardian');await loadV2ObstacleArt('mixed8');eq(loads,20);eq(v2ArtStages2516.length,22);
 for(const kind of ['fruitVine','sarcophagus','ancientGolem','iceGuardian']){
  for(let i=0;i<=(kind==='ancientGolem'?4:3);i++)ok(v2Texture(kind,i));
  ok(v2GoalTexture(kind)!==Texture.EMPTY);
 }
 for(let i=1;i<=3;i++)ok(v2Texture('iceGuardian',i,undefined,undefined,'cooldown'));
 ok(v2GuardianTexture('warning'));ok(v2GuardianTexture('freeze'));
 await loadV2ObstacleArt('runes');await loadV2ObstacleArt('mixed9');eq(loads,21);eq(v2ArtStages2517.length,38);
 for(let g=0;g<4;g++)for(let i=0;i<3;i++)ok(v2PairTexture(g,i));
 for(const d of ['up','down','left','right'])for(let i=0;i<4;i++)ok(v2Texture('sandWorm',i,undefined,d));
 for(const k of ['reinforcedChain','lightningOrb'])for(let i=0;i<4;i++)ok(v2Texture(k,i));
 ok(v2StrikeTexture('lightningOrb'));ok(v2WormTrailTexture());
 for(const k of ['pairedRune','reinforcedChain','sandWorm','lightningOrb'])ok(v2GoalTexture(k)!==Texture.EMPTY);
 await loadV2ObstacleArt('magma');await loadV2ObstacleArt('mixed10');eq(loads,22);eq(v2ArtStages2518.length,31);
 for(let i=0;i<=3;i++)ok(v2Texture('magma',i));
 for(let i=0;i<=2;i++)ok(v2Texture('sandAmphora',i));for(let i=0;i<=1;i++)ok(v2Texture('sandAmphoraFill',i));
 for(const color of fieldColors)for(let i=0;i<=3;i++)ok(v2Texture('magicBarrier',i,color));
 for(const [hp,wait] of [[0,0],[1,0],[1,1],[2,0],[2,1],[3,0]])ok(v2RegeneratingTexture(hp,wait));
 for(const k of ['magma','regeneratingCrystal','sandAmphora','magicBarrier'])ok(v2GoalTexture(k)!==Texture.EMPTY);
 await loadV2ObstacleArt('platform');await loadV2ObstacleArt('mixed11');eq(loads,23);eq(v2ArtStages2519.length,49);
 for(const d of fieldDirections){for(let hp=0;hp<=2;hp++)ok(v2Texture('movingPlatform',hp,undefined,d));for(let hp=0;hp<=3;hp++)ok(v2Texture('movingGuardian',hp,undefined,d));}
 for(let i=0;i<=3;i++)ok(v2Texture('waterAltar',i));
 for(const color of fieldColors)for(let hp=0;hp<=3;hp++)ok(v2Texture('prismCrystal',hp,color));
 ok(v2StrikeTexture('prismCrystal'));for(const k of ['movingPlatform','waterAltar','prismCrystal','movingGuardian'])ok(v2GoalTexture(k)!==Texture.EMPTY);
 await loadV2ObstacleArt('chameleon');await loadV2ObstacleArt('mixed12');eq(loads,24);eq(v2ArtStages2520.length,24);
 for(const color of fieldColors)for(let hp=0;hp<=3;hp++)ok(v2Texture('chameleon',hp,color));
 for(let hp=0;hp<=3;hp++)ok(v2Texture('magicVortex',hp));
 for(let hp=1;hp<=3;hp++)ok(v2Texture('magicVortex',hp,undefined,undefined,'cooldown'));
 ok(v2HazardTexture('vortexPullTarget'));for(const k of ['chameleon','magicVortex'])ok(v2GoalTexture(k)!==Texture.EMPTY);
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
 // New goal states exercise the actual layer, rune marker replacement and release animation.
 layer.reset('mixed5');layer.refresh();
 const heartCell=p(2,2),bird=p(6,4),seed=p(5,1),statue=p(7,1);
 eq(layer.runeArt.size,3);eq(board.getPieceByPosition(heartCell).isLocked(),true);
 eq(board.getPieceByPosition(seed).isLocked(),false);
 const goalStart=goals;
 layer.adapter.match([p(1,2)],new Set());eq(layer.runeArt.size,3);ok([...layer.runeArt.keys()].some(x=>x.endsWith(':1:1')));
 layer.adapter.match([p(2,1)],new Set());layer.adapter.match([p(2,3)],new Set());eq(layer.runeArt.size,0);eq(board.getPieceByPosition(heartCell).visible,true);
 for(let i=0;i<3;i++)layer.adapter.match([p(6,3)],new Set(),'piece-snake');
 eq(board.getPieceByPosition(bird).visible,true);ok(layer.relics.length>0);
 for(let i=0;i<2;i++)layer.adapter.match([p(5,0)],new Set());
 layer.adapter.hit(seed,true);eq(board.getPieceByPosition(seed).isLocked(),false);
 for(let i=0;i<3;i++)layer.adapter.hit(statue,true);
 eq(board.getPieceByPosition(statue).visible,true);eq(goals,goalStart+4);
 for(let i=0;i<26;i++)layer.tick(25);
 layer.reset();eq(layer.ground.children.length,0);eq(layer.children.length,0);eq(layer.runeArt.size,0);
 // Disk really interpolates a quarter-turn, ground mushrooms never lock chips,
 // and opening the dinosaur cage releases the carrier/creature exactly once.
 layer.reset('mixed6');layer.refresh();
 const discCell=p(3,2),fungi=p(5,3),cageCell=p(6,4);
 eq(board.getPieceByPosition(discCell).isLocked(),true);
 layer.adapter.hit(discCell,true);const discMark=layer.marks.get('3:2:rotatingDisc');
 eq(discMark.sprite.texture,v2Texture('rotatingDisc',4));layer.tick(50);eq(discMark.sprite.texture,v2DiscTurnTexture(3,50/240));
 for(let i=0;i<3;i++)layer.adapter.hit(discCell,true);
 eq(board.getPieceByPosition(discCell).visible,true);
 eq(board.getPieceByPosition(fungi).isLocked(),false);layer.adapter.hit(fungi,true);
 eq(board.getPieceByPosition(fungi).isLocked(),false);
 layer.adapter.hit(cageCell,true);layer.adapter.hit(cageCell,true);
 eq(board.getPieceByPosition(cageCell).visible,true);ok(layer.relics.length>0);
 for(let i=0;i<26;i++)layer.tick(25);layer.reset();eq(layer.children.length,0);eq(layer.ground.children.length,0);
 // Exercise the real layer's move using a physical grid and actual piece identities.
 const grid=Array.from({length:9},(_,r)=>Array.from({length:7},(_,c)=>1+(r+c)%4));
 const physical=grid.flatMap((row,r)=>row.map((type,c)=>({
  row:r,column:c,type,visible:true,locked:false,
  position:{set(){}},isLocked(){return this.locked;},lock(){this.locked=true;},unlock(){this.locked=false;},
  async animateSwap(x,y){this.x=x;this.y=y;},async animatePop(){this.didPop=true;}
 })));
 const impacts=[];let epoch=1;
 const disposed=[];
 const fake={...board,grid,commonTypes:[1,2,3,4],typesMap:{99:'special-blast',98:'special-row'},getAnimationEpoch:()=>epoch,
  disposePiece(piece){disposed.push(piece);physical.splice(physical.indexOf(piece),1);},
  getPieceByPosition:q=>physical.find(x=>x.row===q.row&&x.column===q.column),
  getTypeByPosition:q=>grid[q.row]?.[q.column]??0,
  async popPieces(cells,special){impacts.push({cells,special});for(const c of cells)live.adapter.hit(c,special,new Set());}
 };
 const live=new ObstaclePreviewLayer2509(fake);fake.isFrozen=q=>live.isFrozen(q);
 let turtleGoals=0;live.onGoal=()=>turtleGoals++;
 live.reset('turtle');live.refresh();const from=p(3,2),to=p(3,3),a=fake.getPieceByPosition(from),b=fake.getPieceByPosition(to);
 eq(a.visible,false);eq(b.visible,true);
 live.adapter.beginTurn();eq(await live.completeTurn(),true);eq(fake.getPieceByPosition(to),a);eq(fake.getPieceByPosition(from),b);
 eq(grid[3][3],a.type);eq(grid[3][2],b.type);eq(a.isLocked(),true);eq(b.isLocked(),false);eq(a.visible,false);eq(b.visible,true);
 eq(turtleGoals,0);eq(await live.completeTurn(),false);eq(fake.getPieceByPosition(to),a);
 // Bonus blocks the next advertised step, reverses arrow, never consumes the bonus.
 live.adapter.field.reset([{...to,kind:'turtle',direction:'right',value:2}]);live.refresh();
 const obstruction=fake.getPieceByPosition(p(3,4));const oldType=obstruction.type;obstruction.type=99;grid[3][4]=99;
 live.adapter.beginTurn();eq(await live.completeTurn(),false);eq(grid[3][4],99);eq(at(live.adapter,to,'turtle').direction,'left');
 obstruction.type=oldType;grid[3][4]=oldType;
 live.reset('idol');live.refresh();
 for(let i=0;i<3;i++)live.adapter.match([p(2,2)],new Set());
 eq(impacts.length,0);await live.resolveRays();eq(impacts.length,1);eq(impacts[0].special,true);
 eq(impacts[0].cells,[p(2,2),p(2,3),p(2,4),p(2,5),p(2,6)]);
 await live.resolveRays();eq(impacts.length,1);
 for(let i=0;i<20;i++)live.tick(25);live.reset();eq(live.children.length,0);eq(live.ground.children.length,0);
 // Real layer on a real typed grid: held bonus remains identical on release;
 // a vortex removes only its advertised bonus without going through popPieces.
 const resetLocks=()=>physical.forEach(piece=>{piece.unlock();piece.visible=true;});
 resetLocks();live.reset('trap');live.seedHazardBonuses();
 for(const q of hazardDemoBonuses('trap'))fake.getPieceByPosition(q.cell).type=grid[q.cell.row][q.cell.column];
 live.refresh();const caught=p(4,2),caughtPiece=fake.getPieceByPosition(caught);
 eq(caughtPiece.type,99);eq(caughtPiece.visible,true);eq(caughtPiece.isLocked(),true);eq(live.isFrozen(caught),true);
 const hitBatch=new Set();eq(live.repeatHeldHit(caught,hitBatch),false);
 live.adapter.hit(caught,true,hitBatch);eq(live.isFrozen(caught),false);eq(caughtPiece.isLocked(),false);eq(grid[4][2],99);
 eq(live.repeatHeldHit(caught,hitBatch),true);eq(fake.getPieceByPosition(caught),caughtPiece);
 eq(live.repeatHeldHit(caught,new Set()),false);
 resetLocks();live.reset('frost');live.seedHazardBonuses();
 for(const q of hazardDemoBonuses('frost'))fake.getPieceByPosition(q.cell).type=grid[q.cell.row][q.cell.column];
 live.refresh();const frozen=hazardDemoBonuses('frost')[0].cell,frozenPiece=fake.getPieceByPosition(frozen);
 eq(live.isFrozen(frozen),false);live.adapter.beginTurn();eq(await live.completeTurn(),false);
 eq(live.isFrozen(frozen),true);eq(frozenPiece.isLocked(),true);eq(frozenPiece.visible,true);
 eq(await live.completeTurn(),false);eq(live.isFrozen(frozen),true);
 live.adapter.beginTurn();eq(await live.completeTurn(),false);eq(live.isFrozen(frozen),false);eq(frozenPiece.isLocked(),false);eq(fake.getPieceByPosition(frozen),frozenPiece);
 resetLocks();live.reset('vortex');live.seedHazardBonuses();
 for(const q of hazardDemoBonuses('vortex'))fake.getPieceByPosition(q.cell).type=grid[q.cell.row][q.cell.column];
 live.refresh();const eaten=hazardDemoBonuses('vortex')[0].cell,eatenPiece=fake.getPieceByPosition(eaten);
 const hitCount=impacts.length,goalsBefore=turtleGoals;
 live.adapter.beginTurn();eq(await live.completeTurn(),true);
 eq(grid[eaten.row][eaten.column],0);eq(disposed.includes(eatenPiece),true);eq(eatenPiece.didPop,true);
 eq(impacts.length,hitCount);eq(turtleGoals,goalsBefore);eq(await live.completeTurn(),false);
 // No warning/hold sprite survives switching levels.
 for(let i=0;i<20;i++)live.tick(25);live.reset();eq(live.children.length,0);eq(live.ground.children.length,0);
 reduced=true;layer.reset('moss');layer.refresh();layer.adapter.hit(p(6,3),true);layer.adapter.hit(p(6,3),true);layer.reset();eq(layer.ground.children.length,0);
 // Wind executes before gravity on the real layer and typed grid. It moves
 // existing piece identities, including the empty cell, without pop/score.
 reduced=false;resetLocks();live.reset('wind');live.refresh();
 const windCell=p(2,1),w1=p(2,2),w2=p(2,3),w3=p(2,4),barrier=p(2,5),beyond=p(2,6);
 const q1=fake.getPieceByPosition(w1),q2=fake.getPieceByPosition(w2),q3=fake.getPieceByPosition(w3);
 const block=fake.getPieceByPosition(barrier),outside=fake.getPieceByPosition(beyond);
 block.type=99;grid[2][5]=99;
 const init=[q1.type,q2.type,q3.type],initialImpacts=impacts.length,initialDisposed=disposed.length;
 const fire=()=>{for(let i=0;i<3;i++)live.adapter.match([p(2,0)],new Set());};
 fire();eq(fake.getPieceByPosition(w1),q1);await live.resolveRays();
 eq(fake.getPieceByPosition(w1),q3);eq(fake.getPieceByPosition(w2),q1);eq(fake.getPieceByPosition(w3),q2);
 eq(grid[2].slice(2,5),[init[2],init[0],init[1]]);
 eq(fake.getPieceByPosition(barrier),block);eq(grid[2][5],99);eq(fake.getPieceByPosition(beyond),outside);
 eq(impacts.length,initialImpacts);eq(disposed.length,initialDisposed);
 await live.resolveRays();eq(fake.getPieceByPosition(w1),q3,'no duplicate wind');
 // Empty cell participates; this is a move, not a refill or a pop.
 physical.splice(physical.indexOf(q1),1);grid[2][3]=0;
 fire();await live.resolveRays();eq(fake.getPieceByPosition(w1),q2);eq(fake.getPieceByPosition(w2),q3);
 eq(fake.getPieceByPosition(w3),undefined);eq(grid[2][4],0);
 // A protected normal cell stops the corridor as surely as a special.
 fake.isProtectedBonus=q=>q.row===2&&q.column===3;
 const snapshot=grid[2].slice();fire();await live.resolveRays();eq(grid[2],snapshot);
 delete fake.isProtectedBonus;eq(impacts.length,initialImpacts);eq(disposed.length,initialDisposed);
 for(let i=0;i<20;i++)live.tick(25);live.reset();eq(live.children.length,0);eq(live.ground.children.length,0);
 // The real layer dispatches only marked cells into the board, skips protected bonuses,
 // prevents recharging from its own strikes, and releases exact keyed/seekable objects.
 resetLocks();live.reset('storm');live.refresh();eq(live.strikeArt.size,8);
 const stormCell=p(3,2),stormStart=impacts.length;
 await live.adapter.withDeviceImpact(async()=>live.adapter.hit(stormCell,true));
 eq(at(live.adapter,stormCell,'stormCrystal').value,0);
 for(let i=0;i<3;i++)live.adapter.hit(stormCell,true);
 fake.isProtectedBonus=q=>q.row===4&&q.column===3;
 const zone=live.adapter.field.markedStrikes().filter(x=>x.origin.row===3).map(x=>x.cell).filter(c=>fake.getTypeByPosition(c)>0&&!fake.isProtectedBonus(c));
 await live.resolveRays();eq(impacts.length,stormStart+1);eq(impacts.at(-1),{cells:zone,special:true});
 await live.resolveRays();eq(impacts.length,stormStart+1);delete fake.isProtectedBonus;
 live.reset('shock');live.refresh();eq(live.strikeArt.size,16);
 for(let i=0;i<3;i++)live.adapter.match([p(3,1)],new Set());
 const shockZone=live.adapter.field.markedStrikes().filter(x=>x.origin.row===3).map(x=>x.cell).filter(c=>fake.getTypeByPosition(c)>0);
 await live.resolveRays();eq(impacts.at(-1),{cells:shockZone,special:true});
 resetLocks();live.reset('treasury');live.refresh();
 const vaultPiece=fake.getPieceByPosition(p(5,3));eq(vaultPiece.isLocked(),true);
 const kg=fake.getPieceByPosition(p(2,1));eq(kg.isLocked(),false);
 for(const cell of [p(2,1),p(4,5),p(7,2)])live.adapter.hit(cell,true);
 eq(vaultPiece.isLocked(),false);eq(vaultPiece.visible,true);eq(fake.getPieceByPosition(p(5,3)),vaultPiece);
 resetLocks();live.reset('seeker');live.refresh();
 const targetPiece=fake.getPieceByPosition(p(4,1)),impactBefore=impacts.length;
 // The direct hit is delayed until flight completion; the carrier chip survives.
 live.goalNeeded=k=>k==='pearlShell';
 for(let i=0;i<3;i++)live.adapter.match([p(2,1)],new Set());
 const flight=live.resolveRays();eq(live.seekerFlights.length,1);
 live.tick(50);eq(at(live.adapter,p(4,1),'pearlShell').value,1);
 for(let i=0;i<12;i++)live.tick(50);
 await flight;eq(live.seekerFlights.length,0);eq(at(live.adapter,p(4,1),'pearlShell'),undefined);
 eq(fake.getPieceByPosition(p(4,1)),targetPiece);eq(impacts.length,impactBefore);
 // Reset cancels an in-flight bird and never touches the following board.
 live.reset('seeker');live.refresh();
 for(let i=0;i<3;i++)live.adapter.match([p(2,1)],new Set());
 const canceled=live.resolveRays();eq(live.seekerFlights.length,1);
 live.reset('seeker');live.refresh();await canceled;eq(live.seekerFlights.length,0);
 eq(at(live.adapter,p(4,1),'pearlShell').value,1);
 live.reset();eq(live.children.length,0);eq(live.ground.children.length,0);
 // New ground vine preserves the real chip; three sarcophagus seals and four
 // golem armor pieces release exactly their own previously locked carriers.
 resetLocks();live.reset('vine');live.refresh();
 const fruitCell=p(5,1),fruitPiece=fake.getPieceByPosition(fruitCell);
 eq(fruitPiece.visible,true);eq(fruitPiece.isLocked(),false);
 live.adapter.match([p(4,1)],new Set());live.adapter.match([p(4,1)],new Set());
 eq(at(live.adapter,fruitCell,'fruitVine').value,3);
 live.adapter.hit(fruitCell,true);eq(fake.getPieceByPosition(fruitCell),fruitPiece);eq(fruitPiece.isLocked(),false);
 live.reset('sarcophagus');live.refresh();const tomb=p(2,2),tombPiece=fake.getPieceByPosition(tomb);
 eq(tombPiece.isLocked(),true);eq(tombPiece.visible,false);
 live.adapter.hit(tomb,false);eq(at(live.adapter,tomb,'sarcophagus').value,3);
 for(let i=0;i<3;i++)live.adapter.hit(tomb,true);
 eq(tombPiece.isLocked(),false);eq(tombPiece.visible,true);eq(fake.getPieceByPosition(tomb),tombPiece);
 live.reset('golem');live.refresh();const golem=p(3,2),golemPiece=fake.getPieceByPosition(golem);
 eq(golemPiece.isLocked(),true);for(let i=0;i<4;i++)live.adapter.hit(golem,true);
 eq(golemPiece.isLocked(),false);eq(golemPiece.visible,true);eq(fake.getPieceByPosition(golem),golemPiece);
 // Guardian uses actual seeded specials, not ordinary chips or protected bonuses.
 resetLocks();
 // Previous hazard fixtures left demo specials in the fake board; start this QA board with normal carriers.
 for(const piece of physical){piece.type=1+(piece.row+piece.column)%4;grid[piece.row][piece.column]=piece.type;}
 live.reset('guardian');live.seedHazardBonuses();
 const guardDemo=hazardDemoBonuses('guardian');
 for(const d of guardDemo){const pc=fake.getPieceByPosition(d.cell);if(pc)pc.type=grid[d.cell.row][d.cell.column];}
 live.refresh();eq(live.hazardArt.size,8);
 const guard=p(3,2),gRight=p(3,3),gUp=p(2,2),gDown=p(4,2);
 const heldPiece=fake.getPieceByPosition(gRight),ordinary=fake.getPieceByPosition(gDown);
 // Target up is a live special but protected; right is free; down is normal.
 fake.isProtectedBonus=q=>q.row===gUp.row&&q.column===gUp.column;
 const oldImpact=impacts.length;
 live.adapter.beginTurn();eq(await live.completeTurn(),false);
 eq(live.isFrozen(gRight),true);eq(heldPiece.isLocked(),true);eq(heldPiece.visible,true);
 eq(live.isFrozen(gUp),false);eq(live.isFrozen(gDown),false);eq(ordinary.isLocked(),false);
 eq(live.adapter.field.frozenKind(gRight),'iceGuardian');eq(impacts.length,oldImpact);
 const frozenWave=new Set();eq(live.repeatHeldHit(gRight,frozenWave),false);
 live.adapter.hit(gRight,true,frozenWave);eq(live.repeatHeldHit(gRight,frozenWave),true);
 eq(heldPiece.isLocked(),false);eq(fake.getPieceByPosition(gRight),heldPiece);
 live.adapter.beginTurn();eq(await live.completeTurn(),false);
 eq(live.isFrozen(gRight),false);eq(live.hazardArt.size,8);
 delete fake.isProtectedBonus;
 live.adapter.beginTurn();await live.completeTurn();
 eq(live.isFrozen(gRight),true);eq(live.isFrozen(gUp),true);
 live.adapter.hit(guard,true);eq(live.isFrozen(gRight),false);eq(live.isFrozen(gUp),false);
 eq(heldPiece.isLocked(),false);eq(at(live.adapter,guard,'iceGuardian').value,2);
 for(let i=0;i<2;i++)live.adapter.hit(guard,true);
 eq(live.isFrozen(guard),false);
 live.reset();eq(live.children.length,0);eq(live.ground.children.length,0);
 // The new live renderer preserves real underlying carriers, locks chain-covered
 // common and special pieces, moves worm identities and dispatches exactly marked lightning targets.
 resetLocks();
 for(const piece of physical){piece.type=1+(piece.row+piece.column)%4;grid[piece.row][piece.column]=piece.type;}
 live.reset('runes');live.refresh();ok(live.ground.children.length>=4);
 const firstRune=p(2,1),secondRune=p(6,5),runeCarrier=fake.getPieceByPosition(firstRune),goalsAt=turtleGoals;
 eq(runeCarrier.isLocked(),false);live.adapter.match([firstRune],new Set());
 eq(live.marks.get('2:1:pairedRune').sprite.texture,v2PairTexture(0,2));
 live.adapter.match([secondRune],new Set());eq(live.marks.has('2:1:pairedRune'),false);eq(live.marks.has('6:5:pairedRune'),false);
 eq(fake.getPieceByPosition(firstRune),runeCarrier);eq(turtleGoals,goalsAt+1);
 live.reset('chains');live.seedHazardBonuses();
 for(const d of hazardDemoBonuses('chains')){const pc=fake.getPieceByPosition(d.cell);if(pc)pc.type=grid[d.cell.row][d.cell.column];}
 live.refresh();
 const heldChain=p(3,2),plainChain=p(5,4),heldBonus=fake.getPieceByPosition(heldChain),plainPiece=fake.getPieceByPosition(plainChain);
 eq(heldBonus.type,99);eq(heldBonus.isLocked(),true);eq(heldBonus.visible,true);eq(live.isFrozen(heldChain),true);
 eq(plainPiece.isLocked(),true);eq(plainPiece.visible,true);
 const chainImpacts=impacts.length;live.adapter.hit(heldChain,true);live.adapter.hit(heldChain,true);
 const chainWave=new Set();eq(live.repeatHeldHit(heldChain,chainWave),false);live.adapter.hit(heldChain,true,chainWave);
 eq(live.repeatHeldHit(heldChain,chainWave),true);eq(live.isFrozen(heldChain),false);eq(heldBonus.isLocked(),false);
 eq(fake.getPieceByPosition(heldChain),heldBonus);eq(grid[3][2],99);eq(impacts.length,chainImpacts);
 live.adapter.match([p(5,3)],new Set());const plainWave=new Set();
 eq(live.repeatHeldHit(plainChain,plainWave),false);live.adapter.hit(plainChain,true,plainWave);
 eq(live.repeatHeldHit(plainChain,plainWave),true);eq(plainPiece.isLocked(),false);eq(fake.getPieceByPosition(plainChain),plainPiece);
 resetLocks();for(const piece of physical){piece.type=1+(piece.row+piece.column)%4;grid[piece.row][piece.column]=piece.type;}
 live.reset('worm');live.refresh();eq(live.strikeArt.size,2);
 const wfrom=p(3,2),wto=p(3,3),crawler=fake.getPieceByPosition(wfrom),displaced=fake.getPieceByPosition(wto),impactsAt=impacts.length;
 eq(crawler.isLocked(),true);eq(crawler.visible,false);
 live.adapter.beginTurn();eq(await live.completeTurn(),true);
 eq(fake.getPieceByPosition(wto),crawler);eq(fake.getPieceByPosition(wfrom),displaced);
 eq(grid[3][3],crawler.type);eq(grid[3][2],displaced.type);eq(displaced.isLocked(),false);eq(crawler.isLocked(),true);
 eq(live.marks.has('3:2:sandWorm'),false);ok(live.marks.has('3:3:sandWorm'));eq(impacts.length,impactsAt);
 fake.isProtectedBonus=q=>q.row===3&&q.column===4;
 live.adapter.beginTurn();await live.completeTurn();
 eq(fake.getPieceByPosition(wto),crawler);eq(at(live.adapter,wto,'sandWorm').direction,'left');
 delete fake.isProtectedBonus;
 for(let i=0;i<3;i++)live.adapter.hit(wto,true);
 eq(crawler.visible,true);eq(crawler.isLocked(),false);eq(fake.getPieceByPosition(wto),crawler);
 live.reset('lightning');live.refresh();eq(live.strikeArt.size,8);
 fake.isProtectedBonus=q=>q.row===3&&q.column===5;
 for(let i=0;i<3;i++)live.adapter.match([p(3,2)],new Set());
 const boltZone=live.adapter.field.markedStrikes().filter(x=>x.origin.row===3).map(x=>x.cell).filter(c=>fake.getTypeByPosition(c)>0&&!fake.isProtectedBonus(c));
 await live.resolveRays();eq(impacts.length,impactsAt+1);eq(impacts.at(-1),{cells:boltZone,special:true});
 await live.resolveRays();eq(impacts.length,impactsAt+1);delete fake.isProtectedBonus;
 live.reset();eq(live.children.length,0);eq(live.ground.children.length,0);
 // AC.25.18 real carrier lifecycle and turn clock.
 resetLocks();for(const piece of physical){piece.type=1+(piece.row+piece.column)%4;grid[piece.row][piece.column]=piece.type;}
 live.reset('magma');live.refresh();const hot=p(5,1),hotPiece=fake.getPieceByPosition(hot),newGoals=turtleGoals;
 eq(hotPiece.isLocked(),false);eq(hotPiece.visible,true);live.adapter.match([hot],new Set());live.adapter.match([hot],new Set());live.adapter.hit(hot,true);
 eq(live.marks.has('5:1:magma'),false);eq(turtleGoals,newGoals+1);
 live.reset('regeneration');live.refresh();const rc=p(3,2),rcPiece=fake.getPieceByPosition(rc);
 eq(rcPiece.isLocked(),true);eq(rcPiece.visible,false);
 live.adapter.beginTurn();live.adapter.hit(rc,true);eq(await live.completeTurn(),false);
 eq(live.marks.get('3:2:regeneratingCrystal').sprite.texture,v2RegeneratingTexture(2,0));
 live.adapter.beginTurn();await live.completeTurn();eq(live.marks.get('3:2:regeneratingCrystal').sprite.texture,v2RegeneratingTexture(2,1));
 live.adapter.beginTurn();await live.completeTurn();eq(live.marks.get('3:2:regeneratingCrystal').sprite.texture,v2RegeneratingTexture(3,0));
 eq(fake.getPieceByPosition(rc),rcPiece);eq(rcPiece.isLocked(),true);
 for(let i=0;i<3;i++)live.adapter.hit(rc,true);
 eq(rcPiece.isLocked(),false);eq(rcPiece.visible,true);eq(fake.getPieceByPosition(rc),rcPiece);eq(turtleGoals,newGoals+2);
 live.reset('sandamphora');live.refresh();const ac=p(2,2),acPiece=fake.getPieceByPosition(ac);
 eq(acPiece.isLocked(),true);eq(acPiece.visible,false);
 live.adapter.hit(ac,true);const aw=new Set();eq(live.repeatHeldHit(ac,aw),false);live.adapter.hit(ac,true,aw);
 eq(live.repeatHeldHit(ac,aw),true);eq(acPiece.isLocked(),false);eq(acPiece.visible,true);eq(fake.getPieceByPosition(ac),acPiece);
 ok(live.marks.has('2:2:sandAmphoraFill'));eq(live.marks.has('2:2:sandAmphora'),false);eq(turtleGoals,newGoals+2);
 live.adapter.hit(ac,true);ok(live.marks.has('2:2:sandAmphoraFill'));live.adapter.match([ac],new Set());
 eq(live.marks.has('2:2:sandAmphoraFill'),false);eq(turtleGoals,newGoals+3);
 live.reset('barrier');live.refresh();const bc=p(3,1),bcPiece=fake.getPieceByPosition(bc);
 eq(bcPiece.isLocked(),true);live.adapter.match([p(3,0)],new Set(),'piece-frog');eq(at(live.adapter,bc,'magicBarrier').value,3);
 live.adapter.match([p(3,0)],new Set(),'piece-dragon');live.adapter.hit(bc,true);live.adapter.hit(bc,true);
 eq(bcPiece.isLocked(),false);eq(bcPiece.visible,true);eq(fake.getPieceByPosition(bc),bcPiece);eq(turtleGoals,newGoals+4);
 live.reset();eq(live.children.length,0);eq(live.ground.children.length,0);
 // AC.25.19 real movement, visible carrier safety, flood and exact prism dispatch.
 resetLocks();for(const piece of physical){piece.type=1+(piece.row+piece.column)%4;grid[piece.row][piece.column]=piece.type;}
 live.reset('platform');live.refresh();const pf=p(3,1),pt=p(3,2),rider=fake.getPieceByPosition(pf),exchanged=fake.getPieceByPosition(pt),g19=turtleGoals,i19=impacts.length;
 eq(rider.isLocked(),false);eq(rider.visible,true);
 live.adapter.beginTurn();eq(await live.completeTurn(),true);eq(fake.getPieceByPosition(pt),rider);eq(fake.getPieceByPosition(pf),exchanged);
 eq(grid[pt.row][pt.column],rider.type);eq(grid[pf.row][pf.column],exchanged.type);eq(rider.isLocked(),false);eq(rider.visible,true);
 ok(live.marks.has('3:2:movingPlatform'));eq(live.marks.has('3:1:movingPlatform'),false);eq(impacts.length,i19);
 fake.isProtectedBonus=q=>q.row===3&&q.column===3;
 live.adapter.beginTurn();await live.completeTurn();eq(fake.getPieceByPosition(pt),rider);eq(at(live.adapter,pt,'movingPlatform').direction,'left');
 delete fake.isProtectedBonus;
 live.adapter.match([pt],new Set());live.adapter.hit(pt,true);eq(turtleGoals,g19+1);eq(fake.getPieceByPosition(pt),rider);
 live.reset('patrol');live.refresh();const gf=p(3,2),gt=p(3,3),guardRider=fake.getPieceByPosition(gf),guardDisplaced=fake.getPieceByPosition(gt);
 eq(guardRider.isLocked(),true);eq(guardRider.visible,false);live.adapter.match([gt],new Set());eq(at(live.adapter,gf,'movingGuardian').value,3);
 live.adapter.beginTurn();eq(await live.completeTurn(),true);eq(fake.getPieceByPosition(gt),guardRider);eq(fake.getPieceByPosition(gf),guardDisplaced);
 eq(guardRider.isLocked(),true);eq(guardDisplaced.isLocked(),false);eq(guardDisplaced.visible,true);
 fake.isProtectedBonus=q=>q.row===3&&q.column===4;live.adapter.beginTurn();await live.completeTurn();
 eq(fake.getPieceByPosition(gt),guardRider);eq(at(live.adapter,gt,'movingGuardian').direction,'down');delete fake.isProtectedBonus;
 for(let i=0;i<3;i++)live.adapter.hit(gt,true);eq(guardRider.isLocked(),false);eq(guardRider.visible,true);eq(turtleGoals,g19+2);
 live.reset('wateraltar');live.refresh();const wc=p(3,2),waterPiece=fake.getPieceByPosition(wc);
 eq(waterPiece.isLocked(),true);
 for(let i=0;i<3;i++)live.adapter.match([p(3,1)],new Set());
 eq(waterPiece.isLocked(),false);eq(waterPiece.visible,true);eq(fake.getPieceByPosition(wc),waterPiece);
 for(const q of [p(2,2),p(3,1),p(3,3),p(4,2)])ok(live.marks.has(q.row+':'+q.column+':magicWater'));
 eq(turtleGoals,g19+7);eq(impacts.length,i19);
 live.reset('prism');live.refresh();const pc=p(3,2),prismCarrier=fake.getPieceByPosition(pc);
 eq(prismCarrier.isLocked(),true);eq(live.strikeArt.size,8);
 live.adapter.match([p(3,1)],new Set(),'piece-dragon');
 eq(live.marks.get('3:2:prismCrystal').sprite.texture,v2Texture('prismCrystal',2,'aqua'));
 live.adapter.match([p(3,1)],new Set(),'piece-frog');live.adapter.match([p(3,1)],new Set(),'piece-newt');
 eq(prismCarrier.isLocked(),false);eq(prismCarrier.visible,true);eq(live.strikeArt.size,4);
 fake.isProtectedBonus=q=>q.row===3&&q.column===3;
 const prismTargets=[p(3,3),p(2,2),p(3,1),p(4,2)].filter(c=>fake.getTypeByPosition(c)>0&&!fake.isProtectedBonus(c));
 await live.resolveRays();eq(impacts.length,i19+1);eq(impacts.at(-1),{cells:prismTargets,special:true});
 await live.resolveRays();eq(impacts.length,i19+1);delete fake.isProtectedBonus;
 eq(turtleGoals,g19+8);eq(fake.getPieceByPosition(pc),prismCarrier);
 live.reset();eq(live.children.length,0);eq(live.ground.children.length,0);
 // AC.25.20: real chip identity, turn camouflage, and consumption of ordinary chips only.
 resetLocks();for(const piece of physical){piece.type=1+(piece.row+piece.column)%4;grid[piece.row][piece.column]=piece.type;}
 live.reset('chameleon');live.refresh();const cc=p(3,2),cam=fake.getPieceByPosition(cc),g20=turtleGoals,pop20=impacts.length,disposed20=disposed.length;
 eq(cam.isLocked(),true);eq(cam.visible,false);eq(live.marks.get('3:2:chameleon').sprite.texture,v2Texture('chameleon',3,'leaf'));
 live.adapter.beginTurn();live.adapter.match([p(3,1)],new Set(),'piece-newt');eq(await live.completeTurn(),false);
 eq(live.marks.get('3:2:chameleon').sprite.texture,v2Texture('chameleon',2,'gold'));eq(fake.getPieceByPosition(cc),cam);eq(cam.isLocked(),true);
 live.adapter.match([p(3,1)],new Set(),'piece-snake');live.adapter.hit(cc,true);eq(turtleGoals,g20+1);
 eq(cam.isLocked(),false);eq(cam.visible,true);eq(fake.getPieceByPosition(cc),cam);
 live.reset('magicvortex');live.refresh();const vc=p(3,2),vRight=p(3,3),vLeft=p(3,1),vUp=p(2,2),vDown=p(4,2);
 const vortexCarrier=fake.getPieceByPosition(vc),food=fake.getPieceByPosition(vRight),safeBonus=fake.getPieceByPosition(vLeft),safeCommon=fake.getPieceByPosition(vDown);
 eq(vortexCarrier.isLocked(),true);eq(vortexCarrier.visible,false);
 safeBonus.type=99;grid[3][1]=99;
 ok(live.hazardArt.has('3:3:magicVortex-warning'));ok(live.hazardArt.has('3:1:magicVortex-warning'));
 live.adapter.beginTurn();eq(await live.completeTurn(),true);eq(grid[3][3],0);eq(fake.getPieceByPosition(vRight),undefined);eq(disposed.includes(food),true);eq(food.didPop,true);
 eq(fake.getPieceByPosition(vLeft),safeBonus);eq(grid[3][1],99);eq(turtleGoals,g20+1);eq(impacts.length,pop20);eq(disposed.length,disposed20+1);
 eq(live.marks.get('3:2:magicVortex').sprite.texture,v2Texture('magicVortex',3,undefined,undefined,'cooldown'));
 eq(await live.completeTurn(),false);
 live.adapter.beginTurn();await live.completeTurn();ok(live.hazardArt.has('2:2:magicVortex-warning'));ok(live.hazardArt.has('4:2:magicVortex-warning'));
 const nextFood=fake.getPieceByPosition(vUp);fake.isProtectedBonus=q=>q.row===4&&q.column===2;
 reduced=true;live.adapter.beginTurn();eq(await live.completeTurn(),true);reduced=false;
 eq(disposed.includes(nextFood),true);eq(grid[2][2],0);eq(fake.getPieceByPosition(vDown),safeCommon);eq(impacts.length,pop20);eq(turtleGoals,g20+1);
 delete fake.isProtectedBonus;
 for(let i=0;i<3;i++)live.adapter.hit(vc,true);eq(vortexCarrier.isLocked(),false);eq(vortexCarrier.visible,true);eq(fake.getPieceByPosition(vc),vortexCarrier);eq(turtleGoals,g20+2);
 eq(live.hazardArt.has('2:2:magicVortex-warning'),false);eq(live.hazardArt.has('4:2:magicVortex-warning'),false);
 live.reset();eq(live.children.length,0);eq(live.ground.children.length,0);
 // Run the actual process checkpoint and pre-gravity queue function in isolation.
 let existing=[],empty=[];
 const previousLoad=Module._load;
 Module._load=function(r,p,m){
  if(p?.filename?.endsWith('Match3Process.ts')){
   if(r==='./LiveSwap'||r==='./GrandFinale'||r==='../utils/asyncUtils'||r==='./Match3')return {};
   if(r==='./Match3Utility')return {match3GetMatches:()=>existing,match3GetEmptyPositions:()=>empty};
  }
  return previousLoad.call(this,r,p,m);
 };
 const {Match3Process}=require('../src/match3/Match3Process.ts');Module._load=previousLoad;
 const logs=[],tasks=[];let shouldMove=true,processEpoch=7;
 const core={grid:[],commonTypes:[],getAnimationEpoch:()=>processEpoch,syncV2Hazards(){logs.push('sync');},
  async resolveV2Rays(){logs.push('ray');},async beforeGravity(){logs.push('legacy');},
  async settleV2Turn(){logs.push('turn');const moved=shouldMove;shouldMove=false;return moved;},
  async recoverIfStuck(){logs.push('recover');}
 };
 const context={match3:{board:core,isPlaying:()=>true},processing:true,firstRound:true,queue:{add:f=>tasks.push(f)},
  withLiveWindow:async f=>f({}),async settleGravityWindow(){logs.push('gravity');},
  runProcessRound(){logs.push('rerun');},stop(){logs.push('stop');}
 };
 await Match3Process.prototype.runProcessRound.call(context);await tasks[3]();eq(logs,['ray','legacy','gravity']);
 logs.length=0;await tasks[3]();eq(logs,['ray','gravity']);
 logs.length=0;existing=[[p(1,1)]];await Match3Process.prototype.processCheckpoint.call(context);eq(logs,['sync','rerun']);
 existing=[];logs.length=0;await Match3Process.prototype.processCheckpoint.call(context);eq(logs,['sync','turn','rerun']);
 logs.length=0;await Match3Process.prototype.processCheckpoint.call(context);eq(logs,['sync','turn','recover','stop']);
 logs.length=0;processEpoch++;await tasks[3]();eq(logs,[]);
 console.log('AC.25.09–20: '+checks+' assertions — registered art, real rule adapter, per-hit goals, water plans, stage transitions, source integration and lifecycle.');
})().catch(e=>{console.error(e);process.exitCode=1;});

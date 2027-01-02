/* Measure work in actual production rule/render methods, not estimated FPS. */
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const A=require('../level-final-qa-v1/audit.cjs'),{runtimeModule}=require('../obstacle-balance-v1/probe.cjs');
const {F,S,pos,open,actualDefinition,extract,method}=A;
const {CrystalGrowth}=runtimeModule('../ui/CrystalGrowthMotion');
let checks=0;
const eq=(a,b,m)=>{checks++;assert.deepEqual(a,b,m);},ok=(v,m)=>{checks++;assert.ok(v,m);};
const p=(row,column)=>({row,column}),key=q=>q.row+':'+q.column;
const queries=(cells,q)=>[
 cells.some(o=>S.isSolidObstacle(o.kind)&&o.hp>0&&o.row===q.row&&o.column===q.column),
 cells.some(o=>S.isMatchableCover(o.kind)&&o.hp>0&&o.row===q.row&&o.column===q.column),
 cells.some(o=>o.hp>0&&o.row===q.row&&o.column===q.column&&['lock','colorLock'].includes(o.kind))
];
const actual=(s,q)=>[s.isFrozen(q),s.iceMatchable(q),s.gravityBypass(q)];
function legacy(){
 for(let id=1;id<=200;id++){
  const s=new S.ObstacleState();s.reset(actualDefinition(id).spec.obstacles);
  for(const q of pos)eq(actual(s,q),queries(s.cells,q),'level '+id);
  // Reproduce a real mixed hit cascade, verifying every state after mutations.
  for(const q of [p(2,2),p(4,3),p(0,0),p(7,4)]){
   s.hit(q,true,new Set());
   for(const at of pos)eq(actual(s,at),queries(s.cells,at),'cascade '+id);
  }
 }
 const s=new S.ObstacleState();s.reset([{...p(0,0),kind:'honey',hp:1}]);ok(s.isFrozen(p(0,0)));
 const honey=s.spreadHoney(9,7);ok(honey);ok(s.isFrozen(honey));s.hit(honey,true);eq(s.isFrozen(honey),false);
 s.reset([{...p(2,3),kind:'ice',hp:2},{...p(2,3),kind:'lock',hp:1},{...p(0,0),kind:'key',hp:1}]);
 eq(actual(s,p(2,3)),[true,true,true]);s.hit(p(0,0),false);eq(actual(s,p(2,3)),[true,true,false]);
 const old=s.cells; s.hit(p(8,6),false);ok(s.cells===old,'unrelated impacts preserve index and array');
 s.reset([{...p(1,1),kind:'platform',hp:1}]);actual(s,p(1,1));const o=s.cells[0];o.row=2;o.column=2;s.invalidateCellIndex();eq(actual(s,p(1,1)),queries(s.cells,p(1,1)));eq(actual(s,p(2,2)),queries(s.cells,p(2,2)));
 ok(method('ui/ObstacleLayer.ts','ObstacleLayer','advanceDevices').body.includes('this.state.invalidateCellIndex()'),'real platform mutation invalidates index');
 s.reset([]);for(const q of pos)eq(actual(s,q),[false,false,false]);s.cells.push({...p(1,2),kind:'vine',hp:3});ok(s.iceMatchable(p(1,2)));
 // Deterministic property reads on a representative 42-cover stress field.
 let reads=0;const dense=new S.ObstacleState();
 dense.cells=pos.slice(0,42).map((q,i)=>new Proxy({...q,kind:['ice','vine','crate','lock'][i%4],hp:2},{get(o,k){if(k==='row'||k==='column'||k==='kind')reads++;return o[k];}}));
 const passes=60;for(let i=0;i<passes;i++)for(const q of pos)queries(dense.cells,q);const before=reads;
 reads=0;for(let i=0;i<passes;i++)for(const q of pos)actual(dense,q);const after=reads;
 ok(after<before/10,'indexed query work must drop by at least 90%');
 return {before,after};
}
function oldBeams(f){return f.snapshot().filter(o=>o.kind==='rayIdol').map(o=>({origin:p(o.row,o.column),direction:o.direction,cells:F.fieldRay(o,o.direction,f.active)}));}
function oldCross(beams,from,to){
 if(from.column!==to.column||to.row<=from.row)return undefined;
 return beams.flatMap(r=>r.cells).filter(c=>c.column===from.column&&c.row>from.row&&c.row<=to.row).sort((a,b)=>a.row-b.row)[0];
}
function oldWarnings(f){
 return f.snapshot().flatMap(o=>F.isHazard(o)&&o.phase==='warning'?F.hazardCells(o,f.active).filter(cell=>o.kind!=='magicVortex'||f.bareForVortex(cell)).map(cell=>({cell,kind:o.kind,source:p(o.row,o.column)})):[]);
}
function field(){
 let idolBoards=0;
 function compare(f){
  const beams=oldBeams(f);eq(f.idolBeams(),beams);eq(f.warningCells(),oldWarnings(f));eq(f.obstaclesOfKind('magicTrap'),f.snapshot().filter(o=>o.kind==='magicTrap'));
  if(beams.length)idolBoards++;
  for(let col=0;col<9;col++)for(let from=-1;from<10;from++)for(let to=from+1;to<11;to++)
   eq(f.idolCrossing(p(from,col),p(to,col)),oldCross(beams,p(from,col),p(to,col)));
 }
 for(let id=1;id<=200;id++){const h=open(id,1122+id);compare(h.adapter.field);}
 const active=q=>q.row>=0&&q.row<11&&q.column>=0&&q.column<9&&!(q.row===3&&q.column===3);
 const f=new F.ObstacleField2508(active);
 const left={...p(3,0),kind:'rayIdol',value:2,direction:'right'},right={...p(4,8),kind:'rayIdol',value:2,direction:'left'};
 f.reset([left,right]);compare(f);
 ok(f.idolCrossing(p(1,1),p(5,1)));eq(f.idolCrossing(p(0,3),p(3,3)),undefined);eq(f.idolCrossing(p(0,5),p(3,5)),undefined);
 f.apply({id:'one',type:'bonus',cells:[left],origin:left,confirmedSpecial:true});compare(f);
 f.apply({id:'two',type:'bonus',cells:[left],origin:left,confirmedSpecial:true});compare(f);eq(f.idolCrossing(p(1,1),p(3,1)),undefined);
 f.reset([]);compare(f);eq(f.idolSlots.length,0);
 // A non-idol field must not enumerate entries for a falling bonus.
 f.reset(pos.slice(0,35).filter(active).map(q=>({...q,kind:'crate',value:3})));
 let visits=0;const values=f.entries.values.bind(f.entries);f.entries.values=function*(){for(const o of values()){visits++;yield o;}};
 for(let i=0;i<1000;i++)eq(f.idolCrossing(p(0,2),p(8,2)),undefined);
 eq(visits,0,'no full field scan during bonus falls without an idol');
 return {idolBoards,visits};
}
function hazards(){
 const field=new F.ObstacleField2508(q=>q.row>=0&&q.row<11&&q.column>=0&&q.column<9);
 const trap=p(1,1),frost=p(4,3),frozen=p(4,4);
 field.reset([{...trap,kind:'magicTrap',value:1},{...frost,kind:'frostTotem',value:2,direction:'right',phase:'warning'},...pos.filter(q=>q.row===0).map(q=>({...q,kind:'crate',value:3}))]);
 let fullSnapshots=0,created=0,destroyed=0,synced=[];
 const original=field.snapshot.bind(field);field.snapshot=()=>{fullSnapshots++;return original();};
 const sync=extract('ui/ObstaclePreviewLayer2509.ts','ObstaclePreviewLayer2509','syncHazards',{v2GuardianTexture:n=>n,v2HazardTexture:n=>n,v2Texture:n=>n});
 const held=new Set([key(trap),key(frozen)]);
 const host={hasHazards:true,hazardDesired:new Set(),hazardArt:new Map(),heldCells:new Map(),adapter:{field},bonusAt:q=>held.has(key(q)),hazardMarker(){created++;return {destroy(){destroyed++;}};},syncPiece:q=>synced.push(key(q))};
 sync.call(host,true);eq([...host.heldCells.keys()],[key(trap)]);const markerIds=[...host.hazardArt.keys()];ok(markerIds.length>=2);
 const count=created;synced=[];for(let i=0;i<240;i++)sync.call(host,false);eq(created,count);eq(destroyed,0);eq(synced,[]);eq(fullSnapshots,0,'no snapshot copies in recurring marker refresh');
 field.advanceHazards(q=>held.has(key(q)));fullSnapshots=0;sync.call(host,true);ok(host.heldCells.has(key(frozen)));ok(host.hazardArt.has(key(frozen)+':frozen'));ok(!host.hazardArt.has(key(frost)+':frostTotem-warning'));ok(synced.includes(key(frozen)));
 held.delete(key(trap));sync.call(host,true);ok(!host.heldCells.has(key(trap)));ok(synced.includes(key(trap)));ok(!host.hazardArt.has(key(trap)+':captured'));eq(fullSnapshots,0);
 return {refreshes:240,fullSnapshots};
}
function crystals(){
 let paints=0,scales=0,draws=0;
 const fit=(g,span)=>{scales++;g.span=span;};
 const tick=extract('ui/CrystalGrowthArt.ts','CrystalGrowthVisual','tick',{fit,crystalTint:{aqua:0x49baff}});
 const impact=extract('ui/CrystalGrowthArt.ts','CrystalGrowthVisual','impact',{textures:[0,1,2,3,4]});
 function make(stage){const g={growth:new CrystalGrowth(stage),gem:{texture:stage+1},tile:50,color:'aqua',settledPaint:false,pulse:{clear(){paints++;return this;},circle(){draws++;return this;},stroke(){return this;}}};g.tick=tick;return g;}
 const views=Array.from({length:24},()=>make(0));for(const v of views)v.tick(0,false);
 const initial={paints,scales};for(let frame=0;frame<600;frame++)for(const v of views)v.tick(1000/60,true);
 eq(paints,initial.paints);eq(scales,initial.scales);eq(draws,0);
 const v=views[0],ref=new CrystalGrowth(0);impact.call(v,1,true);ref.impact(1,true);
 for(let i=0;i<24;i++){v.tick(16,true);ref.tick(16);eq(v.gem.span,50*ref.span);eq(v.growth.active,ref.active);}
 ok(draws>0);ok(!v.growth.active);const settled=paints;v.tick(16,true);eq(paints,settled);
 impact.call(v,2,false);ref.impact(2,false);eq(v.gem.span,50*ref.span);eq(v.gem.texture,3);ok(v.settledPaint);
 impact.call(v,3,true);v.tick(16,true);ok(v.growth.active);v.tick(16,false);ok(!v.growth.active);eq(v.gem.span,50*0.88);const stopped=paints;v.tick(16,false);eq(paints,stopped);
 return {idleFrames:600,crystals:24,avoidedClears:600*24};
}
const legacyData=legacy(),fieldData=field(),hazardData=hazards(),crystalData=crystals();
console.log('Gameplay Performance 1.0 PASS: '+checks+' checks; '+JSON.stringify({legacyData,fieldData,hazardData,crystalData})+' (deterministic operation counts, not device FPS).');

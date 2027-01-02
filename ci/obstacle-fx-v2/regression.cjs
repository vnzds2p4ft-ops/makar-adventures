const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const vm = require('node:vm');
const src=fs.readFileSync('src/ui/ObstacleFxV2.ts','utf8');
class Graphics {
 constructor(){this.position={set:(x,y)=>{this.x=x;this.y=y;}};this.destroyed=false;}
 clear(){return this;} moveTo(){return this;} lineTo(){return this;} stroke(){return this;} ellipse(){return this;} circle(){return this;} fill(){return this;} poly(){return this;}
 removeFromParent(){this.parent?.removeChild(this);} destroy(){this.removeFromParent();this.destroyed=true;}
}
class Host{constructor(){this.children=[];} addChild(a){this.removeChild(a);this.children.push(a);a.parent=this;} removeChild(a){this.children=this.children.filter(x=>x!==a);a.parent=undefined;}}
const exportsObject={};
vm.runInNewContext(ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,{exports:exportsObject,require:()=>({Graphics})});
const {obstacleMaterials,obstacleFxPlan,obstacleFxPose,confirmedObstacleFx,ObstacleMaterialFx,obstacleFxLimits}=exportsObject;
const campaign=fs.readFileSync('src/match3/Campaign.ts','utf8'),field=fs.readFileSync('src/match3/ObstacleField2508.ts','utf8');
const kinds=[...campaign.match(/legacyObstacleKinds\s*=\s*\[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g),'phoenixEater',...field.match(/type FieldObstacleKind\s*=([\s\S]*?);/)[1].matchAll(/'([^']+)'/g)].map(v=>typeof v==='string'?v:v[1]);
let cases=0;
for(const kind of new Set(kinds)){
 assert.ok(obstacleMaterials[kind],kind);
 const final=obstacleFxPlan(kind,true,false,true),partial=obstacleFxPlan(kind,false,false,true);
 assert.ok(final.duration>partial.duration&&final.count>partial.count&&final.strength>partial.strength,kind);
 assert.equal(obstacleFxPlan(kind,true,true,true).count,0);
 assert.equal(obstacleFxPlan(kind,true,false,false).count,0);
 for(let n=0;n<final.count;n++)for(let t of [0,.3,.7,1]){
  const p=obstacleFxPose(n,final.count,t,final.profile,{x:1,y:0},true);
  assert.ok(Math.hypot(p.x,p.y)+p.size*1.8<.9,kind+' readable local footprint');
 }
 cases++;
}
assert.equal(new Set(Object.values(obstacleMaterials)).size,10);
for(const action of ['damage','collect','reveal','refract']){assert.ok(confirmedObstacleFx({action,before:2,after:1}));assert.ok(!confirmedObstacleFx({action,before:2,after:2}));}
for(const action of ['reject','spread','move','turn','regenerate','charge','phase'])assert.ok(!confirmedObstacleFx({action,before:2,after:1}));
const host=new Host(),fx=new ObstacleMaterialFx(host);
assert.equal(fx.debris({x:0,y:0},'ice'),false);
fx.impact({x:0,y:0},40,'ice',false,false);assert.equal(fx.debris({x:0,y:0},'ice'),true);
fx.impact({x:0,y:0},40,'ice',true,false);assert.equal(host.children.length,1);
for(let i=1;i<100;i++){const p={x:i*40,y:0};fx.impact(p,40,'crate',true,false);fx.debris(p,'crate');}
assert.equal(host.children.length,obstacleFxLimits.active);
assert.ok(fx.active.filter(a=>a.detail).length<=obstacleFxLimits.detail);
for(let i=0;i<6;i++)fx.tick(50,false);assert.equal(host.children.length,0);
fx.impact({x:0,y:0},40,'honey',true,false);fx.tick(50,true);fx.tick(50,true);assert.equal(host.children.length,0);
fx.impact({x:0,y:0},40,'honey',true,false);fx.clear();assert.equal(host.children.length,0);assert.equal(fx.pool.length,0);
const base=fs.readFileSync('src/ui/ObstacleLayer.ts','utf8'),advanced=fs.readFileSync('src/ui/ObstaclePreviewLayer2509.ts','utf8');
assert.match(base,/for\s*\(const o of result\.damaged\)\s*\{[\s\S]*?materialFx\?\.impact/);
assert.match(advanced,/if\s*\(this\.materialFx && confirmedObstacleFx\(change\)\)/);
for(const token of ['this.iceFx.burst','this.harmonyFx.start','this.organicFx.start','this.shellHoneyFx.start'])assert.ok(base.includes(token),token);
for(const token of ['this.crateFx.burst','this.iceFx.burst','this.sandFx.hit','this.amphoraFx.hit','this.rewardFx.wave','elementalFragment(change.kind)'])assert.ok(advanced.includes(token),token);
console.log('Obstacle FX 2.0 regression passed: '+cases+' obstacle kinds, 10 materials, two hit stages, bounded local poses, 100-contact stress, reduced motion and reset.');

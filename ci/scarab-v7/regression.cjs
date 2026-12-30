const fs=require('node:fs'),assert=require('node:assert/strict'),Module=require('node:module');
try{
 const ts=require('typescript');
 require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
}catch(e){
 if(Number(process.versions.node.split('.')[0])<24)throw e;
 require.extensions['.ts']=(m,f)=>{
  const names=[];const js=Module.stripTypeScriptTypes(fs.readFileSync(f,'utf8'),{mode:'transform'}).replace(/import\s+(\{[^}]+\})\s+from\s+(['"][^'"]+['"]);/g,(_,keys,src)=>'const '+keys+'=require('+src+');').replace(/export\s+((?:async\s+)?function|const)\s+(\w+)/g,(_,kind,name)=>(names.push(name),kind+' '+name));
  m._compile(js+'\nmodule.exports={'+names.join(',')+'};',f);
 };
}
const point=()=>({x:0,y:0,set(x,y=x){this.x=x;this.y=y}});
class Container{constructor(){this.position=point();this.children=[];this.alpha=1}addChild(...x){for(const c of x){this.children.push(c);c.parent=this}}destroy(o){this.destroyed=true;if(o?.children)for(const c of [...this.children])c.destroy(o);if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this);}}
class Sprite extends Container{constructor(t){super();this.texture=t;this.anchor=point()}static from(t){return new Sprite(t)}}
const requests=[],cache=new Map();
class Texture{constructor(x){Object.assign(this,x)}static from(k){return cache.get(k)??{source:k}}}
class Rectangle{constructor(x,y,width,height){Object.assign(this,{x,y,width,height})}}
const original=Module._load;
Module._load=function(r,m,i){if(r==='pixi.js')return {Container,Sprite,Texture,Rectangle,Assets:{load:async a=>{requests.push(a);cache.set(a.alias,{source:{width:1776,height:1276}})},unload:async a=>cache.delete(a)}};if(r==='./BonusArt214')return {approvedBonusAlias:n=>n};return original.call(this,r,m,i)};
global.document={baseURI:'https://fixture.invalid/'};
const A=require('../src/ui/ScarabV7Art.ts'),M=require('../src/ui/ScarabV7Motion.ts'),F=require('../src/ui/ScarabV7Flight.ts');
(async()=>{
 let fallback=0;
 await Promise.all([A.loadPreferredScarabV7(async()=>fallback++),A.loadPreferredScarabV7(async()=>fallback++)]);
 assert.equal(requests.length,2);assert.equal(fallback,0);
 for(const name of ['special-snitch-green','special-snitch-gold']){const frames=A.getScarabV7(name);assert.equal(frames.length,125);assert.equal(frames[124].frame.x,594);assert.equal(frames[124].frame.y,1162);assert.equal(frames[124].frame.width,144);assert.equal(frames[124].frame.height,112);}
 let routes=0;
 for(const nr of [3,5,9,11])for(const nc of [3,5,7]){
  let cells=[];for(let y=0;y<nr;y++)for(let x=0;x<nc;x++)cells.push({x:(x+.5-nc/2)*50,y:(y+.5-nr/2)*50});
  for(const from of cells)for(const to of cells){
   const flight=M.createScarabFlight(from,to,50,-nr*25+21,nr*25-21,-nc*25+21,nc*25-21,(routes%2)?1:-1);let last=-1,prev;
   for(let i=0;i<=Math.ceil(flight.contactTime*120);i++){const p=flight.sample(i/120);assert.ok(Number.isFinite(p.x+p.y+p.heading)&&p.index>=0&&p.index<=124&&p.progress>=last-1e-9);assert.ok(p.x>=-nc*25+21-1e-8&&p.x<=nc*25-21+1e-8&&p.y>=-nr*25+21-1e-8&&p.y<=nr*25-21+1e-8);if(prev){assert.ok(Math.abs(p.heading-prev.heading)<.5);assert.ok(Math.hypot(p.x-prev.x,p.y-prev.y)<50);}last=p.progress;prev=p}
   const end=flight.sample(flight.contactTime);assert.deepEqual([end.x,end.y,end.contact],[to.x,to.y,true]);routes++;
  }
 }
 // Search before aim is independent of the host target; same fixed right then left glance.
 const a={x:0,y:0},p=M.createScarabFlight(a,{x:90,y:-100},50,-220,220,-160,160),q=M.createScarabFlight(a,{x:-110,y:100},50,-220,220,-160,160);
 assert.ok(p.sample(M.DEPLOY).scale>1.7&&p.sample(M.DEPLOY).y<-50);
 assert.ok(p.sample(M.LOOK_RIGHT).x>40&&p.sample(M.LOOK_LEFT).x<-40);
 assert.ok(p.sample(M.ATTACK_AT).y<p.sample(M.LOOK_LEFT).y);
 for(let i=0;i<=94;i++){let x=p.sample(i/60),y=q.sample(i/60);assert.equal(x.x,y.x);assert.equal(x.y,y.y);assert.equal(x.heading,y.heading);assert.equal(x.index,y.index);assert.equal(x.progress,0)}
 assert.ok(p.sample(p.contactTime-.05).progress>.6);
 assert.ok(p.contactTime-M.ATTACK_AT<=.5+1e-9);
 const parent=new Container();let age=0,land=0,launch=0,stopped=false;
 const host={parent,tile:50,width:350,height:450,start:{x:-50,y:0},target:{x:100,y:-150},name:'special-snitch-green',carry:'special-blast',extra:0,reduced:false,active:()=>!stopped,wait:async()=>{age+=16;return !stopped},delta:()=>16,launch:()=>launch++,land:()=>land++};
 assert.equal(await F.playScarabV7(host),true);assert.equal(land,1);assert.equal(launch,1);assert.equal(parent.children.length,0);assert.ok(age>=2000&&age<2300);
 age=0;land=0;host.wait=async()=>{age+=16;return age<128};assert.equal(await F.playScarabV7(host),false);assert.equal(land,0);assert.equal(parent.children.length,0);
 host.wait=async()=>true;host.reduced=true;assert.equal(await F.playScarabV7(host),true);assert.equal(land,1);
 const board=fs.readFileSync('src/match3/Match3Board.ts','utf8');assert.ok(board.indexOf('return playScarabV7({')<board.indexOf('return playPhoenixB185({'));
 console.log('[Scarab V12] '+routes+' exact contacts, 2 atlases, 125 actual 3D orbit frames with camera approach and field search, cargo, cancellation/reduced motion passed.');
})().catch(e=>{console.error(e);process.exitCode=1});


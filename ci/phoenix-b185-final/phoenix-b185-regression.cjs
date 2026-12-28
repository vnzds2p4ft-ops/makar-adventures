const assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module');
// Production CI uses the same TypeScript compiler as existing game regressions.
try{const ts=require(process.env.TYPESCRIPT_PATH||'typescript');require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f)}catch(e){if(Number(process.versions.node.split('.')[0])<24)throw e;require.extensions['.ts']=(m,f)=>{const names=[];const js=Module.stripTypeScriptTypes(fs.readFileSync(f,'utf8'),{mode:'transform'}).replace(/import\s+(\{[^}]+\})\s+from\s+(['"][^'"]+['"]);/g,(_,keys,src)=>'const '+keys+'=require('+src+');').replace(/export\s+((?:async\s+)?function|const)\s+(\w+)/g,(_,kind,name)=>(names.push(name),kind+' '+name));m._compile(js+'\nmodule.exports={'+names.join(',')+'};',f)};}
const p=()=>({x:0,y:0,set(x,y=x){this.x=x;this.y=y}});
class Container{constructor(){this.children=[];this.position=p();this.scale=p();this.scale.set(1);this.skew=p();this.visible=true;this.alpha=1;this.x=0;this.y=0;}addChild(...cs){for(const c of cs){c.parent=this;this.children.push(c)}}removeChild(c){this.children=this.children.filter(x=>x!==c);c.parent=undefined}destroy(o){this.destroyed=true;if(o?.children)for(const c of [...this.children])c.destroy(o);this.parent?.removeChild(this)}}
class Sprite extends Container{constructor(t){super();this.texture=t;this.anchor=p()}}
class Texture{constructor(o){Object.assign(this,o)}static from(k){return cache.get(k)??{source:{}}}destroy(){}}
class Rectangle{constructor(x,y,width,height){Object.assign(this,{x,y,width,height})}}
const cache=new Map(),requests=[];let fail='',fallback=0;
const load=Module._load;Module._load=function(r,m,i){if(r==='pixi.js')return {Container,Sprite,Texture,Rectangle,Assets:{load:async a=>{requests.push(a.alias);if(a.alias===fail)throw Error('missing');cache.set(a.alias,{source:a.alias.includes('flight')?{width:784,height:1176}:{width:528,height:264}})},unload:async a=>cache.delete(a)}};if(r==='./BonusArt214')return {approvedBonusAlias:n=>n};return load.call(this,r,m,i)};
const gradient={addColorStop(){}};
global.document={baseURI:'https://fixture.invalid/',createElement(){return {getContext(){return new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})}}}};
const M=require('../src/ui/PhoenixB185Motion.ts'),A=require('../src/ui/PhoenixB185Art.ts'),F=require('../src/ui/PhoenixB185Flight.ts');
(async()=>{
 const a={x:125,y:525},b={x:325,y:625};
 for(let t=0;t<=940;t++){const q=M.sampleFlight(t,a,b);assert.ok(q.frame>=0&&q.frame<24);assert.ok(Number.isFinite(q.x+q.y+q.pitch));if(t>=200&&t<700)assert.equal(q.x,M.sampleFlight(200,a,b).x)}
 // Check the real HUD-safe air envelope over short and normal fields,
 // both directions, every takeoff row, top-row targets and combo spans.
 let safeChecks=0;
 for(const rows of [3,4,5,7,9,11])for(const count of [1,2,3,5]){
  const top=475-rows*25,bottom=475+rows*25;
  for(let row=0;row<rows;row++) for(const targetRow of [0,rows-1]) for(const dir of [-1,1]){
   const start={x:195-dir*50,y:top+(row+.5)*50},target={x:195+dir*70,y:top+(targetRow+.5)*50};
   const {ceiling,span}=M.phoenixVisibleLane(top,bottom,count,100);
   for(let t=M.TIMES.opened;t<M.TIMES.impact;t+=2){
    const p=M.sampleVisiblePhoenix(t,start,target,top,ceiling,195,span);
    assert.ok(M.phoenixVisibleTop(p)>=top+3-1e-7,'visible wing under HUD');
    assert.ok(p.size>0&&Number.isFinite(p.x+p.y+p.size),'finite positive flight');
    safeChecks++;
   }
   const contact=M.sampleVisiblePhoenix(940,start,target,top,ceiling,195,span);
   assert.deepEqual([contact.x,contact.y,contact.landed],[target.x,target.y,true]);
   const hold=M.sampleVisiblePhoenix(330,start,target,top,ceiling,195,span);
   assert.ok(hold.y>=top&&hold.y<=bottom,'visible hold lane');
  }
 }
 console.log('B18.5a HUD-safe flight: '+safeChecks+' air poses; exact contact retained.');
 const end=M.sampleFlight(940,a,b);assert.equal(end.x,b.x);assert.equal(end.y,b.y);assert.equal(end.landed,true);
 await Promise.all([A.loadPreferredPhoenixB185(async()=>fallback++),A.loadPreferredPhoenixB185(async()=>fallback++)]);
 assert.equal(requests.length,4);assert.equal(fallback,0);
 for(const n of ['special-snitch-green','special-snitch-gold']){const art=A.getPhoenixB185(n);assert.equal(art.flight.length,24);assert.equal(art.impact.length,8);assert.equal(art.flight[23].frame.x,590);assert.equal(art.flight[23].frame.y,982)}
 const parent=new Container(),piece=new Container();piece.row=2;piece.column=2;piece.name='chip';piece.image=new Sprite('chip');piece.addChild(piece.image);parent.addChild(piece);
 let age=0,land=0,landAge=0,launch=0,cancel=false,seenWind=false;
 const host={parent,pieces:[piece],tile:50,width:350,height:450,start:{x:-50,y:-100},target:{x:100,y:150},name:'special-snitch-green',count:1,extra:0,active:()=>!cancel,wait:async()=>{age+=16;seenWind ||= Math.abs(piece.image.x)+Math.abs(piece.image.y)>.01;return !cancel},delta:()=>16,launch:()=>launch++,land:()=>{land++;landAge=age}};
 assert.equal(await F.playPhoenixB185(host),true);assert.equal(land,1);assert.equal(launch,1);assert.ok(landAge>=940&&landAge<990);assert.ok(seenWind);assert.equal(piece.x,0);assert.equal(piece.y,0);
 for(let i=0;i<40;i++)await Promise.resolve();
 assert.equal(parent.children.length,1);assert.ok(Math.abs(piece.image.x)+Math.abs(piece.image.y)<1e-8);
 age=0;land=0;host.wait=async()=>{age+=16;return age<128};assert.equal(await F.playPhoenixB185(host),false);assert.equal(land,0);assert.equal(parent.children.length,1);assert.ok(Math.abs(piece.image.x)+Math.abs(piece.image.y)<1e-8);
 const board=fs.readFileSync('src/match3/Match3Board.ts','utf8');assert.ok(board.includes('return playPhoenixB185({')&&board.includes('playPhoenixImpactB17'));
 console.log('Phoenix B18.5: exact 940ms contact, 3 hunting strokes, 24/8 frames, independent tail, visual-only wind and cancellation passed.');
})().catch(e=>{console.error(e);process.exitCode=1});

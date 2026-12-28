const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const ts=require(path.resolve('node_modules/typescript'));
const source=fs.readFileSync('src/ui/HomeLifeMotion.ts','utf8');
const home=fs.readFileSync('src/ui/AdventureCraftedHome.ts','utf8');
const runtime=fs.readFileSync('public/adventure-crafted/home-v3/runtime.mjs','utf8');
let made=0,freed=0,uploads=0,liveSprites=0,canvasBytes=0;
class Container{
 constructor(){this.children=[];this.visible=true;}
 addChild(c){return this.addChildAt(c,this.children.length);}
 addChildAt(c,i){this.children.splice(i,0,c);c.parent=this;return c;}
 getChildIndex(c){return this.children.indexOf(c);}
 destroy(options){if(options?.children)for(const c of [...this.children])c.destroy();if(this.parent){const n=this.parent.children.indexOf(this);if(n>=0)this.parent.children.splice(n,1);this.parent=undefined;}}
}
class Sprite extends Container{
 constructor(texture){super();this.texture=texture;this.anchor={set(){}};this.position={set:(x,y)=>{this.x=x;this.y=y;}};liveSprites++;}
 destroy(){super.destroy();liveSprites--;}
}
class Texture{
 static from(c){made++;canvasBytes+=c.width*c.height*4;return new Texture();}
 destroy(){freed++;}
 source={update(){uploads++;}};
}
const document={createElement(){return {getContext(){return {createRadialGradient(){return {addColorStop(){}};},fillRect(){},save(){},restore(){},translate(){},scale(){}};}};}};
const result=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,strict:true},reportDiagnostics:true});
assert.equal(result.diagnostics.length,0);
const mod={exports:{}};
vm.runInNewContext(result.outputText,{module:mod,exports:mod.exports,require:id=>{assert.equal(id,'pixi.js');return {Container,Sprite,Texture};},document,Math,Map,Number,Error});
const {homeLifeTracks,sampleHomeLife,HomeLifeMotion,HOME_LIFE_LIMIT}=mod.exports;
const spec=world=>({world,viewport:[390,844],landscape:[0,0,390,844],play:[150,640,90,100],event:[320,600,7]});
const worlds=['atlantis','jungle','safari','dinosaurs','egypt','ice'];
let checks=0;
for(const world of worlds){
 const tracks=homeLifeTracks(spec(world));
 assert.ok(tracks.length>=2&&tracks.length<=HOME_LIFE_LIMIT,world);
 for(const t of tracks){
  const out={x:0,y:0,alpha:0};let prev=-Infinity;
  for(let k=0;k<=200;k++){
   sampleHomeLife(t,(k/200-t.phase)*t.period,out);
   assert.ok(Number.isFinite(out.x)&&Number.isFinite(out.y)&&out.alpha>=0&&out.alpha<=.6);
   assert.ok(out.x>=t.box[0]+t.w/2-1e-7&&out.x<=t.box[0]+t.box[2]-t.w/2+1e-7);
   assert.ok(out.y>=t.box[1]+t.h/2-1e-7&&out.y<=t.box[1]+t.box[3]-t.h/2+1e-7);
   if(k===0||k===200)assert.ok(out.alpha<1e-9,'invisible reset');
   if(k>0&&k<200&&(t.kind==='waterfall'||t.kind==='snow')){assert.ok(out.y>=prev-1e-7,'gravity, no upward rewind');prev=out.y;}
   checks++;
  }
 }
}
assert.equal(homeLifeTracks({...spec('atlantis'),viewport:[800,700]}).length,0);
assert.equal(homeLifeTracks(spec('other')).length,0);
const host=new Container(),base=new Sprite(),hit=new Container();host.addChild(base);host.addChild(hit);
const motion=new HomeLifeMotion(host,base);
const root=host.children[1];assert.equal(host.children[2],hit);assert.equal(root.eventMode,'none');assert.equal(root.interactiveChildren,false);
motion.update(0,spec('atlantis'),false,true);assert.equal(made,0);assert.equal(root.visible,false);
const at=spec('atlantis');motion.update(1,at,true,false);
assert.equal(root.visible,true);assert.ok(root.children.length<=HOME_LIFE_LIMIT+2);
assert.equal(root.children.at(-1).visible,false);
const initMade=made,initLive=liveSprites;
for(let i=0;i<3600;i++)motion.update(i*45,at,true,i%2===0);
assert.equal(made,initMade,'no new textures during playback');assert.equal(liveSprites,initLive,'no sprite allocations during playback');assert.equal(uploads,0,'no per-frame uploads');
motion.update(100,at,true,true);assert.equal(root.children.at(-1).visible,true);
motion.update(100,at,true,false);assert.equal(root.children.at(-1).visible,false);
motion.update(100,undefined,true,true);assert.equal(root.visible,false);
motion.update(100,at,true,true);motion.hide();assert.equal(root.visible,false);
for(const world of worlds)motion.update(200,spec(world),true,true);
assert.ok(canvasBytes<=36*1024,'small shared accents');assert.ok(made<=6);
motion.update(300,{...at,play:[10,20,100,100],event:[9,8,4]},true,true);
assert.equal(root.children[0].eventMode,'none');
const play=root.children.find(s=>s.rotation===.34),event=root.children.find(s=>s.x===9&&s.y===8);
assert.equal(play.x,50);assert.equal(play.y,47);assert.ok(event);
motion.destroy();motion.destroy();assert.equal(freed,made);assert.deepEqual(host.children,[base,hit]);assert.equal(liveSprites,1);
for(const needle of ['this.updateHomeLife(now, active)','this.reduceHomeLife?.matches','this.homeLife?.destroy()','this.latest?.eventRewardReady === true','!this.puzzleFlight.active && !this.rewardFlight.active'])assert.ok(home.includes(needle),needle);
for(const needle of ['homeLifeSpec(){','lifeSpecLayout!==l','view!==\'puzzle\'','x+w*.885,y+h*.205,Math.min(w,h)*.087'])assert.ok(runtime.includes(needle),needle);
console.log('[Home Life 1.0] '+worlds.length+' worlds, '+checks+' sampled poses; 3600 updates; '+made+' textures / '+canvasBytes+' raw bytes; no recurring allocation/upload; visibility and cleanup OK');

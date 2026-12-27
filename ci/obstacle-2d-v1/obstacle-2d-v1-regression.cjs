const assert=require('node:assert/strict'), fs=require('node:fs'), crypto=require('node:crypto'), Module=require('node:module');
const ts=require(process.env.TYPESCRIPT_PATH||'typescript');
const path='public/adventure-crafted/obstacle-2d-v1/';
const manifest=JSON.parse(fs.readFileSync(path+'manifest.json'));
assert.equal(manifest.version,'MAKAR-OBSTACLE-2D-1');assert.equal(manifest.frames,30);assert.equal(manifest.frameSize,160);
let frames=0,bytes=0,decoded=0;
for(const [name,m] of Object.entries(manifest.assets)){
    const b=fs.readFileSync(path+name);
    assert.equal(crypto.createHash('sha256').update(b).digest('hex'),m.sha256);
    assert.equal(b.length,m.bytes);assert.equal(b.subarray(12,16).toString(),'VP8L');
    const bits=b.readUInt32LE(21);
    assert.equal((bits&0x3fff)+1,m.width);assert.equal(((bits>>>14)&0x3fff)+1,m.height);assert.ok(bits>>>28&1);
    assert.equal(m.layout.length,30);
    for(const [x,y,w,h,ox,oy] of m.layout){assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=m.width&&y+h<=m.height);assert.ok(ox>=0&&oy>=0&&ox+w<=160&&oy+h<=160);frames++;}
    bytes+=b.length;decoded+=m.width*m.height*4;
    if(process.argv.includes('--dist'))assert.ok(fs.readFileSync('dist/adventure-crafted/obstacle-2d-v1/'+name).equals(b));
}
assert.equal(frames,360);assert.equal(bytes,manifest.downloadBytes);assert.equal(decoded,manifest.decodedBytes);
assert.ok(bytes<8_000_000&&decoded<35_000_000);
if(process.argv.includes('--dist'))assert.ok(fs.readFileSync('dist/adventure-crafted/obstacle-2d-v1/manifest.json').equals(fs.readFileSync(path+'manifest.json')));
Module._extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
class Container{constructor(){this.children=[];this.alpha=1;this.destroyed=false;this.position={set(){}};this.scale={set(){}};}addChild(s){this.children.push(s);s.parent=this;}destroy(){assert.ok(!this.destroyed);this.destroyed=true;if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);}}
class Sprite extends Container{constructor(texture){super();this.texture=texture;this.anchor={set(){}};}}
class Rectangle{constructor(x,y,width,height){Object.assign(this,{x,y,width,height});}}
class Texture{constructor(o){Object.assign(this,o,{width:o.orig.width,height:o.orig.height});}}
let requests=0,failStone=true;const prior=Module._load;
global.document={baseURI:'https://test.invalid/'};
Module._load=function(id,...r){if(id==='pixi.js')return {Container,Sprite,Rectangle,Texture,Assets:{async load({alias}){requests++;if(failStone&&alias.includes('stone'))throw Error('expected cosmetic test failure');const [width,height]=alias.split('-').at(-1).split('x').map(Number);return{width,height,source:{alias}};}}};return prior.call(this,id,...r)};
const {loadObstacle2DArt,obstacle2DTexture,obstacle2DReady,obstacle2DPlacement,Obstacle2DPlayback,OBSTACLE_2D_LIMIT}=require('../src/ui/Obstacle2DProduction.ts');
(async()=>{
 await loadObstacle2DArt(['vine']);assert.equal(requests,0);
 await Promise.all([loadObstacle2DArt(['ice','iceV2']),loadObstacle2DArt(['ice'])]);assert.equal(requests,2);
 assert.equal(obstacle2DTexture('iceV2',2),obstacle2DTexture('ice',2));assert.ok(obstacle2DReady('ice',2,1));assert.equal(obstacle2DReady('ice',2,0),false);
 await loadObstacle2DArt(['crate','stone']);assert.equal(requests,6);assert.equal(obstacle2DTexture('stone',1),undefined);
 failStone=false;await loadObstacle2DArt(['stone']);assert.equal(requests,7);assert.ok(obstacle2DTexture('stone',1));
 await loadObstacle2DArt(['ice','crate','stone']);assert.equal(requests,7);
 await loadObstacle2DArt(['flower']);assert.equal(requests,10);assert.ok(obstacle2DTexture('flower',3));assert.equal(obstacle2DTexture('vegetation',3),undefined);
 await Promise.all([loadObstacle2DArt(['vegetation']),loadObstacle2DArt(['flower','vegetation'])]);assert.equal(requests,13);
 await loadObstacle2DArt(['ice','crate','stone','flower','vegetation']);assert.equal(requests,13);
 for(const [kind,key,target] of [['stone','stone-1.webp',.98],['ice','ice-2.webp',1],['crate','crate-3.webp',.98],['flower','flower-3.webp',.98],['vegetation','vegetation-3.webp',.98]]){
    const [, ,w,h,x,y]=manifest.assets[key].layout[0],fit=obstacle2DPlacement(kind,50);
    assert.ok(Math.abs(Math.max(w,h)*fit.scale-50*target)<1e-9);
    assert.ok(Math.abs(fit.anchorX*160-(x+w/2))<1e-9);
    assert.ok(Math.abs(fit.anchorY*160-(y+h/2))<1e-9);
 }
 assert.deepEqual(obstacle2DPlacement('ice',50),obstacle2DPlacement('iceV2',50));
 const host=new Container(),player=new Obstacle2DPlayback(host);
 const transitions=[['stone',1,0],['ice',2,1],['ice',1,0],['crate',3,2],['crate',2,1],['crate',1,0],['flower',3,2],['flower',2,1],['flower',1,0],['vegetation',3,2],['vegetation',2,1],['vegetation',1,0]];
 for(const [kind,hp,after] of transitions){
  const next=after?new Container():undefined;assert.ok(player.start('p',kind,hp,after,12,13,50,next));
  const sprite=host.children[0],first=sprite.texture;assert.equal(first,obstacle2DTexture(kind,hp));if(next)assert.equal(next.alpha,0);
  player.tick(40);assert.notEqual(sprite.texture,first);
  for(let i=0;i<10;i++)player.tick(50);assert.equal(host.children.length,0);assert.equal(player.activeCount,0);if(next)assert.equal(next.alpha,1);
 }
 let present=true;const next=new Container();
 assert.ok(player.start('p','ice',2,1,0,0,50,next,()=>present));present=false;player.tick(10);assert.equal(next.alpha,1);assert.equal(player.activeCount,0);
 const incoming=new Container();assert.ok(player.start('p','crate',3,2,0,0,50,incoming));
 const old=host.children[0];assert.ok(player.start('p','crate',2,1,0,0,50,new Container()));assert.equal(old.destroyed,true);assert.equal(incoming.alpha,1);
 player.clear();for(let i=0;i<50;i++)player.start(String(i),'stone',1,0,0,0,50);assert.equal(player.activeCount,OBSTACLE_2D_LIMIT);
 for(let i=0;i<10;i++)player.tick(50);assert.equal(host.children.length,0);player.clear();player.clear();
 assert.equal(player.start('bad','stone',2,1,0,0,50),false);assert.equal(requests,13,'hits never load textures');
 console.log('Obstacle 2D: 360 verified atlas frames, twelve timed transitions, deduplicated preload, fallback, bounded cleanup and carrier guard.');
})().catch(e=>{console.error(e);process.exitCode=1});

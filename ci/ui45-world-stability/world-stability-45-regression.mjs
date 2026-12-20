import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {geometry} from '../public/atlantis-j-review/atlantis-home.mjs';
import {home43Layout} from '../public/atlantis-j-review/home-43-layout.mjs';
import {jigsawPath45,jigsawEdge45,jigsawBounds45,worldPictureBox45} from '../public/atlantis-j-review/world-jigsaw-45.mjs';
const read=p=>fs.readFileSync(p,'utf8'),compact=p=>read(p).replace(/\s+/g,'').replace(/"/g,"'");
const rounded=n=>Math.round(n*1e7)/1e7;
for(const seed of [2,3]){
 const box=[10,20,600,800],paths=[];
 for(let id=0;id<30;id++){
  const points=[];const add=type=>(...p)=>points.push([type,...p.map(rounded)]);
  assert.ok(jigsawPath45({moveTo:add('M'),lineTo:add('L'),bezierCurveTo:add('C'),closePath:add('Z')},id,box,seed));paths.push(points);
  const [x,y,w,h]=jigsawBounds45(id,box);assert.ok(x>=10&&y>=20&&x+w<=610.00001&&y+h<=820.00001);
  for(const cmd of points)for(let n=1;n<cmd.length;n+=2)assert.ok(cmd[n]>=x-.001&&cmd[n]<=x+w+.001&&cmd[n+1]>=y-.001&&cmd[n+1]<=y+h+.001);
 }
 assert.equal(paths.length,30);
 // Identical seam when followed in reverse by the adjacent cell.
 const a=jigsawEdge45(20,50,120,50,1,80),b=jigsawEdge45(120,50,20,50,-1,80);
 for(let i=1;i<=4;i++){const f=a[i].slice(1).map(rounded),r=b[5-i].slice(1).map(rounded);assert.deepEqual(f.slice(0,4),[...r.slice(2,4),...r.slice(0,2)]);}
}
for(const [w,h,t,b] of [[320,568,20,0],[375,667,20,0],[390,844,47,34],[430,932,59,34],[393,852,59,34],[390,700,47,34]]){
 const g=geometry(w,h,{top:t,bottom:b}),lay=home43Layout(g),[x,y,pw,ph]=worldPictureBox45(lay,720,960);
 assert.ok(x>=0&&x+pw<=709&&y>=lay.progressY+63.99&&y+ph<=lay.panelTop-7.99);
 assert.ok(Math.abs(pw/ph-.75)<1e-8&&pw>0&&ph>0);
}
const home=compact('src/screens/HomeScreen.ts');assert.ok(home.includes('openStandaloneMap()'));assert.ok(!home.includes("document.createElement('iframe')"));assert.ok(home.includes("window.location.assign(newURL('campaign.html',document.baseURI).href)"));assert.ok(home.includes("this.background.visible=!live"));
assert.match(compact('src/main.ts'),/if\(appleTouch\|\|warmedGame/);assert.match(compact('src/ui/AtlantisLiveHome.ts'),/worldRegions:next.worldRegions.filter/);
assert.ok(compact('src/ui/PuzzleRevealTicket.ts').includes('level<=90'));
assert.ok(read('public/shared-dock.js').includes('?from=map'));
// Exercise the real method body with a navigation double: no iframe, no
// duplicate navigation, and a restored Home when Safari returns via BFCache.
const require=createRequire(import.meta.url),ts=require(process.env.TYPESCRIPT_PATH||'typescript');
const source=ts.createSourceFile('HomeScreen.ts',read('src/screens/HomeScreen.ts'),ts.ScriptTarget.Latest,true);
const cls=source.statements.find(n=>ts.isClassDeclaration(n)&&n.name?.text==='HomeScreen');
const method=cls.members.find(n=>ts.isMethodDeclaration(n)&&n.name.getText(source)==='openStandaloneMap');
const invoke=new Function('window','document',method.body.getText(source).slice(1,-1));
let urls=[],restore,selected=-1,synced=0;
const win={location:{assign:u=>urls.push(u)},addEventListener:(name,fn)=>{assert.equal(name,'pageshow');restore=fn;},removeEventListener:()=>{}};
const view={mapLeaving:false,interactiveChildren:true,sharedDock:()=>({setActive:i=>{selected=i;}}),syncSharedDock:()=>{synced++;}};
invoke.call(view,win,{baseURI:'https://test.local/'});invoke.call(view,win,{baseURI:'https://test.local/'});
assert.deepEqual(urls,['https://test.local/campaign.html']);assert.equal(selected,0);assert.equal(view.interactiveChildren,false);restore();assert.equal(view.mapLeaving,false);assert.equal(view.interactiveChildren,true);assert.equal(synced,1);

const {createAtlantisHome}=await import('../public/atlantis-j-review/atlantis-home.mjs');
const noop=()=>{},loaded=[],draws=[];
function canvas(){
 const c={width:709,height:1536,style:{}};
 const gradient={addColorStop:noop};
 const ctx=new Proxy({canvas:c,measureText:s=>({width:String(s).length*15}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createLinearGradient:()=>gradient,drawImage:(im,...a)=>{assert.ok(im&&a.every(Number.isFinite));draws.push(im.url||'canvas');}}, {get:(o,k)=>k in o?o[k]:noop});
 c.getContext=()=>ctx;return c;
}
globalThis.document={createElement:canvas,fonts:{add:noop,ready:Promise.resolve()}};globalThis.FontFace=class{status='loaded';load(){return Promise.resolve(this);}};globalThis.Image=class{width=720;height=960;set src(s){this.url=String(s);loaded.push(this.url);queueMicrotask(()=>this.onload());}};
for(const chapter of [1,2]){
 loaded.length=draws.length=0;
 const art=chapter===1?'jungle.png':'safari.png';
 const view=await createAtlantisHome({canvas:canvas(),fontUrl:'fake',externalDock:true,worldChapter:chapter,worldArtUrl:'https://test.local/'+art});
 view.resize(390,844,{top:47,bottom:34},3);assert.equal(view.hitBoxes().length,11);
 for(const n of [0,1,12,29,30])view.setState({level:chapter*30+n+1,progress:n,worldRegions:Array.from({length:n},(_,i)=>i)});
 assert.ok(loaded.some(v=>v.includes(art)));assert.ok(loaded.some(v=>v.includes(chapter===1?'jungle.webp':'safari-bg.png')));
 assert.ok(!loaded.some(v=>v.includes('puzzle')||v.includes('hero-43')||v.includes('scene-43')),'no Atlantis heavy scene/masks');
 assert.ok(view.capturePuzzlePiece(0)?.width>0);assert.ok(view.capturePuzzlePiece(29)?.height>0);assert.equal(view.capturePuzzlePiece(30),null);view.destroy();
}
console.log('World Stability 4.5: direct lightweight map, no iOS prewarm, 30 aligned jigsaw cells, both native landscapes, six viewport sizes and 11 live hit areas.');

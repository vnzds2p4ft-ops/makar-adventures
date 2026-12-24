import assert from 'node:assert/strict';
import fs from 'node:fs';
import {resolveAtlantisViewport} from '../src/utils/AtlantisViewport.mjs';
import {layout,WORLDS,TABS,worldFile,toggleParts,DOCK_BAR_RATIO,DOCK_LENS_RATIO,DOCK_STOPS,SWITCH_OPACITY} from '../public/adventure-crafted/home-v3/layout.mjs';
import {AVATARS,BANNERS,cleanAppearance,readAppearance,PROFILE_KEY} from '../public/adventure-crafted/home-v3/appearance.mjs';
import {createHomeSandLayer} from '../public/adventure-crafted/home-v3/runtime.mjs';
import {prepareAdventureCraftedScene,scenePuzzleGeometry} from '../public/adventure-crafted/scene/scene.mjs';
// Compare the new independent texture against the former AC.03.2 texture
// on a deterministic mock canvas; no additional native graphics dependency.
function sandFixture(w,h){
 const pixels=new Uint8ClampedArray(w*h*4);
 for(let i=0;i<pixels.length;i+=4){pixels[i]=65;pixels[i+1]=147;pixels[i+2]=224;pixels[i+3]=255;}
 const image={data:pixels};const c={drawImage(){},getImageData(){return image;},putImageData(next){assert.equal(next,image)}};
 return {width:w,height:h,getContext(){return c;},pixels};
}
const oldSand=prepareAdventureCraftedScene({world:'safari',images:{landscape:{}}},sandFixture);
for(const chapter of [1,3,6]){
 const [,,w,h]=scenePuzzleGeometry(chapter).box,restored=createHomeSandLayer({},[0,0,941,1672],chapter,sandFixture);
 assert.equal(restored.width,w);assert.equal(restored.height,h);
 assert.deepEqual(Buffer.from(restored.pixels),Buffer.from(oldSand.sandForChapter(chapter).pixels));
 assert.equal(restored.pixels[3],0);
 const p=(Math.floor(h/2)*w+Math.floor(w/2))*4;
 assert.equal(restored.pixels[p+3],255);
 assert(restored.pixels[p]>restored.pixels[p+2],'missing region must be sand, not blue');
}
const root='public/adventure-crafted/home-v3/assets/';
const ios={home:true,ios:true,standalone:true,editing:false,hidden:false,width:401,height:820,screenWidth:390,screenHeight:844,visualBottom:820,visualScale:1};
assert.deepEqual(resolveAtlantisViewport(ios),{width:390,height:844,reportedHeight:820});
for(const bad of [{width:420},{visualScale:1.2},{editing:true},{standalone:false},{height:740,visualBottom:740}])assert.equal(resolveAtlantisViewport({...ios,...bad}),null);
assert(fs.readFileSync('public/golden-home-polish.css','utf8').includes('HOME_V34_PHYSICAL_VIEWPORT'));
const cases=[[320,568,{}],[375,667,{}],[390,844,{top:47,bottom:34}],[393,852,{top:59,bottom:34}],[430,932,{top:59,bottom:34}],[768,1024,{top:24,bottom:20}],[844,390,{left:47,right:20,bottom:21}]];
function overlaps(a,b){return a[0]+a[2]>b[0]+.01&&b[0]+b[2]>a[0]+.01&&a[1]+a[3]>b[1]+.01&&b[1]+b[3]>a[1]+.01;}
for(const [w,h,safe] of cases){
 const l=layout(w,h,safe);
 assert.equal(l.tabs.length,5);assert.equal(SWITCH_OPACITY,.40);assert(!l.hits.some(h=>h.name==='chapter'),'removed progress badge must not keep an invisible hit box');assert.equal(new Set(l.hits.map(x=>x.name)).size,l.hits.length);
 for(const {name,box:[x,y,bw,bh]} of l.hits){
  assert(x>=0&&y>=0&&x+bw<=w+.01&&y+bh<=h+.01,name+' outside viewport');
  assert(bw>0&&bh>0,name+' invalid hit');
 }
 for(let i=0;i<l.hits.length;i++)for(let j=i+1;j<l.hits.length;j++)assert(!overlaps(l.hits[i].box,l.hits[j].box),l.hits[i].name+' overlaps '+l.hits[j].name);
 assert(l.hud[1]>= (safe.top||0));assert(l.usableBottom<=h-(safe.bottom||0)+.01);
 assert(l.play[1]+l.play[3]<=l.lens[1]);
 assert(Math.abs(l.tasks[3]-l.u*.215)<.001&&Math.abs(l.events[3]-l.u*.215)<.001);
 assert(Math.abs(l.play[3]-l.u*.219)<.001);
 // Home and the shared DOM dock are physical-bottom aligned, without
 // stretching their images to account for the iOS home-indicator inset.
 assert(Math.abs(l.bar[3]-l.u*DOCK_BAR_RATIO)<.001);
 assert.deepEqual(l.bar.slice(0,3),[0,l.barY,w]);
 assert(Math.abs(l.lens[3]-l.u*DOCK_LENS_RATIO)<.001);
 assert(l.fg[1]+l.fg[3]>=l.barY+l.u*.075);
 assert(l.avatar[0]+l.avatar[2]+l.u*.02<l.coinWell[0]);
 assert(l.coinWell[0]+l.coinWell[2]<l.lifeWell[0]);
 assert(l.lifeWell[0]+l.lifeWell[2]<l.banner[0]);
 const hudPixel=b=>[(b[0]-l.hud[0])*721/l.hud[2],(b[1]-l.hud[1])*197/l.hud[3],b[2]*721/l.hud[2],b[3]*197/l.hud[3]].map(n=>Math.round(n+1e-7));
 assert.deepEqual(hudPixel(l.avatar),[44,45,101,108]);assert.deepEqual(hudPixel(l.banner),[440,47,239,101]);
 assert(Math.abs(l.bar[1]+l.bar[3]-h)<.001);
 assert(Math.abs(l.lens[1]+l.lens[3]-h)<.001);
 const noBottomInset=layout(w,h,{...safe,bottom:0});
 assert.deepEqual(l.bar,noBottomInset.bar);
 assert.deepEqual(l.lens,noBottomInset.lens);
 assert.deepEqual(l.tabs,noBottomInset.tabs);
 for(const view of ['puzzle','island']){
  const [x,y,w,h]=l.toggle,{thumb,trackInner,icons}=toggleParts(l.toggle,view),center=b=>[b[0]+b[2]/2,b[1]+b[3]/2],near=(a,b)=>assert(Math.abs(a-b)<.001);
  for(let i=0;i<2;i++){near(center(icons[i])[0],x+w*(i===0?.25:.75));near(center(icons[i])[1],y+h/2);assert(icons[i][2]<=h*.53+.001);near(icons[i][2],icons[i][3]);}
  const selected=icons[view==='island'?1:0];near(center(thumb)[0],center(selected)[0]);near(center(thumb)[1],center(selected)[1]);
  assert(thumb[0]>=trackInner[0]-.001&&thumb[1]>=trackInner[1]-.001&&thumb[0]+thumb[2]<=trackInner[0]+trackInner[2]+.001&&thumb[1]+thumb[3]<=trackInner[1]+trackInner[3]+.001);
 }
}
function webp(file){const b=fs.readFileSync(file);assert(b.length>1000&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP',file);}
for(const w of WORLDS){webp(root+'backgrounds/'+worldFile(w)+'.webp');webp(root+'foreground/'+worldFile(w)+'.webp');}
assert.equal(AVATARS.length,6);assert.equal(BANNERS.length,6);
for(const id of AVATARS)webp(root+'avatars/'+id+'.webp');
for(const id of BANNERS)webp(root+'banners/'+id+'.webp');
for(const t of TABS)webp(root+'icons/'+(t==='rating'?'ranking':t)+'.webp');
for(const action of ['stone-tasks','stone-events','stone-level'])webp(root+'actions/'+action+'.webp');
for(const id of AVATARS)for(const banner of BANNERS)assert.deepEqual(cleanAppearance(id,banner),{avatar:id,banner});
assert.deepEqual(cleanAppearance('old-avatar','ice'),{avatar:'makar',banner:'ice'});
globalThis.localStorage={getItem:k=>k===PROFILE_KEY?JSON.stringify({avatarId:'mimi',bannerId:'egypt'}):null};
assert.deepEqual(readAppearance(),{avatar:'mimi',banner:'egypt'});
const source=fs.readFileSync('src/ui/AdventureCraftedHome.ts','utf8');
for(const marker of ['home-v3/runtime.mjs','adventure-crafted/home.mjs','requestCraftedProfileTab','consumePuzzleWin','capturePuzzlePiece','this.actions.play()','openHomeActivity(name)'])assert(source.includes(marker),marker);
const profile=fs.readFileSync('src/match3/AdventureCraftedProfile.ts','utf8');assert(profile.includes(PROFILE_KEY));assert(profile.includes('takeCraftedProfileTab'));
const runtime=fs.readFileSync('public/adventure-crafted/home-v3/runtime.mjs','utf8');
const playDraw=runtime.slice(runtime.indexOf('function paintPlay'),runtime.indexOf('function paintDock'));
assert(playDraw.includes('levelInk(c,state.level,x,y,'));assert(!playDraw.includes('Играть')&&!playDraw.includes('Уровень'));
assert(runtime.includes('actualBoundingBoxAscent')&&runtime.includes('shadowedIcon(c,a[\'icons/puzzle\']'));
const dock=fs.readFileSync('public/shared-dock.js','utf8');
assert(dock.includes('--ac-dock-tail:0px;'));
assert(dock.includes('.ac-dock-art::before{display:none!important;content:none!important;background:none!important}'));
assert(runtime.includes('c.fillRect(...l.bar)')&&runtime.includes('c.rect(...cw);c.clip()'));
assert(runtime.includes('function groundedStone')&&runtime.includes('ellipse(.51,.985,.46,.085,.73)'));
assert(runtime.includes('function gradeArt')&&runtime.includes('c.putImageData(pixels,0,0)')&&runtime.includes('gradeArt(assets[key],kind,key)'));
assert(playDraw.includes("a['actions/stone-level']")&&playDraw.includes('groundedStone(c,art,b,surface)')&&runtime.includes('matteShell(c,b,u*.037)'));
const actionDraw=runtime.slice(runtime.indexOf('function paintAction'),runtime.indexOf('function paintPlay'));
assert(actionDraw.includes("a['actions/stone-'+name]")&&actionDraw.includes('ledgeFit(art,hit)')&&!actionDraw.includes('ink(c,')&&!actionDraw.includes('side-base'));
assert(runtime.includes('for(const art of graded){art.width=1;art.height=1;}')&&runtime.includes('images:{landscape:bg}'));
assert(runtime.includes('Math.sqrt(3200000/(w*h))')&&runtime.includes("imageSmoothingQuality='high'"));
assert(runtime.includes('createHomeSandLayer(bg,mapping,chapter)')&&runtime.includes('c.drawImage(sand,...scenePuzzleGeometry(chapter).box)'));
assert(runtime.includes('.15*r+.85*Math.min(255,.66*l+105)')&&runtime.includes('.15*b+.85*Math.min(255,.66*l+53)'));
assert(runtime.includes('landscapeMapping(bg,l)')&&runtime.includes('rect:mapping')&&runtime.includes('releaseSand();for(const art of graded)'));
assert(runtime.includes('rgba(65,43,24,0.59)')&&runtime.includes('sceneLockedSeams(c,chapter,open)'));
assert(!runtime.includes('rgba(31,47,49,.32)')&&runtime.includes('foreground:[.15,.975],stone:[-.26,.94]'));
assert(runtime.includes('c.globalAlpha=SWITCH_OPACITY;draw(c,layer,t);c.restore()'));
assert(runtime.indexOf('c.globalAlpha=SWITCH_OPACITY')<runtime.indexOf("shadowedIcon(c,a['icons/puzzle']"));
assert(!runtime.includes('l.chapter')&&!runtime.includes('__previewPalette'));
assert(dock.includes('.v3-lens-plate')&&dock.includes('#527da2')&&dock.includes('#2b4b6c'));
assert(fs.readFileSync('public/golden-home-polish.css','utf8').includes('#19334f!important'));
assert(dock.includes('nav.insertBefore(bar,inner)')&&dock.includes('border-radius:0!important'));
for(const [,color] of DOCK_STOPS)assert(dock.includes(color),color+' dock colour drift');
console.log('Home V3 PASS — 7 viewport/safe-area cases, full-bleed rectangular dock, inset-matched portraits, separated counters, foreground overlaps dock, 40% translucent switch chrome, no progress badge or ghost hit, matched thin-rim blue dock, centred number-only sandstone play button, separate hits, six world pairs, 36 saved appearance combinations, real action/puzzle hooks.');


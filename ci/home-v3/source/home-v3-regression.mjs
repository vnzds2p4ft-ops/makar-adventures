import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {resolveAtlantisViewport} from '../src/utils/AtlantisViewport.mjs';
import {layout,WORLDS,TABS,LABELS,worldFile,toggleParts,DOCK_BAR_RATIO,DOCK_LENS_RATIO,DOCK_STOPS,SWITCH_OPACITY} from '../public/adventure-crafted/home-v3/layout.mjs';
import {AVATARS,BANNERS,cleanAppearance,readAppearance,PROFILE_KEY} from '../public/adventure-crafted/home-v3/appearance.mjs';
import {createHomeSandLayer,paintHomePuzzle,paintHomeForeground} from '../public/adventure-crafted/home-v3/runtime.mjs';
import {prepareAdventureCraftedScene,scenePuzzleGeometry,scenePieceCount,scenePieceOrder,sceneLockedSeams} from '../public/adventure-crafted/scene/scene.mjs';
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
// The restored grid must use only canonical missing-piece boundaries.
// For every world and several progress states, compare the full stroke path,
// not just the color. No acquired-piece outline or extra rectangular frame.
function pathRecorder(){
 let path=[],clips=0,draws=0,depth=0;const strokes=[];
 const c={save(){depth++},restore(){depth--},scale(){},beginPath(){path=[]},moveTo(...a){path.push(['M',...a])},lineTo(...a){path.push(['L',...a])},bezierCurveTo(...a){path.push(['C',...a])},closePath(){path.push(['Z'])},clip(){clips++},drawImage(){draws++},stroke(){strokes.push({path:path.slice(),width:this.lineWidth,color:this.strokeStyle})}};
 return {c,strokes,get path(){return path},get clips(){return clips},get draws(){return draws},get depth(){return depth}};
}
for(const chapter of [1,2,3,4,5,6]){
 const total=scenePieceCount(chapter),order=scenePieceOrder(chapter);
 for(const count of [0,1,16,total-1,total]){
  const regions=order.slice(0,count),expected=pathRecorder(),actual=pathRecorder();
  sceneLockedSeams(expected.c,chapter,new Set(regions));
  paintHomePuzzle(actual.c,{w:941,h:1672},{chapter,regions},{});
  assert.equal(actual.clips,count===total?0:1);
  assert.equal(actual.draws,count===total?0:1);
  assert.equal(actual.depth,0);
  if(count===total){assert.equal(actual.strokes.length,0);continue}
  assert.deepEqual(actual.strokes,[{path:expected.path,width:3.1,color:'rgba(49,34,22,.66)'},{path:expected.path,width:1.1,color:'rgba(255,230,177,.68)'}]);
  assert.deepEqual(regions,order.slice(0,count));
 }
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
 // Only the lower rock band is scaled; upper art and all hit positions stay put.
 const fgImg={width:1137,height:1383},fgDraws=[];
 paintHomeForeground({drawImage:(...a)=>fgDraws.push(a)},fgImg,l);
 assert.equal(fgDraws.length,2);
 const [fx,fy,fw,fh]=l.fg,cut=Math.floor(fgImg.height*.90),top=fh*cut/fgImg.height;
 assert.deepEqual(fgDraws[0],[fgImg,0,0,1137,cut,fx,fy,fw,top]);
 assert.deepEqual(fgDraws[1],[fgImg,0,cut,1137,1383-cut,fx,fy+top,fw,fh-top+l.u*.12]);
 assert(fgDraws[1][6]+fgDraws[1][8]>=l.barY+l.u*.23);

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
// Exercise the installed skin in a minimal DOM fixture, without requiring a
// browser package in the Render build. Verify every directed tab transition
// uses the very same plate, the destination geometry and one active label.
function checkDockLifecycle(skin){
 const watchers=[];const classes=new Set(['adventure-crafted-home']);
 const style=()=>({setProperty(k,v){this[k]=v}});
 function el(tag){
  const e={tagName:tag,children:[],style:style(),attrs:new Map(),dataset:{},parentElement:null,
   setAttribute(k,v){this.attrs.set(k,v)},getAttribute(k){return this.attrs.get(k)??null},
   toggleAttribute(k,on){if(on)this.attrs.set(k,'');else this.attrs.delete(k)},
   append(...nodes){for(const n of nodes){n.parentElement=this;this.children.push(n)}},
   insertBefore(n,b){n.parentElement=this;this.children.splice(this.children.indexOf(b),0,n)},
   animate(){return {cancel(){}}},
   querySelector(q){return descend(this).find(n=>match(n,q))??null}
  };return e;
 }
 const descend=n=>n.children.flatMap(c=>[c,...descend(c)]);
 const match=(n,q)=>q.startsWith('.')?n.className===q.slice(1):n.tagName==='button'&&q===`button[data-tab="${n.dataset.tab}"]`;
 const doc={body:el('body'),head:el('head'),documentElement:{classList:{contains:x=>classes.has(x),add:x=>classes.add(x)}},baseURI:'https://test.invalid/',createElement:el,
  getElementById(id){return [...descend(this.head),...descend(this.body)].find(n=>n.id===id)??null}};
 const nav=el('nav'),inner=el('div');const obsolete=new Set(['harmony41-dock','harmony42-dock','polish44-dock']);nav.classList={remove:(...names)=>names.forEach(name=>obsolete.delete(name))};nav.id='makar-shared-dock';inner.className='ac-dock-art';nav.append(inner);doc.body.append(nav);
 for(const tab of TABS){const b=el('button');b.dataset.tab=tab;inner.append(b)}
 const notify=()=>{for(const w of watchers)if(w.target===nav)w.callback([])};
 const controller={mount(i,fn,visible=true){nav.dataset.active=String(i);nav.hidden=!visible;notify()},hide(){nav.hidden=true;notify()}};
 const win={makarDock:controller,makarAdventureCraftedPreview:true,matchMedia:()=>({matches:false})};
 class Observer{constructor(callback){this.callback=callback}observe(target){this.target=target;watchers.push(this)}}
 vm.runInNewContext(skin,{document:doc,window:win,MutationObserver:Observer,URL});
 assert.equal(obsolete.size,0);
 const release=controller.acquireV3HomeDock();
 const go=i=>{if(i===2)classes.add('adventure-crafted-home');else classes.delete('adventure-crafted-home');controller.mount(i,null,i!==2)};
 go(2);const lens=nav.querySelector('.v3-lens'),label=nav.querySelector('.v3-dock-label');
 for(let from=0;from<5;from++)for(let to=0;to<5;to++)if(from!==to){
  go(from);go(to);assert.equal(nav.hidden,false);assert.equal(nav.querySelector('.v3-lens'),lens);
  assert.equal(label.textContent,LABELS[to]);
  assert.equal(parseFloat(lens.style['--v3-lens-x']),Math.max(0,Math.min(77.5,to*20+10-11.25))/22.5*100);
  const icons=descend(inner).filter(n=>n.className==='v3-dock-icon');
  assert.equal(icons.length,5);assert.equal(icons.filter(n=>n.attrs.has('data-selected')).length,1);assert(icons[to].attrs.has('data-selected'));
 }
 controller.hide();assert.equal(nav.hidden,true);
 go(2);assert.equal(nav.hidden,false);release();release();go(2);assert.equal(nav.hidden,true);
}
checkDockLifecycle(dock.split('/* HOME_V3_DOM_DOCK_SKIN */').at(-1));

assert(dock.includes('--ac-dock-tail:0px;'));
assert(dock.includes('--ac-dock-bar-height:calc(var(--ac-dock-width)*.185);'));
assert(dock.includes('--ac-dock-lift:calc(var(--ac-dock-height) - var(--ac-dock-bar-height));'));
assert(dock.includes('.ac-dock-art::before{display:none!important;content:none!important;background:none!important}'));
assert(runtime.includes('c.fillRect(...l.bar)')&&runtime.includes('c.rect(...cw);c.clip()'));
const dockPaint=runtime.slice(runtime.indexOf('function paintDock'),runtime.indexOf('function paintDock')+800);
assert(dockPaint.indexOf('if(externalDock)return;')<dockPaint.indexOf('c.fillRect(...l.bar)'),'only the DOM dock paints its bar');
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
assert(runtime.includes('rgba(49,34,22,.66)')&&runtime.includes('sceneLockedSeams(c,chapter,open)'));
assert(!runtime.includes('rgba(255,239,180,.75)'));
assert(runtime.includes('acquireV3HomeDock?.()')&&runtime.includes('if(externalDock)return;')&&runtime.includes('releaseDock?.()'));
assert(dock.includes('controller.acquireV3HomeDock')&&dock.includes('visible||sharedHome')&&dock.includes('transition:transform .28s')&&dock.includes('translate3d(var(--v3-lens-x'));
assert(!runtime.includes('rgba(31,47,49,.32)')&&runtime.includes('foreground:[.15,.975],stone:[-.26,.94]'));
assert(runtime.includes('c.globalAlpha=SWITCH_OPACITY;draw(c,layer,t);c.restore()'));
assert(runtime.indexOf('c.globalAlpha=SWITCH_OPACITY')<runtime.indexOf("shadowedIcon(c,a['icons/puzzle']"));
assert(!runtime.includes('l.chapter')&&!runtime.includes('__previewPalette'));
assert(dock.includes('.v3-lens-plate')&&dock.includes('#527da2')&&dock.includes('#2b4b6c'));
assert(fs.readFileSync('public/golden-home-polish.css','utf8').includes('#19334f!important'));
assert(dock.includes('nav.insertBefore(bar,inner)')&&dock.includes('border-radius:0!important'));
for(const [,color] of DOCK_STOPS)assert(dock.includes(color),color+' dock colour drift');
console.log('Home V3 PASS — 7 viewport/safe-area cases, full-bleed rectangular dock, inset-matched portraits, separated counters, foreground overlaps dock, 40% translucent switch chrome, no progress badge or ghost hit, matched thin-rim blue dock, centred number-only sandstone play button, separate hits, six world pairs, 36 saved appearance combinations, real action/puzzle hooks, 30 locked-only seam states, 20 directed transitions on one shared lens.');



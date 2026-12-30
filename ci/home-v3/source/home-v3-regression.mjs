import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {resolveAtlantisViewport} from '../src/utils/AtlantisViewport.mjs';
import {layout,WORLDS,TABS,LABELS,worldFile,toggleParts,DOCK_BAR_RATIO,DOCK_LENS_RATIO,dockGrowth,DOCK_STOPS,SWITCH_OPACITY,FOREGROUND_SCALE,HUD_BODY} from '../public/adventure-crafted/home-v3/layout.mjs';
import {AVATARS,BANNERS,cleanAppearance,readAppearance,PROFILE_KEY} from '../public/adventure-crafted/home-v3/appearance.mjs';
import {paintEventRewardBadge,paintSwitchGlyph,paintHomePuzzle,paintHomeForeground,resampleRockBand,releaseRockBand,HOME_PUZZLE_VEIL,HOME_PUZZLE_DESAT,HOME_PUZZLE_TONE,HOME_PUZZLE_SEAM,HOME_PUZZLE_GROOVE,HOME_PUZZLE_LINE_WIDTH,HOME_PUZZLE_GROOVE_WIDTH,HOME_PUZZLE_BEVEL,harmonizeTerrainPixels} from '../public/adventure-crafted/home-v3/runtime.mjs';
import {scenePieceCount,scenePieceOrder} from '../public/adventure-crafted/scene/scene.mjs';
import {HOME_VISUAL_TOTAL,homeActiveCells,homeVisualOpen,homeVisualPiecePath,homePuzzleGeometry,homePiecePath,homeLockedSeams,captureHomePiece} from '../public/adventure-crafted/home-v3/home-puzzle.mjs';
// Every locked piece uses the same path as its real-colour reward capture.
// The subdued matte landscape is only painted on locked pieces.
// Completed pieces retain their original color and a fine complete grid;
// after completion neither seams nor the recessed shadow remain.
function pathRecorder(){
 let path=[],depth=0;const fills=[],strokes=[],clips=[],draws=[];
 const c={save(){depth++},restore(){depth--},scale(){},translate(){},beginPath(){path=[]},moveTo(...a){path.push(['M',...a])},lineTo(...a){path.push(['L',...a])},quadraticCurveTo(...a){path.push(['Q',...a])},bezierCurveTo(...a){path.push(['C',...a])},closePath(){path.push(['Z'])},clip(){clips.push(path.slice())},drawImage(...a){draws.push(a)},fill(){fills.push({path:path.slice(),color:this.fillStyle})},stroke(){strokes.push({path:path.slice(),width:this.lineWidth,color:this.strokeStyle})}};
 return {c,strokes,fills,clips,draws,get path(){return path},get depth(){return depth}};
}
// Recessed, rather than embossed, illumination: translated dark strokes
// fall inside the top-left edge; light falls inside the bottom-right edge.
assert(HOME_PUZZLE_BEVEL.slice(0,3).every(e=>e.dx>0&&e.dy>0));
assert(HOME_PUZZLE_BEVEL.slice(3).every(e=>e.dx<0&&e.dy<0));
// No heavy drawn seam or specular glass rim.
assert(HOME_PUZZLE_GROOVE_WIDTH<=1.05);
// The contrast is carried by the matte underprint, not darker grid lines.
assert(HOME_PUZZLE_TONE.chroma>=.55&&HOME_PUZZLE_TONE.chroma<=.63);
assert(HOME_PUZZLE_TONE.luminance>=.81&&HOME_PUZZLE_TONE.luminance<=.85);
assert(HOME_PUZZLE_TONE.opacity>=.94&&HOME_PUZZLE_TONE.opacity<=1);
const opacity=color=>Number(color.slice(color.lastIndexOf(',')+1,-1));
assert(opacity(HOME_PUZZLE_SEAM)<=.10&&opacity(HOME_PUZZLE_GROOVE)<=.26);
assert(HOME_PUZZLE_BEVEL.slice(3).every(e=>opacity(e.color)<=.10));
for(const chapter of [1,2,3,4,5,6]){
 const total=scenePieceCount(chapter),order=scenePieceOrder(chapter),g=homePuzzleGeometry(chapter);
 assert.equal(g.rows*g.cols,HOME_VISUAL_TOTAL);assert.equal(g.cols,7);assert.equal(g.rows,10);assert.deepEqual(g.box,[0,0,941,1672]);
 assert.equal(g.vertices.length,g.rows+1);
 for(const [r,row] of g.vertices.entries()){
  assert.equal(row.length,8);assert.equal(row[0][0],0);assert.equal(row[7][0],941);
  assert(row.slice(1).every((p,i)=>p[0]>row[i][0]));
  if(r>0&&r<g.rows)assert(new Set(row.map(p=>p[1])).size>1);
  if(r>0)assert(row.every((p,i)=>p[1]>g.vertices[r-1][i][1]));
 }
 assert(new Set(g.vertices.map(row=>row[1][0])).size>1);
 const active=homeActiveCells(chapter),prefilled=homeVisualOpen(chapter,[]);
 assert.equal(new Set(active).size,total);assert.equal(prefilled.size,70-total);
 assert(active.every(id=>id>=7&&id<63));
 for(const id of Array.from({length:7},(_,i)=>i)){assert(prefilled.has(id));assert(prefilled.has(63+id));}
 if(total===25)assert(active.every(id=>id>=14&&id<49));
 assert(!homePiecePath(pathRecorder().c,'0',chapter));
 // Canonical seams share their endpoints exactly and no duplicate outer
 // border is painted at the first level.
 for(const edges of [...g.horizontal,...g.vertical])for(const edge of edges){
  assert(edge.length>0);
  for(let i=1;i<edge.length;i++)assert.deepEqual(edge[i-1].b,edge[i].a);
 }
 const allSeams=pathRecorder();
 assert.equal(homeLockedSeams(allSeams.c,chapter,new Set()),(g.rows-1)*g.cols+g.rows*(g.cols-1));
 for(const count of [0,1,16,total-1,total]){
  const regions=order.slice(0,count),open=homeVisualOpen(chapter,regions),expected=pathRecorder(),actual=pathRecorder(),missing=pathRecorder();
  // Every interior edge must remain visible until the whole chapter is complete.
  const visibleEdges=homeLockedSeams(expected.c,chapter,new Set());
  assert.equal(visibleEdges,(g.rows-1)*g.cols+g.rows*(g.cols-1));
  assert.deepEqual(expected.path,allSeams.path);
  assert.equal(open.size,70-total+count);
  for(let id=0;id<70;id++)if(!open.has(id))homeVisualPiecePath(missing.c,id,chapter);
  paintHomePuzzle(actual.c,{w:941,h:1672},{chapter,regions});
  assert.equal(actual.depth,0);assert.equal(actual.draws.length,0);assert.equal(actual.clips.length,count===total?0:1+total-count);
  if(count===total){assert.equal(actual.fills.length,0);assert.equal(actual.strokes.length,0);continue;}
  assert.deepEqual(actual.fills,[{path:missing.path,color:HOME_PUZZLE_DESAT},{path:missing.path,color:HOME_PUZZLE_VEIL}]);
  const locked=Array.from({length:70},(_,id)=>id).filter(id=>!open.has(id)).map(id=>{const rec=pathRecorder();homeVisualPiecePath(rec.c,id,chapter);return rec.path;});
  assert.deepEqual(actual.clips,[missing.path,...locked]);
  assert.deepEqual(actual.strokes.slice(0,-2),locked.flatMap(path=>HOME_PUZZLE_BEVEL.map(edge=>({path,width:edge.width,color:edge.color}))));
  assert.deepEqual(actual.strokes.slice(-2),[{path:expected.path,width:HOME_PUZZLE_LINE_WIDTH,color:HOME_PUZZLE_SEAM},{path:expected.path,width:HOME_PUZZLE_GROOVE_WIDTH,color:HOME_PUZZLE_GROOVE}]);
  assert.deepEqual(regions,order.slice(0,count));
 }
 for(let id=0;id<total;id++){
  const actual=pathRecorder(),expected=pathRecorder(),bg={},map=[0,0,941,1672];
  homePiecePath(expected.c,id,chapter);
  const captured=captureHomePiece(bg,map,id,chapter,(w,h)=>({width:w,height:h,getContext:()=>actual.c}));
  assert.deepEqual(actual.clips,[expected.path]);assert.deepEqual(actual.draws,[[bg,...map]]);
  assert(captured.width>0&&captured.height>0&&actual.depth===0);
 }
}
// A pure terrain pass preserves alpha and the actual icon paint.
const terrain=new Uint8ClampedArray(100*100*4);
const pixel=(x,y,rgba)=>terrain.set(rgba,(y*100+x)*4);
const get=(x,y)=>Array.from(terrain.slice((y*100+x)*4,(y*100+x)*4+4));
pixel(50,30,[46,92,120,255]);pixel(50,86,[46,92,120,255]);
pixel(50,93,[91,84,78,255]);pixel(20,94,[72,90,24,249]);pixel(70,96,[70,58,50,0]);
harmonizeTerrainPixels(terrain,100,100,'tasks',[220,194,173],'atlantis');
assert.deepEqual(get(50,30),[46,92,120,255]);assert.deepEqual(get(50,86),[46,92,120,255]);
assert(get(50,93)[0]>150&&get(50,93)[3]===255);
assert(get(20,94)[2]>60&&get(20,94)[3]===249);
assert.deepEqual(get(70,96),[70,58,50,0]);
const root='public/adventure-crafted/home-v3/assets/';
for(const [w,h] of [[390,844],[393,852],[430,932],[390,645],[375,610]]){
 for(const [chapter,world] of WORLDS.entries()){
 const l=layout(w,h,{top:47,bottom:34},world);
 assert(l.composedScene);assert(l.tasks[1]>h*.63&&l.play[1]>h*.71);
 assert(l.play[1]+l.play[3]<l.lens[1]);
 assert(l.play[2]<w*.25);assert(l.tasks[0]+l.tasks[2]<l.events[0]);
 const rec=pathRecorder();rec.c.rect=()=>{};paintHomePuzzle(rec.c,l,{chapter:chapter+1,regions:[0,1,2]});
 assert.equal(rec.clips.length,1+HOME_VISUAL_TOTAL-homeVisualOpen(chapter+1,[0,1,2]).size);assert.equal(rec.depth,0);
 }
}
assert(layout(768,1024,{},'safari').composedScene);
assert(layout(390,844,{},'atlantis').composedScene);

const ios={home:true,ios:true,standalone:true,editing:false,hidden:false,width:401,height:820,screenWidth:390,screenHeight:844,visualBottom:820,visualScale:1};
assert.deepEqual(resolveAtlantisViewport(ios),{width:390,height:844,reportedHeight:820});
assert.deepEqual(resolveAtlantisViewport({...ios,width:378,visualWidth:378}),{width:378,height:844,reportedHeight:820});
assert.deepEqual(resolveAtlantisViewport({...ios,width:390,visualWidth:378}),{width:378,height:844,reportedHeight:820});
assert.deepEqual(resolveAtlantisViewport({...ios,width:420,height:910,screenWidth:430,screenHeight:932,visualWidth:417,visualBottom:910}),{width:417,height:932,reportedHeight:910});
for(const bad of [{width:420},{visualScale:1.2},{editing:true},{standalone:false},{height:740,visualBottom:740}])assert.equal(resolveAtlantisViewport({...ios,...bad}),null);
assert(fs.readFileSync('public/golden-home-polish.css','utf8').includes('HOME_V34_PHYSICAL_VIEWPORT'));
const cases=[[320,568,{}],[375,667,{}],[390,844,{top:47,bottom:34}],[393,852,{top:59,bottom:34}],[430,932,{top:59,bottom:34}],[768,1024,{top:24,bottom:20}],[844,390,{left:47,right:20,bottom:21}]];
// A transparent blue neighbour must not contaminate an opaque red edge.
const srcEdge=new Uint8ClampedArray([255,0,0,255,0,0,255,0,255,0,0,255,0,0,255,0]);
const dstEdge=new Uint8ClampedArray(3*2*4);
resampleRockBand(srcEdge,2,2,dstEdge,3,2,3);
assert.deepEqual([...dstEdge.slice(4,8)],[255,0,0,128]);
function fakeCanvas(w,h){
 return {width:w,height:h,getContext:()=>({
  drawImage(){},getImageData:()=>({data:new Uint8ClampedArray(w*h*4)}),
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}
 })};
}
function overlaps(a,b){return a[0]+a[2]>b[0]+.01&&b[0]+b[2]>a[0]+.01&&a[1]+a[3]>b[1]+.01&&b[1]+b[3]>a[1]+.01;}
for(const [w,h,safe] of cases){
 const l=layout(w,h,safe);
 // Uniformly shrink the foreground and ledge controls while extending
 // only the lowest 10% of rock to maintain the full-bleed bottom.
 const fgImg={width:1137,height:1383},fgDraws=[];
 let allocations=0;
 const makeCanvas=(w,h)=>{allocations++;return fakeCanvas(w,h);};
 const drawContext={drawImage:(...a)=>fgDraws.push(a)};
 paintHomeForeground(drawContext,fgImg,l,makeCanvas);
 assert.equal(fgDraws.length,2);assert.equal(allocations,2);
 const [fx,fy,fw,fh]=l.fg,cut=Math.floor(fgImg.height*.90),top=fh*cut/fgImg.height;
 assert.deepEqual(fgDraws[0].slice(0,8),[fgImg,0,0,1137,cut,fx,fy,fw]);
 assert(Math.abs(fgDraws[0][8]-top)<.001);
 assert(Math.abs(fw-l.u*1.23*FOREGROUND_SCALE)<.001);
 const last=fgDraws.at(-1);assert(Math.abs(last[3]-l.u*1.23)<.001);
 assert(last[2]+last[4]>=l.barY+l.u*.24);
 assert(Math.abs(last[2]-(fy+top))<.001);
 assert(Math.abs(last[1]+last[3]/2-(fx+fw/2))<.001);
 const band=last[0];assert(band.width>=fgImg.width&&band.height>1);
 paintHomeForeground(drawContext,fgImg,l,makeCanvas);
 assert.equal(allocations,2);assert.equal(fgDraws.at(-1)[0],band);
 const scaledDraws=[];
 paintHomeForeground({drawImage:(...a)=>scaledDraws.push(a),getTransform:()=>({d:2.7,f:.2})},fgImg,l,makeCanvas);
 const snapped=scaledDraws[1][2]*2.7+.2;
 assert(Math.abs(snapped-Math.round(snapped))<.00001);
 assert(Math.abs(scaledDraws[0][6]+scaledDraws[0][8]-scaledDraws[1][2])<.00001);
 assert.equal(allocations,2);
 releaseRockBand(fgImg);assert.equal(band.width,1);assert.equal(band.height,1);
 // Readback failures must never cause a broken frame or the old 24 strips.
 fgDraws.length=0;
 paintHomeForeground(drawContext,fgImg,l,()=>{throw Error('unsupported readback')});
 assert.equal(fgDraws.length,2);assert.equal(fgDraws.at(-1)[0],fgImg);
 releaseRockBand(fgImg);
 for(const action of ['tasks','events','play'])assert(l[action][1]+l[action][3]<=fy+top+.01);
 assert.equal(l.tabs.length,5);assert.equal(SWITCH_OPACITY,.60);assert(!l.hits.some(h=>h.name==='chapter'),'removed progress badge must not keep an invisible hit box');assert.equal(new Set(l.hits.map(x=>x.name)).size,l.hits.length);
 for(const {name,box:[x,y,bw,bh]} of l.hits){
  assert(x>=0&&y>=0&&x+bw<=w+.01&&y+bh<=h+.01,name+' outside viewport');
  assert(bw>0&&bh>0,name+' invalid hit');
 }
 for(let i=0;i<l.hits.length;i++)for(let j=i+1;j<l.hits.length;j++)assert(!overlaps(l.hits[i].box,l.hits[j].box),l.hits[i].name+' overlaps '+l.hits[j].name);
 const [bx,by,bw,bh]=l.levelBadge;
 assert(Math.abs(bx+bw/2-l.avatar[0]-l.avatar[2]/2)<.001);
 assert(Math.abs(by+bh/2-l.gear[1]-l.gear[3]/2)<.001);
 assert(by<l.hud[1]+l.hud[3]*.888&&by+bh>l.hud[1]+l.hud[3]*.888&&by>l.avatar[1]+l.avatar[3]);
 assert(bx>=l.x&&bx+bw<l.toggle[0]&&by+bh<l.play[1]);
 assert(!l.hits.some(hit=>overlaps(hit.box,l.levelBadge)));
 assert(l.hud[1]>= (safe.top||0));assert(l.usableBottom<=h-(safe.bottom||0)+.01);
 const baseHudY=Math.max(h*.0455,(safe.top||0)+l.u*.012);
 assert(Math.abs(l.hud[1]-baseHudY-Math.min(18,l.u*.046))<.001);
 assert(Math.abs(l.toggle[1]-(baseHudY+l.hud[3]+l.u*.0335))<.001);
 // Runtime paints the HUD at .078–.888 and the switch at .07–.93
 // of their layout rectangles. Preserve the true visible gap.
 const hudPaintBottom=l.hud[1]+l.hud[3]*.888;
 const switchPaintTop=l.toggle[1]+l.toggle[3]*.07;
 assert(switchPaintTop-hudPaintBottom>=l.u*.020-.001);
 assert(Math.abs(l.gear[1]-l.hud[1]-l.hud[3]*.79-l.u*.006)<.001);
 assert(l.play[1]+l.play[3]<=l.lens[1]);
 assert(Math.abs(l.tasks[3]-l.u*.215*FOREGROUND_SCALE)<.001&&Math.abs(l.events[3]-l.u*.215*FOREGROUND_SCALE)<.001);
 assert(Math.abs(l.play[3]-l.u*.219*FOREGROUND_SCALE)<.001);
 // Home and the shared DOM dock are physical-bottom aligned, without
 // stretching their images to account for the iOS home-indicator inset.
 assert(Math.abs(l.bar[3]-l.u*(DOCK_BAR_RATIO+dockGrowth(l.u,h)))<.001);
 assert.deepEqual(l.bar.slice(0,3),[0,l.barY,w]);
 assert(Math.abs(l.lens[3]-l.u*(DOCK_LENS_RATIO+dockGrowth(l.u,h)))<.001);
 assert(l.fg[1]+l.fg[3]>=l.barY+l.u*.075);
 assert(l.avatar[0]+l.avatar[2]+l.u*.02<l.coinWell[0]);
 assert(l.coinWell[0]+l.coinWell[2]<l.lifeWell[0]);
 assert(l.lifeWell[0]+l.lifeWell[2]<l.banner[0]);
 const hudPixel=b=>[(b[0]-l.hud[0])*721/l.hud[2],(b[1]-l.hud[1])*197/l.hud[3],b[2]*721/l.hud[2],b[3]*197/l.hud[3]].map(n=>Math.round(n+1e-7));
 assert.equal(l.avatar[2],l.avatar[3]);assert(Math.abs(l.avatar[2]/l.u-.148)<1e-9);assert.deepEqual(hudPixel(l.banner),[440,45,239,101]);
 const centerY=l.hud[1]+l.hud[3]*(HUD_BODY[1]+HUD_BODY[3]/2);
 for(const slot of [l.avatar,l.banner]){
  assert(Math.abs(slot[1]+slot[3]/2-centerY)<.001,'profile slots must share the painted HUD centre');
  assert(slot[1]>=l.hud[1]+l.hud[3]*HUD_BODY[1]+l.u*.005,'top inset');
  assert(slot[1]+slot[3]<=l.hud[1]+l.hud[3]*(HUD_BODY[1]+HUD_BODY[3])-l.u*.005,'bottom inset');
 }
 assert(l.levelBadge[1]>l.avatar[1]+l.avatar[3]);
 assert(l.gear[1]>l.banner[1]+l.banner[3]);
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
for(const action of ['sapphire-tasks','sapphire-events','sapphire-level','sapphire-lock'])webp(root+'actions/'+action+'.webp');
for(const w of WORLDS)for(const layer of ['landscape','foreground'])webp(root+'scenes/'+w+'-'+layer+'.webp');
for(const id of AVATARS)for(const banner of BANNERS)assert.deepEqual(cleanAppearance(id,banner),{avatar:id,banner});
assert.deepEqual(cleanAppearance('old-avatar','ice'),{avatar:'makar',banner:'ice'});
globalThis.localStorage={getItem:k=>k===PROFILE_KEY?JSON.stringify({avatarId:'mimi',bannerId:'egypt'}):null};
assert.deepEqual(readAppearance(),{avatar:'mimi',banner:'egypt'});
const source=fs.readFileSync('src/ui/AdventureCraftedHome.ts','utf8');
for(const marker of ['home-v3/runtime.mjs','adventure-crafted/home.mjs','requestCraftedProfileTab','consumePuzzleWin','capturePuzzlePiece','this.actions.play()','openHomeActivity(name)'])assert(source.includes(marker),marker);
const profile=fs.readFileSync('src/match3/AdventureCraftedProfile.ts','utf8');assert(profile.includes(PROFILE_KEY));assert(profile.includes('takeCraftedProfileTab'));
const runtime=fs.readFileSync('public/adventure-crafted/home-v3/runtime.mjs','utf8');
const playDraw=runtime.slice(runtime.indexOf('function paintPlay'),runtime.indexOf('function paintDock'));
assert(!playDraw.includes('state.level')&&!playDraw.includes('ink(')&&!playDraw.includes('Играть')&&!playDraw.includes('Уровень'));
const badgeDraw=runtime.slice(runtime.indexOf('function paintLevelBadge'),runtime.indexOf('function paintTop'));
assert(badgeDraw.includes('l.levelBadge')&&badgeDraw.includes('state.level')&&badgeDraw.includes("'Уровень '+level"));
assert(runtime.includes('paintLevelBadge(c,l,state);'));
assert(!runtime.includes('function levelInk('));
assert(runtime.includes('actualBoundingBoxAscent')&&runtime.includes("paintHomeSwitch(c,l.toggle,view)"));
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
 const timers=new Map();let timerId=0;
 const win={makarDock:controller,makarAdventureCraftedPreview:true,matchMedia:()=>({matches:false}),setTimeout(fn){timers.set(++timerId,fn);return timerId},clearTimeout(id){timers.delete(id)}};
 const settle=()=>{for(const [id,fn] of timers){timers.delete(id);fn()}};
 class Observer{constructor(callback){this.callback=callback}observe(target){this.target=target;watchers.push(this)}}
 vm.runInNewContext(skin,{document:doc,window:win,MutationObserver:Observer,URL});
 assert.equal(obsolete.size,0);
 const release=controller.acquireV3HomeDock();
 const go=i=>{if(i===2)classes.add('adventure-crafted-home');else classes.delete('adventure-crafted-home');controller.mount(i,null,i!==2)};
 go(2);const lens=nav.querySelector('.v3-lens'),label=nav.querySelector('.v3-dock-label');
 for(let from=0;from<5;from++)for(let to=0;to<5;to++)if(from!==to){
  go(from);settle();go(to);assert.equal(nav.hidden,false);assert.equal(nav.querySelector('.v3-lens'),lens);
  assert.equal(label.textContent,LABELS[to]);
  assert.equal(parseFloat(lens.style['--v3-lens-x']),Math.max(0,Math.min(77.5,to*20+10-11.25))/22.5*100);
  const icons=descend(inner).filter(n=>n.className==='v3-dock-icon');
  assert.equal(icons.length,5);assert.equal(icons.filter(n=>n.attrs.has('data-selected')).length,1);assert(icons[to].attrs.has('data-selected'));
  const ds=descend(inner).filter(n=>n.className==='v3-dock-divider');
  for(let n=Math.max(1,Math.min(from,to));n<=Math.min(4,Math.max(from,to)+1);n++)assert(ds[n-1].attrs.has('data-covered'));
  settle();ds.forEach((d,n)=>assert.equal(d.attrs.has('data-covered'),n+1===to||n+1===to+1));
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
assert(runtime.includes('function groundedStone')&&runtime.includes('ellipse(foot,.985,.37,.073,.49)')&&runtime.includes('STONE_FEET'));
assert(runtime.includes('function gradeArt')&&runtime.includes('c.putImageData(pixels,0,0)')&&runtime.includes('gradeArt(assets[key],kind,key)'));
assert(playDraw.includes("a['actions/sapphire-level']")&&playDraw.includes("groundedStone(c,art,b,surface,'play')")&&runtime.includes('matteShell(c,b,u*.037)'));
const actionDraw=runtime.slice(runtime.indexOf('function paintAction'),runtime.indexOf('function paintPlay'));
assert(actionDraw.includes("a['actions/sapphire-'+name]")&&actionDraw.includes('ledgeFit(art,hit)')&&!actionDraw.includes('ink(c,')&&!actionDraw.includes('side-base'));
assert(runtime.includes('for(const art of graded){art.width=1;art.height=1;}')&&runtime.includes('captureHomePiece(bg,mapping,id,state.chapter,'));
assert(runtime.includes('Math.sqrt(3200000/(w*h))')&&runtime.includes("imageSmoothingQuality='high'"));
assert(!runtime.includes('createHomeSandLayer')&&!runtime.includes('releaseSand()'));
assert(runtime.includes('HOME_PUZZLE_VEIL')&&runtime.includes('HOME_PUZZLE_SEAM')&&runtime.includes('homeLockedSeams(c,chapter,FULL_PUZZLE_GRID)'));
assert(runtime.includes("assets['scenes/'+world+'-landscape']")&&runtime.includes("assets['scenes/'+world+'-foreground']"));
assert(runtime.includes('paintHomePuzzle(ctx,l,state,bg)')&&runtime.indexOf('paintHomePuzzle(ctx,l,state,bg)')<runtime.indexOf("draw(ctx,assets['scenes/'+world+'-foreground'],l.sceneFrame)"));
assert(runtime.includes('landscapeMapping(bg,l)')&&runtime.includes('homePuzzleGeometry(state.chapter).box'));
assert(!runtime.includes('rgba(255,239,180,.75)'));
assert(runtime.includes('acquireV3HomeDock?.()')&&runtime.includes('if(externalDock)return;')&&runtime.includes('releaseDock?.()'));
assert(dock.includes('controller.acquireV3HomeDock')&&dock.includes('visible||sharedHome')&&dock.includes('transition:transform .28s')&&dock.includes('translate3d(var(--v3-lens-x'));
assert(!runtime.includes('rgba(31,47,49,.32)')&&runtime.includes('foreground:[.15,.975],stone:[-.26,.94]'));
assert(runtime.includes('c.globalAlpha=SWITCH_OPACITY;draw(c,layer,t);c.restore()'));
assert(runtime.indexOf('c.globalAlpha=SWITCH_OPACITY')<runtime.indexOf("paintSwitchGlyph(c,'puzzle'"));
assert(runtime.includes("paintSwitchGlyph(c,'island'")&&!runtime.includes("shadowedIcon(c,a['icons/puzzle']"));
const puzzleGlyph=pathRecorder(),islandGlyph=pathRecorder(),inactiveGlyph=pathRecorder();
paintSwitchGlyph(puzzleGlyph.c,'puzzle',[0,0,32,32],true);
paintSwitchGlyph(islandGlyph.c,'island',[0,0,32,32],true);
paintSwitchGlyph(inactiveGlyph.c,'island',[0,0,32,32],false);
assert.equal(puzzleGlyph.depth,0);assert.equal(islandGlyph.depth,0);assert.equal(inactiveGlyph.depth,0);
assert.equal(puzzleGlyph.fills.length,1);assert.equal(islandGlyph.fills.length,1);
assert.notDeepEqual(puzzleGlyph.fills[0].path,islandGlyph.fills[0].path);
assert.notEqual(islandGlyph.fills[0].color,inactiveGlyph.fills[0].color);
// Real badge draw: only a claimable reward creates the dot.
let badgePaints=0;const badgeArcs=[];
const badgeContext={save(){},restore(){},beginPath(){},arc(...args){badgeArcs.push(args);},createLinearGradient(){return {addColorStop(){}};},fill(){badgePaints++;},stroke(){}};
assert.equal(paintEventRewardBadge(badgeContext,[10,20,100,110],undefined),false);
assert.equal(paintEventRewardBadge(badgeContext,[10,20,100,110],false),false);
assert.equal(badgePaints,0);
assert.equal(paintEventRewardBadge(badgeContext,[10,20,100,110],true),true);
assert.equal(badgePaints,4);
assert.equal(badgeArcs.length,4);
assert.deepEqual(badgeArcs[0].slice(0,3),[98.5,42.55,8.7]);
assert(badgeArcs[1][2]<badgeArcs[0][2]&&badgeArcs[2][2]<badgeArcs[1][2]);
assert(runtime.includes("if(name==='events')paintEventRewardBadge(c,b,state.eventRewardReady)"));
const badgeHome=fs.readFileSync('src/ui/AdventureCraftedHome.ts','utf8');
assert(badgeHome.includes("import { craftedActivityRows } from '../match3/AdventureCraftedActivities'"));
assert(/eventRewardReady:\s*!!wallet\.rewards\s*&&\s*!!wallet\.events\s*&&\s*craftedActivityRows\(\s*wallet,\s*Date\.now\(\),\s*['"]events['"],\s*['"]chests['"],?\s*\)\s*\.some\(\s*\(?row\)?\s*=>\s*row\.status\s*===\s*['"]ready['"],?\s*\)/.test(badgeHome));
assert(!runtime.includes('l.chapter')&&!runtime.includes('__previewPalette'));
assert(dock.includes('.v3-lens-plate')&&dock.includes('#6194b1')&&dock.includes('#2d5c79'));
assert(fs.readFileSync('public/golden-home-polish.css','utf8').includes('#19334f!important'));
assert(dock.includes('nav.insertBefore(bar,inner)')&&dock.includes('border-radius:0!important'));
for(const [,color] of DOCK_STOPS)assert(dock.includes(color),color+' dock colour drift');
const manifest=JSON.parse(fs.readFileSync('public/manifest.webmanifest','utf8'));
assert.equal(manifest.name,"Makar's Adventures");assert.equal(manifest.short_name,"Makar's Adventures");
const index=fs.readFileSync('index.html','utf8');
assert(index.includes("<title>Makar's Adventures</title>")&&index.includes("apple-mobile-web-app-title")&&index.includes("application-name")&&index.includes("manifest.webmanifest?v=7")&&index.includes("sapphire-launch-v7"));
console.log('Home V3 PASS — 7 viewport/safe-area cases, full-bleed rectangular dock, inset-matched portraits, separated counters, foreground overlaps dock, 60% opaque switch chrome, original single-fill glyphs and real claim-ready event dot, no progress badge or ghost hit, matched thin-rim blue dock, text-free sapphire play triangle with independent level plaque under avatar, separate hits, six world pairs, 36 saved appearance combinations, real action/puzzle hooks, 30 recessed organic puzzle states with complete grid until final reveal and all 170 matching piece captures, 20 directed transitions on one shared lens.');


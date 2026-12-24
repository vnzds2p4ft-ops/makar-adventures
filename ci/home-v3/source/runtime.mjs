// V3 Home: approved independently generated art and real game state.
// The original scene module still owns puzzle paths, order and capture math.
import {scenePiecePath,sceneLockedSeams,scenePieceCount,captureScenePiece,scenePuzzleGeometry} from '../scene/scene.mjs';
import {WORLDS,TABS,LABELS,worldFile,coverRect,layout,toggleParts,DOCK_STOPS} from './layout.mjs';
import {readAppearance,cleanAppearance,appearanceUrl} from './appearance.mjs';
const REF_W=941,REF_H=1672;
const fixed=['panels/top-hud','panels/active-lens','panels/toggle-track','panels/toggle-thumb','buttons/side-base','buttons/play-base','buttons/settings-base','icons/coin','icons/heart','icons/settings','icons/puzzle','icons/island','icons/tasks','icons/events','icons/map','icons/ranking','icons/home','icons/team','icons/shop'];
const imageUrl=name=>new URL('assets/'+name+'.webp',import.meta.url).href;
const image=url=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('V3 missing asset: '+url));im.src=url;});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const rect=(x,y,w,h)=>[x,y,w,h];
function draw(c,img,b){if(img)c.drawImage(img,...b);}
function contain(c,img,[x,y,w,h]){
 if(!img)return;const s=Math.min(w/img.width,h/img.height);draw(c,img,[x+(w-img.width*s)/2,y+(h-img.height*s)/2,img.width*s,img.height*s]);
}
// Cache alpha bounds once per switch icon, then centre the visible artwork
// rather than its potentially asymmetric transparent padding.
const visualBounds=new WeakMap();
function containCenteredArt(c,img,[x,y,w,h]){
 if(!img)return;
 let bounds=visualBounds.get(img);
 if(!bounds){
  bounds=[0,0,img.width,img.height];
  try{
   const scale=Math.min(1,256/Math.max(img.width,img.height)),sample=document.createElement('canvas');
   sample.width=Math.max(1,Math.round(img.width*scale));sample.height=Math.max(1,Math.round(img.height*scale));
   const sc=sample.getContext('2d',{willReadFrequently:true});sc.drawImage(img,0,0,sample.width,sample.height);
   const {data}=sc.getImageData(0,0,sample.width,sample.height);let left=sample.width,right=-1,top=sample.height,bottom=-1;
   for(let iy=0;iy<sample.height;iy++)for(let ix=0;ix<sample.width;ix++){if(data[(iy*sample.width+ix)*4+3]<48)continue;left=Math.min(left,ix);right=Math.max(right,ix);top=Math.min(top,iy);bottom=Math.max(bottom,iy);}
   if(right>=left&&bottom>=top){const sx=img.width/sample.width,sy=img.height/sample.height;bounds=[left*sx,top*sy,(right-left+1)*sx,(bottom-top+1)*sy];}
  }catch{/* Default to the full image if pixel access is unavailable. */}
  visualBounds.set(img,bounds);
 }
 const [bx,by,bw,bh]=bounds,s=Math.min(w/bw,h/bh);
 draw(c,img,[x+(w-bw*s)/2-bx*s,y+(h-bh*s)/2-by*s,img.width*s,img.height*s]);
}
function round(c,[x,y,w,h],radius){c.beginPath();c.roundRect(x,y,w,h,Math.min(radius,w/2,h/2));}
function masked(c,img,b,sourceW,sourceH,r){
 if(!img)return;
 // Round in original HUD pixels before non-uniform scaling: the contours
 // follow the actual elliptical opening instead of a generic CSS radius.
 const [x,y,w,h]=b,sx=w/sourceW,sy=h/sourceH;c.save();c.translate(x,y);c.scale(sx,sy);
 round(c,[0,0,sourceW,sourceH],r);c.clip();c.scale(1/sx,1/sy);c.translate(-x,-y);
 draw(c,img,coverRect(img.width,img.height,w,h,x,y));c.restore();
}
function contactShadow(c,b,strength=.54){
 const [x,y,w,h]=b;c.save();c.translate(x+w*.5,y+h*.94);c.scale(w*.49,h*.18);
 const shade=c.createRadialGradient(0,0,0,0,0,1);
 shade.addColorStop(0,'rgba(43,23,13,'+strength+')');shade.addColorStop(.55,'rgba(51,27,11,'+(strength*.65)+')');shade.addColorStop(1,'rgba(51,27,11,0)');
 c.fillStyle=shade;c.fillRect(-1,-1,2,2);c.restore();
}
const applySceneGrade=c=>{if(c&&'filter' in c)c.filter='saturate(1.075) contrast(1.04)';};
function drawSceneArt(c,img,b){c.save();applySceneGrade(c);draw(c,img,b);c.restore();}
function ink(c,value,x,y,size,maxWidth,color='#fff9df',stroke='#07504f'){
 c.save();c.font='900 '+Math.max(9,size)+'px "Makar Sapphire Soft", "M PLUS Rounded 1c", Arial, sans-serif';c.textAlign='center';c.textBaseline='alphabetic';c.lineJoin='round';
 const text=String(value),m=c.measureText(text),sx=Math.min(1,maxWidth/Math.max(1,m.width));
 // Align the actual painted glyph bounds, not the nominal font line box.
 if(Number.isFinite(m.actualBoundingBoxLeft)&&Number.isFinite(m.actualBoundingBoxRight))x+=(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)*sx/2;
 if(Number.isFinite(m.actualBoundingBoxAscent)&&Number.isFinite(m.actualBoundingBoxDescent))y+=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;else c.textBaseline='middle';
 c.strokeStyle=stroke;c.lineWidth=Math.max(1,size*.12);c.strokeText(text,x,y,maxWidth);c.fillStyle=color;c.fillText(text,x,y,maxWidth);c.restore();
}
const mid=b=>[b[0]+b[2]/2,b[1]+b[3]/2];
const inset=(b,x,y,w,h)=>[b[0]+b[2]*x,b[1]+b[3]*y,b[2]*w,b[3]*h];
function press(c,state,name,b,fn){
 c.save();if(state.pressed===name){const [x,y]=mid(b);c.translate(x,y);c.scale(.97,.97);c.translate(-x,-y);}fn();c.restore();
}
function paintPuzzle(c,l,state){
 // Preserve the real saved piece IDs and geometry. Only uncollected
 // sections receive the visible matte veil and warm, bevelled seam.
 const chapter=state.chapter,open=new Set(state.regions||[]),total=scenePieceCount(chapter);
 if(open.size>=total)return;
 c.save();c.scale(l.w/REF_W,l.h/REF_H);
 c.save();c.beginPath();for(let i=0;i<total;i++)if(!open.has(i))scenePiecePath(c,i,chapter);c.clip();
 c.fillStyle='rgba(31,47,49,.35)';c.fillRect(0,0,REF_W,REF_H);
 c.fillStyle='rgba(230,199,141,.29)';c.fillRect(0,0,REF_W,REF_H);c.restore();
 c.beginPath();sceneLockedSeams(c,chapter,open);c.lineJoin='round';c.lineCap='round';
 c.strokeStyle='rgba(49,34,22,.78)';c.lineWidth=3.6;c.stroke();
 c.strokeStyle='rgba(255,230,177,.72)';c.lineWidth=1.25;c.stroke();
 c.restore();
}
function paintTop(c,a,l,state,profile,view){
 draw(c,a['panels/top-hud'],l.hud);
 masked(c,profile.avatar,l.avatar,101,108,23);
 masked(c,profile.banner,l.banner,239,101,15);
 const cw=l.coinWell,lw=l.lifeWell,u=l.u;
 // Clip each independent wallet cell to its actual inner bounds. A long
 // balance must never draw over the portrait, rim or neighbouring divider.
 c.save();c.beginPath();c.rect(...cw);c.clip();
 contain(c,a['icons/coin'],inset(cw,.015,.075,.29,.85));ink(c,state.coins,cw[0]+cw[2]*.66,cw[1]+cw[3]*.5,u*.039,cw[2]*.61);c.restore();
 c.save();c.beginPath();c.rect(...lw);c.clip();
 contain(c,a['icons/heart'],inset(lw,.02,.045,.52,.91));ink(c,state.unlimitedLives?'∞':state.lives,lw[0]+lw[2]*.77,lw[1]+lw[3]*.5,u*.047,lw[2]*.39);c.restore();
 press(c,state,'gear',l.gear,()=>{draw(c,a['buttons/settings-base'],l.gear);contain(c,a['icons/settings'],inset(l.gear,.18,.18,.64,.64));});
 const t=l.toggle,parts=toggleParts(t,view);contactShadow(c,t,.26);draw(c,a['panels/toggle-track'],t);
 c.save();round(c,parts.trackInner,parts.trackInner[3]/2);c.clip();draw(c,a['panels/toggle-thumb'],parts.thumb);c.restore();
 containCenteredArt(c,a['icons/puzzle'],parts.icons[0]);containCenteredArt(c,a['icons/island'],parts.icons[1]);
}
function paintAction(c,a,l,state,name,label){
 const b=l[name];press(c,state,name,b,()=>{
  contactShadow(c,b,.64);draw(c,a['buttons/side-base'],b);
  containCenteredArt(c,a['icons/'+name],inset(b,.235,.105,.53,.52));
  ink(c,label,b[0]+b[2]/2,b[1]+b[3]*.79,l.u*.032,b[2]*.84);
 });
}
function paintPlay(c,a,l,state){
 const b=l.play;press(c,state,'play',b,()=>{
  contactShadow(c,b,.72);draw(c,a['buttons/play-base'],b);
  const [x,y]=mid(b);ink(c,state.level,x,y,l.u*.105,b[2]*.76,'#fff9df','#215e08');
 });
}
function paintDock(c,a,l,state){
 const barH=l.bar[3];
 // A single opaque rectangular panel: no raster rounding, padding or
 // second backing layer. The gradient spans the entire physical width.
 const gradient=c.createLinearGradient(0,l.barY,0,l.h);
 for(const [stop,color] of DOCK_STOPS)gradient.addColorStop(stop,color);
 c.fillStyle=gradient;c.fillRect(...l.bar);
 for(let i=1;i<5;i++){
  const x=l.x+l.u*i/5,top=l.barY+barH*.12,height=barH*.77;
  c.fillStyle='#087775';c.fillRect(x-l.u*.0015,top,l.u*.002,height);
  c.fillStyle='#39beb6';c.fillRect(x+l.u*.0005,top,l.u*.002,height);
 }
 for(let n=0;n<5;n++){if(n===2)continue;const name=TABS[n],b=[l.x+n*l.u*.2,l.barY,l.u*.2,barH];contain(c,a['icons/'+(name==='rating'?'ranking':name)],inset(b,.15,.1,.7,.79));}
 draw(c,a['panels/active-lens'],l.lens);
 containCenteredArt(c,a['icons/home'],inset(l.lens,.125,.06,.75,.62));
 ink(c,LABELS[2],l.lens[0]+l.lens[2]/2,l.lens[1]+l.lens[3]*.815,l.u*.040,l.lens[2]*.87);
}
function paintIsland(c,a,l,state){
 const b=l.islandCard,[x,y,w,h]=b;c.save();round(c,b,l.u*.035);c.fillStyle='rgba(7,65,75,.90)';c.fill();c.strokeStyle='#56dfc8';c.lineWidth=2;c.stroke();
 ink(c,'Остров',x+w/2,y+h*.2,l.u*.067,w*.9);
 ink(c,state.title,x+w/2,y+h*.45,l.u*.038,w*.92);
 const p=inset(b,.12,.62,.76,.12);round(c,p,p[3]/2);c.fillStyle='#063b42';c.fill();
 const ratio=clamp(Number(state.completedChapters)||0,0,6)/6;if(ratio){round(c,[p[0],p[1],p[2]*ratio,p[3]],p[3]/2);c.fillStyle='#71dc50';c.fill();}
 ink(c,'Главы '+clamp(Number(state.completedChapters)||0,0,6)+'/6',x+w/2,y+h*.86,l.u*.036,w*.95);c.restore();
}
export async function createAdventureCraftedHome(canvas,world){
 if(!WORLDS.includes(world))throw Error('Unknown V3 world');
 const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('V3 Canvas unavailable');
 const name=worldFile(world);
 const list=[...fixed,'backgrounds/'+name,'foreground/'+name];
 const assets=Object.fromEntries(await Promise.all(list.map(async key=>[key,await image(imageUrl(key))])));
 let view='puzzle',l,viewport,state,last='',dirty=true,disposed=false,lost=false,profile={};
 let wanted=readAppearance();const loaded={};
 // The rounded game typeface is already bundled; repaint when WebKit finishes
 // loading it, without blocking the first home-screen frame.
 if(document.fonts?.load){
  document.fonts.load('900 20px "Makar Sapphire Soft"','Главная Задания События 0123456789').then(()=>{if(!disposed)dirty=true;}).catch(()=>{});
 }
 // Only current chapter and chosen appearance are decoded. Other portraits
 // are loaded by the chooser when it opens, not with the game.
 await Promise.all(['avatar','banner'].map(async kind=>{loaded[kind]=wanted[kind];profile[kind]=await image(appearanceUrl(kind,wanted[kind]));}));
 const markLost=()=>{lost=true;};canvas.addEventListener('contextlost',markLost);
 function syncAppearance(){
  wanted=state?cleanAppearance(state.avatarId,state.bannerId):readAppearance();
  for(const kind of ['avatar','banner']){
   const id=wanted[kind];if(loaded[kind]===id)continue;
   loaded[kind]=id;
   image(appearanceUrl(kind,id)).then(im=>{if(!disposed&&loaded[kind]===id){profile[kind]=im;dirty=true;}}).catch(()=>{if(loaded[kind]===id)delete loaded[kind];});
  }
 }
 function redraw(force=false){
  if(disposed||lost)throw Error('V3 Home disposed');
  if(!l||!state)return false;
  syncAppearance();
  const key=JSON.stringify([state,view,wanted]);
  if(!dirty&&!force&&last===key)return false;
  ctx.setTransform(viewport.sx,0,0,viewport.sy,0,0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.clearRect(0,0,l.w,l.h);
  const bg=assets['backgrounds/'+name];drawSceneArt(ctx,bg,coverRect(bg.width,bg.height,l.w,l.h));
  if(view==='puzzle'){paintPuzzle(ctx,l,state);drawSceneArt(ctx,assets['foreground/'+name],l.fg);}
  if(state.showDock!==false){
   paintTop(ctx,assets,l,state,profile,view);
   if(view==='island')paintIsland(ctx,assets,l,state);
   const b=l.chapter;
   round(ctx,b,b[3]/2);ctx.fillStyle='rgba(5,70,78,.78)';ctx.fill();
   contain(ctx,assets['icons/puzzle'],inset(b,.07,.12,.25,.76));
   ink(ctx,(state.regions?.length||0)+'/'+scenePieceCount(state.chapter),b[0]+b[2]*.63,b[1]+b[3]/2,l.u*.027,b[2]*.61);
   paintAction(ctx,assets,l,state,'tasks','Задания');paintAction(ctx,assets,l,state,'events','События');paintPlay(ctx,assets,l,state);paintDock(ctx,assets,l,state);
  }
  last=key;dirty=false;return true;
 }
 return {
  resize(w,h,safe,dpr=1){
   const next=layout(w,h,safe),q=Math.min(Math.max(1,dpr||1),3,Math.sqrt(3200000/(w*h)));
   const cw=Math.max(1,Math.round(w*q)),ch=Math.max(1,Math.round(h*q)),key=JSON.stringify([w,h,safe,cw,ch]);
   if(viewport?.key===key)return false;
   canvas.width=cw;canvas.height=ch;l=next;viewport={sx:cw/w,sy:ch/h,key};return redraw(true);
  },
  setState(next){state=next;return redraw();},
  setView(next){if(next!=='puzzle'&&next!=='island'||next===view)return false;view=next;dirty=true;return redraw();},
  animate(){return dirty?redraw():false;},
  hitBoxes(){return l?l.hits:[];},
  capturePuzzlePiece(id){
   if(!l||!state)return;
   if(view!=='puzzle'){view='puzzle';dirty=true;}
   const bg=assets['backgrounds/'+name],b=coverRect(bg.width,bg.height,l.w,l.h),sx=l.w/REF_W,sy=l.h/REF_H;
   const art=captureScenePiece({images:{landscape:bg},assets:{landscape:{rect:[b[0]/sx,b[1]/sy,b[2]/sx,b[3]/sy]}}},id,state.chapter,(w,h)=>{const piece=Object.assign(document.createElement('canvas'),{width:w,height:h});applySceneGrade(piece.getContext('2d'));return piece;});
   if(!art)return;return {canvas:art.canvas,x:(art.x+art.width/2)*sx,y:(art.y+art.height/2)*sy,width:art.width*sx,height:art.height*sy};
  },
  completionPictureArt(){
   if(!l||!state)return;const [x,y,w,h]=scenePuzzleGeometry(state.chapter).box,sx=l.w/REF_W,sy=l.h/REF_H;
   const badge=Object.assign(document.createElement('canvas'),{width:760,height:170}),c=badge.getContext('2d');draw(c,assets['buttons/play-base'],[0,0,760,170]);ink(c,'Картина собрана!',380,85,45,650);
   return {badge,bounds:{x:x*sx,y:y*sy,width:w*sx,height:h*sy}};
  },
  destroy(){if(disposed)return;disposed=true;canvas.removeEventListener('contextlost',markLost);profile={};for(const key of Object.keys(assets))delete assets[key];canvas.width=1;canvas.height=1;}
 };
}


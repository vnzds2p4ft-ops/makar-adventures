// V3 Home: approved independently generated art and real game state.
// The original scene module still owns puzzle paths, order and capture math.
import {scenePiecePath,sceneLockedSeams,scenePieceCount,captureScenePiece,scenePuzzleGeometry} from '../scene/scene.mjs';
import {WORLDS,TABS,LABELS,worldFile,coverRect,layout} from './layout.mjs';
import {readAppearance,cleanAppearance,appearanceUrl} from './appearance.mjs';
const REF_W=941,REF_H=1672;
const fixed=['panels/top-hud','panels/bottom-nav','panels/active-lens','panels/toggle-track','panels/toggle-thumb','buttons/side-base','buttons/play-base','buttons/settings-base','icons/coin','icons/heart','icons/settings','icons/puzzle','icons/island','icons/tasks','icons/events','icons/map','icons/ranking','icons/home','icons/team','icons/shop'];
const imageUrl=name=>new URL('assets/'+name+'.webp',import.meta.url).href;
const image=url=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('V3 missing asset: '+url));im.src=url;});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const rect=(x,y,w,h)=>[x,y,w,h];
function draw(c,img,b){if(img)c.drawImage(img,...b);}
function contain(c,img,[x,y,w,h]){
 if(!img)return;const s=Math.min(w/img.width,h/img.height);draw(c,img,[x+(w-img.width*s)/2,y+(h-img.height*s)/2,img.width*s,img.height*s]);
}
function round(c,[x,y,w,h],radius){c.beginPath();c.roundRect(x,y,w,h,Math.min(radius,w/2,h/2));}
function masked(c,img,b,r){
 if(!img)return;c.save();round(c,b,r);c.clip();draw(c,img,coverRect(img.width,img.height,b[2],b[3],b[0],b[1]));c.restore();
}
function ink(c,value,x,y,size,maxWidth,color='#fff9df',stroke='#07504f'){
 c.save();c.font='900 '+Math.max(9,size)+'px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.strokeStyle=stroke;c.lineWidth=Math.max(1,size*.12);c.strokeText(String(value),x,y,maxWidth);c.fillStyle=color;c.fillText(String(value),x,y,maxWidth);c.restore();
}
const mid=b=>[b[0]+b[2]/2,b[1]+b[3]/2];
const inset=(b,x,y,w,h)=>[b[0]+b[2]*x,b[1]+b[3]*y,b[2]*w,b[3]*h];
function press(c,state,name,b,fn){
 c.save();if(state.pressed===name){const [x,y]=mid(b);c.translate(x,y);c.scale(.97,.97);c.translate(-x,-y);}fn();c.restore();
}
function paintPuzzle(c,l,state){
 // Preserve saved IDs, piece geometry, first-win receipts and exact destination.
 // The new scene remains bright; uncollected pieces have a restrained veil.
 const chapter=state.chapter,open=new Set(state.regions||[]),total=scenePieceCount(chapter);
 if(open.size>=total)return;
 c.save();c.scale(l.w/REF_W,l.h/REF_H);
 c.save();c.beginPath();for(let i=0;i<total;i++)if(!open.has(i))scenePiecePath(c,i,chapter);c.clip();
 c.fillStyle='rgba(38,81,90,.12)';c.fillRect(0,0,REF_W,REF_H);c.restore();
 c.beginPath();sceneLockedSeams(c,chapter,open);c.strokeStyle='rgba(12,75,82,.22)';c.lineWidth=1.7;c.stroke();
 c.restore();
}
function paintTop(c,a,l,state,profile,view){
 draw(c,a['panels/top-hud'],l.hud);
 masked(c,profile.avatar,l.avatar,l.u*.028);
 masked(c,profile.banner,l.banner,l.u*.015);
 const cw=l.coinWell,lw=l.lifeWell,u=l.u;
 contain(c,a['icons/coin'],inset(cw,.02,.14,.30,.68));ink(c,state.coins,cw[0]+cw[2]*.65,cw[1]+cw[3]*.5,u*.041,cw[2]*.61);
 contain(c,a['icons/heart'],inset(lw,0,.12,.54,.76));ink(c,state.unlimitedLives?'∞':state.lives,lw[0]+lw[2]*.79,lw[1]+lw[3]*.5,u*.049,lw[2]*.42);
 press(c,state,'gear',l.gear,()=>{draw(c,a['buttons/settings-base'],l.gear);contain(c,a['icons/settings'],inset(l.gear,.18,.18,.64,.64));});
 const t=l.toggle;draw(c,a['panels/toggle-track'],t);
 draw(c,a['panels/toggle-thumb'],inset(t,view==='island'?.49:.02,.07,.49,.86));
 contain(c,a['icons/puzzle'],inset(t,.115,.12,.27,.76));contain(c,a['icons/island'],inset(t,.615,.12,.27,.76));
}
function paintAction(c,a,l,state,name,label){
 const b=l[name];press(c,state,name,b,()=>{
  draw(c,a['buttons/side-base'],b);
  contain(c,a['icons/'+name],inset(b,.235,.09,.53,.55));
  ink(c,label,b[0]+b[2]/2,b[1]+b[3]*.79,l.u*.032,b[2]*.90);
 });
}
function paintPlay(c,a,l,state){
 const b=l.play;press(c,state,'play',b,()=>{
  draw(c,a['buttons/play-base'],b);
  ink(c,'Играть',b[0]+b[2]/2,b[1]+b[3]*.35,l.u*.065,b[2]*.83,'#fff9df','#215e08');
  ink(c,'Уровень '+state.level,b[0]+b[2]/2,b[1]+b[3]*.70,l.u*.041,b[2]*.85,'#fff9df','#215e08');
 });
}
function paintDock(c,a,l,state){
 const barH=l.usableBottom-l.barY;c.fillStyle='#00848c';c.fillRect(l.x,l.barY,l.u,l.h-l.barY);
 c.save();c.beginPath();c.rect(l.x,l.barY,l.u,l.h-l.barY);c.clip();draw(c,a['panels/bottom-nav'],[l.x-l.u*.025,l.barY,l.u*1.05,l.h-l.barY]);c.restore();
 for(let n=0;n<5;n++){if(n===2)continue;const name=TABS[n],b=[l.x+n*l.u*.2,l.barY,l.u*.2,barH];contain(c,a['icons/'+(name==='rating'?'ranking':name)],inset(b,.15,.1,.7,.79));}
 draw(c,a['panels/active-lens'],[l.lens[0],l.lens[1],l.lens[2],l.h-l.lens[1]]);
 contain(c,a['icons/home'],inset(l.lens,.125,.05,.75,.64));
 ink(c,LABELS[2],l.lens[0]+l.lens[2]/2,l.lens[1]+l.lens[3]*.84,l.u*.040,l.lens[2]*.92);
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
  ctx.setTransform(viewport.sx,0,0,viewport.sy,0,0);ctx.clearRect(0,0,l.w,l.h);
  const bg=assets['backgrounds/'+name];draw(ctx,bg,coverRect(bg.width,bg.height,l.w,l.h));
  if(view==='puzzle'){paintPuzzle(ctx,l,state);draw(ctx,assets['foreground/'+name],l.fg);}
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
   const next=layout(w,h,safe),q=Math.min(Math.max(1,dpr||1),3,Math.sqrt(1600000/(w*h)));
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
   const art=captureScenePiece({images:{landscape:bg},assets:{landscape:{rect:[b[0]/sx,b[1]/sy,b[2]/sx,b[3]/sy]}}},id,state.chapter);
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

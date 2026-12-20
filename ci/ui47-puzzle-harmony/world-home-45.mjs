// Lightweight later-world Home. No Atlantis manifest, masks, legacy canvases,
// game assets or world atlas are decoded by this renderer.
import {loadOriginalFont,labels} from './atlantis-typography.mjs';
import {home43Layout,cover43Dimensions} from './home-43-layout.mjs';
import {jigsawPath45,jigsawBounds45,worldPictureBox45,puzzleRows46,jigsawLockedSeams47} from './world-jigsaw-45.mjs';
const W=709;
const home=new URL('../author-ui-harmony/home43/',import.meta.url);
const assets=new URL('./assets/',import.meta.url);
const url=(base,path)=>new URL(path,base).href;
const load=src=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('World Home asset unavailable: '+src));i.src=src;});
const makeCanvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
function rounded(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,Math.min(r,w/2,h/2));}
function panel(c,x,y,w,h,r,t,b,edge){
 if(w<=0||h<=0)return;c.save();rounded(c,x,y,w,h,r);const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,t);g.addColorStop(1,b);c.fillStyle=g;c.fill();c.lineWidth=2.6;c.strokeStyle=edge;c.stroke();c.restore();
}
function fit(c,img,x,y,w,h){if(!img)return false;const k=Math.min(w/img.width,h/img.height),iw=img.width*k,ih=img.height*k;c.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih);return true;}
function strip(c,i,x,y,w,h){
 if(!i)return false;const a=Math.round(i.width*.28),b=Math.min(w*.32,a*h/i.height);
 c.drawImage(i,0,0,a,i.height,x,y,b,h);c.drawImage(i,a,0,i.width-2*a,i.height,x+b,y,w-2*b,h);c.drawImage(i,i.width-a,0,a,i.height,x+w-b,y,b,h);return true;
}
function txt(c,value,x,y,max,size,color,shadow=false){
 c.save();c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';let font=size;
 const s=String(value??'');c.font='900 '+font+'px "Makar Adventure Ultra Puffy",system-ui';
 const measured=c.measureText(s).width;if(measured>max)font=Math.max(12,font*max/measured);c.font='900 '+font+'px "Makar Adventure Ultra Puffy",system-ui';
 if(shadow){c.strokeStyle='#49240d';c.lineWidth=Math.max(1.6,font*.055);c.strokeText(s,x,y+1);}
 c.fillStyle=color;c.fillText(s,x,y);c.restore();
}
function cover(c,img,x,y,w,h){const crop=cover43Dimensions(img.width,img.height,w,h);c.drawImage(img,...crop,x,y,w,h);}
export async function createWorldHome45({canvas,fontUrl,worldArtUrl,worldChapter=1,initialState={},geometry}){
 await loadOriginalFont(fontUrl);
 const pieceTotal=puzzleRows46(worldChapter+1)*5,total=pieceTotal+5;
 const sceneUrl=worldChapter===1?url(new URL('../adventure-art/',import.meta.url),'jungle.webp'):worldChapter===2?url(new URL('../author-ui-harmony/world45/',import.meta.url),'safari-bg.png'):null;
 const [original,scene]=await Promise.all([load(worldArtUrl),sceneUrl?load(sceneUrl).catch(()=>null):Promise.resolve(null)]);
 const artScale=Math.min(1,960/original.height),cw=Math.round(original.width*artScale),ch=Math.round(original.height*artScale);
 const color=makeCanvas(cw,ch),gray=makeCanvas(cw,ch),pictureLayer=makeCanvas(cw,ch),gc=gray.getContext('2d',{willReadFrequently:true});
 color.getContext('2d').drawImage(original,0,0,cw,ch);gc.drawImage(color,0,0);
 const pixels=gc.getImageData(0,0,cw,ch);for(let i=0;i<pixels.data.length;i+=4){const d=pixels.data,l=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];d[i]=d[i+1]=d[i+2]=l;}gc.putImageData(pixels,0,0);
 const paths={wallet:url(home,'wallet-43.webp'),banner:url(home,'banner-43.webp'),action:url(home,'action-43.webp'),play:url(home,'play-43.webp'),events:url(home,'calendar-43.webp'),parchment:url(new URL('../author-ui-harmony/',import.meta.url),'parchment-41.webp'),treasure:url(new URL('../premium-shop/author-v1/ui/',import.meta.url),'standard-chest.webp'),
 avatar:url(assets,'A_Top_UI/J1_A09_avatar_portrait.png'),avatarFrame:url(assets,'Author_UI_2_1/A06_avatar_frame.webp'),coins:url(assets,'Author_UI_2_1/J1_A10_coin_M.webp'),lives:url(assets,'Author_UI_2_1/J1_A11_heart_empty.webp'),gems:url(assets,'Author_UI_2_1/J1_A12_purple_diamond.webp'),settings:url(assets,'Author_UI_2_1/A07_settings_base.webp'),gear:url(assets,'Author_UI_2_1/A08_settings_gear.webp'),star:url(assets,'Author_UI_2_1/B05_progress_gold_star.webp'),tasks:url(assets,'F_Main_Navigation_Icons/F01_tasks_parchment.png'),tournament:url(assets,'F_Main_Navigation_Icons/F02_tournament_trophy.png')};
 const art={};const entries=Object.entries(paths);
 for(let i=0;i<entries.length;i+=4)await Promise.all(entries.slice(i,i+4).map(async ([name,src])=>{art[name]=await load(src).catch(()=>null);}));
 let state={lang:'ru',progress:0,maxProgress:total,worldRegions:[],revealed:[],coins:0,gems:0,lives:5,difficulty:'green',...initialState};
 let geo,lay,box,disposed=false,ctx=canvas.getContext('2d',{alpha:false});
 if(!ctx)throw Error('World Home canvas unavailable');
 // One bounded art surface lets the soft perimeter blend into the scenery,
 // without affecting the UI, puzzle geometry or the original approved image.
 const pc=pictureLayer.getContext('2d');
 let paintingKey='';
 function painting(){
   const [x,y,w,h]=box,localBox=[0,0,cw,ch];
   const open=new Set((state.worldRegions||[]).filter(id=>Number.isInteger(id)&&id>=0&&id<pieceTotal));
   const key=[...open].sort((a,b)=>a-b).join(',')+'|'+w.toFixed(2);
   if(key!==paintingKey){
     paintingKey=key;
     pc.clearRect(0,0,cw,ch);
     pc.drawImage(open.size===pieceTotal?color:gray,0,0,cw,ch);
     if(open.size>0&&open.size<pieceTotal){
       pc.save();pc.beginPath();for(const id of open)jigsawPath45(pc,id,localBox,worldChapter+1);pc.clip();
       pc.drawImage(color,0,0,cw,ch);pc.restore();
     }
     // A single low-contrast, hairline seam — no white highlight, bevel or
     // repeated stroke on shared edges. Finished pieces are entirely clean.
     if(open.size<pieceTotal){
       pc.save();pc.beginPath();jigsawLockedSeams47(pc,localBox,worldChapter+1,open);
       pc.lineJoin='round';pc.lineCap='round';pc.lineWidth=1.15*cw/w;
       pc.strokeStyle='rgba(20,30,25,0.19)';pc.stroke();pc.restore();
     }
     // No metallic frame and no sharp rectangular border. Retain full native
     // proportions and feather only peripheral scenery, never Makar/Buddy.
     pc.save();pc.globalCompositeOperation='destination-in';
     const horizontal=pc.createLinearGradient(0,0,cw,0);
     horizontal.addColorStop(0,'#ffffff00');horizontal.addColorStop(.046,'#ffffffff');
     horizontal.addColorStop(.954,'#ffffffff');horizontal.addColorStop(1,'#ffffff00');
     pc.fillStyle=horizontal;pc.fillRect(0,0,cw,ch);
     const vertical=pc.createLinearGradient(0,0,0,ch);
     vertical.addColorStop(0,'#ffffff00');vertical.addColorStop(.027,'#ffffffff');
     vertical.addColorStop(.973,'#ffffffff');vertical.addColorStop(1,'#ffffff00');
     pc.fillStyle=vertical;pc.fillRect(0,0,cw,ch);pc.restore();
   }
   ctx.drawImage(pictureLayer,x,y,w,h);
 }
 function wallet(d,names){
   const {top,titleY,progressY}=lay;
   if(!strip(ctx,art.wallet,48,top+3,649,75))panel(ctx,48,top+3,649,75,35,'#95613a','#4d2916','#e9be7e');
   fit(ctx,art.avatar,23,top+4,77,77);fit(ctx,art.avatarFrame,15,top-5,92,92);
   for(const {name,box:[x,y,w,h]} of lay.hud.filter(a=>['coins','lives','gems'].includes(a.name))){
     panel(ctx,x,y+2,w,h-4,25,'#633b21','#351b0d','#ba8044');
     fit(ctx,art[name],x+8,y+7,43,43);
     const value=name==='coins'&&Number.isFinite(state.coins)&&state.coins<10000?String(state.coins):names[name];
     txt(ctx,value,x+53+(w-61)/2,y+h/2,w-63,29,'#fff4da',true);
   }
   fit(ctx,art.settings,625,top+11,53,53);fit(ctx,art.gear,640,top+26,23,23);
   if(art.banner)ctx.drawImage(art.banner,64,titleY-5,581,100);else panel(ctx,64,titleY,581,82,20,'#ffebbd','#d8ab64','#c09151');
   txt(ctx,names.world,354,titleY+34,478,41,'#573018');
   if(!strip(ctx,art.wallet,145,progressY,419,53))panel(ctx,145,progressY,419,53,25,'#8b572b','#492410','#edc57a');
   fit(ctx,art.star,156,progressY+5,42,42);panel(ctx,204,progressY+12,253,28,14,'#43260e','#2b1a0d','#96602b');
   if(d.progress>0){const w=249*d.progress/d.pmax;panel(ctx,206,progressY+14,w,24,12,'#c7f85a','#54a817','#9ada38');}
   txt(ctx,names.progress,509,progressY+27,85,28,'#fff4dc',true);
 }
 function actions(names){
   const treasure=({en:'Treasures',uk:'Скарби',ua:'Скарби'})[state.lang]||'Сокровища';
   for(const {name,box:[x,y,w,h]} of lay.actions){
     if(name==='play'){
       const fills=state.difficulty==='orange'?['#ffc56a','#c4631c']:state.difficulty==='yellow'?['#ffe29a','#bd851f']:['#37cdb0','#07786b'];
       panel(ctx,x+4,y+8,w-8,h-11,49,'#956023','#5d310f','#8d4d11');panel(ctx,x+12,y+13,w-24,h-28,42,...fills,'#f6d685');
       strip(ctx,art.play,x,y,w,h);
       const ax=x+100,ay=y+h/2;ctx.save();ctx.beginPath();ctx.moveTo(ax-16,ay-24);ctx.quadraticCurveTo(ax-20,ay-26,ax-20,ay-17);ctx.lineTo(ax-20,ay+17);ctx.quadraticCurveTo(ax-20,ay+26,ax-12,ay+22);ctx.lineTo(ax+25,ay+4);ctx.quadraticCurveTo(ax+31,ay,ax+25,ay-4);ctx.closePath();const g=ctx.createLinearGradient(0,ay-25,0,ay+25);g.addColorStop(0,'#fff5ab');g.addColorStop(1,'#e8a026');ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#af6817';ctx.lineWidth=2;ctx.stroke();ctx.restore();
       txt(ctx,names.play+(state.level?' '+state.level:''),x+w*.60,ay,w*.64,40,'#fff4df',true);continue;
     }
     if(art.action)ctx.drawImage(art.action,x,y+13,w,h-12);else panel(ctx,x,y+13,w,h-12,24,'#92552a','#522b13','#ebc577');
     fit(ctx,art[name],x+28,y-1,w-56,80);
     txt(ctx,name==='treasure'?treasure:names[name],x+w/2,y+95,w-24,22,'#fff4dc',true);
   }
 }
 function paint(){
   if(disposed||!geo)return;
   ctx.setTransform(canvas.width/W,0,0,canvas.height/geo.logicalHeight,0,0);
   // Scene stays in native aspect; no stretched parrot/header or gray sidebars.
   if(scene)cover(ctx,scene,0,0,W,lay.panelTop+12);
   else {
     // Carry the chapter colors around the painting without duplicating Makar.
     const palette=({3:['#3f8892','#284d32'],4:['#e3bd77','#98602f'],5:['#9bcfe7','#38587b']})[worldChapter]||['#467d59','#234c36'];
     const wash=ctx.createLinearGradient(0,0,0,lay.panelTop);wash.addColorStop(0,palette[0]);wash.addColorStop(1,palette[1]);ctx.fillStyle=wash;ctx.fillRect(0,0,W,lay.panelTop+12);
     const hh=lay.progressY+56,sh=original.height*.16;ctx.drawImage(original,0,0,original.width,sh,0,0,W,hh);
   }
   const shade=ctx.createLinearGradient(0,0,0,lay.progressY+56);shade.addColorStop(0,'#102c2860');shade.addColorStop(1,'#16392800');ctx.fillStyle=shade;ctx.fillRect(0,0,W,lay.progressY+56);
   painting();
   const ph=geo.logicalHeight-lay.panelTop;ctx.fillStyle='#eecf93';ctx.fillRect(0,lay.panelTop,W,ph);
   if(art.parchment){const sh=Math.min(art.parchment.height,ph*art.parchment.width/W);ctx.drawImage(art.parchment,0,art.parchment.height-sh,art.parchment.width,sh,0,lay.panelTop,W,ph);}
   const d=labels(state),names=Object.fromEntries(d.slots.map(([id,v])=>[id,v]));wallet(d,names);actions(names);return geo;
 }
 function resize(w,h,insets={},ratio=1){
   if(disposed)throw Error('World Home disposed');geo=geometry(w,h,insets);lay=home43Layout(geo);lay.gallery={name:'gallery',box:[64,lay.titleY,581,131]};box=worldPictureBox45(lay,cw,ch);
   // A bounded canvas limits CPU/GPU memory on Safari, irrespective of devicePixelRatio.
   const r=Math.min(ratio,2,Math.sqrt(1700000/(w*h)));canvas.width=Math.max(1,Math.round(w*r));canvas.height=Math.max(1,Math.round(h*r));if(canvas.style){canvas.style.width=w+'px';canvas.style.height=h+'px';}paint();return geo;
 }
 function setState(next){state={...state,...next};return paint();}
 function capturePuzzlePiece(id){
   if(!box||!Number.isInteger(id)||id<0||id>=pieceTotal||disposed)return null;
   const [x,y,w,h]=jigsawBounds45(id,box,worldChapter+1),r=Math.min(2.2,320/Math.max(w,h)),out=makeCanvas(Math.ceil(w*r),Math.ceil(h*r)),c=out.getContext('2d');
   c.scale(r,r);c.translate(-x,-y);c.save();c.beginPath();jigsawPath45(c,id,box,worldChapter+1);c.clip();c.drawImage(color,...box);c.restore();c.beginPath();jigsawPath45(c,id,box,worldChapter+1);c.lineWidth=1.15;c.strokeStyle='rgba(20,30,25,0.19)';c.stroke();
   return {canvas:out,x:(x+w/2)*geo.scale,y:(y+h/2)*geo.scale,width:w*geo.scale,height:h*geo.scale};
 }
 function destroy(){if(disposed)return;disposed=true;color.width=gray.width=pictureLayer.width=1;color.height=gray.height=pictureLayer.height=1;canvas.width=canvas.height=1;for(const key of Object.keys(art))delete art[key];ctx=null;}
 return {resize,setState,hitBoxes:()=>lay?[...lay.hud,lay.gallery,...lay.actions]:[],capturePuzzlePiece,completionPictureArt:()=>null,getState:()=>({...state}),getGeometry:()=>geo,destroy};
}

/* AUTHOR_WORLD_ART_46 */

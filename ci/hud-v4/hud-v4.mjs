// Approved A V4 art: 1260px reference coordinates, independent PNGs and real state.
export const BANNER_OPENING=Object.freeze([742,75,474,146]);
const AVATAR_TOP=-16, AVATAR_BOTTOM=223;
const AVATAR_CENTER=634;
export const HUD_ASSETS=['frame','counter','coin','plus','heart','banner','gear'].map(n=>'hud-v4/'+n);
export function hudLayoutV4(l){
 const q=l.u/1260,originX=l.x,originY=Math.max(l.top+4-AVATAR_TOP*q,l.hud[1]-5*q);
 const at=(x,y,w,h)=>[originX+x*q,originY+y*q,w*q,h*q];
 const avatar=at(518,14,230,246),avatarArtwork=at(545,45,178,178);
 const avatarHit=at(518,AVATAR_TOP,230,260-AVATAR_TOP);
 const banner=at(...BANNER_OPENING),gear=at(1110,159,113,115);
 const coinWell=at(49,96,240,111),lifeWell=at(293,102,217,92);
 const bannerHit=at(749,75,350,146);
 const hud=at(22,AVATAR_TOP,1216,274-AVATAR_TOP),shell=at(22,46,1216,200);
 const topKeys=new Set(['avatar','banner','coinWell','gemWell','lifeWell','gear']);
 const hits=[{name:'avatar',box:avatarHit},{name:'banner',box:bannerHit},{name:'coinWell',box:coinWell},{name:'lifeWell',box:lifeWell},{name:'gear',box:gear},...l.hits.filter(h=>!topKeys.has(h.name))];
 // Keep page selectors under the gear, with at least 12 reference px of clear space.
 const toggleY=Math.max(l.toggle[1],originY+286*q),dy=toggleY-l.toggle[1];
 const toggle=[l.toggle[0],toggleY,l.toggle[2],l.toggle[3]];
 for(const h of hits)if(h.name==='puzzleView'||h.name==='islandView')h.box=[h.box[0],h.box[1]+dy,h.box[2],h.box[3]];
 return {...l,hudV4:true,hudOrigin:[originX,originY],hudScale:q,hud,shell,avatar,avatarHit,avatarArtwork,banner,bannerHit,bannerCut:0,gear,coinWell,lifeWell,gemWell:null,levelBadge:null,toggle,hits};
}
function fitText(c,text,x,y,size,maxWidth,white=false){
 c.save();c.font='900 '+size+'px "Makar Sapphire Soft", "M PLUS Rounded 1c", Arial, sans-serif';c.textAlign='center';c.textBaseline='alphabetic';c.lineJoin='round';
 const val=String(text),m=c.measureText(val);
 y+=(Number.isFinite(m.actualBoundingBoxAscent)?(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2:0);
 c.strokeStyle=white?'#ae091d':'#ffffff';c.lineWidth=white?3:2;c.strokeText(val,x,y,maxWidth);
 c.fillStyle=white?'#ffffff':'#281568';c.fillText(val,x,y,maxWidth);c.restore();
}
// Static and animated banner openings use the very same path. The scene
// touches the outside of the avatar rim; never paint an extra cyan separator.
export function bannerOpeningPath(c,x,y,w,h){
 const r=w*49/474,t=h*47/146;
 c.beginPath();c.moveTo(x,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+t);
 c.lineTo(x+w,y+h-t);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);c.lineTo(x,y+h);c.closePath();
}
// Asset-native chroma key: only the top of the original portrait is used
// outside the plate. No face alteration, rectangular background or frame-time
// filter. WeakMap releases the cached small canvas with the decoded image.
const headCache=new WeakMap();
export function avatarHeadLayer(img,makeCanvas=()=>document.createElement('canvas')){
 if(!img)return null;if(headCache.has(img))return headCache.get(img);
 let result=null;
 try{
  const w=192,h=80,side=Math.min(img.width,img.height),sx=(img.width-side)/2,sy=(img.height-side)/2;
  const layer=makeCanvas();layer.width=w;layer.height=h;
  const z=layer.getContext('2d',{willReadFrequently:true});
  z.drawImage(img,sx,sy,side,side*h/w,0,0,w,h);
  const im=z.getImageData(0,0,w,h),d=im.data;
  const clamp=v=>Math.min(1,Math.max(0,v));
  let first=h;
  for(let y=0;y<h;y++){
   let solids=0;
   for(let x=0;x<w;x++){
    const i=(y*w+x)*4,r=d[i],g=d[i+1],b=d[i+2],chroma=Math.min(g-r,b-r);
    const opacity=1-clamp((chroma-20)/24)*clamp((b-108)/38);
    d[i+3]=Math.round(d[i+3]*opacity);
    if(d[i+3]>220)solids++;
   }
   if(solids>=3&&first===h)first=y;
  }
  z.putImageData(im,0,0);
  if(first<h)result={layer,top:first/w};
 }catch{/* A portrait remains usable even if a canvas readback is unavailable. */}
 headCache.set(img,result);return result;
}
export function avatarPlacement(topFraction){
 const top=Math.max(0,Math.min(.18,topFraction)),size=(AVATAR_BOTTOM-AVATAR_TOP)/(1-top);
 return [AVATAR_CENTER-size/2,AVATAR_BOTTOM-size,size,size];
}
// Violet enamel: independent dark lip, pale rim, inner recess, and shaded
// face. Use for page buttons, puzzle progress and the emergency canvas dock.
export function paintHudV4Button(c,b,radius,u,active=false,flat=false){
 const [x,y,w,h]=b,edge=Math.min(w,h)*.095;
 const fill=(i,stops)=>{
  c.beginPath();c.roundRect(x+i,y+i,w-2*i,h-2*i,Math.max(1,radius-i));
  const g=c.createLinearGradient(x,y+i,x,y+h-i);
  for(const [p,color] of stops)g.addColorStop(p,color);
  c.fillStyle=g;c.fill();
 };
 c.save();
 if(!flat){c.shadowColor='rgba(30,8,66,.48)';c.shadowBlur=u*.009;c.shadowOffsetY=u*.005;}
 fill(0,[[0,'#5724a1'],[.55,'#3d1485'],[1,'#24075f']]);
 c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0;
 fill(edge*.17,[[0,'#e8d6ff'],[.17,'#ae87ff'],[.44,'#8750e8'],[.83,'#6432c6'],[1,'#ba99ff']]);
 fill(edge*.75,[[0,'#3c1285'],[.5,'#5020a8'],[1,'#d1b6ff']]);
 fill(edge,active?[[0,'#be9cf9'],[.38,'#9b6ce7'],[1,'#7141c8']]:[[0,'#9768e8'],[.45,'#7544cb'],[1,'#502399']]);
 c.restore();
}
export function paintHudV4(c,a,l,state,profile,crop){
 const [ox,oy]=l.hudOrigin,q=l.hudScale;
 c.save();c.translate(ox,oy);c.scale(q,q);
 const draw=(k,x,y,w,h)=>{const im=a['hud-v4/'+k];if(im)c.drawImage(im,x,y,w,h);};
 const pressed=(name,x,y,w,h,fn)=>{c.save();if(state.pressed===name){c.translate(x+w/2,y+h/2);c.scale(.97,.97);c.translate(-x-w/2,-y-h/2);}fn();c.restore();};
 draw('frame',22,14,1216,246.37168);
 draw('counter',52,109,237,78);draw('counter',345,109,165,78);
 const [bx,by,bw,bh]=BANNER_OPENING;
 c.save();bannerOpeningPath(c,bx,by,bw,bh);c.clip();
 if(profile.banner){const source=crop(profile.banner,bw/bh);c.drawImage(profile.banner,...source,bx,by,bw,bh);}
 else draw('banner',719,70,520,156);
 c.restore();
 // Preserve the approved frame and mask only the in-frame portrait. The
 // identical enlarged source transform is used for the transparent crown.
 const im=profile.avatar,head=avatarHeadLayer(im),placement=head?avatarPlacement(head.top):[545,45,178,178];
 if(im){c.save();c.beginPath();c.roundRect(545,45,178,178,35);c.clip();
  const side=Math.min(im.width,im.height);c.drawImage(im,(im.width-side)/2,(im.height-side)/2,side,side,...placement);c.restore();}
 if(profile.frame)c.drawImage(profile.frame,518,14,230,246);
 if(head){
  c.save();c.beginPath();c.rect(518,AVATAR_TOP,230,45-AVATAR_TOP);c.clip();
  const [dx,dy,size]=placement;c.drawImage(head.layer,dx,dy,size,size*head.layer.height/head.layer.width);
  c.restore();
 }
 pressed('coinWell',49,96,240,111,()=>{draw('coin',49,96,100,102.64);draw('plus',111,157,50,51.1);
  const coins=Number(state.coins);fitText(c,Number.isFinite(coins)?Math.max(0,Math.trunc(coins)).toLocaleString('ru-RU').replace(/\u00a0/g,' '):'0',216,148,32,130);});
 pressed('lifeWell',293,102,217,92,()=>{draw('heart',293,102,104,91.84);fitText(c,state.unlimitedLives?'∞':Math.max(0,Math.trunc(Number(state.lives)||0)),345,148,40,66,true);
  const full=Number(state.lives)>=5,remaining=state.lifeCountdown??state.lifeTimerText;
  const status=state.unlimitedLives?'∞':full?'Full':typeof remaining==='string'?remaining:' / 5';fitText(c,status,452,148,35,102);});
 pressed('gear',1110,159,113,115,()=>draw('gear',1110,159,113,114.88));
 c.restore();
}


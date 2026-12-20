// Home stage 1: one ready-made, smooth walnut body with three molded recesses.
// Design coordinates double as runtime resource hit targets.
export const hudSkin51=Object.freeze({
 wallet:[565,88],avatar:124,settings:72,
 wells:Object.freeze([[67,12,183,64],[254,12,139,64],[397,12,157,64]].map(Object.freeze))
});
function gradient(c,y,h,colors){
 const g=c.createLinearGradient(0,y,0,y+h);for(const [p,v] of colors)g.addColorStop(p,v);return g;
}
function rounded(c,x,y,w,h,r,fill,stroke=null,lw=1){
 c.beginPath();c.roundRect(x,y,w,h,Math.min(r,w/2,h/2));c.fillStyle=fill;c.fill();
 if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke();}
}
function disk(c,cx,cy,r,fill,stroke=null,lw=1){
 c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.fillStyle=fill;c.fill();
 if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke();}
}
// Drawn once into a transparent master PNG. The same routine is a fault-tolerant
// fallback so missing optional images cannot restore the old misaligned HUD.
export function walletSkin51(c){
 c.save();c.shadowColor='rgba(53,29,14,0.55)';c.shadowBlur=4;c.shadowOffsetY=3;
 rounded(c,4,5,557,77,39,'#6c3b20');c.shadowBlur=0;c.shadowOffsetY=0;
 rounded(c,3,3,559,78,39,gradient(c,3,78,[[0,'#e4b889'],[.12,'#b5835a'],[.5,'#8a5737'],[.89,'#744326'],[1,'#4f2b17']]),'#63371e',1.5);
 rounded(c,8,8,549,67,33,gradient(c,8,67,[[0,'#9b6848'],[.35,'#855334'],[1,'#774326']]),'rgba(255,223,174,.47)',1.6);
 // Inverse bevel: dark upper lip, a soft warm lower lip, unbroken walnut rails.
 for(const [x,y,w,h] of hudSkin51.wells){
  rounded(c,x,y,w,h,h/2,gradient(c,y,h,[[0,'#3c1c10'],[.15,'#542918'],[.7,'#784829'],[1,'#b18158']]));
  rounded(c,x+2.3,y+2.6,w-4.6,h-5.2,(h-5.2)/2,gradient(c,y,h,[[0,'#35190d'],[.19,'#4a2716'],[.52,'#5b321d'],[1,'#57301a']]));
 }
 c.restore();
}
export function avatarSkin51(c){
 const cx=62,cy=62;
 const ring=(r,inside,fill)=>{
  c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.moveTo(cx+inside,cy);c.arc(cx,cy,inside,0,Math.PI*2,true);
  c.fillStyle=fill;c.fill('evenodd');
 };
 c.save();
 c.shadowColor='rgba(60,27,8,.45)';c.shadowBlur=4;c.shadowOffsetY=2.5;
 ring(60,48.5,'#81471e');c.shadowBlur=0;c.shadowOffsetY=0;
 ring(59,48.5,gradient(c,3,118,[[0,'#fff1c7'],[.15,'#f4d28e'],[.48,'#c99857'],[.87,'#9f6028'],[1,'#713a16']]));
 ring(53.8,48.5,gradient(c,9,108,[[0,'#e8bc78'],[.42,'#c39a61'],[.75,'#ae7436'],[1,'#ffe4a5']]));
 ring(49.8,48.3,'#7b4823');
 c.restore();
}
export function settingsSkin51(c){
 const cx=36,cy=36;c.save();c.shadowColor='rgba(45,26,11,.5)';c.shadowBlur=3;c.shadowOffsetY=2;
 disk(c,cx,cy,33.5,'#865022');c.shadowBlur=0;c.shadowOffsetY=0;
 disk(c,cx,cy,33,gradient(c,3,66,[[0,'#ffe7a5'],[.2,'#e4b86d'],[.63,'#c08a41'],[1,'#88461c']]),'#8d4b21',1);
 disk(c,cx,cy,27,gradient(c,9,54,[[0,'#432513'],[.52,'#704124'],[1,'#955b30']]),'#b58046',1);
 c.beginPath();
 const points=8;for(let n=0;n<points*4;n++){
  const a=-Math.PI/2+n*Math.PI*2/(points*4),r=[18.4,18.4,14.2,14.2][n%4],x=cx+r*Math.cos(a),y=cy+r*Math.sin(a);
  if(n===0)c.moveTo(x,y);else c.lineTo(x,y);
 }
 c.closePath();c.moveTo(cx+6.5,cy);c.arc(cx,cy,6.5,0,Math.PI*2,true);
 c.fillStyle=gradient(c,16,40,[[0,'#fff1ba'],[.42,'#f4ce79'],[1,'#c58c3b']]);c.fill('evenodd');c.strokeStyle='#86501e';c.lineWidth=1.2;c.stroke();c.restore();
}
let font51;
export function loadHudFont51(){
 if(!font51)font51=(async()=>{
  try{
   const face=new FontFace('Makar HUD Rounded 51',`url("${new URL('../fonts/files/m-plus-rounded-1c-latin-900-normal.woff2',import.meta.url).href}")`,{weight:'900',style:'normal'});
   await face.load();document.fonts.add(face);await document.fonts.ready;
  }catch{return false;}return true;
 })();
 return font51;
}
function skin(c,img,draw,x,y,w,h,mw,mh){
 if(img){c.drawImage(img,x,y,w,h);return;}
 c.save();c.translate(x,y);c.scale(w/mw,h/mh);draw(c);c.restore();
}
function fit(c,a,x,y,w,h){
 if(!a)return;const im=a.image||a,[sx,sy,ex,ey]=a.crop||[0,0,im.width,im.height],sw=ex-sx,sh=ey-sy,k=Math.min(w/sw,h/sh);
 if(!(k>0))return;c.drawImage(im,sx,sy,sw,sh,x+(w-sw*k)/2,y+(h-sh*k)/2,sw*k,sh*k);
}
function amount(c,value,x,y,max,size){
 const v=String(value??'');c.save();c.textAlign='center';c.textBaseline='middle';
 const family='"Makar HUD Rounded 51","M PLUS Rounded 1c","Arial Rounded MT Bold",system-ui,sans-serif';
 c.font='900 '+size+'px '+family;const measured=c.measureText(v).width;
 if(measured>max)size*=max/measured;c.font='900 '+size+'px '+family;
 c.lineJoin='round';c.strokeStyle='#321a0d';c.lineWidth=Math.max(1.8,size*.055);c.strokeText(v,x,y+1.1);c.fillStyle='#fff5df';c.fillText(v,x,y);c.restore();
}
export function drawTopHud51(c,lay,state,art,names){
 const u=lay.density,[wx,wy,ww,wh]=lay.walletBox;
 skin(c,art.wallet51,walletSkin51,wx,wy,ww,wh,...hudSkin51.wallet);
 for(const {name,box:[x,y,w,h]} of lay.hud.slice(1,4)){
  const iw=59*u,ix=x+11*u,iy=y+(h-iw)/2;
  fit(c,art[name],ix,iy,iw,iw);
  const tx=ix+iw+8*u,tw=x+w-13*u-tx;
  const value=name==='coins'&&Number.isFinite(state.coins)&&state.coins<10000?String(state.coins):names[name];
  amount(c,value,tx+tw/2,y+h/2,tw,38*u);
 }
 // A larger close-up, clipped to the warm raised frame. No baked blue ring.
 const [ax,ay,aw,ah]=lay.hud[0].box,r=aw*48.8/124,cx=ax+aw/2,cy=ay+ah/2;
 c.save();c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.clip();c.fillStyle='#efc88b';c.fillRect(cx-r,cy-r,r*2,r*2);
 if(art.avatar){
  const im=art.avatar.image||art.avatar;
  const cropW=im.width*.82,cropH=im.height*.80;
  c.drawImage(im,(im.width-cropW)/2,0,cropW,cropH,cx-r,cy-r,r*2,r*2);
 }
 c.restore();
 skin(c,art.frame51,avatarSkin51,ax,ay,aw,ah,124,124);
 const [sx,sy,sw,sh]=lay.hud[4].box,side=72*u;
 skin(c,art.settings51,settingsSkin51,sx+(sw-side)/2,sy+(sh-side)/2,side,side,72,72);
}

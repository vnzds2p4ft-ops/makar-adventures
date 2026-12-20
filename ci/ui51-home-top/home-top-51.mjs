import {grain521,glow521,wear521} from './material-finish-521.mjs';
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
 c.save();
 c.shadowColor='rgba(43,20,8,.62)';c.shadowBlur=5;c.shadowOffsetY=4;
 rounded(c,4,6,557,77,39,'#623315');c.shadowBlur=0;c.shadowOffsetY=0;
 // Thick curved walnut lip: lit upper left, bevel warm brown, bottom edge cool shadow.
 rounded(c,3,3,559,78,39,gradient(c,3,78,[[0,'#f2c18c'],[.07,'#d5a36e'],[.19,'#a56c3e'],[.54,'#71401f'],[.83,'#643418'],[.95,'#4c2716'],[1,'#a36938']]),'#603117',1.4);
 c.save();c.beginPath();c.roundRect(5,5,555,74,37);c.clip();
 grain521(c,{x:5,y:5,w:555,h:74,kind:'wood',seed:521,count:420});
 glow521(c,86,4,135,'rgba(255,225,167,.28)',565,88);
 glow521(c,395,88,165,'rgba(38,15,4,.15)',565,88);
 c.restore();
 c.beginPath();c.moveTo(49,7.8);c.bezierCurveTo(157,5.5,429,5.3,518,8.4);c.quadraticCurveTo(547,10.8,554,30);
 c.strokeStyle='rgba(255,220,161,.56)';c.lineWidth=1.65;c.stroke();
 c.beginPath();c.moveTo(33,71.5);c.quadraticCurveTo(48,77.5,87,77.8);c.bezierCurveTo(237,77.1,453,77.5,519,76.1);c.quadraticCurveTo(539,74,548,65);
 c.strokeStyle='rgba(49,20,8,.45)';c.lineWidth=1.8;c.stroke();
 rounded(c,9,9,547,64,32,gradient(c,9,64,[[0,'#ab7546'],[.19,'#945b34'],[.65,'#86502b'],[1,'#6b381c']]),'rgba(255,205,143,.42)',1.3);
 c.save();c.beginPath();c.roundRect(10,10,545,62,31);c.clip();
 grain521(c,{x:10,y:10,w:545,h:62,kind:'wood',seed:912,count:240});c.restore();
 // Small chips across the raised lip; the three molded wells remain clean, dark
 // and legible. Their highlights are inset, not bright rings around each icon.
 wear521(c,[[[142,6],[145,7.8],[151,7]],[[309,5],[312,6],[319,5.4]],[[512,9],[515,9.8],[517,11]],[[201,77],[208,76.5],[211,77]],[[420,76],[425,75],[430,75.5]]],{weight:.85});
 for(const [i,[x,y,w,h]] of hudSkin51.wells.entries()){
  rounded(c,x,y,w,h,h/2,gradient(c,y,h,[[0,'#2c150b'],[.13,'#4b2411'],[.62,'#78411e'],[.91,'#bd8653'],[1,'#daa975']]));
  rounded(c,x+2.3,y+2.6,w-4.6,h-5.2,(h-5.2)/2,gradient(c,y+2,h-5,[[0,'#30170d'],[.22,'#492615'],[.57,'#62371e'],[.83,'#67391f'],[1,'#4d2815']]),'rgba(57,25,11,.46)',.65);
  c.save();c.beginPath();c.roundRect(x+3,y+3,w-6,h-6,(h-6)/2);c.clip();
  grain521(c,{x:x+3,y:y+3,w:w-6,h:h-6,kind:'wood',seed:184+i*29,count:80});
  glow521(c,x+w*.42,y+h*.83,w*.58,'rgba(224,136,61,.13)',565,88);c.restore();
  c.beginPath();c.moveTo(x+12,y+17);c.quadraticCurveTo(x+20,y+4,x+40,y+4);c.lineTo(x+w-34,y+4);c.quadraticCurveTo(x+w-12,y+5,x+w-7,y+20);c.strokeStyle='rgba(36,14,5,.42)';c.lineWidth=2.1;c.stroke();
  c.beginPath();c.moveTo(x+16,y+h-10);c.quadraticCurveTo(x+28,y+h-2,x+45,y+h-2);c.lineTo(x+w-36,y+h-2);c.quadraticCurveTo(x+w-17,y+h-2,x+w-9,y+h-15);c.strokeStyle='rgba(255,198,133,.27)';c.lineWidth=1.2;c.stroke();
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
 ring(59,48.5,gradient(c,3,118,[[0,'#fff0bf'],[.11,'#efd29b'],[.33,'#d2a061'],[.62,'#be833f'],[.84,'#99521e'],[1,'#e3aa66']]));
 ring(54.5,48.5,gradient(c,8,109,[[0,'#ad7039'],[.18,'#e5b974'],[.49,'#ce9b59'],[.75,'#a5652d'],[1,'#f9d69a']]));
 ring(49.7,48.3,gradient(c,12,100,[[0,'#6f3a16'],[.7,'#bb8247'],[1,'#ffe0a1']]));
 c.save();c.beginPath();c.arc(cx,cy,58.8,0,Math.PI*2);c.moveTo(cx+49.8,cy);c.arc(cx,cy,49.8,0,Math.PI*2,true);c.clip('evenodd');
 grain521(c,{w:124,h:124,kind:'metal',count:220,seed:171});
 wear521(c,[[[25,18],[27,19.5],[29,19]],[[89,15],[91,17],[91.5,19.7]],[[110,89],[108,91],[107,92]],[[42,115],[45,113.9],[47,114.5]]],{weight:.7});
 c.restore();
 c.restore();
}
export function settingsSkin51(c){
 const cx=36,cy=36;c.save();c.shadowColor='rgba(45,26,11,.5)';c.shadowBlur=3;c.shadowOffsetY=2;
 disk(c,cx,cy,33.5,'#865022');c.shadowBlur=0;c.shadowOffsetY=0;
 disk(c,cx,cy,33,gradient(c,3,66,[[0,'#ffe7a5'],[.2,'#e4b86d'],[.63,'#c08a41'],[1,'#88461c']]),'#8d4b21',1);
 disk(c,cx,cy,27,gradient(c,9,54,[[0,'#372011'],[.52,'#704124'],[1,'#955b30']]),'#b58046',1);
 c.save();c.beginPath();c.arc(cx,cy,32,0,Math.PI*2);c.clip();grain521(c,{w:72,h:72,kind:'wood',count:110,seed:131});c.restore();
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

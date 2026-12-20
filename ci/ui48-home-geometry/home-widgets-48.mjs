// Shared wallet, chapter/progress plaque and buttons; state/asset data is supplied
// by the two renderers. All draw and touch bounds come from the same layout.
import {labels} from './atlantis-typography.mjs';
function panel(c,x,y,w,h,r,t,b,edge){
 if(w<=0||h<=0)return;c.save();c.beginPath();c.roundRect(x,y,w,h,Math.min(r,w/2,h/2));const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,t);g.addColorStop(1,b);c.fillStyle=g;c.fill();c.lineWidth=Math.min(2.7,w/2,h/2);c.strokeStyle=edge;c.stroke();c.restore();
}
function fit(c,a,x,y,w,h){
 if(!a)return false;const im=a.image||a,[sx,sy,ex,ey]=a.crop||[0,0,im.width,im.height],sw=ex-sx,sh=ey-sy,k=Math.min(w/sw,h/sh);
 if(!(k>0))return false;const iw=sw*k,ih=sh*k;
 c.drawImage(im,sx,sy,sw,sh,x+(w-iw)/2,y+(h-ih)/2,iw,ih);return true;
}
function strip(c,i,x,y,w,h){
 if(!i||!i.width||!i.height)return false;const a=Math.round(i.width*.28),b=Math.min(w*.32,a*h/i.height);
 c.drawImage(i,0,0,a,i.height,x,y,b,h);c.drawImage(i,a,0,i.width-2*a,i.height,x+b,y,w-2*b,h);c.drawImage(i,i.width-a,0,a,i.height,x+w-b,y,b,h);return true;
}
function text(c,value,x,y,max,size,color,depth=false){
 const s=String(value??'');let font=size;c.save();c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
 c.font='900 '+font+'px "Makar Adventure Ultra Puffy",system-ui';const measured=c.measureText(s).width;
 if(measured>max)font=font*max/measured;
 c.font='900 '+font+'px "Makar Adventure Ultra Puffy",system-ui';
 if(depth){c.strokeStyle='#49240d';c.lineWidth=Math.max(1,font*.055);c.strokeText(s,x,y+1);}
 c.fillStyle=color;c.fillText(s,x,y);c.restore();
}
export function drawHomeWallet48(c,lay,state,art,d=labels(state)){
 const names=Object.fromEntries(d.slots.map(([id,v])=>[id,v])),u=lay.density;
 const [wx,wy,ww,wh]=lay.walletBox;
 if(!strip(c,art.wallet,wx,wy,ww,wh))panel(c,wx,wy,ww,wh,40*u,'#95613a','#4d2916','#e9be7e');
 const [x,y,w,h]=lay.hud[0].box;
 fit(c,art.avatar,x+11*u,y+11*u,w-22*u,h-22*u);fit(c,art.avatarFrame,x,y,w,h);
 for(const {name,box:[x,y,w,h]} of lay.hud.slice(1,4)){
   panel(c,x,y+1*u,w,h-2*u,33*u,'#633b21','#351b0d','#ba8044');
   const iw=54*u,iconX=x+9*u;fit(c,art[name],iconX,y+(h-iw)/2,iw,iw);
   const tx=iconX+iw+6*u,tw=x+w-8*u-tx;
   const value=name==='coins'&&Number.isFinite(state.coins)&&state.coins<10000?String(state.coins):names[name];
   text(c,value,tx+tw/2,y+h/2,tw,37*u,'#fff4da',true);
 }
 const [sx,sy,sw,sh]=lay.hud[4].box;fit(c,art.settings,sx+2,sy,sw-4,sh);fit(c,art.gear,sx+15,sy+15*u,sw-30,sh-30*u);
 const [bx,by,bw,bh]=lay.bannerBox;
 if(art.banner)c.drawImage(art.banner,bx,by,bw,bh);else panel(c,bx,by,bw,bh,21*u,'#fff0cd','#d8ab64','#c09151');
 text(c,names.world,bx+bw/2,by+44*u,bw-78,54*u,'#573018');
 const [px,py,pw,ph]=lay.progressBox;
 if(!strip(c,art.wallet,px,py,pw,ph))panel(c,px,py,pw,ph,ph/2,'#8b572b','#492410','#edc57a');
 fit(c,art.star,px+12,py+7*u,48*u,48*u);
 const barX=px+65,barY=py+13*u,barW=225,barH=34*u;
 panel(c,barX,barY,barW,barH,barH/2,'#43260e','#2b1a0d','#96602b');
 const fw=(barW-4)*d.progress/d.pmax;
 if(fw>0){panel(c,barX+2,barY+2*u,fw,barH-4*u,15*u,'#c7f85a','#54a817','#9ada38');
  if(fw>8)panel(c,barX+5,barY+5*u,fw-6,7*u,3*u,'#dbff8c','#91ce3c','#91ce3c');
 }
 text(c,names.progress,px+347,py+ph/2,94,29*u,'#fff4dc',true);
}
export function drawHomeActions48(c,lay,state,art,{showLevel=false}={}){
 const names=Object.fromEntries(labels(state).slots.map(([id,v])=>[id,v])),u=lay.density;
 const treasure=({en:'Treasures',uk:'Скарби',ua:'Скарби'})[state.lang]||'Сокровища';
 const variant=state.difficulty==='orange'?2:state.difficulty==='yellow'?1:0;
 for(const {name,box:[x,y,w,h]} of lay.actions){
  if(name==='play'){
   const fills=[['#39d9ba','#087a6e'],['#ffe49a','#bd851f'],['#ffc66c','#c4631c']][variant];
   panel(c,x+4,y+8*u,w-8,h-11*u,62*u,'#956023','#5d310f','#8d4d11');
   panel(c,x+13,y+13*u,w-26,h-27*u,57*u,...fills,'#f6d685');
   if(!strip(c,art.play,x,y,w,h)){c.save();c.beginPath();c.roundRect(x+3,y+3*u,w-6,h-6*u,60*u);c.strokeStyle='#ffcf65';c.lineWidth=6*u;c.stroke();c.restore();}
   const title=showLevel&&state.level?names.play+' '+state.level:names.play,ax=x+(showLevel?114:146),ay=y+h/2;
   c.save();c.translate(ax,ay);c.scale(u,u);c.beginPath();c.moveTo(-22,-30);c.quadraticCurveTo(-26,-34,-26,-23);c.lineTo(-26,23);c.quadraticCurveTo(-26,34,-16,28);c.lineTo(30,5);c.quadraticCurveTo(37,0,30,-5);c.closePath();
   const g=c.createLinearGradient(0,-33,0,33);g.addColorStop(0,'#fff5ab');g.addColorStop(.32,'#ffda63');g.addColorStop(1,'#e8a026');c.fillStyle=g;c.shadowColor='#49260bcc';c.shadowOffsetY=3;c.shadowBlur=2;c.fill();c.shadowBlur=0;c.shadowOffsetY=0;c.strokeStyle='#af6817';c.lineWidth=2.2;c.stroke();c.restore();
   const lx=ax+43*u,rx=x+w-26;text(c,title,(lx+rx)/2,ay,rx-lx,54*u,'#fff4df',true);continue;
  }
  const plaqueY=y+25*u,plaqueH=h-25*u;
  if(art.action)c.drawImage(art.action,x,plaqueY,w,plaqueH);else panel(c,x,plaqueY,w,plaqueH,24*u,'#92552a','#522b13','#ebc577');
  const iw=name==='treasure'||name==='tournament'?113*u:96*u;
  if(!fit(c,art[name],x+(w-iw)/2,y,iw,103*u))text(c,({tasks:'▤',treasure:'★',tournament:'★',events:'◆'})[name],x+w/2,y+45*u,65,40*u,'#ffda79',true);
  text(c,name==='treasure'?treasure:names[name],x+w/2,y+h-29*u,w-19,24*u,'#fff4dc',true);
 }
}

// Approved C03 artwork, source-coordinate UI and proportional portrait fit.
// Keep the puzzle art and island state in their existing renderers.
export const REFERENCE_SIZE=Object.freeze([850,1850]);
export const REFERENCE_HITS=Object.freeze({tasks:[55,1310,205,170],play:[270,1220,305,240],events:[590,1300,205,180]});
export const LEVEL_ANCHOR=Object.freeze([489,1490]);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const referenceBox=(frame,b)=>[frame[0]+b[0]*frame[2]/850,frame[1]+b[1]*frame[3]/1850,b[2]*frame[2]/850,b[3]*frame[3]/1850];
export function homeC03Layout(l,ready){
 const side=Math.min(l.toggle[3]*.91,l.u*.104),backHome=[l.x+l.u*.5-side/2,l.toggle[1]+(l.toggle[3]-side)/2,side,side];
 // Static registration at resize; the host makes the back control interactive
 // only on puzzle/island and the three stone targets only on the main page.
 let hits=l.hits.filter(h=>!['puzzleView','islandView'].includes(h.name));
 hits=[...hits,{name:'backHome',box:backHome}];
 if(!ready)return {...l,backHome,hits};
 const top=l.hud[1]+l.hud[3]+l.u*.018,bottom=l.barY-l.u*.018;
 const scale=Math.min(l.u/850,Math.max(1,bottom-top)/1125);
 const w=850*scale,h=1850*scale,x=l.x+(l.u-w)/2;
 const y=clamp((l.h-h)/2,top-445*scale,bottom-1570*scale);
 const referenceScene=[x,y,w,h],boxes=Object.fromEntries(Object.entries(REFERENCE_HITS).map(([k,b])=>[k,referenceBox(referenceScene,b)]));
 hits=hits.map(h=>boxes[h.name]?{...h,box:boxes[h.name]}:h);
 return {...l,...boxes,backHome,hits,referenceScene};
}
function paintBackdrop(c,img,frame,w,h){
 const [x,y,fw,fh]=frame,iw=img.width,ih=img.height;
 // Extremely short or tablet viewports may have side margins. Extend only
 // the artwork's outside edge, never distort the characters or controls.
 if(x>0)c.drawImage(img,0,0,1,ih,0,y,x,fh);
 if(x+fw<w)c.drawImage(img,iw-1,0,1,ih,x+fw,y,w-x-fw,fh);
 c.drawImage(img,...frame);
 if(y>0){
  c.drawImage(img,0,0,iw,1,x,0,fw,y);
  if(x>0)c.drawImage(img,0,0,1,1,0,0,x,y);
  if(x+fw<w)c.drawImage(img,iw-1,0,1,1,x+fw,0,w-x-fw,y);
 }
 if(y+fh<h){
  c.drawImage(img,0,ih-1,iw,1,x,y+fh,fw,h-y-fh);
  if(x>0)c.drawImage(img,0,ih-1,1,1,0,y+fh,x,h-y-fh);
  if(x+fw<w)c.drawImage(img,iw-1,ih-1,1,1,x+fw,y+fh,w-x-fw,h-y-fh);
 }
}
export function paintReferenceLevel(c,frame,level){
 const val=Number(level),text=String(Number.isFinite(val)?Math.max(1,Math.trunc(val)):1);
 const s=frame[2]/850,[x,y]=referenceBox(frame,[...LEVEL_ANCHOR,0,0]),size=Math.min(48.6,154/text.length)*s,maxWidth=128.35*s;
 const dpr=Math.abs(c.getTransform?.().a||1);
 c.save();c.font='900 '+size+'px "Makar Sapphire Soft","M PLUS Rounded 1c",Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
 c.shadowColor='#00bfff';c.shadowBlur=22*s*dpr;c.lineWidth=10*s;c.strokeStyle='#007ff8';c.strokeText(text,x,y,maxWidth);
 c.shadowBlur=10*s*dpr;c.lineWidth=6*s;c.strokeStyle='#00d5ff';c.strokeText(text,x,y,maxWidth);
 c.shadowBlur=3*s*dpr;c.lineWidth=2.5*s;c.strokeStyle='#b8ffff';c.strokeText(text,x,y,maxWidth);
 const g=c.createLinearGradient(0,y-size*.56,0,y+size*.56);g.addColorStop(0,'#f1ffff');g.addColorStop(.5,'#a4ffff');g.addColorStop(1,'#4cddff');c.shadowBlur=0;c.fillStyle=g;c.fillText(text,x,y,maxWidth);c.restore();
 return text;
}
export function paintReferenceHome(c,img,badge,l,state,eventBadge){
 const frame=l.referenceScene;paintBackdrop(c,img,frame,l.w,l.h);
 paintReferenceLevel(c,frame,state.level);
 if(state.taskRewardReady===true){if(badge)c.drawImage(badge,...referenceBox(frame,[170,1271,90,90]));else eventBadge(c,l.tasks,true);}
 eventBadge(c,l.events,state.eventRewardReady);
 // A transient glyph highlight signals a press without moving the rock,
 // changing its contact shadow, or rescaling the hero artwork.
 if(Object.hasOwn(REFERENCE_HITS,state.pressed)){
  const [x,y,w,h]=l[state.pressed];
  c.save();c.translate(x+w*.5,y+h*.53);c.scale(w*.38,h*.36);
  const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(207,247,255,.29)');g.addColorStop(1,'rgba(207,247,255,0)');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
 }
}
export function paintHomeReturn(c,l,state,button){
 const b=l.backHome,[x,y,w,h]=b;
 button(c,b,w*.29,l.u,state.pressed==='backHome');
 c.save();c.strokeStyle='#fff8ff';c.lineWidth=w*.10;c.lineCap='round';
 c.beginPath();c.moveTo(x+w*.35,y+h*.35);c.lineTo(x+w*.65,y+h*.65);c.moveTo(x+w*.65,y+h*.35);c.lineTo(x+w*.35,y+h*.65);c.stroke();c.restore();
}
export function referenceLifeSpec(l){
 const [x,y,w,h]=l.events;
 return {world:'home-c03',viewport:[l.w,l.h],landscape:l.referenceScene,play:referenceBox(l.referenceScene,[337,1247,176,165]),event:[x+w*.885,y+h*.205,Math.min(w,h)*.087]};
}

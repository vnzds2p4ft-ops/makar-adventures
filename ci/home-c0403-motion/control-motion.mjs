// Finite, input-driven Home motion. No idle animation, no new hit regions,
// no writes to player state, and no full-screen canvas updates per frame.
import {REFERENCE_HITS,LEVEL_ANCHOR,referenceBox,paintReferenceLevel} from './reference-home.mjs?v=2';
import {paintPlayGlow} from './play-glow.mjs?v=1';

export const CONTROL_BOX=Object.freeze([35,1182,780,382]);
export const DURATIONS=Object.freeze({press:80,release:160,level:300,badge:240,interval:1000/30});
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const out=x=>1-Math.pow(1-clamp(x),3);
const normalize=s=>({level:Number.isFinite(Number(s?.level))?Math.max(1,Math.trunc(Number(s.level))):1,task:s?.taskRewardReady===true,event:s?.eventRewardReady===true,pressed:s?.pressed==='play'});
const progress=(now,t,d)=>clamp((now-t)/d);
let lastVisible=null; // Session-only visual baseline across Home instances. Not a save or a reward flag.

export function createControlMotionModel(seed=null,onSeen=()=>{}){
 let previous=seed?{...seed,pressed:false}:null,level=null,task=null,event=null,press=null,hold=0,lastNow=-Infinity;
 const samplePress=now=>press?press.from+(press.to-press.from)*smooth(progress(now,press.start,press.duration)):hold;
 function reset(){level=task=event=press=null;hold=0;if(previous)previous={...previous,pressed:false};}
 return {
  sample(state,now,enabled=true,reduced=false){
   if(!Number.isFinite(now))return;
   now=Math.max(now,lastNow);lastNow=now;
   const next=normalize(state);
   if(!enabled){reset();return;}
   if(reduced){reset();previous=next;onSeen(next);return;}
   let changed=false;
   if(!previous){
    previous={...next,pressed:false};onSeen(next);
   }else{
    if(next.level!==previous.level){level={from:previous.level,to:next.level,start:now};changed=true;}
    if(next.task&&!previous.task){task=now;changed=true;}else if(!next.task&&task!==null){task=null;changed=true;}
    if(next.event&&!previous.event){event=now;changed=true;}else if(!next.event&&event!==null){event=null;changed=true;}
   }
   if(next.pressed!==previous.pressed){
    const from=samplePress(now);press={from,to:next.pressed?1:0,start:now,duration:next.pressed?DURATIONS.press:DURATIONS.release};changed=true;
   }
   previous=next;onSeen(next);
   let intensity=samplePress(now);
   if(press&&progress(now,press.start,press.duration)>=1){hold=press.to;intensity=hold;press=null;}
   const lp=level?progress(now,level.start,DURATIONS.level):1;
   const tp=task===null?1:progress(now,task,DURATIONS.badge),ep=event===null?1:progress(now,event,DURATIONS.badge);
   if(lp===1)level=null;if(tp===1)task=null;if(ep===1)event=null;
   if(!level&&task===null&&event===null&&!press&&intensity<=0)return;
   return {level:level?{from:level.from,to:level.to,p:lp}:null,task:next.task?tp:0,event:next.event?ep:0,
    taskAppearing:task!==null,eventAppearing:event!==null,press:intensity,changed,
    moving:!!level||task!==null||event!==null||!!press,actual:next};
  },
  hide:reset
 };
}

const frame=[0,0,850,1850];
const taskBox=[170,1271,90,90];
function levelGlyph(c,level,alpha,dy,scale){
 if(alpha<=0)return;
 c.save();c.globalAlpha=alpha;c.translate(LEVEL_ANCHOR[0],LEVEL_ANCHOR[1]+dy);c.scale(scale,scale);c.translate(-LEVEL_ANCHOR[0],-LEVEL_ANCHOR[1]);
 paintReferenceLevel(c,frame,level);c.restore();
}
function badgePose(p){
 const enter=out(p/.66),settle=smooth((p-.66)/.34);
 return {alpha:out(p/.55),scale:p<.66?.68+.40*enter:1.08-.08*settle};
}
function badgeAt(c,p,cx,cy,paint){
 if(p<=0)return;
 const pose=badgePose(p);c.save();c.globalAlpha=pose.alpha;c.translate(cx,cy);c.scale(pose.scale,pose.scale);c.translate(-cx,-cy);paint();c.restore();
}
// Optical press response: the embedded luminous plate darkens slightly and
// picks up a focused highlight, while the stone silhouette stays registered.
function paintPress(c,p){
 if(p<=0)return;
 c.save();
 c.beginPath();c.moveTo(394,1271);c.bezierCurveTo(383,1264,375,1272,375,1289);
 c.lineTo(375,1388);c.bezierCurveTo(375,1403,385,1409,397,1402);
 c.lineTo(499,1344);c.bezierCurveTo(510,1337,507,1327,497,1321);c.closePath();
 c.clip();
 c.fillStyle='rgba(5,64,127,'+(.31*p)+')';c.fillRect(365,1257,153,160);
 const g=c.createRadialGradient(421,1331,3,421,1331,82);
 g.addColorStop(0,'rgba(159,251,255,'+(.24*p)+')');g.addColorStop(1,'rgba(159,251,255,0)');
 c.fillStyle=g;c.fillRect(365,1257,153,160);c.restore();
}

// The full original scene is never copied/uploaded by this path. A single
// small reusable canvas covers the animated lower controls. Its rim is
// feathered, and static artwork is restored by hiding the sprite at rest.
export function renderControlPatch(c,scene,badge,state,pose,eventBadge,mask){
 const [x,y,w,h]=CONTROL_BOX;
 c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';
 c.clearRect(0,0,w,h);c.drawImage(scene,x,y,w,h,0,0,w,h);
 c.save();c.translate(-x,-y);
 paintPlayGlow(c,frame,pose.press);
 paintPress(c,pose.press);
 if(pose.level){
  const {from,to,p}=pose.level;
  const exit=smooth(p/.42),enter=out((p-.30)/.70);
  levelGlyph(c,from,1-exit,-9*exit,1-.06*exit);
  levelGlyph(c,to,enter,10*(1-enter),.91+.09*enter+.035*Math.sin(Math.PI*enter));
 }else paintReferenceLevel(c,frame,normalize(state).level);
 if(pose.actual.task){
  const drawTask=()=>badge?c.drawImage(badge,...taskBox):eventBadge(c,REFERENCE_HITS.tasks,true);
  if(pose.taskAppearing)badgeAt(c,pose.task,215,1316,drawTask);else drawTask();
 }
 if(pose.actual.event){
  const b=REFERENCE_HITS.events,drawEvent=()=>eventBadge(c,b,true);
  if(pose.eventAppearing)badgeAt(c,pose.event,b[0]+b[2]*.885,b[1]+b[3]*.205,drawEvent);else drawEvent();
 }
 c.restore();
 if(mask){c.globalCompositeOperation='destination-in';c.drawImage(mask,0,0);c.globalCompositeOperation='source-over';}
}
export function makeControlMask(makeCanvas=()=>document.createElement('canvas')){
 const [,,w,h]=CONTROL_BOX,a=makeCanvas();a.width=w;a.height=h;
 const g=a.getContext('2d'),im=g.createImageData(w,h),d=im.data;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=4*(y*w+x);d[i]=d[i+1]=d[i+2]=255;d[i+3]=Math.round(255*smooth(Math.min(x,y,w-1-x,h-1-y)/10));
 }
 g.putImageData(im,0,0);return a;
}
export function createHomeControlMotion(makeCanvas=()=>document.createElement('canvas')){
 const model=createControlMotionModel(lastVisible,snapshot=>{lastVisible={...snapshot,pressed:false};});
 let canvas,ctx,mask,lastPaint=-Infinity,key='',painted=false;
 return {
  frame(now,enabled,reduced,l,state,scene,badge,eventBadge){
   if(!l?.referenceScene||!state||!scene){model.hide();painted=false;return;}
   const pose=model.sample(state,now,enabled,reduced);
   if(!pose){painted=false;return;}
   if(!canvas){canvas=makeCanvas();canvas.width=CONTROL_BOX[2];canvas.height=CONTROL_BOX[3];ctx=canvas.getContext('2d');mask=makeControlMask(makeCanvas);}
   const box=referenceBox(l.referenceScene,CONTROL_BOX);
   const signature=JSON.stringify([pose.actual.level,pose.actual.task,pose.actual.event,pose.actual.pressed,pose.level?.from,pose.level?.to,pose.taskAppearing,pose.eventAppearing,pose.moving]);
   // Repaint no faster than 30fps, except an actual state edge or final pose.
   const changed=!painted||pose.changed||signature!==key||(pose.moving&&now-lastPaint>=DURATIONS.interval-1);
   if(changed){renderControlPatch(ctx,scene,badge,state,pose,eventBadge,mask);lastPaint=now;key=signature;painted=true;}
   return {canvas,box,changed};
  },
  hide(){model.hide();painted=false;},
  destroy(){model.hide();if(canvas)canvas.width=canvas.height=1;if(mask)mask.width=mask.height=1;canvas=ctx=mask=null;painted=false;}
 };
}

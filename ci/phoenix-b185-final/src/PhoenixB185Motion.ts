export type Point = { x:number; y:number };
export const TIMES=Object.freeze({
 crouch:36,opened:54,launchDown:111,launch:200,
 first:265,firstDown:325,firstUp:510,
 lock:610,tilt:700,power:700,powerDown:759,dive:780,grab:893,impact:940,tail:290
});
export const COLORS=Object.freeze({coral:{rim:'#ff460c',mid:'#ff9415',hot:'#fff6ad',spark:'#ffd75c'},aqua:{rim:'#0aa982',mid:'#36f2b7',hot:'#c7fff0',spark:'#8dffe2'}});
const clamp=(v:number,a=0,b=1)=>Math.max(a,Math.min(b,v));
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const smooth=(t:number)=>t*t*(3-2*t);
const out=(t:number)=>1-(1-t)**2.6;
const progress=(t:number,a:number,b:number)=>clamp((t-a)/(b-a));
// Unified trajectory law, used for both flight and travelling wind.
export const travelProgress=(p:number)=>.18*p+.82*p**2.15;
// Only visible immediately around the three original downstrokes.
const STROKES=[[TIMES.opened,TIMES.launchDown],[TIMES.first,TIMES.firstDown],[TIMES.power,TIMES.powerDown]];
export function wingTraceWindow(t:number){
 for(const [begin,low] of STROKES){
  if(t<=begin||t>=low+42)continue;
  const age=t-begin,fade=t<low?Math.min(1,age/17):1-smooth((t-low)/42);
  return {begin,low,strength:fade,sampleTime:Math.min(t,low-.01)};
 }
 return null;
}
export const arrivalWakeEnvelope=(t:number)=>t>=0&&t<74?(1-t/74)**2:0;

// Existing 12-pose atlas: frame 5 is wings high, 11 is wings low.
// The downstroke moves half a cycle in ~60 ms; return uses ~160 ms.
// Phase never reverses, never wraps into a gratuitous extra stroke.
const wingFrame=(phase:number)=>2+(((Math.round(phase*12)%12)+12)%12);
const downPhase=(p:number)=>.25+.5*(.12*p+.88*Math.pow(p,.88));
const upPhase=(p:number)=>.75+.5*smooth(p);
function wingStroke(t:number,begin:number,low:number,end:number){
 const downward=t<low;
 const p=downward?progress(t,begin,low):progress(t,low,end);
 const phase=downward?downPhase(p):upPhase(p);
 // Light secondary body movement: impulses raise the center, gravity settles it.
 // It does not bounce in synchrony with the much larger wing arc.
 const lift=downward?out(p):1-smooth(p);
 const thrust=downward?Math.sin(Math.PI*p):0;
 return {frame:wingFrame(phase),wingPhase:phase,lift,thrust,wingMotion:downward?'down':'recover'};
}
export function sampleFlight(elapsed:number,start:Point,target:Point,cell=50,ceiling=170,apexX?:number){
 const t=Math.max(0,elapsed),d=target.x>=start.x?1:-1;
 const apex={x:apexX??clamp(lerp(start.x,target.x,.14),cell*1.25,390-cell*1.25),y:Math.max(ceiling,Math.min(start.y-cell*1.35,ceiling+10))};
 const slope=Math.atan2(target.y-apex.y,Math.abs(target.x-apex.x)+cell*.65);
 // The baked dive already pitches the torso by ~0.45 rad. Only rotate the remaining angle.
 const attackPitch=d*clamp(slope-.27,.07,.97);
 let x=start.x,y=start.y,size=cell*1.9,pitch=0,frame=0,stage='crouch',beats=0,h=0,wingMotion='hold',wingPhase=.25,thrust=0,stroke=0;
 if(t<TIMES.crouch){
  const p=smooth(progress(t,0,TIMES.crouch));y+=cell*.10*p;size*=1-.15*p;
 } else if(t<TIMES.opened){
  const p=smooth(progress(t,TIMES.crouch,TIMES.opened));
  y=lerp(start.y+cell*.10,start.y-cell*.04,p);size=cell*lerp(1.615,1.75,p);frame=1;stage='open';pitch=-d*.08*p;wingMotion='open';
 } else if(t<TIMES.launch){
  // One forceful downstroke causes the leap. Momentum carries the bird upward during the recovery.
  const p=progress(t,TIMES.opened,TIMES.launch),q=out(p),w=wingStroke(t,TIMES.opened,TIMES.launchDown,TIMES.launch);
  x=lerp(start.x,apex.x,q);y=lerp(start.y-cell*.04,apex.y,q);size=cell*lerp(1.75,3.76,q);
  pitch=-d*.08*(1-q);h=q;frame=w.frame;wingMotion=w.wingMotion;wingPhase=w.wingPhase;thrust=w.thrust;stroke=1;stage='launch';
 } else if(t<TIMES.first){
  x=apex.x;y=apex.y;size=cell*3.76;frame=5;h=1;stroke=1;stage='observe';
 } else if(t<TIMES.firstUp){
  // One supporting beat at the upper point; sharper downstroke, slower recovery.
  const w=wingStroke(t,TIMES.first,TIMES.firstDown,TIMES.firstUp),p=progress(t,TIMES.first,TIMES.firstUp);
  x=apex.x;y=apex.y-cell*.10*w.lift;size=cell*(3.76+.018*w.lift);
  pitch=d*.027*Math.sin(Math.PI*p);h=1;frame=w.frame;wingMotion=w.wingMotion;wingPhase=w.wingPhase;thrust=w.thrust;
  stage='first';beats=1;stroke=2;
 } else if(t<TIMES.lock){
  x=apex.x;y=apex.y;size=cell*3.76;h=1;frame=t<TIMES.firstUp+16?4:t<TIMES.firstUp+32?3:16;stage='observe';beats=1;stroke=2;
 } else if(t<TIMES.power){
  // The target is found: both wings are now high, then the body tips *before* the strike.
  const p=smooth(progress(t,TIMES.lock,TIMES.power));
  x=apex.x;y=apex.y;size=cell*3.76;h=1;frame=[16,20,21,22,23,17][Math.min(5,Math.floor(progress(t,TIMES.lock,TIMES.power)*6))];pitch=attackPitch*p;
  stage='lock';beats=1;stroke=2;wingMotion='hold';
 } else if(t<TIMES.impact){
  const p=progress(t,TIMES.power,TIMES.impact),u=travelProgress(p);
  // No travel until the target is locked and the third hunting stroke starts.
  // The same path accelerates monotonically in distance-to-target all the way to exact contact.
  x=lerp(apex.x,target.x,u);y=lerp(apex.y,target.y,u);h=1-u;
  size=cell*lerp(3.76,1.60,smooth(p));pitch=attackPitch;
  if(t<TIMES.powerDown){
    const v=progress(t,TIMES.power,TIMES.powerDown);wingPhase=downPhase(v);frame=v<.14?17:v<.62?18:14;thrust=Math.sin(Math.PI*v);wingMotion='down';stage='power';
  } else if(t<TIMES.dive){
    frame=14;wingPhase=.75;wingMotion='tuck';stage='power';
  } else {
    frame=t<TIMES.grab?15:19;wingPhase=.75;wingMotion='tuck';stage='dive';
  }
  beats=2;stroke=3;
 } else {
  stage='impact';beats=2;stroke=3;x=target.x;y=target.y;frame=19;size=cell*1.60;h=0;pitch=attackPitch;wingMotion='tuck';
 }
 return {t,x,y,ax:apex.x,ay:apex.y,size,pitch,frame,stage,beats,stroke,wingMotion,wingPhase,thrust,height:h,facing:d,landed:t>=TIMES.impact,impactT:t-TIMES.impact};
}

export type Bird = {start:Point;target:Point;delay?:number;ceiling?:number;apexX?:number};
export type WindDescriptor={kind:string;x:number;y:number;angle:number;time:number;duration:number};
export const WIND=Object.freeze({
  launch:{radius:2.35,strength:1.12,trigger:TIMES.opened+24,duration:185},
  hover:{radius:2.65,strength:1.02,trigger:TIMES.first+24,duration:190},
  attack:{radius:1.90,strength:1.15,trigger:TIMES.power+26,duration:172},
  maxShift:.128,maxAngle:.176
});
function norm(x:number,y:number,fx=0,fy=1):[number,number]{
 const d=Math.hypot(x,y);return d>.0001?[x/d,y/d]:[fx,fy];
}
function attenuation(distance:number,radius:number){
 if(distance>=radius)return 0;
 // zero outside the circle and a gentle falloff towards the edge
 return Math.pow(1-distance/radius,.85);
}
function inverseTravel(u:number){
 // Flight law in flight.mjs. Derive arrival once, not per frame.
 let lo=0,hi=1;for(let i=0;i<18;i++){const t=(lo+hi)/2;if(travelProgress(t)<u)lo=t;else hi=t;}return (lo+hi)/2;
}
function descriptor(kind:string,dir:[number,number],weight:number,time:number,duration:number,sign:number){
 return {kind,x:dir[0]*weight,y:dir[1]*weight,angle:(Math.abs(dir[0])>.18?dir[0]:sign*.48)*weight,time,duration};
}
/**
 * Precompute the 3 local wind responses per bird per valid cell.
 * Config is independent of tile objects: no grid mutation, no hit target changes.
 * The upper flap projects onto the nearest board row; the attack wake travels progressively along the diagonal.
 */
export function buildWindField(birds:Bird[],points:Point[],{cell=50,boardY=250,boardBottom=700}={}){
 const fields:WindDescriptor[][]=Array.from({length:points.length},()=>[]);
 for(const b of birds){
   const start=b.start,target=b.target,delay=b.delay??0,ceiling=b.ceiling??161;
   const apex=sampleFlight(TIMES.launch,start,target,cell,ceiling,b.apexX);
   const hoverY=clamp(apex.y,boardY+cell*.15,boardBottom-cell*.5);
   const pathX=target.x-apex.x,pathY=target.y-apex.y,len2=pathX*pathX+pathY*pathY;
   const along=norm(pathX,pathY,apex.facing,0);
   const hoverTravel=Math.max(0,hoverY-apex.y)/cell*18;
   for(let i=0;i<points.length;i++){
     const p=points[i];
     // First impact of air on the board, radial in the space around takeoff.
     let dx=p.x-start.x,dy=p.y-start.y,dist=Math.hypot(dx,dy),w=attenuation(dist,WIND.launch.radius*cell);
     if(w)fields[i].push(descriptor('launch',norm(dx,dy,apex.facing,.3),w*WIND.launch.strength,delay+WIND.launch.trigger+dist/cell*24,WIND.launch.duration,apex.facing));
     // Second beat: air moves downward from the high point and fans into top rows.
     dx=p.x-apex.x;dy=p.y-hoverY;dist=Math.hypot(dx,dy);w=attenuation(dist,WIND.hover.radius*cell);
     if(w)fields[i].push(descriptor('hover',norm(dx,Math.max(cell*.32,dy+cell*.42)),w*WIND.hover.strength,delay+WIND.hover.trigger+hoverTravel+dist/cell*22,WIND.hover.duration,apex.facing));
     // Third beat: advancing wake. Offset from the path gives sideways gust direction.
     const u=len2?clamp(((p.x-apex.x)*pathX+(p.y-apex.y)*pathY)/len2):0;
     const cx=apex.x+pathX*u,cy=apex.y+pathY*u;
     dx=p.x-cx;dy=p.y-cy;dist=Math.hypot(dx,dy);w=attenuation(dist,WIND.attack.radius*cell);
     if(w){
       const radial=norm(dx,dy,-along[1],along[0]);
       const dir=norm(radial[0]*.76+along[0]*.34,radial[1]*.76+along[1]*.34);
       // A gust is felt slightly ahead of the actual flight, especially nearer the centerline.
       const cross=TIMES.power+(TIMES.impact-TIMES.power)*inverseTravel(u);
       const t=Math.max(WIND.attack.trigger,cross-26)+dist/cell*18;
       fields[i].push(descriptor('attack',dir,w*WIND.attack.strength,delay+t,WIND.attack.duration,apex.facing));
     }
   }
 }
 return fields;
}
export function gustEnvelope(time:number,duration:number){
 const t=time/duration;
 if(t<=0||t>=1)return 0;
 // Quick yielding movement, controlled rebound, one soft return rather than shaking repeatedly.
 if(t<.24)return Math.sin(t/.24*Math.PI/2);
 if(t<.63)return lerp(1,-.24,smooth((t-.24)/.39));
 return -.24*(1-smooth((t-.63)/.37));
}
export function sampleWind(descriptors:WindDescriptor[],time:number,cell=50,out={x:0,y:0,angle:0}){
 let x=0,y=0,angle=0;
 for(const d of descriptors){
  const e=gustEnvelope(time-d.time,d.duration);
  if(!e)continue;
  x+=d.x*e*cell*.108;y+=d.y*e*cell*.108;angle+=d.angle*e*.157;
 }
 // Multiple simultaneous birds must not move a tile to a neighbouring cell.
 const mag=Math.hypot(x,y),max=cell*WIND.maxShift;
 if(mag>max){const k=max/mag;x*=k;y*=k;}
 out.x=x;out.y=y;out.angle=clamp(angle,-WIND.maxAngle,WIND.maxAngle);
 return out;
}

// Small post-contact outward snap, slight physical overshoot and exact return. Pure visual offset.
export function impactRecoilEnvelope(t:number){
 if(t<=0||t>=150)return 0;
 if(t<28)return smooth(t/28);
 if(t<94)return lerp(1,-.16,smooth((t-28)/66));
 return lerp(-.16,0,smooth((t-94)/56));
}

// B18.5a: reserve a lane below the HUD, using the union of the two atlases'
// measured visible bounds (alpha > 8), in the original 192 px frame.
// One calculation per pose, no additional render objects.
const visibleBounds = [
 [67,64,154,127],[49,26,168,120],[20,49,181,113],[20,29,167,113],
 [33,15,145,113],[42,11,134,113],[38,13,141,113],[24,24,161,113],
 [18,46,179,113],[28,66,180,113],[47,67,166,122],[53,67,156,128],
 [50,67,161,123],[35,64,175,113],[59,57,175,109],[60,17,145,109],
 [7,53,179,113],[43,9,150,112],[62,28,163,109],[61,17,147,110],
 [18,37,176,113],[27,25,168,113],[35,17,157,112],[39,13,146,112],
] as const;

export function phoenixVisibleTop(pose:ReturnType<typeof sampleFlight>) {
 const [x1,y1,x2,y2]=visibleBounds[pose.frame];
 // Sprite x is mirrored before applying pitch.
 const s=Math.sin(pose.pitch)*(-pose.facing),c=Math.cos(pose.pitch);
 const x=s>=0?x1:x2,y=c>=0?y1:y2;
 return pose.y+pose.size*((x-96)*s+(y-96)*c)/192;
}

export function phoenixVisibleLane(top:number,bottom:number,count:number,stationOffset=0) {
 const cell=50,rows=(bottom-top)/cell;
 const normalSpan=count>2?.64:count===2?.78:1;
 // A short irregular board and multi-bird combo use a proportionally
 // smaller silhouette. A single normal field retains the approved scale.
 const span=Math.min(normalSpan,Math.max(.44,(rows-.32)/3.76));
 const centre=top+cell*(.12+1.82*span);
 const extra=count>1?clamp(stationOffset*.10,0,cell*.46):0;
 return {ceiling:Math.min(bottom-cell*.28,centre+extra),span};
}

export function sampleVisiblePhoenix(
 t:number,start:Point,target:Point,top:number,ceiling:number,apexX:number,span:number,
) {
 const p=sampleFlight(t,start,target,50,ceiling,apexX);
 p.size*=1-(1-span)*p.height;
 // A bird starting in the uppermost row cannot climb to the normal
 // full-size hover point without disappearing behind the HUD. Give it
 // a brief upwards hop while compact, then let it open into the safe lane.
 if(start.y<p.ay-4&&t>=TIMES.opened&&t<TIMES.launch) {
  const u=clamp((t-TIMES.opened)/(TIMES.launch-TIMES.opened));
  const split=.20,initial=start.y-2;
  if(u<split) p.y=initial-Math.min(8,Math.max(0,start.y-top-13))*Math.sin(Math.PI*u/split);
  else p.y=lerp(initial,p.ay,smooth((u-split)/(1-split)));
 }
 // Only the air phase is fitted, preserving the folded jewel and exact
 // contact pose. Bound the opaque silhouette, not the transparent square.
 // The margin is inside the top edge of the board, clear of the HUD.
 if(t>=TIMES.opened&&t<TIMES.impact) {
  const margin=top+3;
  const extent=p.y-phoenixVisibleTop(p);
  if(extent>0&&p.y-extent<margin) {
   const available=Math.max(1,p.y-margin);
   p.size*=Math.min(1,available/extent);
  }
 }
 return p;
}

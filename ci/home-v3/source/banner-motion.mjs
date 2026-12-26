// Sapphire world banners: local-only animation, never repaint the full Home texture.
// One small 448x154 dynamic surface, reused for the selected world.
export const BANNER_WIDTH=448,BANNER_HEIGHT=154,BANNER_FRAME_MS=1000/14;
const W=BANNER_WIDTH,H=BANNER_HEIGHT,TAU=Math.PI*2;
const fract=x=>x-Math.floor(x),osc=(t,period,phase=0)=>Math.sin(TAU*t/period+phase);
const surface=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const worlds=new Set(['atlantis','jungle','safari','egypt','dinosaurs','ice']);
function cover(c,img){
 const scale=Math.max(W/img.width,H/img.height);
 c.clearRect(0,0,W,H);c.drawImage(img,(W-img.width*scale)/2,(H-img.height*scale)/2,img.width*scale,img.height*scale);
}
function mask(c){
 c.save();c.scale(W/239,H/101);c.beginPath();c.roundRect(0,0,239,101,15);c.restore();c.clip();
}
// Feathered local optical motion, rather than moving the entire landscape.
// The fixed base stays beneath the patch, so there are no exposed seams.
function shift(c,base,scratch,x,y,rx,ry,dx,dy){
 const q=scratch.layer.getContext('2d'),m=scratch.mask.getContext('2d');
 q.clearRect(0,0,W,H);q.globalCompositeOperation='source-over';q.drawImage(base,dx,dy);
 // Draw the feather mask as its own tiny alpha surface. This avoids
 // WebKit/compositor differences when a gradient uses destination-in.
 m.clearRect(0,0,W,H);m.save();m.translate(x*W,y*H);m.scale(rx*W,ry*H);
 const g=m.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.48,'rgba(255,255,255,.90)');g.addColorStop(1,'rgba(255,255,255,0)');
 m.fillStyle=g;m.fillRect(-1,-1,2,2);m.restore();
 q.globalCompositeOperation='destination-in';q.drawImage(scratch.mask,0,0);q.globalCompositeOperation='source-over';c.drawImage(scratch.layer,0,0);
}
function halo(c,x,y,rx,ry,color,alpha){
 if(alpha<=0)return;c.save();c.translate(x*W,y*H);c.scale(rx*W,ry*H);c.globalAlpha=alpha;
 const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,color);g.addColorStop(.35,color.replace(/rgba\(([^)]+),[^,]+\)$/,'rgba($1,0.28)'));g.addColorStop(1,'rgba(255,255,255,0)');
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function glint(c,x,y,t,period=5,phase=0,color='#fff4b4'){
 const p=fract(t/period+phase),a=Math.pow(Math.max(0,osc(p,1,-Math.PI/2)),8);
 if(a<.025)return;
 halo(c,x,y,.027,.069,'rgba(255,240,187,0.65)',a*.6);
 c.save();c.translate(x*W,y*H);c.globalAlpha=a*.9;c.fillStyle=color;c.beginPath();
 c.moveTo(0,-5);c.quadraticCurveTo(1,-1,7,0);c.quadraticCurveTo(1,1,0,5);c.quadraticCurveTo(-1,1,-7,0);c.quadraticCurveTo(-1,-1,0,-5);c.fill();c.restore();
}
function motes(c,t,kind,n=9){
 const snow=kind==='snow',dust=kind==='dust',bubbles=kind==='bubbles';
 for(let i=0;i<n;i++){
  const seed=fract((i+1)*.61803398875),phase=fract((i+1)*.41421356237);
  let x=fract(seed+(snow?.023:dust?.035:bubbles?.006:.012)*t),y=fract(phase+(snow?.045:dust?.005:bubbles?-.075:.014)*t);
  if(dust)y=.59+y*.39;
  if(bubbles){x=.05+x*.52;y=.61+y*.36;}
  if(kind==='fireflies'){x=.07+x*.60;y=.32+y*.58;}
  const a=(.22+.48*(.5+.5*osc(t,3.4+seed*3,phase*TAU)))*Math.min(1,x*18,(1-x)*18,y*16,(1-y)*16);
  const r=snow?(.8+seed*1.6):bubbles?(.7+seed*1.3):(.7+seed*1.35);
  c.save();c.globalAlpha=a;c.fillStyle=snow?'#edfaff':bubbles?'#b8f8ff':dust?'#ffdea2':'#f7f0a2';
  c.beginPath();c.arc(x*W,y*H,r,0,TAU);c.fill();c.restore();
 }
}
function water(c,t){
 // Tiny moving fragments of reflected light, limited to the visible pool.
 for(let i=0;i<11;i++){
  const p=fract(t*.17+i*.618),x=.035+fract(i*.37+p*.055)*.56,y=.80+fract(i*.71)*.17;
  c.save();c.globalAlpha=.10+.15*Math.sin(Math.PI*p);c.strokeStyle=i%3===0?'#e7ffff':'#83f4f5';c.lineWidth=.75;c.beginPath();
  c.ellipse(x*W,y*H,(5+9*p),.9,0,0,Math.PI);c.stroke();c.restore();
 }
}
function waterfall(c,t,x,y,w,h,phase){
 c.save();c.beginPath();c.rect(x*W,y*H,w*W,h*H);c.clip();
 for(let i=0;i<5;i++){
  const p=fract(t*.55+i*.27+phase),xx=(x+(i+.7)*w/5)*W,yy=(y+p*h)*H,len=6+8*fract(i*.618+phase);
  const g=c.createLinearGradient(0,yy,0,yy+len);g.addColorStop(0,'rgba(225,255,255,0)');g.addColorStop(.48,'rgba(226,255,255,0.50)');g.addColorStop(1,'rgba(207,255,255,0)');
  c.strokeStyle=g;c.lineWidth=.85;c.beginPath();c.moveTo(xx,yy);c.lineTo(xx+.4,yy+len);c.stroke();
 }c.restore();
}
function paint(c,base,scratch,world,t){
 c.clearRect(0,0,W,H);c.save();mask(c);c.drawImage(base,0,0);
 switch(world){
 case 'atlantis':
  shift(c,base,scratch,.15,.58,.12,.28,osc(t,2.7)*1.2,osc(t,1.8)*4.4);
  shift(c,base,scratch,.45,.60,.15,.32,osc(t,3.1)*1.1,osc(t,1.6,1)*3.8);
  shift(c,base,scratch,.20,.93,.40,.15,osc(t,3.6)*2,osc(t,2.8)*.5);
  waterfall(c,t,.012,.12,.07,.46,0);waterfall(c,t,.11,.50,.072,.31,.5);waterfall(c,t,.34,.57,.095,.22,.2);waterfall(c,t,.63,.29,.075,.35,.7);water(c,t);motes(c,t,'bubbles',6);glint(c,.85,.19,t,6.8,.12);glint(c,.72,.47,t,8.2,.64);break;
 case 'jungle':
  shift(c,base,scratch,.76,.22,.135,.29,osc(t,5.5)*4.2,osc(t,5.5,1)*3.3);
  shift(c,base,scratch,.84,.60,.15,.28,osc(t,4.3,.7)*2.1,osc(t,4.3)*2.6);
  shift(c,base,scratch,.10,.70,.18,.30,osc(t,4.8)*2.2,osc(t,5.1)*.7);
  motes(c,t,'fireflies',8);break;
 case 'safari':
  shift(c,base,scratch,.81,.24,.12,.34,osc(t,6.5)*4.4,osc(t,6.5,1)*3.3);
  shift(c,base,scratch,.71,.55,.10,.27,osc(t,7.2,1.3)*3.7,osc(t,7.2)*2.8);
  shift(c,base,scratch,.47,.92,.46,.12,osc(t,3.5)*2.4,osc(t,4.1)*.5);
  halo(c,.22,.51,.20,.38,'rgba(255,215,123,0.24)',.35+.2*osc(t,8));motes(c,t,'dust',8);break;
 case 'egypt':
  halo(c,.82,.20,.19,.36,'rgba(255,230,156,0.32)',.3+.2*osc(t,7.5));
  glint(c,.82,.17,t,5.5,.2);glint(c,.73,.53,t,7,.65);glint(c,.88,.58,t,8.3,.4);
  shift(c,base,scratch,.12,.12,.20,.23,osc(t,4.8)*1.8,osc(t,4.8,2)*1.2);
  motes(c,t,'dust',9);water(c,t);break;
 case 'dinosaurs':
  // Animate the already-painted flying reptile's wing region and the
  // youngster's head using small continuous offsets, not a second sprite.
  shift(c,base,scratch,.65,.10,.13,.24,osc(t,3.8)*3.0,osc(t,1.55)*5.2);
  shift(c,base,scratch,.54,.11,.10,.20,osc(t,3.8)*2.3,-osc(t,1.55)*4.7);
  shift(c,base,scratch,.45,.37,.13,.23,osc(t,5.7)*3.8,osc(t,5.7,1.2)*3.2);
  shift(c,base,scratch,.80,.19,.16,.24,osc(t,6.5)*2.1,-osc(t,5.1)*1.3);
  motes(c,t,'fireflies',5);break;
 case 'ice':
  halo(c,.48,.13,.30,.16,'rgba(87,255,210,0.35)',.42+.26*osc(t,8));
  halo(c,.75,.07,.25,.18,'rgba(115,255,208,0.34)',.38+.24*osc(t,6.7,1.4));
  shift(c,base,scratch,.61,.10,.34,.13,osc(t,8)*2.2,osc(t,6.8)*1.7);
  glint(c,.83,.62,t,6.8,.5,'#e0faff');glint(c,.91,.76,t,7.7,.2,'#e0faff');motes(c,t,'snow',14);break;
 }
 c.restore();
}
export function createBannerMotion(makeCanvas=surface,{reduceMotion=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true,hidden=()=>globalThis.document?.hidden===true}={}){
 let canvas,base,scratch,ctx,currentImage,currentWorld,lastClock=null,elapsed=0,lastPaint=-Infinity,disposed=false;
 return {
  frame(now,enabled,img,world,box){
   if(disposed||!enabled||!img||!worlds.has(world)||!box||!Number.isFinite(now)||reduceMotion()||hidden()){lastClock=null;return;}
   if(!canvas){canvas=makeCanvas(W,H);base=makeCanvas(W,H);scratch={layer:makeCanvas(W,H),mask:makeCanvas(W,H)};ctx=canvas.getContext('2d');if(!ctx)throw Error('Banner motion canvas unavailable');}
   const changedSource=currentImage!==img||currentWorld!==world;
   if(changedSource){currentImage=img;currentWorld=world;cover(base.getContext('2d'),img);elapsed=0;lastPaint=-Infinity;lastClock=null;}
   if(lastClock!==null)elapsed+=Math.min(100,Math.max(0,now-lastClock));lastClock=now;
   const changed=elapsed-lastPaint>=BANNER_FRAME_MS;
   if(changed){paint(ctx,base,scratch,world,(elapsed%1800000)/1000);lastPaint=elapsed;}
   return {canvas,box,changed};
  },
  destroy(){disposed=true;currentImage=null;for(const c of [canvas,base,scratch?.layer,scratch?.mask])if(c){c.width=1;c.height=1;}canvas=base=scratch=ctx=null;}
 };
}

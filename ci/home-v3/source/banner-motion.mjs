// Sapphire world banners: local-only animation, never repaint the full Home texture.
// One small 448x154 dynamic surface, reused for the selected world.
export const BANNER_WIDTH=448,BANNER_HEIGHT=154,BANNER_FRAME_MS=1000/24;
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
// A reusable feathered local layer: never deform the architecture or UI.
function feather(c,scratch,x,y,rx,ry,render){
 const q=scratch.layer.getContext('2d'),m=scratch.mask.getContext('2d');
 q.clearRect(0,0,W,H);q.globalCompositeOperation='source-over';q.globalAlpha=1;render(q);
 q.globalAlpha=1;m.clearRect(0,0,W,H);m.save();m.translate(x*W,y*H);m.scale(rx*W,ry*H);
 const g=m.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.55,'rgba(255,255,255,.96)');g.addColorStop(1,'rgba(255,255,255,0)');
 m.fillStyle=g;m.fillRect(-1,-1,2,2);m.restore();
 q.globalCompositeOperation='destination-in';q.drawImage(scratch.mask,0,0);q.globalCompositeOperation='source-over';c.drawImage(scratch.layer,0,0);
}
function shift(c,base,scratch,x,y,rx,ry,dx,dy){
 feather(c,scratch,x,y,rx,ry,q=>q.drawImage(base,dx,dy));
}
// Two continuously descending samples, offset by half their period. A
// sample fades to zero before it resets to the source's upper edge.
// Unlike a sine-wave offset, neither visible water sample ever rises.
export function descendingFlow(t,period,phase=0,distance=10){
 const p=fract(t/period+phase),q=fract(p+.5),a=Math.sin(Math.PI*p)**2;
 return {first:(p-.5)*distance,second:(q-.5)*distance,firstAlpha:a,secondAlpha:1-a};
}
function flowSkin(c,base,scratch,t,x,y,rx,ry,period,phase,distance){
 const f=descendingFlow(t,period,phase,distance);
 feather(c,scratch,x,y,rx,ry,q=>{
  q.drawImage(base,0,f.first);q.globalAlpha=f.secondAlpha;q.drawImage(base,0,f.second);
 });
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
// Light reflected by moving water, radiating away from its landing point.
function water(c,t,x0=.025,y0=.83,ww=.51,hh=.17){
 c.save();c.beginPath();c.rect(x0*W,y0*H,ww*W,hh*H);c.clip();
 for(let i=0;i<17;i++){
  const p=fract(t*(.24+.11*fract(i*.414))+i*.618),x=x0+ww*fract(i*.37+p*.14),y=y0+hh*fract(i*.71);
  c.globalAlpha=(.18+.29*Math.sin(Math.PI*p))*Math.min(1,p*6,(1-p)*6);c.strokeStyle=i%3===0?'#f2ffff':'#8ff8ff';c.lineWidth=.85+(i%3)*.16;c.beginPath();
  c.ellipse(x*W,y*H,(4+12*p),.7+1.1*p,0,Math.PI*.05,Math.PI*.95);c.stroke();
 }c.restore();
}
function waterfall(c,t,x,y,w,h,phase){
 c.save();c.beginPath();c.rect(x*W,y*H,w*W,h*H);c.clip();
 for(let i=0;i<10;i++){
  const speed=.80+.46*fract(i*.618+phase),p=fract(t*speed+i*.271+phase);
  const xx=(x+(i+.6)*w/10)*W,yy=(y+p*h)*H,len=7+13*fract(i*.618+phase);
  const edge=Math.min(1,p*7,(1-p)*7);
  const g=c.createLinearGradient(0,yy,0,yy+len);g.addColorStop(0,'rgba(225,255,255,0)');g.addColorStop(.40,'rgba(226,255,255,'+(.70*edge)+')');g.addColorStop(1,'rgba(207,255,255,0)');
  c.strokeStyle=g;c.lineWidth=.8+(i%3)*.35;c.beginPath();c.moveTo(xx,yy);c.lineTo(xx+.35,yy+len);c.stroke();
 }c.restore();
}
function splash(c,t,x,y,spread,phase=0){
 for(let i=0;i<9;i++){
  const p=fract(t*(.7+.16*fract(i*.414))+i*.618+phase),direction=i%2?1:-1;
  const xx=(x+direction*spread*(.15+.85*fract(i*.37))*p)*W;
  const yy=(y-.043*Math.sin(Math.PI*p)*(1+fract(i*.71))+p*.016)*H;
  c.save();c.globalAlpha=.65*Math.sin(Math.PI*p);c.fillStyle='#d2ffff';c.beginPath();c.ellipse(xx,yy,.65+fract(i*.41)*.85,.65,0,0,TAU);c.fill();c.restore();
 }
 // Little expanding surface ring rather than raising the whole pool.
 const p=fract(t*.7+phase);
 c.save();c.globalAlpha=.32*Math.sin(Math.PI*p);c.strokeStyle='#c1fbff';c.lineWidth=1.1;
 c.beginPath();c.ellipse(x*W,y*H,(3+spread*W*p),1+2.4*p,0,0,TAU);c.stroke();c.restore();
}
// A small moving flock in the available sky. The wings flap independently;
// birds enter and leave instead of wobbling back and forth.
function birds(c,t,{x0=.70,x1=1.02,y=.13,period=6.8,n=3,color='#326b84',size=1.3}={}){
 for(let i=0;i<n;i++){
  const p=fract(t/period+i*.09),x=x0+(x1-x0)*p;
  const yy=y+i*.043+.023*Math.sin(p*Math.PI)+.006*osc(t,1.1,i);
  const a=Math.min(1,p*11,(1-p)*11),wing=2.5+3*osc(t,.58+i*.07,i*1.9);
  if(a<=0)continue;c.save();c.translate(x*W,yy*H);c.scale(size,size);c.globalAlpha=a*.83;c.strokeStyle=color;c.lineWidth=1.1;c.lineCap='round';c.beginPath();
  c.moveTo(-5,-wing);c.quadraticCurveTo(-1,-wing*.75,0,1);c.quadraticCurveTo(2,-wing*.6,5,-wing*.48);c.stroke();c.restore();
 }
}
function sparkle(c,x,y,alpha,size=1,color='#fff7d3'){
 if(alpha<=0)return;
 halo(c,x,y,.03*size,.085*size,'rgba(255,240,182,.62)',alpha*.7);
 c.save();c.translate(x*W,y*H);c.scale(size,size);c.globalAlpha=alpha;c.fillStyle=color;c.beginPath();
 c.moveTo(0,-6);c.quadraticCurveTo(1.2,-1.2,7,0);c.quadraticCurveTo(1.2,1.2,0,6);c.quadraticCurveTo(-1.2,1.2,-7,0);c.quadraticCurveTo(-1.2,-1.2,0,-6);c.fill();c.restore();
}
function rimShine(c,t,x,y,rx,ry,period=4.8,phase=0,color='#fff7d3'){
 const p=fract(t/period+phase),a=Math.min(1,p*7,(1-p)*7);
 // Travel across the illuminated upper rim, with a dim tail and no jump.
 const angle=-Math.PI*.92+Math.PI*.87*p;
 sparkle(c,x+rx*Math.cos(angle),y+ry*Math.sin(angle),a*.91,1.10,color);
}
// Actual water areas on the original Atlantis artwork; intentionally
// narrow masks avoid the stone edges, columns and medallion.
const ATLANTIS_FALLS=[
 [.105,.15,.038,.18,.64,.10,12,.074,0,.068,.31],
 [.061,.64,.030,.18,.61,.33,13,.032,.48,.054,.34],
 [.170,.66,.035,.18,.72,.60,13,.137,.49,.057,.34],
 [.374,.68,.044,.13,.68,.18,12,.331,.57,.077,.24],
 [.653,.42,.026,.14,.82,.71,10,.631,.29,.047,.28]
];
function atlantis(c,base,scratch,t){
 for(const [x,y,rx,ry,period,phase,distance,fx,fy,fw,fh] of ATLANTIS_FALLS){
  flowSkin(c,base,scratch,t,x,y,rx,ry,period,phase,distance);
  waterfall(c,t,fx,fy,fw,fh,phase);
 }
 // Wind acts on greenery and coral only; temple walls remain motionless.
 shift(c,base,scratch,.966,.44,.034,.18,osc(t,3.1)*3.2,osc(t,3.8,1)*1.8);
 shift(c,base,scratch,.038,.83,.039,.145,osc(t,4.1)*3.6,osc(t,3.3,1)*1.4);
 water(c,t);splash(c,t,.075,.843,.045,.17);splash(c,t,.165,.853,.055,.67);splash(c,t,.373,.805,.070,.39);
 motes(c,t,'bubbles',10);
 birds(c,t,{x0:.735,x1:1.02,y:.083,period:7.2,n:3,color:'#497f95',size:1.22});
 // Golden rim travels, the engraved trident remains fixed.
 rimShine(c,t,.812,.705,.139,.389,4.1,.20);
 sparkle(c,.836,.309,.30+.42*Math.pow(.5+.5*osc(t,2.7),3),1.35);
 glint(c,.739,.56,t,3.4,.28);glint(c,.90,.59,t,4.9,.64);
}
function paint(c,base,scratch,world,t){
 c.clearRect(0,0,W,H);c.save();mask(c);c.drawImage(base,0,0);
 switch(world){
 case 'atlantis':
  atlantis(c,base,scratch,t);break;
 case 'jungle':
  shift(c,base,scratch,.76,.22,.135,.29,osc(t,5.5)*4.2,osc(t,5.5,1)*3.3);
  shift(c,base,scratch,.84,.60,.15,.28,osc(t,4.3,.7)*2.1,osc(t,4.3)*2.6);
  shift(c,base,scratch,.10,.70,.18,.30,osc(t,4.8)*2.2,osc(t,5.1)*.7);
  flowSkin(c,base,scratch,t,.50,.48,.035,.20,.83,.27,11);waterfall(c,t,.478,.31,.044,.35,.4);
  motes(c,t,'fireflies',14);glint(c,.74,.18,t,4.1,.46);break;
 case 'safari':
  shift(c,base,scratch,.81,.24,.12,.34,osc(t,6.5)*4.4,osc(t,6.5,1)*3.3);
  shift(c,base,scratch,.71,.55,.10,.27,osc(t,7.2,1.3)*3.7,osc(t,7.2)*2.8);
  shift(c,base,scratch,.47,.92,.46,.12,osc(t,3.5)*2.4,osc(t,4.1)*.5);
  halo(c,.22,.51,.20,.38,'rgba(255,215,123,0.24)',.35+.2*osc(t,8));motes(c,t,'dust',13);birds(c,t,{x0:.36,x1:.68,y:.18,period:7.4,n:3,color:'#775d65',size:1.25});break;
 case 'egypt':
  halo(c,.82,.20,.19,.36,'rgba(255,230,156,0.32)',.3+.2*osc(t,7.5));
  glint(c,.82,.17,t,5.5,.2);glint(c,.73,.53,t,7,.65);glint(c,.88,.58,t,8.3,.4);
  shift(c,base,scratch,.12,.12,.20,.23,osc(t,4.8)*1.8,osc(t,4.8,2)*1.2);
  rimShine(c,t,.826,.61,.14,.43,4.2,.5);motes(c,t,'dust',15);water(c,t,.025,.86,.57,.13);birds(c,t,{x0:.51,x1:.77,y:.10,period:8,n:2,color:'#997c6c',size:1.2});break;
 case 'dinosaurs':
  // Animate the already-painted flying reptile's wing region and the
  // youngster's head using small continuous offsets, not a second sprite.
  shift(c,base,scratch,.65,.10,.13,.24,osc(t,3.8)*3.0,osc(t,1.55)*5.2);
  shift(c,base,scratch,.54,.11,.10,.20,osc(t,3.8)*2.3,-osc(t,1.55)*4.7);
  shift(c,base,scratch,.45,.37,.13,.23,osc(t,5.7)*3.8,osc(t,5.7,1.2)*3.2);
  shift(c,base,scratch,.80,.19,.16,.24,osc(t,6.5)*2.1,-osc(t,5.1)*1.3);
  flowSkin(c,base,scratch,t,.826,.66,.032,.23,.76,.3,12);waterfall(c,t,.806,.46,.041,.37,.3);
  flowSkin(c,base,scratch,t,.91,.84,.047,.14,.68,.6,10);waterfall(c,t,.885,.73,.06,.22,.6);motes(c,t,'fireflies',8);break;
 case 'ice':
  halo(c,.48,.13,.30,.16,'rgba(87,255,210,0.35)',.42+.26*osc(t,8));
  halo(c,.75,.07,.25,.18,'rgba(115,255,208,0.34)',.38+.24*osc(t,6.7,1.4));
  shift(c,base,scratch,.61,.10,.34,.13,osc(t,8)*2.2,osc(t,6.8)*1.7);
  glint(c,.83,.62,t,3.7,.5,'#e0faff');glint(c,.91,.76,t,4.3,.2,'#e0faff');
  halo(c,.28+.40*fract(t/8),.12,.22,.20,'rgba(106,255,218,.28)',.52*Math.sin(Math.PI*fract(t/8)));motes(c,t,'snow',24);break;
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

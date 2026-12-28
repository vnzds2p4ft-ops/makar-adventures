// V3 Home: approved independently generated art and real game state.
// Logical rewards remain in the original scene store; the visual mosaic is independent.
import {HOME_VISUAL_TOTAL,homePuzzleGeometry,homeVisualOpen,homeVisualPiecePath,homeLockedSeams,captureHomePiece} from './home-puzzle.mjs?v=8';
import {WORLDS,TABS,LABELS,worldFile,coverRect,layout,toggleParts,DOCK_STOPS,SWITCH_OPACITY,FOREGROUND_SCALE,HUD_BODY} from './layout.mjs?v=12';
import {readAppearance,cleanAppearance,appearanceUrl} from './appearance.mjs?v=3';
import {createBannerMotion} from './banner-motion.mjs?v=2';
import {createIslandDevelopment,polishSceneArt} from './island-development.mjs?v=5';
const REF_W=941,REF_H=1672;
const fixed=['actions/sapphire-tasks','actions/sapphire-events','actions/sapphire-level','buttons/play-base','icons/coin','icons/heart','icons/settings','icons/map','icons/ranking','icons/home','icons/team','icons/shop'];
const imageUrl=name=>new URL('assets/'+name+'.webp'+(name==='scenes/atlantis-foreground'?'?v=13':name.startsWith('actions/sapphire-')?'?v=7':''),import.meta.url).href;
const image=url=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('V3 missing asset: '+url));im.src=url;});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const rect=(x,y,w,h)=>[x,y,w,h];
function draw(c,img,b){if(img)c.drawImage(img,...b);}
// Expand only the low rock plinth. A cached continuous, alpha-correct
// bilinear warp replaces the old 24 wide strips (visible stairs in the rock
// and grass). Render the unchanged upper artwork and the smooth lower
// texture with just two draw calls; do not read pixels on each redraw.
const rockBandCache=new WeakMap();
const defaultRockCanvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
export function resampleRockBand(source,iw,rows,target,ow,oh,firstWidth){
 for(let y=0;y<oh;y++){
  const t=(y+.5)/oh,p=Math.min(1,t*2.2),ease=p*p*(3-2*p);
  const bw=firstWidth+(ow-firstWidth)*ease,left=(ow-bw)/2;
  // Source row zero is the last row of the unwarped top, so the
  // interpolation is continuous at the join as well as within the plinth.
  const sy=Math.min(rows-1,.5+t*(rows-1)),y0=Math.floor(sy),y1=Math.min(rows-1,y0+1),fy=sy-y0;
  const lo=Math.max(0,Math.ceil(left-.5)),hi=Math.min(ow-1,Math.floor(left+bw-.5));
  for(let x=lo;x<=hi;x++){
   const sx=Math.max(0,Math.min(iw-1,(x+.5-left)*iw/bw-.5));
   const x0=Math.floor(sx),x1=Math.min(iw-1,x0+1),fx=sx-x0;
   const a=(y0*iw+x0)*4,b=(y0*iw+x1)*4,c=(y1*iw+x0)*4,d=(y1*iw+x1)*4;
   // Interpolate premultiplied RGB, then unpremultiply once. Transparent
   // edge pixels cannot leave dark halos along the natural silhouette.
   const wa=source[a+3]*(1-fx)*(1-fy),wb=source[b+3]*fx*(1-fy),wc=source[c+3]*(1-fx)*fy,wd=source[d+3]*fx*fy;
   const alpha=wa+wb+wc+wd,i=(y*ow+x)*4;
   if(alpha<=0)continue;
   target[i+3]=alpha;
   for(let z=0;z<3;z++)target[i+z]=(source[a+z]*wa+source[b+z]*wb+source[c+z]*wc+source[d+z]*wd)/alpha;
  }
 }
}
function rockBand(img,iw,ih,split,w,outerW,tailH,makeCanvas){
 const ow=Math.ceil(iw*outerW/w),oh=Math.ceil(iw*tailH/w),firstWidth=ow*w/outerW;
 const key=[iw,ih,split,ow,oh,firstWidth.toFixed(5)].join(':');
 const cached=rockBandCache.get(img);
 if(cached?.key===key)return cached.canvas;
 if(cached?.canvas){cached.canvas.width=1;cached.canvas.height=1;}
 let temp,canvas;
 try{
  const rows=ih-split+1;
  temp=makeCanvas(iw,rows);
  const src=temp.getContext('2d',{willReadFrequently:true});
  src.drawImage(img,0,split-1,iw,rows,0,0,iw,rows);
  const {data}=src.getImageData(0,0,iw,rows);
  canvas=makeCanvas(ow,oh);const tc=canvas.getContext('2d'),pixels=tc.createImageData(ow,oh);
  resampleRockBand(data,iw,rows,pixels.data,ow,oh,firstWidth);
  tc.putImageData(pixels,0,0);
  rockBandCache.set(img,{key,canvas});return canvas;
 }catch{
  // A constrained device may decline image readback. Keep a single smooth
  // proportional-width lower draw rather than reintroducing strip steps.
  if(canvas){canvas.width=1;canvas.height=1;}
  rockBandCache.set(img,{key,canvas:null});return null;
 }finally{
  if(temp){temp.width=1;temp.height=1;}
 }
}
export function releaseRockBand(img){
 const cached=img&&rockBandCache.get(img);
 if(cached?.canvas){cached.canvas.width=1;cached.canvas.height=1;}
 if(img)rockBandCache.delete(img);
}
export function paintHomeForeground(c,img,l,makeCanvas=defaultRockCanvas){
 if(!img)return;
 const [x,y,w,h]=l.fg,iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
 const split=Math.floor(ih*.90),top=h*split/ih,tailH=h-top+l.u*.15,outerW=l.u*1.23;
 const band=rockBand(img,iw,ih,split,w,outerW,tailH,makeCanvas);
 // Snap the shared join to an exact backing-store row. Adjacent
 // fractional Canvas rectangles can otherwise leave a thin hairline.
 const transform=c.getTransform?.(),sy=transform?.d||1,dy=transform?.f||0;
 const join=transform?(Math.round((y+top)*sy+dy)-dy)/sy:y+top;
 const bottom=y+top+tailH;
 c.drawImage(img,0,0,iw,split,x,y,w,join-y);
 if(band)c.drawImage(band,x+(w-outerW)/2,join,outerW,bottom-join);
 else c.drawImage(img,0,split,iw,ih-split,x,join,w,bottom-join);
}
function contain(c,img,[x,y,w,h]){
 if(!img)return;const s=Math.min(w/img.width,h/img.height);draw(c,img,[x+(w-img.width*s)/2,y+(h-img.height*s)/2,img.width*s,img.height*s]);
}
// Cache alpha bounds once per switch icon, then centre the visible artwork
// rather than its potentially asymmetric transparent padding.
const visualBounds=new WeakMap();
function containCenteredArt(c,img,[x,y,w,h]){
 if(!img)return;
 let bounds=visualBounds.get(img);
 if(!bounds){
  bounds=[0,0,img.width,img.height];
  try{
   const scale=Math.min(1,256/Math.max(img.width,img.height)),sample=document.createElement('canvas');
   sample.width=Math.max(1,Math.round(img.width*scale));sample.height=Math.max(1,Math.round(img.height*scale));
   const sc=sample.getContext('2d',{willReadFrequently:true});sc.drawImage(img,0,0,sample.width,sample.height);
   const {data}=sc.getImageData(0,0,sample.width,sample.height);let left=sample.width,right=-1,top=sample.height,bottom=-1;
   for(let iy=0;iy<sample.height;iy++)for(let ix=0;ix<sample.width;ix++){if(data[(iy*sample.width+ix)*4+3]<48)continue;left=Math.min(left,ix);right=Math.max(right,ix);top=Math.min(top,iy);bottom=Math.max(bottom,iy);}
   if(right>=left&&bottom>=top){const sx=img.width/sample.width,sy=img.height/sample.height;bounds=[left*sx,top*sy,(right-left+1)*sx,(bottom-top+1)*sy];}
  }catch{/* Default to the full image if pixel access is unavailable. */}
  visualBounds.set(img,bounds);
 }
 const [bx,by,bw,bh]=bounds,s=Math.min(w/bw,h/bh);
 draw(c,img,[x+(w-bw*s)/2-bx*s,y+(h-bh*s)/2-by*s,img.width*s,img.height*s]);
}
function round(c,[x,y,w,h],radius){c.beginPath();c.roundRect(x,y,w,h,Math.min(radius,w/2,h/2));}
function masked(c,img,b,sourceW,sourceH,r){
 if(!img)return;
 // Round in original HUD pixels before non-uniform scaling: the contours
 // follow the actual elliptical opening instead of a generic CSS radius.
 const [x,y,w,h]=b,sx=w/sourceW,sy=h/sourceH;c.save();c.translate(x,y);c.scale(sx,sy);
 round(c,[0,0,sourceW,sourceH],r);c.clip();c.scale(1/sx,1/sy);c.translate(-x,-y);
 draw(c,img,coverRect(img.width,img.height,w,h,x,y));c.restore();
}
// Render contact and cast shadows independently so the shadow really sits on
// the rock in the direction of the scene light, rather than looking like a
// dark outline. These gradients are independent of Safari's Canvas filter.
function contactShadow(c,b,strength=.80,kind='rock'){
 const [x,y,w,h]=b,rgb=kind==='water'?'4,42,45':kind==='ice'?'11,42,73':'51,24,9';
 const ellipse=(cx,cy,rx,ry,opacity)=>{
  c.save();c.translate(x+w*cx,y+h*cy);c.scale(w*rx,h*ry);
  const shade=c.createRadialGradient(0,0,0,0,0,1);
  shade.addColorStop(0,'rgba('+rgb+','+opacity+')');shade.addColorStop(.4,'rgba('+rgb+','+(opacity*.84)+')');
  shade.addColorStop(.72,'rgba('+rgb+','+(opacity*.40)+')');shade.addColorStop(1,'rgba('+rgb+',0)');
  c.fillStyle=shade;c.fillRect(-1,-1,2,2);c.restore();
 };
 ellipse(.54,1.015,.58,.23,strength*.74);
 ellipse(.505,.977,.47,.115,strength);
}
// Canvas shadow offsets and blur are measured in backing-store pixels.
// Scale them explicitly to keep the same visual depth at 1x and iPhone 3x.
function shadowed(c,img,b,kind='rock'){
 const dpr=Math.max(.5,Math.abs(c.getTransform?.().a||1)),h=b[3],rock=kind!=='water';
 c.save();c.shadowColor=kind==='ice'?'rgba(10,41,75,.77)':rock?'rgba(58,27,9,.77)':'rgba(0,36,39,.73)';
 c.shadowBlur=h*(rock ? .073 : .064)*dpr;c.shadowOffsetX=h*.034*dpr;c.shadowOffsetY=h*(rock ? .074 : .052)*dpr;
 draw(c,img,b);c.restore();
}
function shadowedIcon(c,img,b,centered=false){
 const dpr=Math.max(.5,Math.abs(c.getTransform?.().a||1)),h=b[3];
 c.save();c.shadowColor=themedRGBA(0,42,41,.72);c.shadowBlur=h*.045*dpr;c.shadowOffsetX=h*.016*dpr;c.shadowOffsetY=h*.045*dpr;
 (centered?containCenteredArt:contain)(c,img,b);c.restore();
}
// Apply an S-shaped luminance curve at the asset's original resolution, once
// per home instance. Preserve alpha and local colour so Safari and other
// browsers show the same tonal depth even without CanvasRenderingContext2D.filter.
// The same graded landscape is used for puzzle piece captures.
// Keep the source illumination of Makar, Buddy and the rock: heavy S-curves
// made the hair and stone crevices too dark. The sandstone controls are
// graded separately, with a gentle compression rather than added contrast.
const TONE=Object.freeze({landscape:[.34,1.025],foreground:[.15,.975],stone:[-.26,.94],chrome:[.95,1.045]});
function hslRgb(h,s,l){
 h=(h+360)%360;const ch=(1-Math.abs(2*l-1))*s,xx=ch*(1-Math.abs(h/60%2-1)),m=l-ch/2;
 const arr=h<60?[ch,xx,0]:h<120?[xx,ch,0]:h<180?[0,ch,xx]:h<240?[0,xx,ch]:h<300?[xx,0,ch]:[ch,0,xx];
 return arr.map(x=>Math.round((x+m)*255));
}
// Satin sapphire colour transform for existing blue artwork and text shadows.
function tRGB(r,g,b){
 r/=255;g/=255;b/=255;const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2;
 if(d<.018)return [r*255,g*255,b*255];
 const h=(max===r?(g-b)/d+(g<b?6:0):max===g?(b-r)/d+2:(r-g)/d+4)*60;
 if(h<115||h>225)return [r*255,g*255,b*255];
 const sat=d/(1-Math.abs(2*l-1))*.81;
 return hslRgb(211,Math.min(.77,.24+sat*.74),.048+.775*l);
}
function themedHex(hex){const a=hex.match(/\w\w/g).map(v=>parseInt(v,16));return '#'+tRGB(...a).map(x=>Math.round(x).toString(16).padStart(2,'0')).join('');}
function themedRGBA(r,g,b,a){return 'rgba('+tRGB(r,g,b).map(Math.round).join(',')+','+a+')'}
function gradeArt(img,kind,key){
 const [amount,saturation]=TONE[kind],w=img.width,h=img.height;
 if(!w||!h||w*h>4000000)return img;
 let out;
 try{
  out=Object.assign(document.createElement('canvas'),{width:w,height:h});
  const c=out.getContext('2d',{willReadFrequently:true});if(!c)throw Error('no 2D');
  c.drawImage(img,0,0);
  const pixels=c.getImageData(0,0,w,h),data=pixels.data,curve=new Float32Array(256);
  for(let n=0;n<256;n++){const p=n/255;curve[n]=255*(p+amount*(p*p*(3-2*p)-p));}
  for(let i=0;i<data.length;i+=4){
   if(!data[i+3])continue;
   const r=data[i],g=data[i+1],b=data[i+2],y=.2126*r+.7152*g+.0722*b,t=curve[Math.round(y)];
   // Protect the bright yellow/white highlights from aggressive clipping.
   const chroma=1+(saturation-1)*Math.min(1,y/34,(255-y)/24);
   data[i]=t+(r-y)*chroma;data[i+1]=t+(g-y)*chroma;data[i+2]=t+(b-y)*chroma;if(kind==='chrome'){const [rr,gg,bb]=tRGB(data[i],data[i+1],data[i+2]);data[i]=rr;data[i+1]=gg;data[i+2]=bb;}
  }
  if(key==='actions/stone-level'){
   // Limestone rather than metallic orange: a soft pore and grain texture,
   // sunlight on the facets, a broad creamy writing surface and warm depth.
   const ramp=[[0,[88,51,28]],[.26,[157,99,51]],[.45,[211,153,93]],[.60,[240,194,131]],[.78,[252,222,170]],[1,[255,244,213]]];
   for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){
    const i=(yy*w+xx)*4;if(!data[i+3])continue;
    const px=xx/w,py=yy/h,cy=.474,halfHeight=.319,rr=halfHeight*h/w;
    const dx=Math.max(0,Math.abs(px-.5)-(.5-.086-rr));
    const d=Math.hypot(dx*w/h,py-cy)-halfHeight;
    let inner=Math.max(0,Math.min(1,(-d-.004)/.038));inner=inner*inner*(3-2*inner);
    let lum=(.2126*data[i]+.7152*data[i+1]+.0722*data[i+2])/255;
    // The inset is cut from pale stone, with compressed highlights rather
    // than a dark enamel or shiny varnish well.
    lum=Math.max(0,Math.min(1,lum*.88+.02+inner*.203));
    let a=ramp[0],b=ramp[1];for(let n=1;n<ramp.length;n++){if(lum<=ramp[n][0]){a=ramp[n-1];b=ramp[n];break;}}
    const f=(lum-a[0])/(b[0]-a[0]);
    for(let j=0;j<3;j++)data[i+j]=a[1][j]+(b[1][j]-a[1][j])*f;
   }
  }
  if((key==='actions/stone-tasks'||key==='actions/stone-events')){
   // Unify the sandy material without changing the pictograms' green checks
   // or the turquoise cabochon; the icons remain instantly identifiable.
   for(let i=0;i<data.length;i+=4){if(!data[i+3])continue;
    const r=data[i],g=data[i+1],b=data[i+2];if(r<g*1.045||g<b*1.04||r-b<18)continue;
    const l=.2126*r+.7152*g+.0722*b,blend=.58*Math.min(1,(r-g)/19,(g-b)/22);
    const target=hslRgb(35,.45,Math.min(.96,.09+.91*l/255));
    for(let j=0;j<3;j++)data[i+j]+=(target[j]-data[i+j])*blend;
   }
  }
  c.putImageData(pixels,0,0);return out;
 }catch{if(out){out.width=1;out.height=1;}return img;}
}
function ink(c,value,x,y,size,maxWidth,color='#fff9df',stroke='#07504f'){
 c.save();c.font='900 '+Math.max(9,size)+'px "Makar Sapphire Soft", "M PLUS Rounded 1c", Arial, sans-serif';c.textAlign='center';c.textBaseline='alphabetic';c.lineJoin='round';
 const text=String(value),m=c.measureText(text),sx=Math.min(1,maxWidth/Math.max(1,m.width));
 // Align the actual painted glyph bounds, not the nominal font line box.
 if(Number.isFinite(m.actualBoundingBoxLeft)&&Number.isFinite(m.actualBoundingBoxRight))x+=(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)*sx/2;
 if(Number.isFinite(m.actualBoundingBoxAscent)&&Number.isFinite(m.actualBoundingBoxDescent))y+=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;else c.textBaseline='middle';
 const dpr=Math.max(.5,Math.abs(c.getTransform?.().a||1));
 c.shadowColor=themedRGBA(0,43,33,.72);c.shadowBlur=Math.max(.7,size*.055)*dpr;c.shadowOffsetY=size*.055*dpr;
 c.strokeStyle=stroke.startsWith('#')?themedHex(stroke):stroke;c.lineWidth=Math.max(1,size*.125);c.strokeText(text,x,y,maxWidth);
 c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0;c.fillStyle=color;c.fillText(text,x,y,maxWidth);c.restore();
}
const mid=b=>[b[0]+b[2]/2,b[1]+b[3]/2];
const inset=(b,x,y,w,h)=>[b[0]+b[2]*x,b[1]+b[3]*y,b[2]*w,b[3]*h];
function press(c,state,name,b,fn){
 c.save();if(state.pressed===name){const [x,y]=mid(b);c.translate(x,y);c.scale(.97,.97);c.translate(-x,-y);}fn();c.restore();
}
// Use the same full-bleed new artwork in Safari and standalone.
const landscapeBox=(bg,l)=>l.w/l.h<=.70?[0,0,l.w,l.h]:coverRect(bg.width,bg.height,l.w,l.h);
// Exact cover mapping for the live landscape and its earned-piece flights.
function landscapeMapping(bg,l){
 const [x,y,w,h]=landscapeBox(bg,l),sx=l.w/REF_W,sy=l.h/REF_H;
 return [x/sx,y/sy,w/sx,h/sy];
}
// Only the landscape participates in the puzzle; the independent foreground is painted afterwards.
export const HOME_PUZZLE_VEIL='rgba(43,58,65,.20)';
export const HOME_PUZZLE_DESAT='rgba(151,151,151,.38)';
// Empty pockets retain the original scenery, but with distinctly subdued
// luminance and chroma; assembled pieces remain full-colour original art.
export const HOME_PUZZLE_TONE=Object.freeze({chroma:.58,luminance:.84,opacity:.96});
// Hairline joints in matte printed pieces, not ink drawn over scenery.
// The wide low-alpha pass eases the edge into the image.
export const HOME_PUZZLE_SEAM='rgba(25,49,56,.075)';
export const HOME_PUZZLE_GROOVE='rgba(24,47,54,.24)';
export const HOME_PUZZLE_LINE_WIDTH=2.8;
export const HOME_PUZZLE_GROOVE_WIDTH=1.0;
// Sunlight comes from the upper left. A missing tile is recessed: its
// near (upper/left) wall is in shadow, its far (lower/right) wall catches light.
export const HOME_PUZZLE_BEVEL=Object.freeze([
 // Soft stacked contact shadow, falling only into the missing area.
 Object.freeze({dx:2.4,dy:3.0,width:10.0,color:'rgba(22,39,45,.065)'}),
 Object.freeze({dx:1.8,dy:2.2,width:6.0,color:'rgba(22,39,45,.105)'}),
 Object.freeze({dx:.85,dy:1.15,width:2.9,color:'rgba(22,39,45,.145)'}),
 // Faint reflected ambient light, never a specular white rim.
 Object.freeze({dx:-1.8,dy:-2.2,width:5.6,color:'rgba(235,223,193,.055)'}),
 Object.freeze({dx:-.7,dy:-.95,width:1.8,color:'rgba(235,223,193,.08)'}),
]);
const FULL_PUZZLE_GRID=new Set();
// Only missing cells get a quiet, warm, matte underprint.
// Prefilled edge and scattered cells are genuinely full colour.
// Cache a muted, contrast-preserving warm version of ONLY the
// landscape. A single half-resolution texture per active chapter preserves
// image detail and keeps the live redraw independent of pixel readback.
const puzzleGhostCache=new WeakMap();
function puzzleGhost(bg,l,chapter){
 if(!bg||typeof document==='undefined')return null;
 const map=landscapeMapping(bg,l),key=[chapter,...map.map(x=>x.toFixed(3))].join(':');
 const previous=puzzleGhostCache.get(bg);
 if(previous?.key===key)return previous.canvas;
 if(previous?.canvas){previous.canvas.width=1;previous.canvas.height=1;}
 let canvas;
 try{
  const w=470,h=836;
  canvas=Object.assign(document.createElement('canvas'),{width:w,height:h});
  const c=canvas.getContext('2d',{willReadFrequently:true});
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  c.drawImage(bg,map[0]*w/REF_W,map[1]*h/REF_H,map[2]*w/REF_W,map[3]*h/REF_H);
  const d=c.getImageData(0,0,w,h);
  const {chroma,luminance,opacity}=HOME_PUZZLE_TONE,neutral=1-chroma,alpha=Math.round(255*opacity);
  for(let iy=0;iy<h;iy++){
   for(let ix=0;ix<w;ix++){
    const i=(iy*w+ix)*4,r=d.data[i],g=d.data[i+1],b=d.data[i+2];
    const lum=.2126*r+.7152*g+.0722*b;
    // Keep the local colours and luminance relationships. The darker,
    // less saturated underprint reads as a recessed missing piece without
    // a stronger seam, specular reflection or flat grey overlay.
    d.data[i]=luminance*(chroma*r+neutral*lum)+8;
    d.data[i+1]=luminance*(chroma*g+neutral*lum)+7;
    d.data[i+2]=luminance*(chroma*b+neutral*lum)+5;
    d.data[i+3]=alpha;
   }
  }
  c.putImageData(d,0,0);
  puzzleGhostCache.set(bg,{key,canvas});return canvas;
 }catch{
  if(canvas){canvas.width=1;canvas.height=1;}
  puzzleGhostCache.set(bg,{key,canvas:null});return null;
 }
}
function releasePuzzleGhost(bg){
 const entry=bg&&puzzleGhostCache.get(bg);
 if(entry?.canvas){entry.canvas.width=1;entry.canvas.height=1;}
 if(bg)puzzleGhostCache.delete(bg);
}
export function paintHomePuzzle(c,l,state,bg){
 const chapter=state.chapter,open=homeVisualOpen(chapter,state.regions||[]);
 if(open.size>=HOME_VISUAL_TOTAL)return;
 c.save();c.scale(l.w/REF_W,l.h/REF_H);
 c.beginPath();for(let i=0;i<HOME_VISUAL_TOTAL;i++)if(!open.has(i))homeVisualPiecePath(c,i,chapter);
 c.save();c.clip();
 const ghost=puzzleGhost(bg,l,chapter);
 if(ghost)c.drawImage(ghost,0,0,REF_W,REF_H);
 else{
  c.save();c.globalCompositeOperation='saturation';
  c.fillStyle=HOME_PUZZLE_DESAT;c.fill();c.restore();
  c.fillStyle=HOME_PUZZLE_VEIL;c.fill();
 }
 c.restore();
 // Missing pieces are shallow depressions, not raised glass tiles.
 // Clip the shadow and reflected light into the empty piece. Solved tiles
 // stay at the original image plane and receive only the fine shared grid.
 for(let id=0;id<HOME_VISUAL_TOTAL;id++){
  if(open.has(id))continue;
  c.save();c.beginPath();homeVisualPiecePath(c,id,chapter);c.clip();
  c.lineCap='round';c.lineJoin='round';
  for(const edge of HOME_PUZZLE_BEVEL){
   c.save();c.translate(edge.dx,edge.dy);
   c.beginPath();homeVisualPiecePath(c,id,chapter);
   c.lineWidth=edge.width;c.strokeStyle=edge.color;c.stroke();c.restore();
  }
  c.restore();
 }
 // Show the complete jigsaw grid, including seams between solved pieces,
 // until the last logical piece is collected. The early exit above then
 // removes EVERY contour and the landscape is left entirely untouched.
 c.beginPath();homeLockedSeams(c,chapter,FULL_PUZZLE_GRID);c.lineCap='round';c.lineJoin='round';
 c.lineWidth=HOME_PUZZLE_LINE_WIDTH;c.strokeStyle=HOME_PUZZLE_SEAM;c.stroke();
 c.lineWidth=HOME_PUZZLE_GROOVE_WIDTH;c.strokeStyle=HOME_PUZZLE_GROOVE;c.stroke();
 c.restore();
}
// A shared satin-blue material, matching the unchanged bottom dock. The
// top controls now use a single slender rim, not the old raised plastic frame.
let grainTile;
function matteGrain(c){
 if(!c.createPattern||typeof document==='undefined')return null;
 if(!grainTile){grainTile=Object.assign(document.createElement('canvas'),{width:80,height:80});const t=grainTile.getContext('2d'),d=t.createImageData(80,80);let seed=41;for(let i=0;i<d.data.length;i+=4){seed=(seed*1664525+1013904223)>>>0;const v=seed>>>24;d.data[i]=d.data[i+1]=d.data[i+2]=v<128?18:230;d.data[i+3]=Math.round(Math.abs(v-128)*.28);}t.putImageData(d,0,0);}
 return c.createPattern(grainTile,'repeat');
}
function matteShell(c,b,radius,{bright=false,shadow=true,outline=true}={}){
 const [x,y,w,h]=b,dpr=Math.max(.5,Math.abs(c.getTransform?.().a||1));
 c.save();round(c,b,radius);
 if(shadow){c.shadowColor='rgba(12,33,53,.42)';c.shadowBlur=4*dpr;c.shadowOffsetY=2*dpr;}
 const g=c.createLinearGradient(x,y,x+w*.14,y+h);
 if(bright){g.addColorStop(0,'#6194b1');g.addColorStop(.40,'#4380a0');g.addColorStop(1,'#2d5c79');}
 else{g.addColorStop(0,'#4f88a7');g.addColorStop(.46,'#377a9a');g.addColorStop(1,'#24506d');}
 c.fillStyle=g;c.fill();c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0;
 // Wide soft bevel with restrained highlight on the light-facing edge.
 if(outline){c.strokeStyle='#214863';c.lineWidth=1.4;c.stroke();round(c,[x+1,y+1,w-2,h-2],Math.max(1,radius-1));const edge=c.createLinearGradient(x,y,x+w*.16,y+h);edge.addColorStop(0,'rgba(199,225,231,.70)');edge.addColorStop(.45,'rgba(119,167,190,.28)');edge.addColorStop(1,'rgba(18,53,76,.45)');c.strokeStyle=edge;c.lineWidth=1.25;c.stroke();}
 c.save();round(c,[x+2,y+2,w-4,h-4],Math.max(1,radius-2));c.clip();const texture=matteGrain(c);if(texture){c.globalAlpha=.16;c.fillStyle=texture;c.fillRect(x,y,w,h);}c.restore();
 c.restore();
}
function paintLevelBadge(c,l,state){
 const b=l.levelBadge,[x,y,w,h]=b;
 matteShell(c,b,l.u*.022,{bright:true,shadow:true});
 const level=Number.isFinite(Number(state.level))?Math.max(1,Math.trunc(Number(state.level))):1;
 ink(c,'Уровень '+level,x+w/2,y+h/2,l.u*.0315,w*.88,'#fff9e9','#23415c');
}
// Original compact UI pictograms. One matte silhouette per segment;
// no busy 3D artwork, textured terrain, or external image dependency.
export function paintSwitchGlyph(c,kind,b,selected=false){
 const dpr=Math.max(.5,Math.abs(c.getTransform?.().a||1));
 c.save();c.shadowColor='rgba(14,39,57,.42)';c.shadowBlur=b[3]*.035*dpr;c.shadowOffsetY=b[3]*.035*dpr;
 c.translate(b[0],b[1]);c.scale(b[2]/64,b[3]/64);
 c.fillStyle=selected?'#ffe0a0':'#e9e6cf';
 c.beginPath();
 if(kind==='puzzle'){
  // Recognizable jigsaw: two rounded tabs and two sockets, upright.
  c.moveTo(10,19);c.quadraticCurveTo(10,15,14,15);c.lineTo(24,15);
  c.bezierCurveTo(21,8,25,4,32,4);c.bezierCurveTo(39,4,43,8,40,15);
  c.lineTo(50,15);c.quadraticCurveTo(54,15,54,19);c.lineTo(54,25);
  c.bezierCurveTo(60,23,63,27,63,33);c.bezierCurveTo(63,39,59,43,54,41);
  c.lineTo(54,50);c.quadraticCurveTo(54,54,50,54);c.lineTo(40,54);
  c.bezierCurveTo(42,48,38,44,32,44);c.bezierCurveTo(26,44,22,48,24,54);
  c.lineTo(14,54);c.quadraticCurveTo(10,54,10,50);c.lineTo(10,41);
  c.bezierCurveTo(17,43,21,39,21,33);c.bezierCurveTo(21,27,17,23,10,25);c.closePath();
 }else{
  // Palm and a small curved island silhouette; readable at 22–28 px.
  c.moveTo(29,48);c.bezierCurveTo(32,37,35,26,36,17);c.lineTo(42,18);
  c.bezierCurveTo(40,29,39,40,39,48);c.closePath();
  c.moveTo(37,19);
  c.bezierCurveTo(26,18,20,22,16,30);c.bezierCurveTo(14,19,21,12,32,11);
  c.bezierCurveTo(25,8,18,10,13,13);c.bezierCurveTo(18,3,30,3,37,10);
  c.bezierCurveTo(44,1,57,6,60,14);c.bezierCurveTo(53,11,47,12,43,15);
  c.bezierCurveTo(54,15,60,22,60,31);c.bezierCurveTo(55,23,48,20,41,20);
  c.bezierCurveTo(42,25,41,30,38,34);c.bezierCurveTo(36,28,35,24,37,19);c.closePath();
  c.moveTo(5,53);c.bezierCurveTo(12,44,25,43,33,45);c.bezierCurveTo(44,43,55,47,60,53);
  c.quadraticCurveTo(62,57,57,58);c.bezierCurveTo(41,61,21,61,8,58);c.quadraticCurveTo(3,57,5,53);c.closePath();
 }
 c.fill();c.restore();
}
export function paintHomeSwitch(c,t,view){
 const parts=toggleParts(t,view);
 // Composite the full blue switch chrome at 60% opacity; both pictograms
 // remain opaque and the active thumb remains independently recognizable.
 const dpr=Math.max(1,Math.abs(c.getTransform?.().a||1));
 const layer=Object.assign(document.createElement('canvas'),{width:Math.ceil(t[2]*dpr),height:Math.ceil(t[3]*dpr)}),lc=layer.getContext('2d');
 lc.scale(layer.width/t[2],layer.height/t[3]);lc.translate(-t[0],-t[1]);
 matteShell(lc,inset(t,.026,.07,.948,.86),t[3]*.43,{shadow:false});
 matteShell(lc,parts.thumb,parts.thumb[3]*.5,{bright:true,shadow:false});
 c.save();c.globalAlpha=SWITCH_OPACITY;draw(c,layer,t);c.restore();layer.width=1;layer.height=1;
 paintSwitchGlyph(c,'puzzle',parts.icons[0],view==='puzzle');
 paintSwitchGlyph(c,'island',parts.icons[1],view==='island');
}
function paintTop(c,a,l,state,profile,view){
 const u=l.u;
 {
  const b=inset(l.hud,...HUD_BODY);
  matteShell(c,b,u*.037);
  for(const [slot,r] of [[l.avatar,u*.027],[l.banner,u*.018]]){
   const [x,y,w,h]=slot;matteShell(c,[x-1.4,y-1.4,w+2.8,h+2.8],r,{shadow:false});
  }
  for(const x of [l.coinWell[0]+l.coinWell[2]+u*.006,l.lifeWell[0]+l.lifeWell[2]+u*.006]){
   c.fillStyle='rgba(156,185,209,.29)';c.fillRect(x,b[1]+b[3]*.18,.7,b[3]*.64);
  }
 }
 masked(c,profile.avatar,l.avatar,110,110,20);
 paintLevelBadge(c,l,state);
 masked(c,profile.banner,l.banner,239,101,15);
 const cw=l.coinWell,lw=l.lifeWell;
 c.save();c.beginPath();c.rect(...cw);c.clip();
 shadowedIcon(c,a['icons/coin'],inset(cw,.015,.075,.29,.85));ink(c,state.coins,cw[0]+cw[2]*.66,cw[1]+cw[3]*.5,u*.039,cw[2]*.61);c.restore();
 c.save();c.beginPath();c.rect(...lw);c.clip();
 shadowedIcon(c,a['icons/heart'],inset(lw,.02,.045,.52,.91));ink(c,state.unlimitedLives?'∞':state.lives,lw[0]+lw[2]*.77,lw[1]+lw[3]*.5,u*.047,lw[2]*.39);c.restore();
 press(c,state,'gear',l.gear,()=>{matteShell(c,inset(l.gear,.045,.045,.91,.91),l.gear[2]*.5,{bright:true});shadowedIcon(c,a['icons/settings'],inset(l.gear,.18,.18,.64,.64));});
 paintHomeSwitch(c,l.toggle,view);
}
// The three original, reusable sapphire props use their own transparent
// silhouettes, not a second square button or a text label. Align each actual
// sprite to the ledge while retaining the established independent hit target.
function ledgeFit(img,b,depth=1){
 const [x,y,w,h]=b,scale=Math.min(w/img.width,h/(img.height*depth)),iw=img.width*scale,ih=img.height*scale*depth;
 return [x+(w-iw)/2,y+h-ih,iw,ih];
}
// The stone and grass under the blue icon are treated as terrain, not as UI.
// Preserve the silhouette, original texture and all blue/gold icon pixels.
// Sample each ledge from the actual chapter artwork once, rather than using
// a single dark grey prop palette on both sunlit rock and deep shade.
const terrainLuma=(r,g,b)=>.2126*r+.7152*g+.0722*b;
export function harmonizeTerrainPixels(data,w,h,kind,tone,world){
 const tl=terrainLuma(...tone),ice=world==='ice';
 for(let y=Math.floor(h*.62);y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4;if(!data[i+3])continue;
  const r=data[i],g=data[i+1],b=data[i+2],lum=terrainLuma(r,g,b),px=x/w,py=y/h;
  // Green checks and the face of both icons end well above the terrain.
  const grassY=kind==='play'?.64:kind==='events'?.67:.72;
  const grass=py>=grassY&&g-b>12&&g>=r*.89&&b<g*.86;
  if(grass){
   const k=clamp((g-b-12)/17,0,1),v=lum*.91+(ice?31:13);
   const target=ice?[v-3,v+11,v+20]:world==='safari'?[v-13,v+8,v+0]:[v-18,v+8,v+5];
   for(let j=0;j<3;j++)data[i+j]=data[i+j]+(target[j]-data[i+j])*k*.90;
   continue;
  }
  // The triangular button meets its base diagonally; on the two side
  // buttons the base starts lower. Never recolour the blue icon surface.
  const start=kind==='play'?.83-.12*clamp((px-.25)/.60,0,1):kind==='events'?.78:.80;
  if(py<start||b>r+7||r-b>76||r<g*.89||g-b>31)continue;
  const material=clamp(1-(Math.max(0,b-r)/8),0,1)*clamp((py-start)/.045,0,1)*clamp((76-(r-b))/14,0,1)*clamp((31-(g-b))/9,0,1);
  const light=tl*.79+(lum-100)*.81;
  const cool=clamp((118-lum)/85,0,1);
  const tint=[-7,0,11];
  for(let j=0;j<3;j++){
   const target=light+(tone[j]-tl)*.72+(data[i+j]-lum)*.18+tint[j]*cool;
   data[i+j]=data[i+j]+(target-data[i+j])*material*.89;
  }
 }
 return data;
}
function terrainTones(img,world){
 let raster;
 try{
  const w=390,h=844,l=layout(w,h,{top:47,bottom:34},world);
  raster=Object.assign(document.createElement('canvas'),{width:w,height:h});
  const c=raster.getContext('2d',{willReadFrequently:true});c.drawImage(img,0,0,w,h);
  const tones={};
  for(const name of ['tasks','events','play']){
   const [x,y,bw,bh]=l[name],samples=[];
   const d=c.getImageData(Math.floor(x+bw*.24),Math.floor(y+bh*.90),Math.floor(bw*.52),Math.floor(bh*.14)).data;
   for(let i=0;i<d.length;i+=4){
    const r=d[i],g=d[i+1],b=d[i+2];if(d[i+3]<240||g>r+8&&g>b+7)continue;
    samples.push([r,g,b]);
   }
   samples.sort((a,b)=>terrainLuma(...a)-terrainLuma(...b));
   tones[name]=samples[Math.floor(samples.length*.5)]||[171,164,179];
  }
  return tones;
 }catch{return {tasks:[219,192,182],events:[168,163,177],play:[165,160,177]};}
 finally{if(raster){raster.width=1;raster.height=1;}}
}
function harmonizeStoneBase(img,kind,tone,world){
 let out;
 try{
  out=Object.assign(document.createElement('canvas'),{width:img.width,height:img.height});
  const c=out.getContext('2d',{willReadFrequently:true});c.drawImage(img,0,0);
  const d=c.getImageData(0,0,out.width,out.height);harmonizeTerrainPixels(d.data,out.width,out.height,kind,tone,world);
  // Feather only the lowest contact edge over the underlying ledge; the
  // opaque icon and the upper stones keep their original exact silhouette.
  for(let y=Math.floor(out.height*.9);y<out.height;y++){
   const feather=1-.22*clamp((y/out.height-.9)/.1,0,1)**1.5;
   for(let x=0;x<out.width;x++)d.data[(y*out.width+x)*4+3]*=feather;
  }
  c.putImageData(d,0,0);
  return out;
 }catch{if(out){out.width=1;out.height=1;}return img;}
}
// All the props share the scene sun at the upper-left rear. Project their
// actual alpha silhouettes diagonally down/right onto the ground plane,
// then add a tight ambient-occlusion shape at the physical foot. Cache the
// tinted source, not a rendered shadow with stale viewport coordinates.
const stoneShadowMasks=new WeakMap();
function stoneShadowMask(img,rgb){
 if(typeof document==='undefined')return null;
 let byTone=stoneShadowMasks.get(img);
 if(!byTone){byTone=new Map();stoneShadowMasks.set(img,byTone);}
 if(byTone.has(rgb))return byTone.get(rgb);
 const k=Math.min(1,192/Math.max(img.width,img.height));
 const mask=Object.assign(document.createElement('canvas'),{width:Math.max(1,Math.round(img.width*k)),height:Math.max(1,Math.round(img.height*k))});
 const c=mask.getContext('2d');c.drawImage(img,0,0,mask.width,mask.height);
 c.globalCompositeOperation='source-in';c.fillStyle='rgb('+rgb+')';c.fillRect(0,0,mask.width,mask.height);
 byTone.set(rgb,mask);return mask;
}
export const STONE_CAST_DIRECTION=Object.freeze({right:.48,forward:.18});
const STONE_FEET=Object.freeze({tasks:.49,events:.51,play:.50});
function groundedStone(c,img,b,surface,kind){
 const [x,y,w,h]=b,dpr=Math.max(.5,Math.abs(c.getTransform?.().a||1));
 const rgb=surface==='sapphire'||surface==='ice'?'24,47,63':'70,32,10';
 const ellipse=(cx,cy,rx,ry,opacity)=>{
  c.save();c.translate(x+w*cx,y+h*cy);c.scale(w*rx,h*ry);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,'rgba('+rgb+','+opacity+')');g.addColorStop(.48,'rgba('+rgb+','+(opacity*.76)+')');g.addColorStop(1,'rgba('+rgb+',0)');
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
 };
 const mask=stoneShadowMask(img,rgb);
 if(mask){
  // Top of an upright prop casts farthest from its foot. Inverse vertical
  // projection keeps its base fixed on the rock, extending the rest forward.
  const dx=h*STONE_CAST_DIRECTION.right,dy=h*STONE_CAST_DIRECTION.forward;
  c.save();c.globalAlpha=.21;c.shadowColor='rgba('+rgb+',.40)';c.shadowBlur=h*.09*dpr;
  c.transform(w/mask.width,0,-dx/mask.height,-dy/mask.height,x+dx,y+h+dy);
  c.drawImage(mask,0,0);c.restore();
 }
 const foot=STONE_FEET[kind]??.51;
 // Tilted objects touch the rock near the lowest part of their silhouette.
 ellipse(foot+.20,1.048,.53,.14,.22);
 ellipse(foot,.985,.37,.073,.49);
 c.save();c.shadowColor='rgba('+rgb+',.36)';c.shadowBlur=h*.035*dpr;c.shadowOffsetX=h*.028*dpr;c.shadowOffsetY=h*.026*dpr;
 draw(c,img,b);c.restore();
}
// A small red cabochon mounted in the same warm brass as the calendar
// rings. No new button, independent hit target, timer or stored flag.
export function paintEventRewardBadge(c,b,ready){
 if(ready!==true)return false;
 const [x,y,w,h]=b,r=Math.min(w,h)*.087,cx=x+w*.885,cy=y+h*.205;
 const dpr=Math.max(.5,Math.abs(c.getTransform?.().a||1));
 c.save();
 // Dark relief and warm rim follow the scene's upper-left illumination.
 c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);
 c.shadowColor='rgba(27,34,42,.65)';c.shadowBlur=r*.23*dpr;c.shadowOffsetY=r*.18*dpr;
 c.fillStyle='#70501e';c.fill();
 c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0;
 c.beginPath();c.arc(cx,cy,r*.95,0,Math.PI*2);
 const brass=c.createLinearGradient(cx-r*.55,cy-r,cx+r*.55,cy+r);
 brass.addColorStop(0,'#fff0b9');brass.addColorStop(.34,'#e9bd65');
 brass.addColorStop(.62,'#b98031');brass.addColorStop(1,'#f1cb83');
 c.fillStyle=brass;c.fill();
 // Muted cranberry-red enamel, inset into the gold ring instead of a flat
 // red sticker. Soft directional highlights give it the prop's own depth.
 c.beginPath();c.arc(cx,cy,r*.755,0,Math.PI*2);
 const enamel=c.createLinearGradient(cx-r*.36,cy-r*.70,cx+r*.30,cy+r*.78);
 enamel.addColorStop(0,'#f88a75');enamel.addColorStop(.23,'#e74738');
 enamel.addColorStop(.62,'#c52d29');enamel.addColorStop(1,'#8f211c');
 c.fillStyle=enamel;c.fill();c.lineWidth=r*.065;c.strokeStyle='#9d4827';c.stroke();
 c.beginPath();c.arc(cx-r*.22,cy-r*.25,r*.12,0,Math.PI*2);
 c.fillStyle='rgba(255,234,207,.72)';c.fill();c.restore();
 return true;
}
function paintAction(c,a,l,state,name,surface){
 const hit=l[name],art=a['actions/sapphire-'+name],b=ledgeFit(art,hit);
 press(c,state,name,hit,()=>{
  groundedStone(c,art,b,surface,name);
  if(name==='events')paintEventRewardBadge(c,b,state.eventRewardReady);
 });
}
// The campaign already exposes green/yellow/orange difficulty. The approved
// display colors map orange (hard) to red; difficulty mechanics are untouched.
export function playGlowTone(difficulty){
 const d=String(difficulty??'green').toLowerCase();
 return d==='orange'||d==='red'||d==='hard'?'255,93,78':d==='yellow'||d==='medium'?'255,212,90':'120,226,108';
}
export function paintPlayGlow(c,img,b,difficulty){
 const [x,y,w,h]=b,rgb=playGlowTone(difficulty),dpr=Math.max(.5,Math.abs(c.getTransform?.().a||1));
 // Broad, fading reflected illumination on the stone behind the button.
 // Render before the existing prop, never tint its actual surface.
 c.save();c.globalCompositeOperation='screen';
 c.translate(x+w*.49,y+h*.47);c.scale(w*.77,h*.76);
 const g=c.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,'rgba('+rgb+',.54)');g.addColorStop(.45,'rgba('+rgb+',.36)');g.addColorStop(.72,'rgba('+rgb+',.16)');g.addColorStop(1,'rgba('+rgb+',0)');
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
 // The cached actual alpha silhouette produces a close backlight, with
 // no rectangular glow, no animation loop, and no new asset download.
 const mask=stoneShadowMask(img,rgb);
 if(mask){
  c.save();c.globalCompositeOperation='screen';c.globalAlpha=.63;
  c.shadowColor='rgba('+rgb+',.85)';c.shadowBlur=h*.115*dpr;
  c.drawImage(mask,x-w*.027,y-h*.018,w*1.054,h*1.036);c.restore();
 }
}
function paintPlay(c,a,l,state,surface){
 const hit=l.play,art=a['actions/sapphire-level'],b=ledgeFit(art,hit);
 // The silhouette itself is the Play symbol. No text, numbers or second icon.
 press(c,state,'play',hit,()=>{paintPlayGlow(c,art,b,state.difficulty);groundedStone(c,art,b,surface,'play');});
}
function paintDock(c,a,l,state,externalDock=false){
 // The persistent DOM dock is the only painter, including its opaque backing.
 // Do not draw a second blue bar at the canvas's possibly shorter iOS edge.
 if(externalDock)return;
 const barH=l.bar[3];
 const gradient=c.createLinearGradient(0,l.barY,0,l.h);
 for(const [stop,color] of DOCK_STOPS)gradient.addColorStop(stop,color);
 c.fillStyle=gradient;c.fillRect(...l.bar);
 for(let i=1;i<5;i++){
  if(i===2||i===3)continue;
  const x=l.x+l.u*i/5,top=l.barY+barH*.12,height=barH*.77;
  c.fillStyle='#244e6b';c.fillRect(x-l.u*.0015,top,l.u*.002,height);
  c.fillStyle='#83abc0';c.fillRect(x+l.u*.0005,top,l.u*.002,height);
 }
 for(let n=0;n<5;n++){if(n===2)continue;const name=TABS[n],b=[l.x+n*l.u*.2,l.barY,l.u*.2,barH];shadowedIcon(c,a['icons/'+(name==='rating'?'ranking':name)],inset(b,.15,.1,.7,.79));}
 {
  const [x,y,w,h]=l.lens,dpr=Math.max(.5,Math.abs(c.getTransform?.().a||1));
  // A separate, softly bevelled active tab with a matte finish. Its lower
  // edge is flush with the full-width panel; no luminous plastic border.
  c.save();c.shadowColor='rgba(14,22,33,.57)';c.shadowBlur=5*dpr;c.shadowOffsetY=2*dpr;
  round(c,[x+1,y+1,w-2,h-2],w*.20);const edge=c.createLinearGradient(0,y,0,y+h);edge.addColorStop(0,'#a0bfce');edge.addColorStop(.23,'#6c9db5');edge.addColorStop(1,'#1b3857');c.fillStyle=edge;c.fill();c.shadowColor='transparent';
  round(c,[x+3,y+3,w-6,h-6],w*.18);const lens=c.createLinearGradient(0,y,0,y+h);lens.addColorStop(0,'#6194b1');lens.addColorStop(.35,'#4380a0');lens.addColorStop(1,'#2d5c79');c.fillStyle=lens;c.fill();
  c.strokeStyle='rgba(189,214,234,.30)';c.lineWidth=.85;c.stroke();c.restore();
 }
 shadowedIcon(c,a['icons/home'],inset(l.lens,.125,.06,.75,.62),true);
 ink(c,LABELS[2],l.lens[0]+l.lens[2]/2,l.lens[1]+l.lens[3]*.815,l.u*.040,l.lens[2]*.87);
}
export async function createAdventureCraftedHome(canvas,world){
 if(!WORLDS.includes(world))throw Error('Unknown V3 world');
 const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('V3 Canvas unavailable');
 const name=worldFile(world);
 const list=[...fixed,'scenes/'+world+'-landscape','scenes/'+world+'-foreground'];
 const assets=Object.fromEntries(await Promise.all(list.map(async key=>[key,await image(imageUrl(key))])));
 const graded=[];
 // Crisp, native-resolution landscape: the exact same texture feeds the puzzle and flight captures.
 const landscapeKey='scenes/'+world+'-landscape',originalLandscape=assets[landscapeKey];
 const crispLandscape=polishSceneArt(originalLandscape);
 if(crispLandscape!==originalLandscape){assets[landscapeKey]=crispLandscape;graded.push(crispLandscape);}
 for(const key of list){
  const kind=key.startsWith('backgrounds/')?'landscape':key.startsWith('foreground/')?'foreground':key.startsWith('actions/')?null:/^(panels|buttons)\//.test(key)?'chrome':null;
  if(!kind)continue;
  const art=gradeArt(assets[key],kind,key);if(art!==assets[key]){assets[key]=art;graded.push(art);}
 }
 const tones=terrainTones(assets['scenes/'+world+'-foreground'],world);
 for(const [kind,file] of [['tasks','tasks'],['events','events'],['play','level']]){
  const key='actions/sapphire-'+file,art=harmonizeStoneBase(assets[key],kind,tones[kind],world);
  if(art!==assets[key]){assets[key]=art;graded.push(art);}
 }
 let view='puzzle',l,viewport,state,last='',dirty=true,disposed=false,lost=false,profile={};
 const island=createIslandDevelopment({markDirty:()=>{if(!disposed)dirty=true;}});
 let wanted=readAppearance();const loaded={};
 const bannerMotion=createBannerMotion();
 // The rounded game typeface is already bundled; repaint when WebKit finishes
 // loading it, without blocking the first home-screen frame.
 if(document.fonts?.load){
  document.fonts.load('900 20px "Makar Sapphire Soft"','Главная Остров 0123456789').then(()=>{if(!disposed)dirty=true;}).catch(()=>{});
 }
 // Only current chapter and chosen appearance are decoded. Other portraits
 // are loaded by the chooser when it opens, not with the game.
 await Promise.all(['avatar','banner'].map(async kind=>{loaded[kind]=wanted[kind];profile[kind]=await image(appearanceUrl(kind,wanted[kind]));if(kind==='banner')profile.bannerId=wanted[kind];}));
 const markLost=()=>{lost=true;};canvas.addEventListener('contextlost',markLost);
 const releaseDock=globalThis.window?.makarDock?.acquireV3HomeDock?.();
 const externalDock=typeof releaseDock==='function';
 function syncAppearance(){
  wanted=state?cleanAppearance(state.avatarId,state.bannerId):readAppearance();
  for(const kind of ['avatar','banner']){
   const id=wanted[kind];if(loaded[kind]===id)continue;
   loaded[kind]=id;
   image(appearanceUrl(kind,id)).then(im=>{if(!disposed&&loaded[kind]===id){profile[kind]=im;if(kind==='banner')profile.bannerId=id;dirty=true;}}).catch(()=>{if(loaded[kind]===id)delete loaded[kind];});
  }
 }
 function redraw(force=false){
  if(disposed||lost)throw Error('V3 Home disposed');
  if(!l||!state)return false;
  syncAppearance();
  const key=JSON.stringify([state,view,wanted]);
  if(!dirty&&!force&&last===key)return false;
  ctx.setTransform(viewport.sx,0,0,viewport.sy,0,0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.clearRect(0,0,l.w,l.h);
  if(view==='island'){island.paint(ctx,l,state.showDock!==false);}
  else {
   const bg=assets['scenes/'+world+'-landscape'];draw(ctx,bg,landscapeBox(bg,l));
   paintHomePuzzle(ctx,l,state,bg);
   // Foreground remains outside the puzzle layer; island has separate terrain.
   draw(ctx,assets['scenes/'+world+'-foreground'],l.sceneFrame);
  }
  if(state.showDock!==false){
   paintTop(ctx,assets,l,state,profile,view);
   if(view!=='island'){const surface='sapphire';paintAction(ctx,assets,l,state,'tasks',surface);paintAction(ctx,assets,l,state,'events',surface);paintPlay(ctx,assets,l,state,surface);}
   paintDock(ctx,assets,l,state,externalDock);
  }
  last=key;dirty=false;return true;
 }
 return {
  resize(w,h,safe,dpr=1){
   const next=layout(w,h,safe,world),q=Math.min(Math.max(1,dpr||1),3,Math.sqrt(3200000/(w*h)));
   const cw=Math.max(1,Math.round(w*q)),ch=Math.max(1,Math.round(h*q)),key=JSON.stringify([w,h,safe,cw,ch]);
   if(viewport?.key===key)return false;
   canvas.width=cw;canvas.height=ch;l=next;viewport={sx:cw/w,sy:ch/h,key};return redraw(true);
  },
  setState(next){state=next;return redraw();},
  setView(next){if(next!=='puzzle'&&next!=='island'||next===view)return false;view=next;if(view==='island')island.enter();else island.leave();dirty=true;return redraw();},
  isIslandActive(){return view==='island';},
  islandPointer(phase,id,x,y){if(view!=='island'||state?.showDock===false)return false;return island.pointer(phase,id,x,y)?redraw():false;},
  islandWheel(x,y,delta){if(view!=='island'||state?.showDock===false)return false;return island.wheel(x,y,delta)?redraw():false;},
  animate(){if(view==='island'&&island.tick())dirty=true;return dirty?redraw():false;},
  bannerFrame(now,enabled){return bannerMotion.frame(now,enabled&&!disposed&&!lost&&!!state&&state.showDock!==false,profile.banner,profile.bannerId,l?.banner);},
  hitBoxes(){return l?l.hits:[];},
  capturePuzzlePiece(id){
   if(!l||!state)return;
   if(view!=='puzzle'){view='puzzle';island.leave();dirty=true;}
   const bg=assets['scenes/'+world+'-landscape'],mapping=landscapeMapping(bg,l),sx=l.w/REF_W,sy=l.h/REF_H;
   // Each reward flight gets an independent real colour piece clipped from
   // the same original picture; the translucent veil is never captured.
   const art=captureHomePiece(bg,mapping,id,state.chapter,(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h}));
   if(!art)return;return {canvas:art.canvas,x:(art.x+art.width/2)*sx,y:(art.y+art.height/2)*sy,width:art.width*sx,height:art.height*sy};
  },
  completionPictureArt(){
   if(!l||!state)return;const [x,y,w,h]=homePuzzleGeometry(state.chapter).box,sx=l.w/REF_W,sy=l.h/REF_H;
   const badge=Object.assign(document.createElement('canvas'),{width:760,height:170}),c=badge.getContext('2d');draw(c,assets['buttons/play-base'],[0,0,760,170]);ink(c,'Картина собрана!',380,85,45,650);
   return {badge,bounds:{x:x*sx,y:y*sy,width:w*sx,height:h*sy}};
  },
  destroy(){if(disposed)return;disposed=true;bannerMotion.destroy();island.destroy();releaseDock?.();canvas.removeEventListener('contextlost',markLost);profile={};releaseRockBand(assets['foreground/'+name]);releasePuzzleGhost(assets['backgrounds/'+name]);releasePuzzleGhost(assets['scenes/'+world+'-landscape']);for(const art of graded){art.width=1;art.height=1;}graded.length=0;for(const key of Object.keys(assets))delete assets[key];canvas.width=1;canvas.height=1;}
 };
}


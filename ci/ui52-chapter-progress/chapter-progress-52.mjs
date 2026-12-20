import {grain521,glow521,wear521} from './material-finish-521.mjs';
// Home 5.2: light parchment ribbon and a single, recessed progress capsule.
// The same shapes provide a vector fallback if either optional PNG fails.
export const chapterSkin52=Object.freeze({banner:[493,112],progress:[401,61],title:[50,8,393,77],track:[66,13,225,35],fill:[69,16,219,29]});
function grad(c,y,h,stops){const g=c.createLinearGradient(0,y,0,y+h);stops.forEach(([k,v])=>g.addColorStop(k,v));return g;}
function rounded(c,x,y,w,h,r,fill,edge,lw=1){if(w<=0||h<=0)return;c.beginPath();c.roundRect(x,y,w,h,Math.min(r,w/2,h/2));c.fillStyle=fill;c.fill();if(edge){c.strokeStyle=edge;c.lineWidth=lw;c.stroke();}}
function shape(c,draw,fill,edge,lw=1){c.beginPath();draw(c);c.closePath();c.fillStyle=fill;c.fill();if(edge){c.lineJoin='round';c.strokeStyle=edge;c.lineWidth=lw;c.stroke();}}
export function chapterRibbon52(c){
 c.save();c.shadowColor='rgba(54,26,8,.47)';c.shadowBlur=5;c.shadowOffsetY=4;
 const tail=p=>{p.moveTo(53,26);p.lineTo(5,43);p.lineTo(26,71);p.lineTo(14,100);p.quadraticCurveTo(41,97,69,89);};
 for(const flip of [false,true]){c.save();if(flip){c.translate(493,0);c.scale(-1,1);}
  shape(c,tail,grad(c,24,79,[[0,'#f9dd9f'],[.25,'#edc77d'],[.56,'#cc9650'],[.8,'#b67b35'],[1,'#d5a65d']]),'#a97537',1.3);
  c.shadowBlur=0;c.shadowOffsetY=0;c.save();c.clip();grain521(c,{w:72,h:106,seed:flip?212:211,count:120});glow521(c,29,43,38,'rgba(255,244,196,.36)',74,106);
  glow521(c,67,66,41,'rgba(87,43,11,.31)',74,106);c.restore();
  c.beginPath();c.moveTo(9,43);c.lineTo(26,69);c.lineTo(19,94);c.strokeStyle='rgba(250,218,153,.55)';c.lineWidth=1.5;c.stroke();
  shape(c,p=>{p.moveTo(43,72);p.lineTo(69,91);p.lineTo(69,62);},grad(c,63,29,[[0,'#7c481e'],[1,'#a36c34']]));
  c.restore();
 }
 c.shadowBlur=0;c.shadowOffsetY=0;
 // Subtle hand-dressed face outline, lightly worn at the corners, lifted off the folds.
 const paper=p=>{p.moveTo(43,22);p.quadraticCurveTo(43,10,67,8);p.quadraticCurveTo(142,3,187,4);p.lineTo(193,5);p.quadraticCurveTo(310,-1,426,8);p.quadraticCurveTo(450,10,450,21);p.lineTo(449,40);p.lineTo(447.7,47);p.lineTo(447.8,54);p.lineTo(445,83);p.quadraticCurveTo(444,94,426,98);p.quadraticCurveTo(246,94,67,98);p.quadraticCurveTo(49,94,48,83);p.lineTo(45.7,56);p.lineTo(46.3,49);};
 c.shadowColor='rgba(73,39,13,.49)';c.shadowBlur=4;c.shadowOffsetY=3;
 shape(c,paper,grad(c,2,99,[[0,'#f8d79c'],[.11,'#ffe9b8'],[.34,'#f9ddaa'],[.65,'#efc78b'],[.87,'#e8b977'],[1,'#c99853']]),'#b58546',1.3);
 c.shadowBlur=0;c.shadowOffsetY=0;
 c.save();c.clip();
 glow521(c,191,28,240,'rgba(255,249,212,.48)',493,112);
 glow521(c,280,111,160,'rgba(158,84,24,.13)',493,112);
 glow521(c,48,62,62,'rgba(161,87,28,.22)',493,112);
 glow521(c,446,77,68,'rgba(143,84,27,.22)',493,112);
 grain521(c,{x:39,y:4,w:415,h:94,count:790,seed:441});
 // Warm paper bevel, shallow edge shadows and a handful of uneven edge tears.
 c.beginPath();c.moveTo(54,23);c.quadraticCurveTo(59,12,85,12);c.quadraticCurveTo(245,1,411,13);c.quadraticCurveTo(429,13,438,21);c.strokeStyle='rgba(255,251,222,.78)';c.lineWidth=2.7;c.stroke();
 c.beginPath();c.moveTo(52,70);c.quadraticCurveTo(51,90,68,93);c.quadraticCurveTo(245,89,425,94);c.quadraticCurveTo(440,90,442,71);c.strokeStyle='rgba(151,89,34,.34)';c.lineWidth=3.3;c.stroke();
 wear521(c,[[[50,22],[55,25],[55,31]],[[82,9],[83,13],[87,14]],[[188,5],[192,8],[190,11]],[[412,9],[408,13],[409,17]],[[448,46],[442,47],[440,51]],[[53,78],[57,78],[61,80]],[[429,90],[431,86],[436,85]],[[118,94],[123,91],[126,92]]],{weight:1.2,dark:'rgba(153,91,37,.47)',light:'rgba(255,245,206,.66)'});
 // Short crease strokes fade into the paper, concentrated at the edges.
 c.lineCap='round';
 for(const [x,y,k] of [[57,80,1],[435,69,-1],[64,21,1],[425,17,-1]]){
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+5*k,y+3,x+10*k,y+2.5);c.strokeStyle='rgba(159,94,34,.15)';c.lineWidth=1.3;c.stroke();
 }
 c.restore();c.restore();
}
export function progressSkin52(c){
 c.save();c.shadowColor='rgba(45,22,9,.55)';c.shadowBlur=4;c.shadowOffsetY=3;
 rounded(c,2,2,397,56,28,'#754016');c.shadowBlur=0;c.shadowOffsetY=0;
 rounded(c,2,1,397,56,28,grad(c,1,56,[[0,'#fff1b0'],[.09,'#ffd77d'],[.24,'#d79c45'],[.53,'#b17226'],[.83,'#965014'],[.93,'#c0832d'],[1,'#f9d47c']]),'#925320',1.2);
 c.save();c.beginPath();c.roundRect(3,2,395,54,27);c.clip();grain521(c,{w:401,h:61,seed:520,kind:'metal',count:220});glow521(c,83,2,115,'rgba(255,234,164,.30)',401,61);c.restore();
 rounded(c,5.5,4.5,390,49,24.5,grad(c,4.5,49,[[0,'#f8d886'],[.32,'#b27a29'],[.76,'#bd7b26'],[1,'#f5c955']]));
 rounded(c,9,8,383,42,21,grad(c,8,42,[[0,'#3a1b0c'],[.25,'#64371c'],[.67,'#77431f'],[1,'#653516']]),'#965421',1.2);
 c.save();c.beginPath();c.roundRect(10,9,381,40,20);c.clip();grain521(c,{x:10,y:9,w:381,h:40,kind:'wood',seed:799,count:260});c.restore();
 wear521(c,[[[89,3],[93,4],[97,3.4]],[[232,54],[237,53],[239,54]],[[372,6],[375,8],[377,8.5]]],{weight:.65});
 const [x,y,w,h]=chapterSkin52.track;
 rounded(c,x,y,w,h,17.5,grad(c,y,h,[[0,'#27150b'],[.49,'#58321a'],[1,'#b9884d']]));
 rounded(c,x+2,y+2,w-4,h-4,15.5,grad(c,y+2,h-4,[[0,'#29170c'],[.25,'#3a2012'],[.77,'#4a2815'],[1,'#513119']]));
 c.restore();
}
const chapterFont='"Makar Chapter Cyrillic 52", "Makar Chapter Latin 52", "Makar Adventure Ultra Puffy", system-ui, sans-serif';
const hudFont='"Makar HUD Rounded 51", "Makar Adventure Ultra Puffy", system-ui, sans-serif';
let fontPromise;
export function loadChapterFont52(){
 if(fontPromise)return fontPromise;
 if(typeof FontFace!=='function'||typeof document==='undefined'||!document.fonts)return Promise.resolve();
 fontPromise=Promise.all([
 ['latin','U+0000-024F,U+2000-206F,U+20A0-20CF'],
 ['cyrillic','U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116']
 ].map(async ([subset,unicodeRange])=>{
  const url=new URL('../fonts/files/m-plus-rounded-1c-'+subset+'-900-normal.woff2',import.meta.url);
  try{const face=new FontFace(subset==='cyrillic'?'Makar Chapter Cyrillic 52':'Makar Chapter Latin 52','url('+JSON.stringify(url.href)+')',{weight:'900',style:'normal',unicodeRange});await face.load();document.fonts.add(face);}
  catch{/* Existing bundled title font remains available. */}
 })).then(()=>undefined);
 return fontPromise;
}
const setFont=(c,size,family=chapterFont)=>{c.font='900 '+size+'px '+family;};
function metrics(c,s,size){const m=c.measureText(s),width=Number(m.width)||0,actual=(Number(m.actualBoundingBoxLeft)||0)+(Number(m.actualBoundingBoxRight)||0);return {w:Math.max(width,actual),a:Number.isFinite(m.actualBoundingBoxAscent)?m.actualBoundingBoxAscent:size*.8,d:Number.isFinite(m.actualBoundingBoxDescent)?m.actualBoundingBoxDescent:size*.2};}
// Use ink bounds, keep 1 line when legible, otherwise balance whole words over 2 lines.
export function chapterTitleLayout52(c,title,width,height,density){
 const value=String(title??'').trim()||'—',u=Math.max(.1,density),words=value.split(/\s+/);
 function fit(lines,preferred){
  for(let size=preferred;size>=6;size-=.5){
   setFont(c,size);const ms=lines.map(t=>metrics(c,t,size)),gap=lines.length>1?Math.max(1,2*u):0;
   if(ms.every(m=>m.w<=width-4)&&ms.reduce((h,m)=>h+m.a+m.d,0)+gap*(lines.length-1)<=height-4)return {lines,size,ms,gap};
  }
  setFont(c,6);return {lines,size:6,ms:lines.map(t=>metrics(c,t,6)),gap:1};
 }
 const single=fit([value],56*u);
 if(single.size>=40*u||words.length===1)return single;
 let best=null;
 for(let i=1;i<words.length;i++){
  const candidate=fit([words.slice(0,i).join(' '),words.slice(i).join(' ')],40*u);
  const imbalance=Math.abs(candidate.ms[0].w-candidate.ms[1].w);
  if(!best||candidate.size>best.size||candidate.size===best.size&&imbalance<best.imbalance)best={...candidate,imbalance};
 }
 return best&&best.size>single.size?best:single;
}
function fitAsset(c,a,x,y,w,h){
 if(!a)return false;const im=a.image||a,[sx,sy,ex,ey]=a.crop||[0,0,im.width,im.height],sw=ex-sx,sh=ey-sy,k=Math.min(w/sw,h/sh);
 if(!(k>0))return false;const iw=sw*k,ih=sh*k;c.drawImage(im,sx,sy,sw,sh,x+(w-iw)/2,y+(h-ih)/2,iw,ih);return true;
}
function fallbackStar(c,x,y,r){c.save();shape(c,p=>{for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,k=i%2?r*.45:r;const px=x+Math.cos(a)*k,py=y+Math.sin(a)*k;i?p.lineTo(px,py):p.moveTo(px,py);}},grad(c,y-r,r*2,[[0,'#fff7b0'],[.45,'#ffcf4b'],[1,'#d9901b']]),'#b07623',1.2);c.restore();}
export function progressRatio52(progress,max){return Number.isFinite(progress)&&Number.isFinite(max)&&max>0?Math.max(0,Math.min(1,progress/max)):0;}
export function drawChapterProgress52(c,lay,art,names,d){
 const [bx,by,bw,bh]=lay.bannerBox,[px,py,pw,ph]=lay.progressBox;
 c.save();c.translate(bx,by);c.scale(bw/493,bh/112);
 if(art.banner52)c.drawImage(art.banner52,0,0,493,112);else chapterRibbon52(c);
 const [tx,ty,tw,th]=chapterSkin52.title;c.textAlign='center';c.textBaseline='alphabetic';
 // Work in ribbon coordinates, accounting for the independently responsive y scale.
 const sy=bh/112,sx=bw/493,ratio=sy/sx;
 c.save();c.translate(tx+tw/2,ty+th/2);c.scale(ratio,1);
 const fit=chapterTitleLayout52(c,names.world,tw/ratio,th,1);
 c.beginPath();c.rect(-tw/(2*ratio),-th/2,tw/ratio,th);c.clip();
 setFont(c,fit.size);const ink=fit.ms.reduce((h,m)=>h+m.a+m.d,0)+fit.gap*(fit.lines.length-1);let y=-ink/2;c.fillStyle='#563019';
 for(let i=0;i<fit.lines.length;i++){const m=fit.ms[i];c.fillText(fit.lines[i],0,y+m.a);y+=m.a+m.d+fit.gap;}
 c.restore();c.restore();
 c.save();c.translate(px,py);c.scale(pw/401,ph/61);
 if(art.progress52)c.drawImage(art.progress52,0,0,401,61);else progressSkin52(c);
 if(!fitAsset(c,art.star,11,8,46,46))fallbackStar(c,34,30,21);
 const [fx,fy,fw,fh]=chapterSkin52.fill,f=progressRatio52(d.progress,d.pmax);
 if(f>0){c.save();c.beginPath();c.roundRect(fx,fy,fw,fh,fh/2);c.clip();
  rounded(c,fx,fy,fw*f,fh,Math.min(10,fw*f/2),grad(c,fy,fh,[[0,'#c7f76c'],[.12,'#a0e637'],[.44,'#7ecf1b'],[.85,'#64b212'],[1,'#428a0e']]),null);
  c.restore();}
 c.textAlign='center';c.textBaseline='middle';let size=32;setFont(c,size,hudFont);const label=String(names.progress??'');const width=metrics(c,label,size).w;if(width>91){size*=91/width;setFont(c,size,hudFont);}
 c.lineJoin='round';c.strokeStyle='rgba(41,19,8,.75)';c.lineWidth=1.35;c.strokeText(label,344,30.5);c.fillStyle='#fff6e2';c.fillText(label,344,29.5);c.restore();
}

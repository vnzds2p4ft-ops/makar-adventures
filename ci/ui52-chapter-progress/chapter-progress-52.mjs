// Home 5.2: light parchment ribbon and a single, recessed progress capsule.
// The same shapes provide a vector fallback if either optional PNG fails.
export const chapterSkin52=Object.freeze({banner:[493,112],progress:[401,61],title:[50,8,393,77],track:[66,13,225,35],fill:[69,16,219,29]});
function grad(c,y,h,stops){const g=c.createLinearGradient(0,y,0,y+h);stops.forEach(([k,v])=>g.addColorStop(k,v));return g;}
function rounded(c,x,y,w,h,r,fill,edge,lw=1){if(w<=0||h<=0)return;c.beginPath();c.roundRect(x,y,w,h,Math.min(r,w/2,h/2));c.fillStyle=fill;c.fill();if(edge){c.strokeStyle=edge;c.lineWidth=lw;c.stroke();}}
function shape(c,draw,fill,edge,lw=1){c.beginPath();draw(c);c.closePath();c.fillStyle=fill;c.fill();if(edge){c.lineJoin='round';c.strokeStyle=edge;c.lineWidth=lw;c.stroke();}}
export function chapterRibbon52(c){
 c.save();c.shadowColor='rgba(57,32,17,.40)';c.shadowBlur=4;c.shadowOffsetY=3;
 const tail=ctx=>{ctx.moveTo(53,26);ctx.lineTo(5,43);ctx.lineTo(26,71);ctx.lineTo(14,100);ctx.quadraticCurveTo(42,99,69,89);ctx.closePath();};
 for(const flip of [false,true]){c.save();if(flip){c.translate(493,0);c.scale(-1,1);}
 shape(c,tail,grad(c,24,78,[[0,'#ffe0a3'],[.44,'#d5a15b'],[1,'#ac7537']]),'#b48343',1.2);
 c.restore();}
 c.shadowBlur=0;c.shadowOffsetY=0;
 for(const flip of [false,true]){c.save();if(flip){c.translate(493,0);c.scale(-1,1);}
 shape(c,p=>{p.moveTo(40,76);p.lineTo(68,92);p.lineTo(69,64);},'#98612c');c.restore();}
 const paper=p=>{p.moveTo(43,21);p.quadraticCurveTo(43,9,67,8);p.quadraticCurveTo(246,-4,426,8);p.quadraticCurveTo(450,9,450,21);p.lineTo(445,83);p.quadraticCurveTo(444,94,426,98);p.quadraticCurveTo(246,94,67,98);p.quadraticCurveTo(49,94,48,83);};
 c.shadowColor='rgba(63,33,11,.38)';c.shadowBlur=3;c.shadowOffsetY=3;
 shape(c,paper,grad(c,2,99,[[0,'#fff1cb'],[.24,'#ffe5b2'],[.7,'#f8d59a'],[1,'#e6b66f']]),'#c49b63',1.3);
 c.shadowBlur=0;c.shadowOffsetY=0;
 c.beginPath();c.moveTo(56,19);c.quadraticCurveTo(65,13,82,13);c.quadraticCurveTo(246,2,411,13);c.quadraticCurveTo(428,13,437,19);c.strokeStyle='rgba(255,255,237,.65)';c.lineWidth=1.7;c.stroke();
 c.restore();
}
export function progressSkin52(c){
 c.save();c.shadowColor='rgba(45,22,9,.45)';c.shadowBlur=3;c.shadowOffsetY=2;
 rounded(c,2,2,397,56,28,'#8a4b18');c.shadowBlur=0;c.shadowOffsetY=0;
 rounded(c,2,1,397,56,28,grad(c,1,56,[[0,'#fff0b1'],[.16,'#ebbd61'],[.53,'#bd7a25'],[.83,'#9b5318'],[1,'#e4b560']]),'#a56b2d',1.1);
 rounded(c,5.5,4.5,390,49,24.5,grad(c,4.5,49,[[0,'#f8d886'],[.32,'#c0913e'],[1,'#f5c955']]));
 rounded(c,9,8,383,42,21,grad(c,8,42,[[0,'#4c2817'],[.48,'#6b3b21'],[1,'#724225']]),'#8f5329',1.3);
 const [x,y,w,h]=chapterSkin52.track;
 rounded(c,x,y,w,h,17.5,grad(c,y,h,[[0,'#2e190e'],[.55,'#4d2a16'],[1,'#b78343']]));
 rounded(c,x+2,y+2,w-4,h-4,15.5,grad(c,y+2,h-4,[[0,'#321b10'],[1,'#4a2a18']]));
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
  rounded(c,fx,fy,fw*f,fh,Math.min(10,fw*f/2),grad(c,fy,fh,[[0,'#aff04b'],[.18,'#94dc29'],[.66,'#6abd15'],[1,'#4a9612']]),null);
  c.restore();}
 c.textAlign='center';c.textBaseline='middle';let size=32;setFont(c,size,hudFont);const label=String(names.progress??'');const width=metrics(c,label,size).w;if(width>91){size*=91/width;setFont(c,size,hudFont);}
 c.fillStyle='#fff6e2';c.fillText(label,344,29.5);c.restore();
}

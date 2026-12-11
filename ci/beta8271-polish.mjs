// BETA 8.2.7.1 — bonus-only rendering polish.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { inflateSync, deflateSync } from 'node:zlib';
const dir='puzzling-potions/raw-assets/game{m}/game-atlas{tps}/';
const clamp=(v)=>Math.max(0,Math.min(1,v));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
function paeth(a,b,c){const p=a+b-c,aa=Math.abs(p-a),bb=Math.abs(p-b),cc=Math.abs(p-c);return aa<=bb&&aa<=cc?a:bb<=cc?b:c;}
function crc(data){let c=0xffffffff;for(const b of data){c^=b;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
function chunk(type,data){const body=Buffer.concat([Buffer.from(type),data]),n=Buffer.alloc(4),tail=Buffer.alloc(4);n.writeUInt32BE(data.length);tail.writeUInt32BE(crc(body));return Buffer.concat([n,body,tail]);}
function decode(png){
 const signature=png.subarray(0,8),parts=[];let ihdr;
 assert.equal(signature.toString('hex'),'89504e470d0a1a0a');
 for(let i=8;i<png.length;){const n=png.readUInt32BE(i),type=png.toString('ascii',i+4,i+8),data=png.subarray(i+8,i+8+n);if(type==='IHDR')ihdr=data;if(type==='IDAT')parts.push(data);i+=n+12;}
 assert.ok(ihdr);assert.equal(ihdr[8],8);assert.equal(ihdr[9],6);assert.equal(ihdr[12],0);
 const w=ihdr.readUInt32BE(0),h=ihdr.readUInt32BE(4),stride=w*4,raw=inflateSync(Buffer.concat(parts)),pixels=Buffer.alloc(h*stride);
 assert.equal(raw.length,h*(stride+1));
 for(let y=0;y<h;y++){const f=raw[y*(stride+1)];assert.ok(f<=4);for(let x=0;x<stride;x++){const i=y*stride+x,a=x>=4?pixels[i-4]:0,b=y?pixels[i-stride]:0,c=y&&x>=4?pixels[i-stride-4]:0;pixels[i]=(raw[y*(stride+1)+1+x]+[0,a,b,Math.floor((a+b)/2),paeth(a,b,c)][f])&255;}}
 return {signature,ihdr,w,h,stride,pixels};
}
function encode({signature,ihdr,h,stride,pixels}){const out=Buffer.alloc(h*(stride+1));for(let y=0;y<h;y++)pixels.copy(out,y*(stride+1)+1,y*stride,(y+1)*stride);return Buffer.concat([signature,chunk('IHDR',ihdr),chunk('IDAT',deflateSync(out)),chunk('IEND',Buffer.alloc(0))]);}

const root='puzzling-potions/';
function edit(path,a,b){const p=root+path,s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Bonus polish mismatch: '+path+' / '+a);fs.writeFileSync(p,s.replace(a,b));}
edit('src/ui/BoardVisualStyle.ts',"    if (name.startsWith('piece-')) return 1.055;","    if (name === 'special-row' || name === 'special-column') return 1.12;\n    if (name.startsWith('piece-')) return 1.055;");
edit('src/match3/Match3Piece.ts','this.highlight.alpha = 0.13;',"this.highlight.alpha = opts.name.startsWith('special-') ? 0 : 0.13;");
edit('src/match3/Match3Piece.ts','this.highlight.alpha = 0.10 + Math.sin(app.ticker.lastTime * 0.005) * 0.04;',"this.highlight.alpha = this.name.startsWith('special-') ? 0 : 0.10 + Math.sin(app.ticker.lastTime * 0.005) * 0.04;");
edit('scripts/premium673-regression.cjs',"pieceArtScale('special-row')===1&&pieceArtScale('special-snitch-gold')===1.1,'bonus art unchanged'","pieceArtScale('special-row')===1.12&&pieceArtScale('special-column')===1.12&&pieceArtScale('special-snitch-gold')===1.1,'bonus art fits cell'");
for(const [name,old,next] of [
 ['row','width: .80, height: .17, y: .27, alpha: .34','width: .85, height: .18, y: .29, alpha: .35'],
 ['column','width: .47, height: .17, y: .41, alpha: .34','width: .51, height: .18, y: .45, alpha: .35'],
 ['snitch-green','width: .53, height: .16, y: .37, alpha: .33','width: .65, height: .18, y: .31, alpha: .35'],
 ['snitch-gold','width: .62, height: .17, y: .39, alpha: .34, x: -.06','width: .65, height: .18, y: .31, alpha: .35'],
])edit('src/ui/TilePolish.ts',"'special-"+name+"': { "+old+" }","'special-"+name+"': { "+next+" }");
// Local inverse warp: enlarge center jewel, retain outer wing tips and overall canvas.
function sample(p,w,h,x,y,c){
 const xx=Math.max(0,Math.min(w-1,x)),yy=Math.max(0,Math.min(h-1,y));
 const x0=Math.floor(xx),y0=Math.floor(yy),x1=Math.min(w-1,x0+1),y1=Math.min(h-1,y0+1),u=xx-x0,v=yy-y0;
 const ids=[(y0*w+x0)*4,(y0*w+x1)*4,(y1*w+x0)*4,(y1*w+x1)*4],weights=[(1-u)*(1-v),u*(1-v),(1-u)*v,u*v];
 let a=0,b=0;for(let j=0;j<4;j++){const opacity=p[ids[j]+3];a+=opacity*weights[j];b+=p[ids[j]+c]*opacity*weights[j];}
 return c===3?Math.round(a):a>0?Math.round(b/a):0;
}
function bounds(img){const {w,h,pixels:p}=img;let x0=w,y0=h,x1=-1,y1=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(p[(y*w+x)*4+3]>=128){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}return {x0,y0,x1,y1};}
for(const name of ['special-snitch-green','special-snitch-gold','special-row','special-column']){
 const file=dir+name+'.png',img=decode(fs.readFileSync(file)),before=bounds(img),original=Buffer.from(img.pixels),snitch=name.includes('snitch');
 assert.equal(img.w,224);assert.equal(img.h,224);
 if(snitch){
  for(let y=0;y<img.h;y++)for(let x=0;x<img.w;x++){
   const dx=x-111.5,dy=y-112;
   const region=Math.exp(-Math.pow(dx/47,4));
   const sx=111.5+dx/(1+.17*region),sy=112+dy/(1+.24*region);
   const k=(y*img.w+x)*4;
   for(let c=0;c<4;c++)img.pixels[k+c]=sample(original,img.w,img.h,sx,sy,c);
  }
 }
 // Subtle contrast of metallic colored regions; keep white highlights and transparent shadows.
 for(let k=0;k<img.pixels.length;k+=4){
  const r=img.pixels[k]/255,g=img.pixels[k+1]/255,b=img.pixels[k+2]/255,hi=Math.max(r,g,b),lo=Math.min(r,g,b);
  const amount=smooth(.55,.98,img.pixels[k+3]/255)*smooth(.06,.28,hi-lo)*(1-smooth(.84,.99,hi));
  for(let c=0;c<3;c++){const v=img.pixels[k+c]/255;img.pixels[k+c]=Math.round(clamp(v+(v-.48)*.10*amount)*255);}
 }
 const after=bounds(img),scale=snitch?1.10:1.12;
 assert.ok((after.x1-after.x0+1)*scale<=224,'bonus width within cell');
 assert.ok((after.y1-after.y0+1)*scale<=224,'bonus height within cell');
 if(snitch)assert.ok(Math.abs((after.x1-after.x0)-(before.x1-before.x0))<=4,'wing span retained');
 else for(let j=3;j<original.length;j+=4)assert.equal(img.pixels[j],original[j],'rocket alpha unchanged');
 assert.ok(!original.equals(img.pixels),'texture refined');
 const output=encode(img);assert.ok(decode(output).pixels.equals(img.pixels),'PNG verified');fs.writeFileSync(file,output);
 console.log(name,before,after,'visual scale',scale);
}
console.log('BETA 8.2.7.1: bonus-only art and shadow polish; no changes to bomb, sphere or normal chips.');

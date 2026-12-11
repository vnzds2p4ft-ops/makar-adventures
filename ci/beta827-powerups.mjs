// BETA 8.2.7: preserve five original bonus textures; adapt only the barrel silhouette.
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
const unchanged=['special-column','special-row','special-snitch-green','special-snitch-gold','special-colour'];
const snapshots=new Map(unchanged.map(name=>[name,fs.readFileSync(dir+name+'.png')]));
for(const [name,data] of snapshots){const img=decode(data);assert.equal(img.w,224,name);assert.equal(img.h,224,name);}
const file=dir+'special-blast.png',img=decode(fs.readFileSync(file)),original=Buffer.from(img.pixels);
assert.equal(img.w,224);assert.equal(img.h,224);
// Final approved reference retains the narrower barrel, with only a slight fuller body.
// Widen horizontally by at most 5%; taper off near the fuse and preserve the original height.
for(let y=0;y<img.h;y++){
 const v=y/(img.h-1),gain=1+.05*smooth(.12,.34,v)*(1-smooth(.80,.99,v));
 for(let x=0;x<img.w;x++){
   const sx=(x-(img.w-1)/2)/gain+(img.w-1)/2;
   const lo=Math.floor(sx),hi=Math.min(img.w-1,lo+1),w=sx-lo;
   const a=(y*img.w+lo)*4,b=(y*img.w+hi)*4,k=(y*img.w+x)*4;
   const opacity=mix(original[a+3],original[b+3],w);
   img.pixels[k+3]=Math.round(opacity);
   for(let c=0;c<3;c++)img.pixels[k+c]=opacity>0?Math.round(mix(original[a+c]*original[a+3],original[b+c]*original[b+3],w)/opacity):0;
 }
}
function bounds(p){let x0=img.w,y0=img.h,x1=-1,y1=-1;for(let y=0;y<img.h;y++)for(let x=0;x<img.w;x++)if(p[(y*img.w+x)*4+3]>=128){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}return{x0,y0,x1,y1};}
const a=bounds(original),b=bounds(img.pixels);
assert.equal(a.y0,b.y0,'fuse height unchanged');assert.equal(a.y1,b.y1,'barrel height unchanged');
assert.ok(b.x1-b.x0>=a.x1-a.x0,'barrel not narrowed');
assert.ok(b.x1-b.x0<=(a.x1-a.x0)*1.07+2,'no excessive widening');
assert.ok(b.x0>0&&b.x1<img.w-1,'no clipping');
assert.ok(!original.equals(img.pixels),'texture adjusted');
const out=encode(img),decoded=decode(out);assert.ok(decoded.pixels.equals(img.pixels),'PNG roundtrip');
fs.writeFileSync(file,out);
for(const [name,data] of snapshots)assert.ok(data.equals(fs.readFileSync(dir+name+'.png')),name+' original preserved');
console.log('BETA 8.2.7 bonus assets: five unchanged; barrel width',a.x1-a.x0+1,'→',b.x1-b.x0+1,'px; height preserved. Original rainbow sphere retained.');

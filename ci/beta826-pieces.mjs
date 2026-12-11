// BETA 8.2.6: polish the original approved pieces in place.
// No silhouette, alpha, dimensions, inventory, board or animation geometry changes.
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
const banana=fs.readFileSync(dir+'piece-snake.png');
for(const [name,kind] of [['piece-dragon','ruby'],['piece-newt','leaf'],['piece-frog','drop']]){
 const file=dir+name+'.png',img=decode(fs.readFileSync(file)),original=Buffer.from(img.pixels);
 assert.equal(img.w,224);assert.equal(img.h,224);
 let changed=0;
 for(let y=0;y<img.h;y++)for(let x=0;x<img.w;x++){
   const i=y*img.stride+x*4,alpha=original[i+3]/255;if(alpha<.06)continue;
   const r=original[i]/255,g=original[i+1]/255,b=original[i+2]/255;
   const light=Math.max(r,g,b),sat=light-Math.min(r,g,b),v=y/(img.h-1),u=x/(img.w-1);
   // Only colored material, not white specular highlights or translucent contact-shadow pixels.
   let rgb=[r,g,b];
   const mask=smooth(.08,.30,sat)*smooth(.50,.98,alpha);
   if(kind==='ruby'){
     const lower=smooth(.45,.85,v)*(1-smooth(.86,.98,light))*mask;
     const facet=1-.09*lower*(.55+.45*smooth(.25,.80,u));
     rgb=[r*facet,g*(1-.14*lower),b*(1-.10*lower)];
     rgb[0]=mix(rgb[0],1,.035*lower);
   }else if(kind==='leaf'){
     const outline=(1-smooth(.22,.55,light))*smooth(.04,.19,g-r)*mask;
     rgb=[r+.018*outline,g+.045*outline,b+.012*outline];
     const lower=smooth(.55,.94,v)*(1-smooth(.75,.96,light))*mask;
     rgb=[rgb[0]*(1-.03*lower),rgb[1]*(1-.035*lower),rgb[2]];
   }else{
     const lower=smooth(.46,.88,v)*(1-smooth(.86,.99,light))*mask;
     const rich=smooth(.05,.35,b-r)*lower;
     rgb=[r*(1-.07*rich),g*(1-.10*rich),b*(1-.035*rich)];
     rgb[2]=mix(rgb[2],1,.035*rich);
   }
   for(let c=0;c<3;c++)img.pixels[i+c]=Math.round(clamp(rgb[c])*255);
   if(rgb.some((_,c)=>img.pixels[i+c]!==original[i+c]))changed++;
 }
 assert.ok(changed>500,name+' color polish applied');
 const output=encode(img),roundtrip=decode(output);
 assert.equal(roundtrip.w,img.w);assert.equal(roundtrip.h,img.h);
 for(let i=3;i<original.length;i+=4)assert.equal(roundtrip.pixels[i],original[i],'alpha unchanged');
 assert.ok(roundtrip.pixels.equals(img.pixels),'PNG roundtrip');
 fs.writeFileSync(file,output);
 console.log(name,kind,changed+' pixels refined; exact alpha and dimensions preserved');
}
assert.ok(banana.equals(fs.readFileSync(dir+'piece-snake.png')),'approved bananas unchanged');
console.log('BETA 8.2.6: 3 textures selectively polished, 1 unchanged; all alpha masks preserved');

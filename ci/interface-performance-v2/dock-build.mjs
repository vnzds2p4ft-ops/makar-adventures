// Build-time adapter for the game's approved smoothDockRaster function.
// Supports its 8-bit RGBA, noninterlaced PNG inputs; no native/browser dependency.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import {pathToFileURL} from 'node:url';
const signature=Buffer.from([137,80,78,71,13,10,26,10]);
const paeth=(a,b,c)=>{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c};
function decode(buf){
 assert(buf.subarray(0,8).equals(signature),'PNG signature');let w,h;const parts=[];
 for(let p=8;p<buf.length;){const n=buf.readUInt32BE(p),type=buf.toString('ascii',p+4,p+8),v=buf.subarray(p+8,p+8+n);p+=n+12;
  if(type==='IHDR'){w=v.readUInt32BE(0);h=v.readUInt32BE(4);assert.equal(v[8],8);assert.equal(v[9],6);assert.equal(v[12],0);}
  if(type==='IDAT')parts.push(v);if(type==='IEND')break;
 }
 assert(w===941&&h===265,'approved dock dimensions');
 const raw=zlib.inflateSync(Buffer.concat(parts)),stride=w*4,data=Buffer.alloc(stride*h);
 assert.equal(raw.length,(stride+1)*h);
 for(let y=0;y<h;y++){const type=raw[y*(stride+1)];assert(type<=4,'PNG filter');
  for(let x=0;x<stride;x++){
   const pos=y*stride+x,a=x>=4?data[pos-4]:0,b=y?data[pos-stride]:0,c=y&&x>=4?data[pos-stride-4]:0;
   const prediction=type===0?0:type===1?a:type===2?b:type===3?Math.floor((a+b)/2):paeth(a,b,c);
   data[pos]=(raw[y*(stride+1)+1+x]+prediction)&255;
  }
 }
 return {width:w,height:h,data};
}
const table=Array.from({length:256},(_,n)=>{let x=n;for(let i=0;i<8;i++)x=x&1?0xedb88320^(x>>>1):x>>>1;return x>>>0});
function chunk(type,data){const label=Buffer.from(type),payload=Buffer.concat([label,data]);let c=0xffffffff;
 for(const byte of payload)c=table[(c^byte)&255]^(c>>>8);
 const h=Buffer.alloc(4),end=Buffer.alloc(4);h.writeUInt32BE(data.length);end.writeUInt32BE((c^0xffffffff)>>>0);
 return Buffer.concat([h,payload,end]);
}
function encode({width:w,height:h,data}){
 const stride=w*4,raw=Buffer.alloc((stride+1)*h),row=Buffer.alloc(stride),best=Buffer.alloc(stride);
 for(let y=0;y<h;y++){
  let bestScore=Infinity,bestFilter=0;
  for(let f=0;f<=4;f++){let score=0;
   for(let x=0;x<stride;x++){const pos=y*stride+x,a=x>=4?data[pos-4]:0,b=y?data[pos-stride]:0,c=y&&x>=4?data[pos-stride-4]:0;
    const p=f===0?0:f===1?a:f===2?b:f===3?Math.floor((a+b)/2):paeth(a,b,c);
    const v=(data[pos]-p)&255;row[x]=v;score+=Math.min(v,256-v);
   }
   if(score<bestScore){bestScore=score;bestFilter=f;row.copy(best);}
  }
  raw[y*(stride+1)]=bestFilter;best.copy(raw,y*(stride+1)+1);
 }
 const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(w);ihdr.writeUInt32BE(h,4);ihdr[8]=8;ihdr[9]=6;
 return Buffer.concat([signature,chunk('IHDR',ihdr),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]);
}
function adapter(w,h){
 const data=Buffer.alloc(w*h*4);
 const ctx={
  getImageData(){return {data:Buffer.from(data)}},
  clearRect(x,y,ww,hh){for(let i=Math.max(0,y);i<Math.min(h,y+hh);i++)data.fill(0,(i*w+x)*4,(i*w+x+ww)*4);},
  drawImage(source,...a){
   if(a.length===2){assert(a[0]===0&&a[1]===0);source.data.copy(data);return;}
   const [sx,sy,sw,sh,dx,dy,dw,dh]=a;assert(sw===1&&dw===1&&sx===dx,'strip transform');
   if(sh<=0||dh<=0)return;
   for(let y=Math.max(0,Math.floor(dy));y<Math.min(h,Math.ceil(dy+dh));y++){
    const coverage=Math.max(0,Math.min(y+1,dy+dh)-Math.max(y,dy));if(!coverage)continue;
    const fy=Math.max(sy,Math.min(sy+sh-1,sy+(y+.5-dy)/dh*sh-.5)),iy=Math.floor(fy),jy=Math.min(sy+sh-1,iy+1),t=fy-iy;
    const i=(iy*w+sx)*4,j=(jy*w+sx)*4,o=(y*w+dx)*4;
    const sa=(source.data[i+3]*(1-t)+source.data[j+3]*t)/255*coverage,da=data[o+3]/255,oa=sa+da*(1-sa);
    if(oa===0)continue;
    for(let k=0;k<3;k++){
     const sc=(source.data[i+k]*source.data[i+3]*(1-t)+source.data[j+k]*source.data[j+3]*t)/255*coverage;
     data[o+k]=Math.round((sc+data[o+k]*da*(1-sa))/oa);
    }
    data[o+3]=Math.round(oa*255);
   }
  },
 };
 return {width:w,height:h,data,getContext:()=>ctx};
}
export async function buildDock(root){
 const dir=path.join(root,'adventure-crafted/controls');
 const {smoothDockRaster}=await import(pathToFileURL(path.join(dir,'dock-art.mjs')));
 const names=['map','rating','home','team','shop'],report=[];
 for(const [i,name]of names.entries()){
  const input=decode(fs.readFileSync(path.join(dir,'dock-'+name+'.png')));
  const result=smoothDockRaster(input,i,adapter);
  // The approved algorithm only touches top inactive joins. Labels, icons and bottom must be byte identical.
  const cutoff=Math.round(input.height*.38)*input.width*4;
  assert(result.data.subarray(cutoff).equals(input.data.subarray(cutoff)),name+' icon and bottom pixels preserved');
  const out=encode(result);assert(decode(out).data.equals(result.data),'PNG encode roundtrip');
  fs.writeFileSync(path.join(dir,'dock-'+name+'-smooth.png'),out);
  report.push({name,bytes:out.length,changedPixels:input.data.reduce((sum,v,k)=>sum+(v!==result.data[k]?1:0),0)});
 }
 console.log('[Dock offline raster] five variants; icon/base pixels preserved',JSON.stringify(report));
 return report;
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url&&process.argv[2])await buildDock(path.resolve(process.argv[2]));

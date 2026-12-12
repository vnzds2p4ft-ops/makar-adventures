// BETA 10.2.2.2 — first device feedback; preserve original approved asset.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {inflateSync,deflateSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const root='puzzling-potions/',art=root+'public/premium-home/',ref=art+'reference/';
const frozen=['src/screens/GameScreen.ts','src/ui/PremiumHud.ts','src/ui/Shelf.ts','src/match3/Campaign.ts','src/match3/Economy.ts','src/match3/PaintingAdventure.ts','public/premium-home/reference/approved-reference.png'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
function paeth(a,b,c){const p=a+b-c,x=Math.abs(p-a),y=Math.abs(p-b),z=Math.abs(p-c);return x<=y&&x<=z?a:y<=z?b:c;}
function decode(file){
 const png=fs.readFileSync(file),parts=[];let head;
 for(let i=8;i<png.length;){const n=png.readUInt32BE(i),t=png.toString('ascii',i+4,i+8),d=png.subarray(i+8,i+8+n);if(t==='IHDR')head=Buffer.from(d);if(t==='IDAT')parts.push(d);i+=n+12;}
 assert.ok(head);assert.equal(head[8],8);assert.ok([2,6].includes(head[9]));assert.deepEqual([...head.subarray(10)],[0,0,0]);
 const w=head.readUInt32BE(0),h=head.readUInt32BE(4),bpp=head[9]===6?4:3,stride=w*bpp,raw=inflateSync(Buffer.concat(parts)),pix=Buffer.alloc(h*stride);
 assert.equal(raw.length,h*(stride+1));
 for(let y=0;y<h;y++){const f=raw[y*(stride+1)];assert.ok(f<=4);for(let x=0;x<stride;x++){const k=y*stride+x,a=x>=bpp?pix[k-bpp]:0,b=y?pix[k-stride]:0,c=y&&x>=bpp?pix[k-stride-bpp]:0;const d=f===0?0:f===1?a:f===2?b:f===3?(a+b)>>1:paeth(a,b,c);pix[k]=(raw[y*(stride+1)+1+x]+d)&255;}}
 return {head,w,h,bpp,stride,pix};
}
function crc(data){let c=0xffffffff;for(const v of data){c^=v;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
function chunk(t,d){const b=Buffer.concat([Buffer.from(t),d]),n=Buffer.alloc(4),c=Buffer.alloc(4);n.writeUInt32BE(d.length);c.writeUInt32BE(crc(b));return Buffer.concat([n,b,c]);}
function encode(file,p,h,pixels){
 const head=Buffer.from(p.head);head.writeUInt32BE(h,4);const raw=Buffer.alloc((p.stride+1)*h);
 for(let y=0;y<h;y++){const offset=y*(p.stride+1);raw[offset]=1;for(let x=0;x<p.stride;x++)raw[offset+1+x]=(pixels[y*p.stride+x]-(x>=p.bpp?pixels[y*p.stride+x-p.bpp]:0))&255;}
 fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',deflateSync(raw,{level:6})),chunk('IEND',Buffer.alloc(0))]));
}
// Uniformly scaled scenery behind the original painting, never anisotropically stretched.
// Peripheral depth-of-field fades into the actual scene; the hero and main scene stay byte-identical.
function sample(p,x,y,c){
 x=Math.max(0,Math.min(p.w-1,x));y=Math.max(0,Math.min(p.h-1,y));
 const a=Math.floor(x),b=Math.floor(y),a1=Math.min(p.w-1,a+1),b1=Math.min(p.h-1,b+1),fx=x-a,fy=y-b;
 const get=(i,j)=>p.pix[j*p.stride+i*p.bpp+c];
 return (get(a,b)*(1-fx)+get(a1,b)*fx)*(1-fy)+(get(a,b1)*(1-fx)+get(a1,b1)*fx)*fy;
}
for(const name of ['atlantis','jungle','safari']){
 const p=decode(art+name+'.png'),extra=Math.max(0,Math.round(p.w*2.05)-p.h),above=Math.round(extra*.44),H=p.h+extra,out=Buffer.alloc(H*p.stride),fade=Math.max(1,Math.round(p.h*.085)),zoom=H/p.h;
 // A small low-resolution scenery layer, sampled with the same scale in both axes.
 // Box averages soften peripheral detail without creating elongated columns or coral.
 const smallW=96,smallH=Math.round(smallW*H/p.w),back={w:smallW,h:smallH,bpp:p.bpp,stride:smallW*p.bpp,pix:Buffer.alloc(smallW*smallH*p.bpp)};
 const radius=Math.max(1,p.w*.012);
 for(let y=0;y<smallH;y++)for(let x=0;x<smallW;x++)for(let k=0;k<p.bpp;k++){
   const sx=((x+.5)*p.w/smallW-p.w/2)/zoom+p.w/2-.5,sy=((y+.5)*H/smallH)/zoom-.5;
   let v=0;for(const dx of [-radius,0,radius])for(const dy of [-radius,0,radius])v+=sample(p,sx+dx,sy+dy,k);
   back.pix[y*back.stride+x*p.bpp+k]=Math.round(v/9);
 }
 for(let y=0;y<H;y++){
  const sy=y-above;
  if(sy>=fade&&sy<p.h-fade){p.pix.copy(out,y*p.stride,sy*p.stride,(sy+1)*p.stride);continue;}
  let t=sy<0||sy>=p.h?0:Math.min(1,(sy+1)/fade,(p.h-sy)/fade);t=t*t*(3-2*t);
  for(let x=0;x<p.w;x++)for(let k=0;k<p.bpp;k++){
   const v=sample(back,(x+.5)*smallW/p.w-.5,(y+.5)*smallH/H-.5,k);
   out[y*p.stride+x*p.bpp+k]=Math.round(t*(sy>=0&&sy<p.h?p.pix[sy*p.stride+x*p.bpp+k]:v)+(1-t)*v);
  }
 }
 assert.ok(out.subarray((fade+above)*p.stride,(p.h-fade+above)*p.stride).equals(p.pix.subarray(fade*p.stride,(p.h-fade)*p.stride)),'central scene unchanged');
 encode(ref+'scene-'+name+'.png',p,H,out);
}
for(const name of ['treasure','magic','secret','race','painting','gallery']){
 const p=decode(ref+name+'.png');assert.equal(p.bpp,4);
 const cut=name==='secret'?151:name==='magic'||name==='painting'||name==='gallery'?157:166;
 for(let y=cut;y<p.h;y++)for(let x=0;x<p.w;x++)p.pix[(y*p.w+x)*4+3]=0;
 encode(ref+name+'.png',p,p.h,p.pix);
}
function edit(file,a,b){const p=root+file,s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Home fix mismatch: '+file+' / '+a);fs.writeFileSync(p,s.replace(a,b));}
const h='src/screens/HomeScreen.ts';
edit(h,'    private referenceHome?:ReferenceHome;','    private referenceHome?:ReferenceHome;\n    private referenceScene?:Texture;\n    private originalScene?:Texture;');
edit(h,'        this.background.texture=background;this.paintingColor.texture=background;this.paintingReveal.texture=background;','        this.originalScene=background;this.referenceScene=undefined;\n        this.background.texture=background;this.paintingColor.texture=background;this.paintingReveal.texture=background;');
edit(h,'        await this.loadReferenceHome();','        await this.loadReferenceHome();\n        if(this.referenceHome){try{this.referenceScene=await Assets.load<Texture>(new URL("premium-home/reference/scene-"+name+".png",document.baseURI).href);}catch{/* Keep full-cover original if derivative unavailable. */}}');
edit(h,"import { referenceLayout } from '../ui/ReferenceHomeLayout';\n","");
edit(h,'        this.background.scale.set(Math.max(w/Math.max(1,this.background.texture.width),h/Math.max(1,this.background.texture.height)));','        const scene=this.referenceHome&&this.selected===2?this.referenceScene??this.originalScene:this.originalScene;\n        if(scene){this.background.texture=scene;this.paintingColor.texture=scene;this.paintingReveal.texture=scene;}\n        this.background.scale.set(Math.max(w/Math.max(1,this.background.texture.width),h/Math.max(1,this.background.texture.height)));');
edit(h,'            const ref=referenceLayout(w,h,{top:this.top,bottom:this.bottom,left:this.left,right:this.right});\n            // Keep the original painting unwarped, but move the hero to the approved scene\'s approximate framing.\n            this.background.scale.set(ref.width/Math.max(1,this.background.texture.width));\n            this.background.position.set(ref.left+ref.width/2,ref.top+(460+ref.extra*.5)*ref.scale);\n','');
// Keep decorative padding coloured and map all 30 original polygons to the original scene.
// Region count/order and persistent progression remain unchanged.
edit(h,'const scale=this.background.scale.x,width=this.background.texture.width*scale,height=this.background.texture.height*scale;',
'const scale=this.background.scale.x,width=this.background.texture.width*scale,fullHeight=this.background.texture.height*scale;\n        const padded=!!this.referenceScene&&this.background.texture===this.referenceScene&&!!this.originalScene;\n        const height=padded?this.originalScene!.height*scale:fullHeight;\n        const above=padded?Math.round((this.background.texture.height-this.originalScene!.height)*.44)*scale:0;');
edit(h,'const x=this.background.x-width/2,y=this.background.y-height/2;',
'const x=this.background.x-width/2,fullY=this.background.y-fullHeight/2,y=fullY+above;\n        if(padded){this.paintingMask.rect(x,fullY,width,above).fill(0xffffff);this.paintingMask.rect(x,y+height,width,Math.max(0,fullHeight-above-height)).fill(0xffffff);}');
const o='src/ui/ReferenceHome.ts';
edit(o,' private readonly bar=new Graphics();private readonly dots=new Graphics();',' private readonly bar=new Graphics();private readonly dots=new Graphics();\n private readonly footerFill=new Graphics();');
edit(o,'  super();\n  for(const name','  super();\n  this.footerFill.eventMode="none";this.addChild(this.footerFill);\n  for(const name');
edit(o,"  const label=(key:string","  // Single timer surface, at the same reference positions.\n  for(const name of ['treasure','magic','secret','race','painting','gallery'] as const){const [x,y,w]=referenceRects[name];const g=new Graphics().roundRect(0,0,w-15,20,9).fill(0x4324a1).stroke({color:0xc5a8ff,width:1.4}).roundRect(2,2,w-19,6,3).fill(0x6849ca);g.eventMode='none';this.place(g,x+7.5,y+(name==='secret'?76:name==='magic'||name==='painting'||name==='gallery'?80:83),y);}\n  const label=(key:string");
edit(o,"label(name,x+w/2,y+94,11,y);","label(name,x+w/2,y+(name==='secret'?86:name==='magic'?90:93),11,y);");
edit(o,"label('painting',429,380,11,286);label('gallery',429,492,11,398);","label('painting',429,376,11,286);label('gallery',429,488,11,398);");
edit(o,"this.extra=p.extra;for(const item of this.items)","this.extra=p.extra;const end=836+p.extra,tail=Math.max(0,(h-p.top)/p.scale-end);this.footerFill.clear();if(tail>0){const n=12;for(let i=0;i<n;i++){const t=i/(n-1),color=(Math.round(53-19*t)<<16)|(Math.round(32-13*t)<<8)|Math.round(128-42*t);this.footerFill.roundRect(0,end-2+i*(tail+2)/n,470.5,(tail+2)/n+.25,0).fill(color);}}for(const item of this.items)");
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i],'Approved file changed '+frozen[i]);
console.log('BETA 10.2.2.3 uniform scene backdrop, original painting regions and single timer surfaces');

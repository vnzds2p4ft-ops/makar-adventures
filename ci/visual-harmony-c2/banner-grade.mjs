// C2 applies only when a new non-default banner is decoded, never during motion.
const p={sat:.405,shadow:.047,high:.095,mid:.037,leaf:.033};
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x);};
export function gradeBannerPixels(d){
 for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;
  const r=d[i]/255,g=d[i+1]/255,b=d[i+2]/255,y=.2126*r+.7152*g+.0722*b,chr=Math.max(r,g,b)-Math.min(r,g,b);
  const cool=clamp((Math.max(g,b)-r+.09)/.42),warm=clamp((r-b-.06)/.45),sat=1-p.sat*.82*(.84+.31*cool-.24*warm)*(.55+.45*ease(chr/.58));
  const green=clamp((g-b-.04)/.34)*clamp((g-r+.25)/.55),tone=.82*(p.shadow*(1-y)**3-p.high*y**4+p.mid*(.5-y)*4*y*(1-y)-p.leaf*green*ease((y-.34)/.47));
  d[i]=Math.round((y+(r-y)*sat+tone)*255);d[i+1]=Math.round((y+(g-y)*sat+tone)*255);d[i+2]=Math.round((y+(b-y)*sat+tone)*255);
 }return d;
}
export function gradeBanner(im){
 try{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;
  const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0);
  const pixels=ctx.getImageData(0,0,c.width,c.height);gradeBannerPixels(pixels.data);ctx.putImageData(pixels,0,0);return c;
 }catch{return im;}
}

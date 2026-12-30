import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url)),read=f=>fs.readFileSync(f,'utf8'),write=(f,s)=>fs.writeFileSync(f,s);
function between(t,start,end,body){const i=t.indexOf(start),j=t.indexOf(end,i);assert(i>=0&&j>i,'UX32 HUD anchor '+start);return t.slice(0,i)+body+t.slice(j);}
function once(t,a,b){assert.equal(t.split(a).length,2,'UX32 HUD anchor '+a.slice(0,90));return t.replace(a,b);}
export function applyHud32(pub){
 const root=path.join(pub,'adventure-crafted/home-v3'),layout=path.join(root,'layout.mjs'),runtime=path.join(root,'runtime.mjs'),motion=path.join(root,'banner-motion.mjs');
 let s=read(layout);
 if(!s.includes('UX32_PROFILE_SHELL')){
  s=between(s,' // The painted shell is the common alignment reference.',' const islandCard=',read(path.join(dir,'hud-layout.txt')));
  s=once(s,"{name:'banner',box:banner}","{name:'banner',box:bannerHit}");
  s=once(s,"{name:'gear',box:[gear[0]-u*.02,gear[1],gear[2]+u*.04,gear[3]+u*.015]}","{name:'gear',box:gear}");
  s=once(s,'sceneFrame,hud,toggle,avatar,levelBadge,banner,gear','sceneFrame,hud,shell,toggle,avatar,avatarArtwork,levelBadge,banner,bannerCut,bannerHit,gear');
  write(layout,s);
 }
 s=read(runtime);
 if(!s.includes('UX32_PROFILE_SHELL')){
  s=between(s,'function paintProfileBanner(','// Original compact UI pictograms.',read(path.join(dir,'hud-paint.txt')));
  s=between(s,'function paintTop(','// The three original, reusable sapphire props',read(path.join(dir,'hud-top.txt')));
  s=once(s,"import {createBannerMotion} from './banner-motion.mjs?v=2';","import {createBannerMotion,bannerSourceCrop} from './banner-motion.mjs?v=5';");
  s=once(s,'profile.bannerId,l?.banner);','profile.bannerId,l?.banner,l);');
  write(runtime,s);
 }
 if(!s.includes('bannerBox(){')){s=once(s,'  hitBoxes(){return l?l.hits:[];},','  bannerBox(){return l?.banner;},\n  hitBoxes(){return l?l.hits:[];},');write(runtime,s);}
 s=read(motion);
 if(!s.includes('UX32_DIAGONAL_MASK')){
  s=once(s,'frame(now,enabled,img,world,box){','frame(now,enabled,img,world,box,geometry){');
  // Use the same exact source-image rectangle in Canvas and the independent Pixi overlay.
  s=once(s,'function cover(c,img){',`export function bannerSourceCrop(img,ratio){
 const k=Math.max(W/img.width,H/img.height);
 const sw=Math.min(W,H*ratio),sh=Math.min(H,W/ratio);
 return [(img.width-W/k)*.5+(W-sw)*.5/k,(img.height-H/k)*.57+(H-sh)*.57/k,sw/k,sh/k];
}
function cover(c,img){`);
  s=once(s,'function paint(c,base,scratch,world,t){','function paint(c,base,scratch,world,t,fullOpening=false){');
  s=once(s,'c.clearRect(0,0,W,H);c.save();mask(c);c.drawImage(base,0,0);','c.clearRect(0,0,W,H);c.save();if(!fullOpening)mask(c);c.drawImage(base,0,0);');
  s=once(s,'paint(ctx,base,scratch,world,(elapsed%1800000)/1000);','paint(ctx,base,scratch,world,(elapsed%1800000)/1000,!!geometry);');
  s=once(s,'const changed=elapsed-lastPaint>=BANNER_FRAME_MS;','const shapeKey=geometry?geometry.bannerCut/box[2]+":"+box[2]/box[3]:"legacy";\n   const changed=elapsed-lastPaint>=BANNER_FRAME_MS||panorama._shapeKey!==shapeKey;');
  s=between(s,'    const pw=BANNER_PANORAMA_WIDTH,ph=BANNER_PANORAMA_HEIGHT,sh=W/3.6;','    lastPaint=elapsed;',`    // UX32_DIAGONAL_MASK: crop and mask the local animation to the exact
    // live diagonal opening, including the overlapping settings circle.
    // Fixed backing texture, even on resize; the source crop follows the actual opening.
    const ph=BANNER_PANORAMA_HEIGHT,pw=BANNER_PANORAMA_WIDTH;
    panorama._shapeKey=shapeKey;
    const ratio=geometry?box[2]/box[3]:pw/ph,sw=Math.min(W,H*ratio),sh=Math.min(H,W/ratio);
    panoramaCtx.clearRect(0,0,pw,ph);panoramaCtx.save();panoramaCtx.beginPath();
    const border=geometry?Math.max(1,geometry.u*.0025*ph/box[3]):0;
    panoramaCtx.roundRect(border,border,pw-2*border,ph-2*border,geometry?Math.max(1,geometry.u*.019*ph/box[3]-border):ph*.23);panoramaCtx.clip();
    if(geometry){
     const seam=geometry.u*.0035*pw/box[2],cut=geometry.bannerCut*pw/box[2]+seam;
     panoramaCtx.beginPath();panoramaCtx.moveTo(seam,0);panoramaCtx.lineTo(pw,0);panoramaCtx.lineTo(pw,ph);panoramaCtx.lineTo(cut,ph);panoramaCtx.closePath();panoramaCtx.clip();
    }
    panoramaCtx.drawImage(canvas,(W-sw)*.5,(H-sh)*.57,sw,sh,0,0,pw,ph);panoramaCtx.restore();
    if(geometry){
     const [gx,gy,gw,gh]=geometry.gear,sx=pw/box[2],sy=ph/box[3];
     panoramaCtx.save();panoramaCtx.globalCompositeOperation='destination-out';
     panoramaCtx.beginPath();panoramaCtx.ellipse((gx+gw/2-box[0])*sx,(gy+gh/2-box[1])*sy,(gw/2+geometry.u*.008)*sx,(gh/2+geometry.u*.008)*sy,0,0,Math.PI*2);panoramaCtx.fill();panoramaCtx.restore();
    }
`);
  write(motion,s);
 }
}

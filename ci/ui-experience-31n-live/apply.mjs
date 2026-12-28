import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
export function applyMatte(publicRoot,entries){
 const read=f=>fs.readFileSync(f,'utf8'),write=(f,s)=>fs.writeFileSync(f,s);
 function replace(s,a,b,label){
  if(s.includes(b))return s;
  assert.equal(s.split(a).length,2,'UI 3.1N source anchor: '+label);
  return s.replace(a,b);
 }
 const update=(file,pairs)=>{let s=read(file);for(const [a,b,label] of pairs)s=replace(s,a,b,label||a.slice(0,50));write(file,s)};
 const base=path.join(publicRoot,'adventure-crafted/home-v3');
 const f=path.join(base,'layout.mjs');
 update(f,[
  ['const hudBaseY=Math.max(h*.0455,top+u*.012),hudH=u*.2175;',
   'const hudBaseY=Math.max(h*.0455,top+u*.012),hudH=u*.2311;'],
  ['const hud=r(.01,hudY,.98,hudH),toggleY=hudBaseY+hudH+u*.0335;\n const toggle=r(.32,toggleY,.36,u*.1188);',
   'const hud=r(.01,hudY,.98,hudH),toggleY=hudY+hudH*(HUD_BODY[1]+HUD_BODY[3])+u*.049;\n const toggle=r(.30,toggleY,.40,u*.1103);'],
  [`return {thumb:[center(view==='island'?1:0)-w*.203,y+h*.135,w*.406,h*.73],trackInner:[x+w*.045,y+h*.125,w*.91,h*.75],icons:[0,1].map(n=>[center(n)-iconSize/2,y+(h-iconSize)/2,iconSize,iconSize])};`,
   `return {thumb:[center(view==='island'?1:0)-w*.207,y+h*.095,w*.414,h*.81],trackInner:[x+w*.035,y+h*.075,w*.93,h*.85],icons:[0,1].map(n=>[center(n)-iconSize/2,y+(h-iconSize)/2,iconSize,iconSize])};`],
  [`// Map the actual 721x197 HUD artwork's inner openings and dividers.
 const hudSlot=(sx,sy,sw,sh)=>[hud[0]+hud[2]*sx/721,hud[1]+hud[3]*sy/197,hud[2]*sw/721,hud[3]*sh/197];
 // Preserve the full square portrait rather than cropping its shoulders.
 const avatarSize=u*.148,avatarCenter=hudSlot(94,98.5,0,0)[0];
 const centerY=hud[1]+hud[3]*(HUD_BODY[1]+HUD_BODY[3]/2);
 const avatar=[avatarCenter-avatarSize/2,centerY-avatarSize/2,avatarSize,avatarSize];
 const banner=hudSlot(439.5,0,239,101);
 banner[1]=centerY-banner[3]/2;
 // Keep the level badge and gear on the same centreline, with the avatar clear of the badge.
 const gear=r(.894,hudY+hudH*.79+u*.006,.069,u*.069);
 // Attach the plaque to the lower HUD rim like the gear, not below it.
 // Both controls share a visual centreline, and the plaque clears the avatar.
 const badgeH=u*.058;
 const levelBadge=[avatar[0]+avatar[2]/2-u*.112,gear[1]+(gear[3]-badgeH)/2,u*.224,badgeH];
 const coinWell=hudSlot(164,51,135,95);
 const lifeWell=hudSlot(312,51,104,95);`,
   `// The painted shell is the common alignment reference. Keep the real
 // hit boxes coupled to the artwork and actual wallet data.
 const shell=[hud[0]+hud[2]*HUD_BODY[0],hud[1]+hud[3]*HUD_BODY[1],hud[2]*HUD_BODY[2],hud[3]*HUD_BODY[3]];
 const centerY=shell[1]+shell[3]/2,bottomY=shell[1]+shell[3];
 const avatarSize=u*.154;
 const avatar=[shell[0]+u*.018,centerY-avatarSize/2,avatarSize,avatarSize];
 const bannerW=u*.37,bannerH=bannerW/3.6;
 const banner=[shell[0]+shell[2]-u*.032-bannerW,centerY-bannerH/2,bannerW,bannerH];
 const walletX=avatar[0]+avatar[2]+u*.018,walletW=banner[0]-u*.017-walletX,wellH=u*.110;
 const coinWell=[walletX,centerY-wellH/2,walletW*.55,wellH];
 const lifeWell=[walletX+walletW*.585,centerY-wellH/2,walletW*.415,wellH];
 const gearSize=u*.082;
 const gear=[shell[0]+shell[2]-gearSize-u*.015,Math.max(bottomY-gearSize*.50,banner[1]+bannerH+u*.002),gearSize,gearSize];
 const badgeH=u*.048,badgeW=u*.224;
 const levelBadge=[Math.max(x,avatar[0]+avatarSize/2-badgeW/2),bottomY-u*.012,badgeW,badgeH];`]
 ]);
 const runtime=path.join(base,'runtime.mjs');
 let r=read(runtime);
 if(!r.includes('UI31_MATTE_SHELL')){
  const start=r.indexOf('function matteShell('),end=r.indexOf('function paintLevelBadge(',start);
  assert(start>0&&end>start,'matteShell function anchor');
  r=r.slice(0,start)+`// UI31_MATTE_SHELL: a concentric, matte two-tone enamel edge.
function matteShell(c,b,radius,{bright=false,shadow=true,outline=true,light=false,taper=false,edge=2}={}){
 const [x,y,w,h]=b,dpr=Math.max(.5,Math.abs(c.getTransform?.().a||1));
 const radiusPath=(box,rad)=>{if(taper){c.beginPath();c.roundRect(...box,[rad,rad,rad+3,rad+3]);}else round(c,box,rad);};
 c.save();radiusPath(b,radius);
 if(shadow){c.shadowColor='rgba(12,33,53,.35)';c.shadowBlur=3*dpr;c.shadowOffsetY=2*dpr;}
 const rim=c.createLinearGradient(x,y,x,y+h);
 if(light){rim.addColorStop(0,'#c0d5df');rim.addColorStop(.35,'#a2c3d0');rim.addColorStop(1,'#7199ae');}
 else{rim.addColorStop(0,'#91b2c2');rim.addColorStop(.24,'#7297ac');rim.addColorStop(.65,'#547e96');rim.addColorStop(1,'#3e657e');}
 c.fillStyle=rim;c.fill();c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0;
 const i=outline?Math.min(edge,w*.1,h*.1):0;
 radiusPath([x+i,y+i,w-2*i,h-2*i],Math.max(1,radius-i));
 const face=c.createLinearGradient(x,y,x,y+h);
 if(light){face.addColorStop(0,'#a6c8d4');face.addColorStop(.58,'#96bbca');face.addColorStop(1,'#87afc3');}
 else if(bright){face.addColorStop(0,'#56829b');face.addColorStop(.7,'#3b6983');face.addColorStop(1,'#315970');}
 else{face.addColorStop(0,'#49738a');face.addColorStop(.42,'#3f6881');face.addColorStop(1,'#355c74');}
 c.fillStyle=face;c.fill();c.restore();
}
function paintProfileBanner(c,img,b){
 if(!img)return;
 const [x,y,w,h]=b,k=Math.max(w/img.width,h/img.height),iw=img.width*k,ih=img.height*k;
 c.save();round(c,b,h*.23);c.clip();
 c.drawImage(img,x+(w-iw)*.5,y+(h-ih)*.57,iw,ih);c.restore();
}
`+r.slice(end);
 }
 for(const [a,b] of [
  ['matteShell(lc,inset(t,.026,.07,.948,.86),t[3]*.43,{shadow:false});','matteShell(lc,inset(t,.026,.035,.948,.93),t[3]*.32,{shadow:false,taper:true,edge:1.75});'],
  ['matteShell(lc,parts.thumb,parts.thumb[3]*.5,{bright:true,shadow:false});','matteShell(lc,parts.thumb,parts.thumb[3]*.32,{light:true,shadow:false,taper:true,edge:1.1});'],
  ['matteShell(c,b,u*.037);','matteShell(c,b,u*.055,{edge:u*.0077});'],
  ['for(const [slot,r] of [[l.avatar,u*.027],[l.banner,u*.018]])','for(const [slot,r] of [[l.avatar,u*.029],[l.banner,l.banner[3]*.23]])'],
  ['masked(c,profile.banner,l.banner,239,101,15);','paintProfileBanner(c,profile.banner,l.banner);'],
 ])r=replace(r,a,b,a);
 // Single short slide on the existing Home motion clock. Capture only the
 // switch backdrop from the already-painted board; no repeated scenery draw,
 // requestAnimationFrame, timer or extra full-screen canvas.
 for(const [a,b] of [
  ["export function paintHomeSwitch(c,t,view){\n const parts=toggleParts(t,view);","export function paintHomeSwitch(c,t,view,slide){\n const parts=toggleParts(t,view);\n if(Number.isFinite(slide)){parts.thumb[0]=t[0]+t[2]*(.25+.5*slide)-parts.thumb[2]/2;}"],
  ["function paintTop(c,a,l,state,profile,view){","function paintTop(c,a,l,state,profile,view,slide,beforeSwitch){"],
  [" paintHomeSwitch(c,l.toggle,view);\n}"," beforeSwitch?.();\n if(Number.isFinite(slide))paintHomeSwitch(c,l.toggle,view,slide);else paintHomeSwitch(c,l.toggle,view);\n}"],
  ["let view='puzzle',l,viewport,state,last='',dirty=true,disposed=false,lost=false,profile={};","let view='puzzle',l,viewport,state,last='',dirty=true,disposed=false,lost=false,profile={};\n let switchSlide=0,switchMotion=null,switchBackup=null,switchPixels=null;"],
  [" function redraw(force=false){"," function captureSwitchBackdrop(){\n  if(!switchMotion)return;\n  try{const [x,y,w,h]=l.toggle,px=Math.floor(x*viewport.sx),py=Math.floor(y*viewport.sy),pw=Math.ceil((x+w)*viewport.sx)-px,ph=Math.ceil((y+h)*viewport.sy)-py;\n   switchBackup??=document.createElement('canvas');if(switchBackup.width!==pw)switchBackup.width=pw;if(switchBackup.height!==ph)switchBackup.height=ph;\n   const sc=switchBackup.getContext('2d');sc.clearRect(0,0,pw,ph);sc.drawImage(canvas,px,py,pw,ph,0,0,pw,ph);switchPixels=[px,py,pw,ph];\n  }catch{switchMotion=null;switchSlide=view==='island'?1:0;switchPixels=null;}\n }\n function redraw(force=false){"],
  ["paintTop(ctx,assets,l,state,profile,view);","paintTop(ctx,assets,l,state,profile,view,switchMotion?switchSlide:undefined,captureSwitchBackdrop);"],
  ["setView(next){if(next!=='puzzle'&&next!=='island'||next===view)return false;view=next;if(view==='island')island.enter();else island.leave();dirty=true;return redraw();},","setView(next){if(next!=='puzzle'&&next!=='island'||next===view)return false;const target=next==='island'?1:0;\n   if(l&&state?.showDock!==false&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){switchMotion={from:switchSlide,to:target,start:performance.now()};}else{switchMotion=null;switchSlide=target;}\n   view=next;if(view==='island')island.enter();else island.leave();dirty=true;return redraw();},"],
  ["animate(){if(view==='island'&&island.tick())dirty=true;return dirty?redraw():false;},","animate(_now,enabled){\n   if(view==='island'&&island.tick())dirty=true;\n   const motion=switchMotion;\n   if(!motion)return dirty?redraw():false;\n   const t=enabled?Math.max(0,Math.min(1,(performance.now()-motion.start)/235)):1;\n   switchSlide=motion.from+(motion.to-motion.from)*(1-(1-t)**3);\n   if(t>=1)switchMotion=null;\n   if(dirty)return redraw();\n   if(!switchBackup||!switchPixels||state?.showDock===false)return false;\n   const [px,py,pw,ph]=switchPixels;ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(switchBackup,px,py,pw,ph);ctx.restore();\n   paintHomeSwitch(ctx,l.toggle,view,switchSlide);return true;\n  },"],
  ["destroy(){if(disposed)return;disposed=true;bannerMotion.destroy();","destroy(){if(disposed)return;disposed=true;if(switchBackup){switchBackup.width=switchBackup.height=1;switchBackup=null;}switchPixels=null;switchMotion=null;bannerMotion.destroy();"]
 ])r=replace(r,a,b,a);
 write(runtime,r);
 // Preserve the exact existing animated water/wind masks and 24 fps budget.
 // Crop the already-rendered original image into a small panoramic output;
 // never squeeze the artwork or the existing local movement into the new box.
 const banner=path.join(base,'banner-motion.mjs');
 update(banner,[
  ['const W=BANNER_WIDTH,H=BANNER_HEIGHT,TAU=Math.PI*2;','const W=BANNER_WIDTH,H=BANNER_HEIGHT,TAU=Math.PI*2;\nexport const BANNER_PANORAMA_WIDTH=432,BANNER_PANORAMA_HEIGHT=120;'],
  ['(H-img.height*scale)/2,img.width*scale,img.height*scale);','(H-img.height*scale)*.57,img.width*scale,img.height*scale);'],
  ['let canvas,base,scratch,ctx,currentImage,currentWorld,lastClock=null,elapsed=0,lastPaint=-Infinity,disposed=false;','let canvas,base,scratch,ctx,panorama,panoramaCtx,currentImage,currentWorld,lastClock=null,elapsed=0,lastPaint=-Infinity,disposed=false;'],
  ['if(!canvas){canvas=makeCanvas(W,H);','if(!canvas){panorama=makeCanvas(BANNER_PANORAMA_WIDTH,BANNER_PANORAMA_HEIGHT);panoramaCtx=panorama.getContext(\'2d\');canvas=makeCanvas(W,H);'],
  [`if(changed){paint(ctx,base,scratch,world,(elapsed%1800000)/1000);lastPaint=elapsed;}
   return {canvas,box,changed};`,
   `if(changed){
    paint(ctx,base,scratch,world,(elapsed%1800000)/1000);
    const pw=BANNER_PANORAMA_WIDTH,ph=BANNER_PANORAMA_HEIGHT,sh=W/3.6;
    panoramaCtx.clearRect(0,0,pw,ph);panoramaCtx.save();panoramaCtx.beginPath();
    panoramaCtx.roundRect(0,0,pw,ph,ph*.23);panoramaCtx.clip();
    panoramaCtx.drawImage(canvas,0,(H-sh)*.57,W,sh,0,0,pw,ph);panoramaCtx.restore();
    lastPaint=elapsed;
   }
   return {canvas:panorama,box,changed};`],
  ['[canvas,base,scratch?.layer,scratch?.mask]','[canvas,base,scratch?.layer,scratch?.mask,panorama]'],
  ['canvas=base=scratch=ctx=null;','canvas=base=scratch=ctx=panorama=panoramaCtx=null;']
 ]);
 // Keep current chapter and subsequent chapters in visible list order;
 // all existing access checks and chapter-detail actions remain authoritative.
 update(path.join(publicRoot,'adventure-crafted/map/chapter-gallery.mjs'),[
  ['function picture(card,large=false){','function picture(card,large=false,near=false){'],
  ["bg.loading=card.current||large?'eager':'lazy'","bg.loading=card.current||large||near?'eager':'lazy'"],
  ['frame.append(bg,fg);return frame;','frame.append(bg);if(card.ready||large)frame.append(fg);return frame;'],
  [`const fg=E('img','mc-picture-bg');fg.alt='';fg.src=art(id+'-foreground','scenes');`,`const fg=E('img','mc-picture-bg');fg.alt='';if(card.ready||large)fg.src=art(id+'-foreground','scenes');`],
  ['// Future worlds above; previous worlds below. The current card opens aligned to the content top.\n  for(const card of [...models].reverse()){',
   '// Current chapter first; then future worlds in their real order, then prior worlds.\n  const pivot=Math.max(0,models.findIndex(card=>card.current));\n  const ordered=[...models.slice(pivot),...models.slice(0,pivot).reverse()];\n  for(const [index,card] of ordered.entries()){'],
  ["const h=E('h2','mc-chapter-name',card.name);el.append(h);\n   const photo=picture(card);","const h=E('h2','mc-chapter-name',card.name);\n   const photo=picture(card,false,index<2);"],
  ["el.append(photo);\n   const unlock=E('div','mc-chapter-unlock','Уровень '+card.first);","el.append(photo);if(card.current)photo.append(h);else el.append(h);\n   const unlock=E('div','mc-chapter-unlock','Уровень '+card.first);"],
  ["el.append(unlock);list.append(el);","if(card.current&&card.ready){const foot=E('div','ux31-map-footer');foot.append(unlock,button('mc-action','Открыть',()=>details(card)));el.append(foot);}else el.append(unlock);list.append(el);"]
 ]);
 // Use the existing clean featured chest artwork, not an all-in-one raster.
 update(path.join(publicRoot,'adventure-crafted/categories-v4.js'),[["new URL('adventure-crafted/shop/chest.webp',document.baseURI).href","new URL('premium-shop/author-v1/ui/featured-chest.webp',document.baseURI).href"]]);
 fs.copyFileSync(path.join(here,'matte.css'),path.join(publicRoot,'adventure-crafted/ui-experience-31n.css'));
 for(const entry of entries){
  const tag='<link rel="stylesheet" href="./adventure-crafted/ui-experience-31n.css?v=1">';
  let s=read(entry);if(!s.includes(tag)){assert.equal(s.split('</head>').length,2,'HTML head: '+entry);write(entry,s.replace('</head>',tag+'</head>'));}
 }
}
if(process.argv[2]==='--dist'){const root=path.resolve(process.argv[3]);applyMatte(root,[path.join(root,'index.html'),path.join(root,'campaign.html')]);}

// J.13.3: physical-panel optical centering and full-height active gold lens.
// Existing art, font, safe-area input behavior, and routes are retained.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const [review]=process.argv.slice(2);assert.ok(review);
const W=709,H=1536,CW=W/5,LW=172,LH=LW*472/376,LY=H-LH*464/472;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const layoutFile=path.join(review,'layout.json'),layout=JSON.parse(fs.readFileSync(layoutFile,'utf8'));
const place=(e,x,y,w,h)=>Object.assign(e,{x,y,width:w,height:h,normalized:[x/W,y/H,w/W,h/H]});
for(const [active,nav] of layout.navigation.entries()){
 const lens=nav.filter(e=>e.kind==='active'),icon=nav.find(e=>e.kind==='active icon');
 assert.equal(lens.length,3);assert.ok(icon);
 const lx=clamp((active+.5)*CW-LW/2,0,W-LW),cx=lx+LW/2;
 for(const e of lens)place(e,lx,LY,LW,LH);
 const iw=icon.width*1.18,ih=icon.height*1.18;
 // Keep the painted temple in the upper part of the enlarged purple field,
 // and the active caption separate directly below it.
 place(icon,cx-iw/2,1363,iw,ih);
 for(const e of nav.filter(e=>e.kind==='inactive icon'))place(e,e.x,1465-e.height/2,e.width,e.height);
 assert.ok(Math.abs(LY+LH*464/472-H)<1e-8);
 assert.ok(lx>=0&&lx+LW<=W&&cx>=active*CW&&cx<=(active+1)*CW);
}
layout.notes=Array.isArray(layout.notes)?[...layout.notes,'J.13.3 active gold lens 172px, visually grounded at physical screen bottom; four inactive icons centered in cubes']:String(layout.notes)+' / J.13.3 centered icons and enlarged lens';
fs.writeFileSync(layoutFile,JSON.stringify(layout,null,2)+'\n');
function patch(file,changes){let s=fs.readFileSync(file,'utf8');for(const [a,b] of changes){assert.equal(s.split(a).length,2,'J.13.3 marker '+a.slice(0,100));s=s.replace(a,()=>b);}fs.writeFileSync(file,s);}
patch(path.join(review,'atlantis-home.mjs'),[
 [` for(const e of nav.filter(e=>e.kind!=='dock cube'&&e.kind!=='dock strip')){
   const moving=e.kind==='active'||e.kind==='active icon',dx=moving?slide:0,dy=delta+navShift;
   if(e.kind==='inactive icon'){
     const safeEnd=h-clamp((geo.insets.bottom||0)/s,0,h/5);
     const top=dockTop+7,bottom=Math.max(top+24,safeEnd-4);
     const r=Math.min(1,(bottom-top)/e.height),iw=e.width*r,ih=e.height*r;
     const x=e.x+e.width/2-iw/2,y=(top+bottom-ih)/2;
     contactShade(x+iw/2,y+ih-2,iw*.36,5,.34,'37,19,10');drawEntry(ctx,{...e,x,y,width:iw,height:ih});
   }else{
     if(e.kind==='active icon')contactShade(e.x+e.width/2+dx,e.y+e.height-2+dy,e.width*.36,5,.24,'37,19,10');
     drawEntry(ctx,e,dx,dy);
   }
 }`,` // J.13.3: center artwork against the full brown tile, not the reduced safe-area rectangle.
 // Retain previous device-aware inactive icon sizing; never crop an icon.
 const inactiveCenters=[];
 for(const e of nav.filter(e=>e.kind==='inactive icon')){
   const safeEnd=h-clamp((geo.insets.bottom||0)/s,0,h/5);
   const top=dockTop+7,bottom=Math.max(top+24,safeEnd-4);
   const r=Math.min(1,(bottom-top)/e.height),iw=e.width*r,ih=e.height*r;
   const x=e.x+e.width/2-iw/2,y=(1394+delta+h-ih)/2;
   inactiveCenters.push(y+ih/2);
   contactShade(x+iw/2,y+ih-2,iw*.36,5,.34,'37,19,10');drawEntry(ctx,{...e,x,y,width:iw,height:ih});
 }
 // The active lens sits above the neighboring plaques; its frame extends to
 // the physical bottom independent of iOS safe-area padding.
 const lens=nav.find(e=>e.kind==='active'),lx=lens.x+slide,ly=lens.y+delta;
 contactShade(lx+3,ly+lens.height*.65,9,lens.height*.31,.27,'37,19,10');
 contactShade(lx+lens.width-3,ly+lens.height*.65,9,lens.height*.31,.27,'37,19,10');
 for(const e of nav.filter(e=>e.kind==='active'||e.kind==='active icon')){
   if(e.kind==='active icon')contactShade(e.x+e.width/2+slide,e.y+e.height-2+delta,e.width*.36,5,.24,'37,19,10');
   drawEntry(ctx,e,slide,delta);
 }
 geo.dockMetrics={inactiveCenters,center:(1394+delta+h)/2,lens:[lx,ly,lens.width,lens.height],paintedBottom:ly+lens.height*464/472};
`],
 ["[id=>id==='activeTab',delta+navShift,slide]","[id=>id==='activeTab',delta,slide]"],
 ["const top=active?1346+delta+navShift:1394+delta;return {name:'tab',index:i,box:[edges[i],top,edges[i+1]-edges[i],Math.max(0,safeBottom-top)]};",
  "const top=active?manifest.navigation[labels(state).active].find(e=>e.kind==='active').y+delta:1394+delta;return {name:'tab',index:i,box:[edges[i],top,edges[i+1]-edges[i],Math.max(0,h-top)]};"]
]);
patch(path.join(review,'atlantis-typography.mjs'),[
 ["[TAB_X[active]+13,1461,709/5-26,29],21.5","[Math.max(0,Math.min(709-172,TAB_X[active]+709/10-86))+22,1472,128,29],23"]
]);
console.log('Atlantis J.13.3: five lens positions; inactive artwork centered in full cubes; gold frame visible to screen bottom; tap columns unchanged.');

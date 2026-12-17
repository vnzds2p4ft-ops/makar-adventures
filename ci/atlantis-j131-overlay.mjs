// J.13.1 approved runtime-only visual overlay and full-bleed navigation.
// No game rules, persistence, economy or gameplay changes.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const sprites=path.join(path.dirname(fileURLToPath(import.meta.url)),'atlantis-j131');
const review=process.argv[2]||'puzzling-potions/public/atlantis-j-review';
const layoutPath=path.join(review,'layout.json'),rendererPath=path.join(review,'atlantis-home.mjs'),typePath=path.join(review,'atlantis-typography.mjs');
const layout=JSON.parse(fs.readFileSync(layoutPath,'utf8')),assets=path.join(review,'assets');
const overlay=JSON.parse(fs.readFileSync(path.join(sprites,'manifest.json'),'utf8'));
const records=Object.entries(overlay.resources),sha=b=>createHash('sha256').update(b).digest('hex');
const dims=b=>{assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');return [b.readUInt32BE(16),b.readUInt32BE(20)]};
assert.equal(overlay.format,1);assert.equal(records.length,9);assert.equal(layout.assets.length,89);
const ready=records.map(([a,e])=>{assert.ok(!a.startsWith('/')&&!a.split('/').includes('..'));const b=fs.readFileSync(path.join(sprites,a));assert.deepEqual(dims(b),e.size,a);assert.equal(b[25],6,a);assert.equal(sha(b),e.sha256,a);if(e.new)assert.ok(!layout.assets.includes(a));else{assert.ok(layout.assets.includes(a));assert.deepEqual(dims(fs.readFileSync(path.join(assets,a))),e.size,a);}return [a,e,b];});
const W=709,H=1536,CW=W/5;
const prefix='E_Bottom_Navigation/';
const strip=prefix+'E01_bottom_stone_strip.png',cube=prefix+'E02_universal_tab_seating.png';
const retired=['J1_Local_Corrections/J1_06/E01_R2_inner_backing.png',...['E01_bottom_stone_navigation_base','E02_map_tab_seating','E03_ranking_tab_seating','E04_home_tab_seating','E05_team_tab_seating','E06_shop_tab_seating','E07_active_tab_structural_base'].map(n=>prefix+n+'.png')];
assert.ok(retired.every(p=>layout.assets.includes(p)));
const put=(e,x,y,width,height)=>Object.assign(e,{x,y,width,height,normalized:[x/W,y/H,width/W,height/H]});
const node=(asset,kind,x,y,w,h,source,z)=>put({asset,kind,source_crop:source,anchor:'bottom-left',z},x,y,w,h);
const edges=Array.from({length:6},(_,i)=>i*CW);
layout.navigation=layout.navigation.map((old,active)=>{
 const tabs=Array.from({length:5},(_,i)=>node(cube,'dock cube',edges[i],1394,CW,142,[0,0,262,192],i));
 tabs.push(node(strip,'dock strip',-8,1367,W+16,28,[0,0,1486,73],5));
 const activeLayers=old.filter(e=>e.kind==='active'&&!retired.includes(e.asset));assert.equal(activeLayers.length,3);
 // Preserve the gold, purple and ornament; uniformly scale to one column.
 for(const e of activeLayers)tabs.push(put({...e,z:tabs.length},edges[active],1346,CW,170.16));
 const icons=old.filter(e=>e.kind.includes('icon'));assert.equal(icons.length,5);
 for(const [i,e] of icons.entries()){
  const ratio=i===active?CW/180:Math.min(1.12,118/e.width,90/e.height);
  const w=e.width*ratio,h=e.height*ratio;
  const cx=edges[i]+CW/2,cy=i===active?1346+61:1465;
  tabs.push(put({...e,z:tabs.length},cx-w/2,cy-h/2,w,h));
 }
 return tabs;
});
layout.navEdges=Array.from({length:5},()=>edges.slice());
for(const e of layout.navigation.flat()){assert.ok(!retired.includes(e.asset));assert.ok(e.width>0&&e.height>0);}
layout.assets=layout.assets.filter(a=>!retired.includes(a));
for(const [a,e,b] of ready){const dst=path.join(assets,a);fs.mkdirSync(path.dirname(dst),{recursive:true});fs.writeFileSync(dst,b);if(e.new)layout.assets.push(a);}
assert.equal(layout.assets.length,83);
assert.equal(new Set(layout.assets).size,83);
assert.ok(layout.navigation.every(nav=>nav.filter(e=>e.kind==='dock cube').length===5&&nav.filter(e=>e.kind==='dock strip').length===1));
const star=layout.foreground.find(e=>e.component==='starfish');assert.ok(star);
const sx=star.x+star.width/2,sy=star.y+star.height/2;put(star,sx-star.width*.65,sy-star.height*.65,star.width*1.3,star.height*1.3);
const rock=layout.decorations.spiralStone;const cx=rock.x+rock.width/2,base=rock.y+rock.height;put(rock,cx-74,base-174,148,174);
layout.notes=Array.isArray(layout.notes)?[...layout.notes,'J.13.1 approved HUD, dock and action buttons: five contiguous cubes, opaque backing and contact shadows']:String(layout.notes)+' / J.13.1 approved HUD, dock and action buttons';
let renderer=fs.readFileSync(rendererPath,'utf8');
function once(a,b){assert.equal(renderer.split(a).length,2,'Renderer marker: '+a.slice(0,100));renderer=renderer.replace(a,b);}
once('const navShift=-Math.max(0,bottom-(H-1494)+3);','const navShift=-Math.min(44,Math.max(0,bottom-34));');
once('const mainShift=sceneScale<1?0:delta*.48;','const mainShift=(sceneScale<1?0:delta*.48)-15;');
once('const gain=1+.125*(1-smooth(t/.45))-.235*face-.105*lower;','const gain=1+.045*(1-smooth(t/.45))-.065*face-.035*lower;');
once('const contrast=mix(1,1.10,weight);','const contrast=mix(1,1.035,weight);');
once('platformShade(cx+8,cy+10,e.width*.55,21,.56);','platformShade(cx+8,cy+10,e.width*.55,22,.62);');
once('platformShade(cx+1,cy+3,e.width*.43,8,.66);','platformShade(cx+1,cy+3,e.width*.43,9,.73);');
// Subtle one-time alpha-preserving hero contrast, before boot clipping.
once('drawEntry(character,charEntry,-charEntry.x,-charEntry.y);',`drawEntry(character,charEntry,-charEntry.x,-charEntry.y);
 {character.save();character.setTransform(1,0,0,1,0,0);const k=character.getImageData(0,0,character.canvas.width,character.canvas.height),v=k.data;
 for(let i=0;i<v.length;i+=4){if(!v[i+3])continue;const y=Math.floor(i/4/character.canvas.width)/character.canvas.height;
 const l=.2126*v[i]+.7152*v[i+1]+.0722*v[i+2];const brown=v[i]>v[i+1]*1.15&&v[i+1]>v[i+2]*1.05;const yellow=v[i]>135&&v[i+1]>85&&v[i+2]<v[i+1]*.58;
 if((y<.33&&brown)||(y>.40&&y<.70&&yellow)){const d=(l-125)*.065;for(let c=0;c<3;c++)v[i+c]=clamp(v[i+c]+d,0,255);}}
 character.putImageData(k,0,0);character.restore();}`);
// Pixel I/O occurs in device coordinates. Explicit identity makes cached
// shading reliable on both WebKit and test rasterizers.
once('const image=groundedRock.getImageData(0,0,rw,rh),data=image.data;','groundedRock.save();groundedRock.setTransform(1,0,0,1,0,0);const image=groundedRock.getImageData(0,0,rw,rh),data=image.data;');
once('groundedRock.putImageData(image,0,0);','groundedRock.putImageData(image,0,0);groundedRock.restore();');
once('const pixels=platformLighting.getImageData(0,0,ppw,pph),rgba=pixels.data;','platformLighting.save();platformLighting.setTransform(1,0,0,1,0,0);const pixels=platformLighting.getImageData(0,0,ppw,pph),rgba=pixels.data;');
once('platformLighting.putImageData(pixels,0,0);','platformLighting.putImageData(pixels,0,0);platformLighting.restore();');
once('const im=surface.getImageData(0,0,surface.canvas.width,surface.canvas.height),a=im.data;','surface.save();surface.setTransform(1,0,0,1,0,0);const im=surface.getImageData(0,0,surface.canvas.width,surface.canvas.height),a=im.data;');
once('surface.putImageData(im,0,0);hudCaches.set(e,surface);','surface.putImageData(im,0,0);surface.restore();hudCaches.set(e,surface);');
// Tone only the small existing star-rock using an alpha-clipped cached derivative.
once('const bottomStar=manifest.foreground.find(e=>e.component===\'starfish\');',`const bottomStar=manifest.foreground.find(e=>e.component==='starfish');
 const starRock=manifest.decorations.starRock;
 const starRockLit=canvasContext(Math.ceil(starRock.width*2),Math.ceil(starRock.height*2));
 starRockLit.scale(starRockLit.canvas.width/starRock.width,starRockLit.canvas.height/starRock.height);drawEntry(starRockLit,starRock,-starRock.x,-starRock.y);
 starRockLit.save();starRockLit.globalCompositeOperation='source-atop';starRockLit.fillStyle='rgba(39,30,24,.13)';starRockLit.fillRect(0,0,starRock.width,starRock.height);starRockLit.restore();`);
once('drawEntry(ctx,decor.starRock);','ctx.drawImage(starRockLit.canvas,decor.starRock.x,decor.starRock.y,decor.starRock.width,decor.starRock.height);');
once("contactShade(cx,cy+8,21,5,.40,'40,25,18');","contactShade(cx,cy+10,27,6,.46,'40,25,18');");
// New dock. Body reaches canvas bottom regardless of safe-area insets.
// Icons and active badge alone move into the usable touch region.
once(` for(const e of nav){
   const moving=e.kind==='active'||e.kind==='active icon',dx=moving?slide:0;
   // Keep the shadows under the artwork, not on top of the stone rim or caption.
   if(e.kind==='inactive icon'||e.kind==='active icon')contactShade(e.x+e.width/2+dx,e.y+e.height-2+delta,e.width*.36,5,e.kind==='active icon'?.22:.32,'37,19,10');
   drawEntry(ctx,e,dx,delta);
 }`,` // J.13.1: contiguous solid cubes over an opaque backing, then contact shadows and the upper stone ledge.
 const dockTop=1393+delta,edges=manifest.navEdges[d.active];
 ctx.fillStyle='#553019';ctx.fillRect(0,dockTop,W,Math.max(0,h-dockTop));
 for(const e of nav.filter(e=>e.kind==='dock cube'))drawEntry(ctx,e,0,delta);
 for(const x of edges.slice(1,-1)){
   const seam=ctx.createLinearGradient(x-6,0,x+6,0);
   seam.addColorStop(0,'rgba(35,16,7,0)');seam.addColorStop(.5,'rgba(35,16,7,.42)');seam.addColorStop(1,'rgba(35,16,7,0)');
   ctx.fillStyle=seam;ctx.fillRect(x-6,dockTop,12,Math.max(0,h-dockTop));
   contactShade(x,dockTop+6,13,9,.52,'35,16,7');
 }
 const upper=ctx.createLinearGradient(0,dockTop,0,dockTop+10);upper.addColorStop(0,'rgba(30,14,7,.50)');upper.addColorStop(1,'rgba(30,14,7,0)');
 ctx.fillStyle=upper;ctx.fillRect(0,dockTop,W,10);
 for(const e of nav.filter(e=>e.kind==='dock strip'))drawEntry(ctx,e,0,delta);
 for(const e of nav.filter(e=>e.kind!=='dock cube'&&e.kind!=='dock strip')){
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
 }`);
once("[id=>id==='activeTab',delta,slide]","[id=>id==='activeTab',delta+navShift,slide]");
once('const top=(active?1320:1389)+delta;','const top=active?1346+delta+navShift:1394+delta;');
let type=fs.readFileSync(typePath,'utf8');
function tOnce(a,b){assert.equal(type.split(a).length,2,'Typography marker: '+a);type=type.replace(a,b);}
tOnce('export const TAB_X=[0,132,264,396,529];','export const TAB_X=Array.from({length:5},(_,i)=>i*709/5);');
tOnce('[TAB_X[active]+19,1472,142,32],26','[TAB_X[active]+8,1461,709/5-16,29],23');
tOnce('[52,1152,106,23],21','[45,1151,120,29],22');
tOnce('[207,1152,105,23],22','[202,1151,115,29],22');
tOnce('[355,1152,105,23],21','[349,1151,117,29],22');
fs.writeFileSync(layoutPath,JSON.stringify(layout,null,2)+'\n');fs.writeFileSync(rendererPath,renderer);fs.writeFileSync(typePath,type);
const mobilePath=path.join(review,'mobile-optimization.json'),mobile=JSON.parse(fs.readFileSync(mobilePath,'utf8'));
mobile.review_decoded_rgba_bytes=layout.assets.reduce((s,a)=>{const [w,h]=dims(fs.readFileSync(path.join(assets,a)));return s+w*h*4},0);
mobile.asset_count=layout.assets.length;mobile.quality+=' / J.13.1 approved visual overlay and shared dock assets';
fs.writeFileSync(mobilePath,JSON.stringify(mobile,null,2)+'\n');
console.log('Atlantis J.13.1: nine approved PNGs; full-bleed dock with '+layout.assets.length+' loaded PNGs; '+(mobile.review_decoded_rgba_bytes/1048576).toFixed(2)+' MiB decoded estimate.');

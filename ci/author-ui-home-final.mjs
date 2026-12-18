import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

const projectRoot=process.argv[2]||'puzzling-potions';
const reviewRoot=path.join(projectRoot,'public/atlantis-j-review');
const manifestPath=path.join(reviewRoot,'layout.json');
const rendererPath=path.join(reviewRoot,'atlantis-home.mjs');
const cssPath=path.join(projectRoot,'public/golden-home-polish.css');
const sourceRoot=process.env.AUTHOR_FINAL_SOURCE||fileURLToPath(new URL('./assets/author-ui-home-final/',import.meta.url));
const assetRecords=JSON.parse(fs.readFileSync(path.join(sourceRoot,'assets.json'),'utf8'));
const finalMarker='Author UI 2.6 WebP release';
const oldToNew=new Map(assetRecords.map(a=>[a.source,a.target]));
assert.equal(oldToNew.size,assetRecords.length,'unique source paths');
assert.equal(assetRecords.length,50,'all authored assets including DOM-only seat art');
const dimsFor=prefix=>Object.fromEntries(assetRecords.filter(a=>a.source.startsWith(prefix)).map(a=>[path.basename(a.source),[a.width,a.height]]));
function webpDimensions(b){
 assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');
 for(let pos=12;pos+8<=b.length;){
   const tag=b.toString('ascii',pos,pos+4),n=b.readUInt32LE(pos+4),o=pos+8;assert.ok(o+n<=b.length,'WebP chunk extent');
   if(tag==='VP8X')return [1+b.readUIntLE(o+4,3),1+b.readUIntLE(o+7,3)];
   if(tag==='VP8L'){assert.equal(b[o],0x2f);const bits=b.readUInt32LE(o+1);return [1+(bits&0x3fff),1+((bits>>>14)&0x3fff)];}
   if(tag==='VP8 '){assert.equal(b.toString('hex',o+3,o+6),'9d012a');return [b.readUInt16LE(o+6)&0x3fff,b.readUInt16LE(o+8)&0x3fff];}
   pos=o+n+(n&1);
 }
 throw Error('No WebP size chunk');
}
// Copy only the optimized, dimension-verified exact encoded bytes.
for(const a of assetRecords){
 assert.ok(/^Author_UI_[A-Za-z0-9_]+\/[A-Za-z0-9_.-]+\.webp$/.test(a.target),'safe optimized asset path');
 assert.equal(a.target,a.source.replace(/\.png$/,'.webp'));
 const data=fs.readFileSync(path.join(sourceRoot,a.target));
 assert.equal(data.length,a.webp_bytes);
 assert.equal(createHash('sha256').update(data).digest('hex'),a.sha256,'WebP integrity '+a.target);
 assert.deepEqual(webpDimensions(data),[a.width,a.height]);
 const target=path.join(reviewRoot,'assets',a.target);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,data);
}
const baseline=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
assert.ok(String(baseline.notes).includes('Author UI 2.1 upper HUD'),'live HUD baseline prerequisite');
if(!String(baseline.notes).includes(finalMarker)){

{ // author-ui-main-actions-v2.mjs
const root=process.argv[2]||'puzzling-potions',review=path.join(root,'public/atlantis-j-review');
const layout=path.join(review,'layout.json'), renderer=path.join(review,'atlantis-home.mjs');
const source=process.env.AUTHOR_ACTIONS_SOURCE||fileURLToPath(new URL('./assets/author-ui-main-actions-v2/',import.meta.url));
const prefix='Author_UI_2_2/',dest=path.join(review,'assets',prefix);
const dims=JSON.parse(JSON.stringify(dimsFor('Author_UI_2_2/'))),m=JSON.parse(fs.readFileSync(layout,'utf8'));
assert.ok(String(m.notes).includes('Author UI 2.1 upper HUD'));
fs.mkdirSync(dest,{recursive:true});
assert.ok(Object.keys(dims).length>0,'encoded stage resources');
const previous=structuredClone(m);
const modern=p=>Object.hasOwn(dims,path.basename(p))?prefix+path.basename(p):p;
const obsolete=new Set(['F01_tasks_parchment.png','F02_tournament_trophy.png','F03_events_balloon.png','D09_play_golden_frame.png','D10_play_arrow.png']);
if(!String(m.notes).includes('Author UI 2.2 main actions')){
  // Four button sprites incorporate their original layered icon/trim geometry.
  // Retain original metadata for platform contact shadows and geometry; skip the now redundant drawing.
  m.main=m.main.map(e=>{
    const id=path.basename(e.asset);
    if(Object.hasOwn(dims,id))return {...e,asset:modern(e.asset),source_crop:[0,0,...dims[id]]};
    return e;
  });
  m.play=m.play.map(modern);
  const otherRefs=new Set();const collect=v=>{if(typeof v==='string')otherRefs.add(v);else if(Array.isArray(v))v.forEach(collect);else if(v&&typeof v==='object')Object.values(v).forEach(collect)};
  for(const [k,v] of Object.entries(m))if(!['main','assets','play'].includes(k))collect(v);
  m.assets=[...new Set(m.assets.map(modern).filter(p=>!obsolete.has(path.basename(p))||otherRefs.has(p)))];
  m.notes=String(m.notes)+' / Author UI 2.2 main actions: approved complete sprites, dynamic multilingual labels.';
  let r=fs.readFileSync(renderer,'utf8');
  const anchor='else if(e.asset===manifest.play[0])drawPlayDepth(e,mainShift,manifest.play[variant]);else drawEntry(ctx,e,0,mainShift);';
  assert.equal(r.split(anchor).length,2,'main action draw anchor');
  r=r.replace(anchor,"else if(e.asset===manifest.play[0])drawEntry(ctx,e,0,mainShift,manifest.play[variant]);else if(!"+JSON.stringify([...obsolete])+".some(n=>e.asset.endsWith('/'+n)))drawEntry(ctx,e,0,mainShift);");
  for(let i=0;i<m.main.length;i++)for(const k of ['x','y','width','height','z','normalized'])assert.deepEqual(m.main[i][k],previous.main[i][k]);
  for(const k of ['top','environment','foreground','puzzle','navigation','decorations','navEdges','progressFill'])assert.deepEqual(m[k],previous[k]);
  fs.writeFileSync(layout,JSON.stringify(m,null,2)+'\n');fs.writeFileSync(renderer,r);
}
assert.equal(m.main.filter(e=>e.asset.startsWith(prefix)).length,4);assert.equal(m.play.length,3);
assert.ok(m.play.every(p=>p.startsWith(prefix)&&m.assets.includes(p)));
console.log('Author UI 2.2: six approved sprites, original action geometry and difficulty states retained.');
}

{ // author-ui-navigation-v2.mjs
const root=process.argv[2]||'puzzling-potions',review=path.join(root,'public/atlantis-j-review');
const layout=path.join(review,'layout.json'),renderer=path.join(review,'atlantis-home.mjs'),cssFile=path.join(root,'public/golden-home-polish.css');
const source=process.env.AUTHOR_NAV_SOURCE||fileURLToPath(new URL('./assets/author-ui-navigation-v2/',import.meta.url));
const prefix='Author_UI_2_3/',dest=path.join(review,'assets',prefix);
const dims=JSON.parse(JSON.stringify(dimsFor('Author_UI_2_3/'))),m=JSON.parse(fs.readFileSync(layout,'utf8'));
assert.ok(String(m.notes).includes('Author UI 2.2 main actions'));
fs.mkdirSync(dest,{recursive:true});
assert.ok(Object.keys(dims).length>0,'encoded stage resources');
const names={'F05_map_icon.png':'nav-map.png','F06_ranking_podium.png':'nav-rating.png','F07_R2_home_temple.png':'nav-home.png','F08_team_icon.png':'nav-team.png','F09_shop_storefront.png':'nav-shop.png','E01_bottom_stone_strip.png':'nav-base.png','E09_active_tab_purple_surface.png':'nav-active.png'};
const redundant=new Set(['E02_universal_tab_seating.png','E08_active_tab_golden_frame.png','E10_active_tab_top_ornament.png']);
const marker='Author UI 2.3 navigation';
if(!String(m.notes).includes(marker)){
 const original=structuredClone(m);
 for(const nav of m.navigation)for(const e of nav){
   const n=names[path.basename(e.asset)];if(n){e.asset=prefix+n;e.source_crop=[0,0,...dims[n]];}
 }
 const otherRefs=new Set();const collect=v=>{if(typeof v==='string')otherRefs.add(v);else if(Array.isArray(v))v.forEach(collect);else if(v&&typeof v==='object')Object.values(v).forEach(collect)};
 for(const [k,v] of Object.entries(m))if(!['navigation','assets'].includes(k))collect(v);
 const oldNav=new Set(original.navigation.flat().map(e=>e.asset));
 const newNav=new Set(m.navigation.flat().filter(e=>!redundant.has(path.basename(e.asset))).map(e=>e.asset));
 m.assets=[...new Set([...m.assets.filter(p=>!oldNav.has(p)||otherRefs.has(p)),...newNav])];
 // Standalone canvas review uses the same sprites as the live shared DOM dock.
 let r=fs.readFileSync(renderer,'utf8');
 const start='// J.13.1: contiguous solid cubes over an opaque backing, then contact shadows and the upper stone ledge.';
 const end='// J.13.3: center artwork against the full brown tile, not the reduced safe-area rectangle.';
 const a=r.indexOf(start),b=r.indexOf(end);assert.ok(a>=0&&b>a);
 r=r.slice(0,a)+`// Author UI 2.3: one original continuous dock with five engraved seats.
 const dockTop=1393+delta,edges=manifest.navEdges[d.active];
 const base=nav.find(e=>e.kind==='dock strip');
 drawEntry(ctx,{...base,x:0,y:1367,width:W,height:H-1367},0,delta);
 function fitNavIcon(e,x,y,w,h){
   const [,,sw,sh]=e.source_crop,r=Math.min(w/sw,h/sh);
   drawEntry(ctx,{...e,x:x+(w-sw*r)/2,y:y+(h-sh*r)/2,width:sw*r,height:sh*r});
 }
 `+r.slice(b);
 const old='contactShade(x+iw/2,y+ih-2,iw*.36,5,.34,\'37,19,10\');drawEntry(ctx,{...e,x,y,width:iw,height:ih});';
 assert.equal(r.split(old).length,2);
 r=r.replace(old,"contactShade(x+iw/2,y+ih-2,iw*.36,5,.34,'37,19,10');fitNavIcon(e,x,y,iw,ih);");
 const activeOld="if(e.kind==='active icon')contactShade(e.x+e.width/2+slide,e.y+e.height-2+delta,e.width*.36,5,.24,'37,19,10');\n   drawEntry(ctx,e,slide,delta);";
 assert.equal(r.split(activeOld).length,2);
 r=r.replace(activeOld,"if(e.kind==='active icon'){contactShade(e.x+e.width/2+slide,e.y+e.height-2+delta,e.width*.36,5,.24,'37,19,10');fitNavIcon(e,e.x+slide,e.y+delta,e.width,e.height);}else if(e.asset.endsWith('/nav-active.png'))drawEntry(ctx,e,slide,delta);");
 // All interaction rectangles, navigation state and safe-area calculations stay intact.
 for(let i=0;i<m.navigation.length;i++)for(let j=0;j<m.navigation[i].length;j++)for(const k of ['kind','x','y','width','height','normalized','z'])assert.deepEqual(m.navigation[i][j][k],original.navigation[i][j][k]);
 for(const k of ['top','environment','foreground','puzzle','main','play','decorations','navEdges','progressFill'])assert.deepEqual(m[k],original[k]);
 m.notes=String(m.notes)+' / '+marker+': approved original navigation sprites; shared DOM and canvas.';
 fs.writeFileSync(layout,JSON.stringify(m,null,2)+'\n');fs.writeFileSync(renderer,r);
}
let css=fs.readFileSync(cssFile,'utf8');
if(!css.includes(marker)){
 const base='./atlantis-j-review/assets/'+prefix;
 // Keep the existing shared dock's sizing, routes, active-lens movement and iOS anchoring.
 const rootSel=['html #makar-shared-dock','html.golden-immersive #makar-shared-dock','html.golden-immersive.golden-native-clipped #makar-shared-dock','html.golden-immersive.golden-viewport-restored #makar-shared-dock'];
 const sel=s=>rootSel.map(p=>p+' '+s).join(',\n');
 css+=`\n/* ${marker} — art swap only; retain all layout and accessibility. */
${sel('.makar-dock-inner::before')}{background:url('${base}nav-base.png') center/100% 100% no-repeat!important;filter:none!important}
${sel('.makar-dock-slots')}{background-color:#502813!important;box-shadow:none!important}
${sel('.makar-dock-slots .makar-dock-tab::before')},\n${sel('.makar-dock-slots .makar-dock-tab:first-of-type::before')},\n${sel('.makar-dock-slots .makar-dock-tab:last-child::before')}{background:url('${base}nav-seat.png') center/100% 100% no-repeat!important;box-shadow:none!important}
${sel('.makar-dock-slots .makar-dock-selection')}{background:url('${base}nav-active.png') center/100% 100% no-repeat!important;filter:drop-shadow(0 2px 2px #4e240e80)!important;border:0!important;box-shadow:none!important}
`;
 for(const tab of ['map','rating','home','team','shop'])css+=`\n${sel('.makar-dock-slots .makar-dock-tab[data-tab="'+tab+'"] .makar-dock-icon')}{background-image:url('${base}nav-${tab}.png')!important;background-size:contain!important;background-position:center!important;background-repeat:no-repeat!important;mask:none!important;-webkit-mask:none!important;clip-path:none!important;filter:drop-shadow(0 2px 1px #3b1b0c88)!important}\n`;
 fs.writeFileSync(cssFile,css);
}
assert.ok(m.navigation.every(n=>n.filter(e=>e.asset.startsWith(prefix)).length===7));
console.log('Author UI 2.3: original navigation art staged in shared dock and canvas; route/geometry untouched.');
}

{ // author-ui-architecture-v2.mjs
const root=process.argv[2]||'puzzling-potions',review=path.join(root,'public/atlantis-j-review'),layout=path.join(review,'layout.json');
const prefix='Author_UI_2_4_Architecture/',dest=path.join(review,'assets',prefix);
const source=process.env.AUTHOR_ARCH_SOURCE||fileURLToPath(new URL('./assets/author-ui-architecture-v2/',import.meta.url));
const dims=JSON.parse(JSON.stringify(dimsFor('Author_UI_2_4_Architecture/'))),m=JSON.parse(fs.readFileSync(layout,'utf8')),prev=structuredClone(m);
assert.ok(String(m.notes).includes('Author UI 2.3 navigation'));
fs.mkdirSync(dest,{recursive:true});
assert.ok(Object.keys(dims).length>0,'encoded stage resources');
const marker='Author UI 2.4 architecture',modern=p=>Object.hasOwn(dims,path.basename(p))?prefix+path.basename(p):p;
if(!String(m.notes).includes(marker)){
 for(const e of m.environment){const n=path.basename(e.asset);if(Object.hasOwn(dims,n)){e.asset=modern(e.asset);e.source_crop=[0,0,...dims[n]];}}
 m.assets=[...new Set(m.assets.map(modern))];
 for(let i=0;i<m.environment.length;i++)for(const k of ['x','y','width','height','normalized','z'])assert.deepEqual(m.environment[i][k],prev.environment[i][k]);
 for(const k of ['puzzle','foreground','top','main','navigation','decorations','play','progressFill','navEdges'])assert.deepEqual(m[k],prev[k]);
 m.notes=String(m.notes)+' / '+marker+': separately rendered five Atlantis architecture sprites; original placement and puzzle geometry.';
 fs.writeFileSync(layout,JSON.stringify(m,null,2)+'\n');
}
assert.equal(m.environment.filter(e=>e.asset.startsWith(prefix)).length,5);
console.log('Author UI 2.4: 5 isolated architecture sprites, original scene placements and puzzle registration retained.');
}

{ // author-ui-stones-v2.mjs
const root=process.argv[2]||'puzzling-potions',review=path.join(root,'public/atlantis-j-review'),layout=path.join(review,'layout.json');
const prefix='Author_UI_2_4_Stones/',dest=path.join(review,'assets',prefix),source=process.env.AUTHOR_STONE_SOURCE||fileURLToPath(new URL('./assets/author-ui-stones-v2/',import.meta.url));
const dims=JSON.parse(JSON.stringify(dimsFor('Author_UI_2_4_Stones/'))),m=JSON.parse(fs.readFileSync(layout,'utf8')),prev=structuredClone(m);
assert.ok(String(m.notes).includes('Author UI 2.4 architecture'));
fs.mkdirSync(dest,{recursive:true});
assert.ok(Object.keys(dims).length>0,'encoded stage resources');
const marker='Author UI 2.4 stones',modern=p=>Object.hasOwn(dims,path.basename(p))?prefix+path.basename(p):p;
if(!String(m.notes).includes(marker)){
 const entries=[...m.top,...m.main,...m.foreground,...Object.values(m.decorations)];
 for(const e of entries){const n=path.basename(e.asset);if(Object.hasOwn(dims,n)){e.asset=modern(e.asset);e.source_crop=[0,0,...dims[n]];}}
 m.assets=[...new Set(m.assets.map(modern))];
 for(const [k,o] of [['top',m.top],['main',m.main],['foreground',m.foreground],['decorations',Object.values(m.decorations)]]){
   const p=k==='decorations'?Object.values(prev[k]):prev[k];
   for(let i=0;i<o.length;i++)for(const key of ['x','y','width','height','normalized','z','component','clip','rotation'])assert.deepEqual(o[i][key],p[i][key]);
 }
 for(const k of ['puzzle','environment','navigation','play','progressFill','navEdges'])assert.deepEqual(m[k],prev[k]);
 m.notes=String(m.notes)+' / '+marker+': separately rendered arch, platform and three foreground rocks; positions retained.';
 fs.writeFileSync(layout,JSON.stringify(m,null,2)+'\n');
}
assert.equal([...m.top,...m.main,...m.foreground,...Object.values(m.decorations)].filter(e=>e.asset.startsWith(prefix)).length,5);
console.log('Author UI 2.4: five isolated stone scenery sprites, original placement retained.');
}

{ // author-ui-foliage-water-v2.mjs
const root=process.argv[2]||'puzzling-potions',review=path.join(root,'public/atlantis-j-review'),layout=path.join(review,'layout.json');
const prefix='Author_UI_2_4_Foliage_Water/',dest=path.join(review,'assets',prefix),source=process.env.AUTHOR_FOLIAGE_SOURCE||fileURLToPath(new URL('./assets/author-ui-foliage-water-v2/',import.meta.url));
const dims=JSON.parse(JSON.stringify(dimsFor('Author_UI_2_4_Foliage_Water/'))),m=JSON.parse(fs.readFileSync(layout,'utf8')),prev=structuredClone(m);
assert.ok(String(m.notes).includes('Author UI 2.4 stones'));
fs.mkdirSync(dest,{recursive:true});
assert.ok(Object.keys(dims).length>0,'encoded stage resources');
const marker='Author UI 2.4 foliage and water',modern=p=>Object.hasOwn(dims,path.basename(p))?prefix+path.basename(p):p;
if(!String(m.notes).includes(marker)){
 for(const e of [...m.environment,...Object.values(m.decorations)]){const n=path.basename(e.asset);if(Object.hasOwn(dims,n)){e.asset=modern(e.asset);e.source_crop=[0,0,...dims[n]];}}
 m.assets=[...new Set(m.assets.map(modern))];
 for(const [k,o] of [['environment',m.environment],['decorations',Object.values(m.decorations)]]){
   const p=k==='decorations'?Object.values(prev[k]):prev[k];
   for(let i=0;i<o.length;i++)for(const key of ['x','y','width','height','normalized','z','component','clip','rotation'])assert.deepEqual(o[i][key],p[i][key]);
 }
 for(const k of ['puzzle','foreground','top','main','navigation','play','progressFill','navEdges'])assert.deepEqual(m[k],prev[k]);
 m.notes=String(m.notes)+' / '+marker+': new lagoon texture and five individual foliage sprites, original placements.';
 fs.writeFileSync(layout,JSON.stringify(m,null,2)+'\n');
}
assert.equal([...m.environment,...Object.values(m.decorations)].filter(e=>e.asset.startsWith(prefix)).length,6);
console.log('Author UI 2.4: lagoon water and five isolated foliage sprites, original placement retained.');
}

{ // author-ui-makar-v2.mjs
const root=process.argv[2]||'puzzling-potions',review=path.join(root,'public/atlantis-j-review'),layout=path.join(review,'layout.json'),renderer=path.join(review,'atlantis-home.mjs');
const prefix='Author_UI_2_5_Makar/',dest=path.join(review,'assets',prefix),source=process.env.AUTHOR_MAKAR_SOURCE||fileURLToPath(new URL('./assets/author-ui-makar-v2/',import.meta.url));
const dims=JSON.parse(JSON.stringify(dimsFor('Author_UI_2_5_Makar/'))),m=JSON.parse(fs.readFileSync(layout,'utf8')),prev=structuredClone(m);
assert.ok(String(m.notes).includes('Author UI 2.4 foliage and water'));
fs.mkdirSync(dest,{recursive:true});
assert.ok(Object.keys(dims).length>0,'encoded stage resources');
const marker='Author UI 2.5 Makar',modern=p=>Object.hasOwn(dims,path.basename(p))?prefix+path.basename(p):p;
if(!String(m.notes).includes(marker)){
 const e=m.foreground.find(e=>e.clip?.type==='waterline_alpha_fade');assert.ok(e);
 const n=path.basename(e.asset);assert.ok(Object.hasOwn(dims,n));
 e.asset=modern(e.asset);e.source_crop=[0,0,...dims[n]];m.assets=[...new Set(m.assets.map(modern))];
 for(let i=0;i<m.foreground.length;i++)for(const key of ['x','y','width','height','normalized','z','component','clip','rotation'])assert.deepEqual(m.foreground[i][key],prev.foreground[i][key]);
 for(const k of ['puzzle','environment','decorations','top','main','navigation','play','progressFill','navEdges'])assert.deepEqual(m[k],prev[k]);
 // The new character sprite contains its own art-directed lighting.
 // Keep the existing fade, water-reflection tint and contact shadows, only skip the legacy contrast pass.
 let r=fs.readFileSync(renderer,'utf8');
 const anchor=' {character.save();character.setTransform(1,0,0,1,0,0);';
 assert.equal(r.split(anchor).length,2);r=r.replace(anchor," if(!charEntry.asset.startsWith('Author_UI_2_5_Makar/')){character.save();character.setTransform(1,0,0,1,0,0);");
 m.notes=String(m.notes)+' / '+marker+': splash-harmonized identity, pose and source registration; original waterline and shadows.';
 fs.writeFileSync(layout,JSON.stringify(m,null,2)+'\n');fs.writeFileSync(renderer,r);
}
assert.equal(m.foreground.filter(e=>e.asset.startsWith(prefix)).length,1);
console.log('Author UI 2.5: character sprite installed; position, pose registration, puzzle and waterline metadata preserved.');
}

{ // author-ui-makar-contact-v2.mjs
const root=process.argv[2]||'puzzling-potions',review=path.join(root,'public/atlantis-j-review'),layout=path.join(review,'layout.json'),renderer=path.join(review,'atlantis-home.mjs');
const m=JSON.parse(fs.readFileSync(layout,'utf8')),prev=structuredClone(m);
assert.ok(String(m.notes).includes('Author UI 2.5 Makar'));
const marker='Author UI 2.5 contact registration';
const e=m.foreground.find(e=>e.clip?.type==='waterline_alpha_fade'),rock=m.foreground.find(e=>e.asset.endsWith('/G04_front_rock.png')),ripple=m.foreground.find(e=>e.component==='water_ripples');
assert.ok(e&&rock&&ripple);
const [W,H]=m.reference;
function place(e,x,y,width,height){Object.assign(e,{x,y,width,height,normalized:[x/W,y/H,width/W,height/H]});}
if(!String(m.notes).includes(marker)){
 const [l,t,r,b]=e.source_crop,ar=(r-l)/(b-t);
 const center=e.x+e.width/2;const width=e.height*ar;
 // Preserve actual generated image proportions. Keep the head height and central scene position.
 place(e,center-width/2,e.y,width,e.height);e.scale=e.height/(b-t);
 // Measured from the new sprite's alpha at the existing waterline: x=218..314 at y=1008.
 // Shift the local water ripple, not the body. Isolate the fade to the submerged left boot.
 ripple.x=188;ripple.y=993;place(ripple,ripple.x,ripple.y,ripple.width,ripple.height);
 e.clip={...e.clip,x_max:331,y_start:998,y_end:1018};
 // Fit the sandstone upper surface beneath the raised sole with a small proportional adjustment of the rock.
 // Its actual alpha contour intersects the boot across the load-bearing middle of the sole.
 place(rock,313,937.5,230,100);
 let rsrc=fs.readFileSync(renderer,'utf8');
 const anchors=[['soleShade(472,963,62,15,.43);','soleShade(458,958,58,14,.43);'],['soleShade(465,957,52,7,.70);','soleShade(455,954,45,6,.70);']];
 for(const [a,b] of anchors){assert.equal(rsrc.split(a).length,2,'sole contact anchor');rsrc=rsrc.replace(a,b);}
 for(const k of ['puzzle','environment','decorations','top','main','navigation','play','progressFill','navEdges'])assert.deepEqual(m[k],prev[k]);
 for(const p of m.foreground.filter(v=>v!==e&&v!==rock&&v!==ripple))assert.deepEqual(p,prev.foreground.find(q=>q.component===p.component));
 m.notes=String(m.notes)+' / '+marker+': native aspect ratio, contact rock and waterline ripples aligned to measured boot alpha.';
 fs.writeFileSync(layout,JSON.stringify(m,null,2)+'\n');fs.writeFileSync(renderer,rsrc);
}
const [l,t,r,b]=e.source_crop;assert.ok(Math.abs(e.width/e.height-(r-l)/(b-t))<1e-9,'native sprite aspect');
assert.equal(ripple.x+ripple.width/2,266);assert.equal(ripple.y+ripple.height/2,1008);
console.log('Author UI 2.5 contact: source aspect ratio exact; water ripple and rock re-registered.');
}

{ // author-ui-details-v2.mjs
const root=process.argv[2]||'puzzling-potions',review=path.join(root,'public/atlantis-j-review'),layout=path.join(review,'layout.json');
const prefix='Author_UI_2_6_Details/',dest=path.join(review,'assets',prefix),source=process.env.AUTHOR_DETAILS_SOURCE||fileURLToPath(new URL('./assets/author-ui-details-v2/',import.meta.url));
const dims=JSON.parse(JSON.stringify(dimsFor('Author_UI_2_6_Details/'))),m=JSON.parse(fs.readFileSync(layout,'utf8')),prev=structuredClone(m);
assert.ok(String(m.notes).includes('Author UI 2.5 contact registration'));
fs.mkdirSync(dest,{recursive:true});
assert.ok(Object.keys(dims).length>0,'encoded stage resources');
const marker='Author UI 2.6 details';
if(!String(m.notes).includes(marker)){
 const old=new Set();
 for(const e of m.foreground){const n=e.component+'.png';if(Object.hasOwn(dims,n)){old.add(e.asset);e.asset=prefix+n;e.source_crop=[0,0,...dims[n]];}}
 old.add(m.sky);m.sky=prefix+'J1_H09_sky_clouds.png';
 m.assets=[...new Set([...m.assets.filter(p=>!old.has(p)),...Object.keys(dims).map(n=>prefix+n)])];
 for(let i=0;i<m.foreground.length;i++)for(const k of ['x','y','width','height','normalized','z','component','clip','rotation'])assert.deepEqual(m.foreground[i][k],prev.foreground[i][k]);
 for(const k of ['puzzle','environment','decorations','top','main','navigation','play','progressFill','navEdges'])assert.deepEqual(m[k],prev[k]);
 m.notes=String(m.notes)+' / '+marker+': separately rendered sky, both fish, sea star and natural water ripple, original registrations.';
 fs.writeFileSync(layout,JSON.stringify(m,null,2)+'\n');
}
assert.equal(m.foreground.filter(e=>e.asset.startsWith(prefix)).length,4);
assert.ok(m.sky.startsWith(prefix)&&m.assets.includes(m.sky));
console.log('Author UI 2.6: 5 isolated final detail assets; all original scene positions retained.');
}

 // All stages above work with their stable logical PNG names. The final release
 // maps actual resources to native WebP without changing any draw rectangles.
 let m=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
 const remap=v=>typeof v==='string'?(oldToNew.get(v)||v):Array.isArray(v)?v.map(remap):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,remap(x)])):v;
 m=remap(m);
 m.notes=String(m.notes)+' / '+finalMarker+': exact alpha/resolution; high quality WebP transfer and rendering.';
 let r=fs.readFileSync(rendererPath,'utf8');
 // Preserve stable semantic suffix checks for implemented renderer anchors.
 const anchor='const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));';
 assert.equal(r.split(anchor).length,2,'renderer helper anchor');
 r=r.replace(anchor,anchor+"\nconst assetKey=p=>p.endsWith('.webp')?p.slice(0,-5)+'.png':p;");
 const count=(r.match(/e\.asset\.endsWith\(/g)||[]).length;assert.ok(count>=10,'renderer asset matches');
 r=r.replace(/e\.asset\.endsWith\(/g,'assetKey(e.asset).endsWith(');
 let css=fs.readFileSync(cssPath,'utf8');
 for(const [before,after] of oldToNew)css=css.replaceAll('./atlantis-j-review/assets/'+before,'./atlantis-j-review/assets/'+after);
 fs.writeFileSync(manifestPath,JSON.stringify(m,null,2)+'\n');fs.writeFileSync(rendererPath,r);fs.writeFileSync(cssPath,css);
}
const final=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
assert.equal(final.puzzle.mask_paths.length,25,'puzzle masks');
assert.equal(final.assets.filter(p=>p.startsWith('Author_UI_')).length,49,'authored scene assets');
assert.ok(final.assets.every(p=>fs.existsSync(path.join(reviewRoot,'assets',p))),'every reference exists');
assert.ok(final.assets.filter(p=>p.startsWith('Author_UI_')).every(p=>p.endsWith('.webp')),'native WebP paths');
assert.ok(fs.readFileSync(cssPath,'utf8').includes('Author_UI_2_3/nav-seat.webp'),'DOM seat optimized');
for(const a of assetRecords){const stale=path.join(reviewRoot,'assets',a.source);if(fs.existsSync(stale))fs.unlinkSync(stale);}
console.log('Author UI 2.6 WebP release: 50 validated native WebP sprites; 25 puzzle masks and all original action routing.');

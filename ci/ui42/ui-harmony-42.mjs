import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const base=path.resolve(process.argv[2]||'puzzling-potions'), here=path.dirname(new URL(import.meta.url).pathname), marker='AUTHOR_UI_HARMONY_42';
const hash=b=>createHash('sha256').update(b).digest('hex');
function put(p,b){const f=path.join(base,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,b);}
function edit(p,fn){const f=path.join(base,p),s=fs.readFileSync(f,'utf8');if(!s.includes(marker)){const t=fn(s);if(t===s)throw Error('No change '+p);fs.writeFileSync(f,t+'\n/* '+marker+' */\n');}}
function replace(s,a,b){if(s.split(a).length!==2)throw Error('UI42 anchor not unique: '+a.slice(0,120));return s.replace(a,()=>b);}
const art=Buffer.concat(Array.from({length:8},(_,i)=>fs.readFileSync(path.join(here,'art/map-part-'+String(i).padStart(2,'0')))));
if(hash(art)!=='7f57449052abac8d402f367dbe0df923bc2262cbc62999223c3647aea73df968')throw Error('Atlas map42 integrity');
const podium=fs.readFileSync(path.join(here,'art/podium-42.webp'));
if(hash(podium)!=='bdf067d29d4b771377e4c5dc6d36cb5b5a89db8fda93d7356bc480b26f499e72')throw Error('Podium42 integrity');
put('public/author-map-v1/atlantis-map-42.webp',art);
put('public/author-map-v1/map-route42.mjs',fs.readFileSync(path.join(here,'ui42-route.mjs')));
put('public/author-ui-harmony/podium-42.webp',podium);
const ribbon=fs.readFileSync(path.join(here,'art/ribbon-42.webp'));
if(hash(ribbon)!=='a0a156b0348f17a8729273d287e4620ab7515e36770e0042cda68effc33cad29')throw Error('Ribbon42 integrity');
put('public/author-ui-harmony/ribbon-42.webp',ribbon);
edit('public/golden-home-polish.css',s=>s+'\n'+fs.readFileSync(path.join(here,'ui42-visual.css'),'utf8'));
edit('public/author-map-v1/map.css',s=>s+'\n'+fs.readFileSync(path.join(here,'ui42-map.css'),'utf8'));
edit('public/shared-dock.js',s=>replace(s,"nav.classList.add('harmony41-dock');","nav.classList.add('harmony41-dock','harmony42-dock');"));
edit('src/utils/socialAccount.ts',s=>{
 s=replace(s,"d.classList.add('makar-category','premium-rating','harmony41');","d.classList.add('makar-category','premium-rating','harmony41','harmony42');");
 return replace(s,"d.classList.add('makar-category','premium-team','harmony41');","d.classList.add('makar-category','premium-team','harmony41','harmony42');");
});
edit('src/ui/PremiumShop.ts',s=>replace(s,"d.className='makar-category premium-shop harmony41';","d.className='makar-category premium-shop harmony41 harmony42';d.lang='ru';"));
edit('public/author-map-v1/map.mjs',s=>{
 s=replace(s,"import {SEAMS,SEAM_DEPTH,transitionEdges} from './map-seams.mjs';","import {ATLANTIS42_WIDTH,ATLANTIS42_HEIGHT,atlantis42Centers} from './map-route42.mjs';");
 const start=s.indexOf('   // One opaque precomposed panorama.');
 const end=s.indexOf('  }else{\n   // Other worlds retain',start);
 if(start<0||end<0)throw Error('Map 42 branch anchor missing');
 return s.slice(0,start)+`   // 4.2: the whole panorama uses its original native aspect ratio.
   // Only the authored marker coordinates are responsive, never the art geometry.
   const route=element('section','author-map-panorama-route');route.setAttribute('aria-label','Атлантида: уровни 1–30');
   const panorama=img(new URL('atlantis-map-42.webp',base).href,'author-map-panorama');
   panorama.width=ATLANTIS42_WIDTH;panorama.height=ATLANTIS42_HEIGHT;panorama.decoding='async';panorama.fetchPriority='high';route.append(panorama);
   atlantis42Centers.forEach(([x,y],index)=>{const model=byLevel.get(active.last-index);if(!model)return;const node=makeLevel(model);node.style.left=x*100+'%';node.style.top=y*100+'%';route.append(node);});
   // If art cannot decode, no warped backup: preserve every clickable level in a compact grid.
   panorama.addEventListener('error',()=>{
    if(!route.isConnected)return;const simple=element('section','author-map-simple');
    simple.append(element('p','author-map-region-state','Карта временно недоступна'));
    const grid=element('div','author-map-level-grid');for(const level of levels)grid.append(makeLevel(level));
    simple.append(grid);route.replaceWith(simple);if(token===renderToken&&!manualScroll)requestAnimationFrame(()=>goCurrent());
   },{once:true});
   stage.append(route);
`+s.slice(end);
});
edit('scripts/map-continuous-25-regression.mjs',s=>{
 s=replace(s,"assert.match(code,/atlantis-continuous\\.webp/);assert.match(code,/panorama\\.height=5322/);","assert.match(code,/atlantis-map-42\\.webp/);assert.match(code,/panorama\\.height=ATLANTIS42_HEIGHT/);");
 // Old 2.5 image remains only as a historical build input; the live renderer never references it.
 return s;
});
edit('public/atlantis-j-review/atlantis-home.mjs',s=>{
 // Keep all live hitboxes aligned; the portraits remain on a separate real stone landing.
 s=replace(s,'const heroBottom=quickY-14, heroTop=progressY+52;','const heroBottom=quickY-37, heroTop=progressY+52;');
 s=replace(s,'const heroSize=Math.min(650,Math.max(204,heroBottom-heroTop));','const heroSize=Math.max(0,Math.min(700,heroBottom-heroTop));');
 s=replace(s,'ledge:[0,heroBottom-49,W,80]','ledge:[14,quickY+quickH-27,W-28,57]');
 s=replace(s,"const harmonyChest=externalDock?await getImage",`const harmonySeat=externalDock?await getImage(assetURL(assetsBase,'Author_UI_2_3/nav-seat.webp')).catch(()=>null):null;
 const harmonyRibbon=externalDock?await getImage(new URL('../author-ui-harmony/ribbon-42.webp',import.meta.url)).catch(()=>null):null;
 const harmonyChest=externalDock?await getImage`);
 s=replace(s,' function harmonyCaption(c,value,x,y,w,size,color){',` // Horizontal nine-slice: retain texture corner proportions; stretch only the centre.
 function harmony42Strip(c,img,x,y,w,h){
   if(!img||!img.width||!img.height)return false;
   const a=Math.round(img.width*.28),b=Math.min(w*.32,a*h/img.height);
   c.drawImage(img,0,0,a,img.height,x,y,b,h);
   c.drawImage(img,a,0,img.width-2*a,img.height,x+b,y,w-2*b,h);
   c.drawImage(img,img.width-a,0,a,img.height,x+w-b,y,b,h);return true;
 }
 function harmonyCaption(c,value,x,y,w,size,color){`);
 s=replace(s,"c.textBaseline='middle';c.fillStyle=color;c.fillText(value,x,y,w);c.restore();","c.textBaseline='middle';c.fillStyle=color;if(color.startsWith('#fff')){c.shadowColor='#46260d88';c.shadowBlur=1.4;c.shadowOffsetY=1.2;}c.fillText(value,x,y,w);c.restore();");
 s=replace(s,"harmonyPanel(c,6,top+6,697,62,31,'#86512b','#482810','#e6bc69');","if(!harmony42Strip(c,harmonySeat,6,top+5,697,64))harmonyPanel(c,6,top+6,697,62,31,'#86512b','#482810','#e6bc69');");
 s=replace(s,"c.save();c.fillStyle='#c79755';c.beginPath();c.moveTo(120,titleY+9);","if(!harmonyRibbon){c.save();c.fillStyle='#c79755';c.beginPath();c.moveTo(120,titleY+9);");
 s=replace(s,"harmonyPanel(c,133,titleY,443,62,12,'#fff0cf','#e9bd7a','#b78540');","harmonyPanel(c,133,titleY,443,62,12,'#fff0cf','#e9bd7a','#b78540');}else{harmony42Strip(c,harmonyRibbon,96,titleY-6,517,74);}");
 s=replace(s,"harmonyPanel(c,x,y+3,w,h-6,22,'#6d421e','#45230e','#b58b47');","harmonyPanel(c,x,y+3,w,h-6,22,'#6d421eaa','#45230ecc','#d19b55');");
 s=replace(s,"harmonyPanel(c,x+7,y+7,w-14,h-14,36,...colors,'#a86f26');\n       harmonyCaption(c,'▶  '+names.play,x+w/2,y+h/2,w-45,40,'#fff4d6');continue;",`harmonyPanel(c,x+7,y+7,w-14,h-14,36,...colors,'#a86f26');
       const rim=manifest.main.find(e=>assetKey(e.asset).endsWith('/D09_play_golden_frame.png'));
       if(rim&&images.has(rim.asset))harmony42Strip(c,images.get(rim.asset),x-3,y-7,w+6,h+14);
       const arrow=manifest.main.find(e=>assetKey(e.asset).endsWith('/D10_play_arrow.png'));
       if(arrow&&images.has(arrow.asset))drawEntry(c,{...arrow,x:x+76,y:y+29,width:32,height:38});else harmonyCaption(c,'▶',x+92,y+h/2,38,32,'#ffda70');
       harmonyCaption(c,names.play,x+w/2+18,y+h/2,w-170,40,'#fff4d6');continue;`);
 s=replace(s,"harmonyPanel(c,x,y+3,w,h,18,'#8b5728','#4e2a10','#a17136');\n     harmonyPanel(c,x,y,w,h,18,'#f1ce82','#b7782b','#f8dd99');\n     harmonyPanel(c,x+5,y+5,w-10,h-10,14,'#8e5428','#4e2b15','#96612d');",`if(!harmony42Strip(c,harmonySeat,x,y,w,h)){
       harmonyPanel(c,x,y+3,w,h,18,'#8b5728','#4e2a10','#a17136');
       harmonyPanel(c,x,y,w,h,18,'#f1ce82','#b7782b','#f8dd99');
       harmonyPanel(c,x+5,y+5,w-10,h-10,14,'#8e5428','#4e2b15','#96612d');
     }`);
 s=replace(s,"contactShade(W/2,ly+lh-8,W*.48,19,.36,'12,51,48');","contactShade(W/2,hy+hh*.956,hw*.39,Math.max(4,hh*.021),.47,'12,51,48');");
 return s;
});
edit('src/match3/Match3Piece.ts',s=>replace(s,"this.image.tint = opts.name.startsWith('piece-') ? 0xffffff : phoenixTint(opts.name);","this.image.tint = opts.name.startsWith('piece-') ? 0xf0f0f0 : phoenixTint(opts.name);"));
// 4.2.1: apply to the actual VFX 2.4 shadow profile, not the obsolete fixture.
// Preserve stronger bonus shadows and reduce only normal-chip opacity slightly.
edit('src/ui/TilePolish.ts',s=>replace(s,'return { ...p, alpha: Math.min(.64, p.alpha * (name.startsWith("piece-")?1.82:1.55)), height: Math.min(.27,p.height*1.12) };','return name.startsWith("piece-") ? { ...p, alpha: Math.min(.60, p.alpha * 1.72), height: Math.min(.27,p.height*1.12), y: Math.min(.45,p.y+.025) } : { ...p, alpha: Math.min(.64,p.alpha*1.55), height: Math.min(.27,p.height*1.12) };'));
edit('scripts/tile-polish-regression.cjs',s=>replace(s,'assert.ok(tileShadowProfile("special-row").alpha>.40,"more visible bonus contact shadow");','assert.ok(tileShadowProfile("special-row").alpha>.40,"more visible bonus contact shadow");\nassert.ok(Math.abs(tileShadowProfile("special-row").alpha-.31*1.55)<1e-9,"4.2.1 preserves approved bonus shadow");\nassert.ok(tileShadowProfile("piece-dragon").alpha>.50&&tileShadowProfile("piece-dragon").alpha<=.60,"4.2.1 keeps normal shadow visible and bounded");'));

edit('src/ui/BoardVisualStyle.ts',s=>replace(s,"if (name.startsWith('piece-')) return 1.055;","if (name.startsWith('piece-')) return 1.025;"));
edit('scripts/premium673-regression.cjs',s=>replace(s,"pieceArtScale(name)===1.055","pieceArtScale(name)===1.025"));
put('scripts/ui-harmony-42-regression.mjs',`import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {ATLANTIS42_WIDTH as W,ATLANTIS42_HEIGHT as H,atlantis42Centers as points} from '../public/author-map-v1/map-route42.mjs';
import {geometry,harmony41Layout} from '../public/atlantis-j-review/atlantis-home.mjs';
assert.equal(points.length,30);assert.equal(W,724);assert.equal(H,4304);
for(let i=0;i<points.length;i++){const [x,y]=points[i];assert.ok(x>.19&&x<.75&&y>.015&&y<.985);if(i)assert.ok((y-points[i-1][1])*H>130);}
const map=fs.readFileSync('public/author-map-v1/map.mjs','utf8');assert.ok(map.includes('active.last-index')&&map.includes('atlantis42Centers.forEach'));
assert.ok(!map.includes('transitionEdges')&&!map.includes('mountSeam')&&!map.includes('atlantis-continuous.webp'));
const css=fs.readFileSync('public/author-map-v1/map.css','utf8');assert.match(css,/aspect-ratio:724\\/4304/);assert.match(css,/author-map-panorama-route[^}]*>[^}]*author-map-panorama[^}]*object-fit:contain/);
for(const [f,sha] of [['public/author-map-v1/atlantis-map-42.webp','7f57449052abac8d402f367dbe0df923bc2262cbc62999223c3647aea73df968'],['public/author-ui-harmony/podium-42.webp','bdf067d29d4b771377e4c5dc6d36cb5b5a89db8fda93d7356bc480b26f499e72'],['public/author-ui-harmony/ribbon-42.webp','a0a156b0348f17a8729273d287e4620ab7515e36770e0042cda68effc33cad29']])assert.equal(createHash('sha256').update(fs.readFileSync(f)).digest('hex'),sha);
for(const [w,h,t,b] of [[320,568,20,0],[375,667,20,0],[390,844,47,34],[430,932,59,34],[414,736,20,0]]){
 const l=harmony41Layout(geometry(w,h,{top:t,bottom:b}));assert.ok(l.hero[1]>=l.progressY+42);assert.ok(l.hero[1]+l.hero[3]<l.actions[0].box[1]);assert.ok(l.hero[2]<=700);
}
const ui=fs.readFileSync('public/golden-home-polish.css','utf8');assert.ok(ui.includes('harmony42-dock')&&ui.includes('podium-42.webp')&&ui.includes('nav-team.webp')&&ui.includes('overflow-wrap:anywhere'));
console.log('UI Harmony 4.2: 30 route markers, intact panorama aspect, exact art integrity, 5 portrait layouts and category/dock selectors.');
`);
const pkgPath=path.join(base,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath,'utf8'));pkg.scripts['test:ui-harmony-42']='node scripts/ui-harmony-42-regression.mjs';const gate='node scripts/ui-harmony-42-regression.mjs && ';if(!pkg.scripts.prebuild.includes(gate))pkg.scripts.prebuild=gate+pkg.scripts.prebuild;fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');
console.log('UI Harmony 4.2 installed.');

// Home-only 4.3: manual deployment remains disabled.
await import('../ui43-home/ui-home-43.mjs');

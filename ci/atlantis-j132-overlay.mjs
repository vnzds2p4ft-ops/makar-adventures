// J.13.2: device review corrections. No asset replacement, game logic, or new font.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const [review,root]=process.argv.slice(2);assert.ok(review);
function patch(file, substitutions){
 let s=fs.readFileSync(file,'utf8');
 for(const [a,b] of substitutions){assert.equal(s.split(a).length,2,'J.13.2 marker '+file+': '+a.slice(0,100));s=s.replace(a,()=>b);}
 fs.writeFileSync(file,s);
}
const runtime=path.join(review,'atlantis-home.mjs'),type=path.join(review,'atlantis-typography.mjs');
patch(runtime,[
 ["const starRock=manifest.decorations.starRock;",`const starRock=manifest.decorations.starRock;
 const spiral=manifest.decorations.spiralStone;
 const spiralLit=canvasContext(Math.ceil(spiral.width*2),Math.ceil(spiral.height*2));
 spiralLit.scale(spiralLit.canvas.width/spiral.width,spiralLit.canvas.height/spiral.height);
 drawEntry(spiralLit,spiral,-spiral.x,-spiral.y);
 spiralLit.save();spiralLit.globalCompositeOperation='source-atop';
 const spiralShade=spiralLit.createLinearGradient(0,0,0,spiral.height);
 spiralShade.addColorStop(0,'rgba(48,33,24,.19)');spiralShade.addColorStop(.65,'rgba(48,33,24,.25)');spiralShade.addColorStop(1,'rgba(37,27,22,.31)');
 spiralLit.fillStyle=spiralShade;spiralLit.fillRect(0,0,spiral.width,spiral.height);spiralLit.restore();`],
 [' drawEntry(ctx,decor.rightLeaves,sideShift);',' // Right-side greenery must overlap the spiral rock; draw it after the rock.'],
 [` drawEntry(ctx,manifest.environment[7],sideShift);
 drawEntry(ctx,decor.spiralStone);
 ctx.save();ctx.beginPath();ctx.rect(658+sideShift,decor.spiralStone.y-64,709,decor.spiralStone.height+90);ctx.clip();drawEntry(ctx,manifest.environment[7],sideShift);ctx.restore();`,` // J.13.2: stone behind the complete flower and leaf sprites, not a clipped duplicate.
 ctx.drawImage(spiralLit.canvas,decor.spiralStone.x,decor.spiralStone.y,decor.spiralStone.width,decor.spiralStone.height);
 drawEntry(ctx,decor.rightLeaves,sideShift);
 drawEntry(ctx,manifest.environment[7],sideShift);`],
 ["ctx.fillStyle='#553019';ctx.fillRect(0,dockTop,W,Math.max(0,h-dockTop));", "ctx.fillStyle='#553019';ctx.fillRect(0,dockTop,W,Math.max(0,h-dockTop+1));"],
 // Prevent hairline at the bottom due to fractional DPR coordinates.
 ["for(const e of nav.filter(e=>e.kind==='dock cube'))drawEntry(ctx,e,0,delta);","for(const e of nav.filter(e=>e.kind==='dock cube'))drawEntry(ctx,{...e,height:e.height+1},0,delta);"],
 // The old conditional inferred transforms by comparing numbers: use explicit slot group.
 ["if(dy===mainShift&&filter('tasks'))","if(filter('tasks'))"]
]);
patch(type,[
 ["[45,1151,120,29],22","[45,1150,120,30],21.75"],
 ["[202,1151,115,29],22","[202,1150,115,30],21.75"],
 ["[349,1151,117,29],22","[349,1150,117,30],21.75"],
 ["[518,1137,128,30],30","[518,1137,128,30],28"],
 ["[TAB_X[active]+8,1461,709/5-16,29],23","[TAB_X[active]+13,1461,709/5-26,29],21.5"],
 ["const data=labels(state),metrics=[];for(const [id,text,role,box,preferred] of data.slots)",`const data=labels(state),metrics=[];
 // One optical baseline and common size for the three neighboring caption labels.
 const captions=data.slots.filter(s=>s[2]==='button');
 const fits=captions.map(([id,t,r,b,p])=>fitText(ctx,String(t),b,p,ROLE[r]));
 const commonSize=Math.min(...fits.map(f=>f?.size??5));
 const commonFits=captions.map(([id,t,r,b])=>fitText(ctx,String(t),b,commonSize,ROLE[r]));
 const asc=Math.max(...commonFits.map(f=>f?.ascent??0)),desc=Math.max(...commonFits.map(f=>f?.descent??0)),depth=Math.max(...commonFits.map(f=>f?.depth??0));
 const sharedBaseline=1150+(30-asc-desc-depth)/2+asc;
 for(const [id,text,role,box,preferred] of data.slots)`],
 ["const f=fitText(ctx,String(text),box,preferred,style);if(!f)", "const f=fitText(ctx,String(text),box,role==='button'?commonSize:preferred,style);if(f&&role==='button')f.ty=sharedBaseline;if(!f)"],
 ["inside:f.gw<=box[2]&&f.gh<=box[3]", "baseline:f.ty,inside:f.gw<=box[2]&&f.gh<=box[3]&&f.ty-f.ascent-f.pad>=box[1]-.01&&f.ty+f.descent+f.depth+f.pad<=box[1]+box[3]+.01"]
]);
if(root){
 const host=path.join(root,'src/utils/AtlantisViewport.mjs');
 patch(host,[
  ["return ios&&(navigator.standalone===true||window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches);","return ios&&(navigator.standalone===true||window.matchMedia('(display-mode: standalone)').matches||window.matchMedia('(display-mode: fullscreen)').matches||document.documentElement.classList.contains('golden-ios-standalone'));"],
  ["if (!isIOSStandalone()) return;","// Register on all devices: the standalone signal can arrive after initial module load."],
  ["if (document.hidden || (!force&&!isHome())) return;","if (document.hidden || (!force&&(!isHome()||!isIOSStandalone()))) return;"],
  ["if(isHome())timers=[120,420,900].map(ms=>setTimeout(()=>run(),ms));","if(isHome()&&isIOSStandalone())timers=[120,420,900,1800].map(ms=>setTimeout(()=>run(),ms));"],
  ["for(const event of ['resize','pageshow','focus','orientationchange'])","for(const event of ['resize','pageshow','focus','orientationchange'])"]
 ].slice(0,4));
 const main=path.join(root,'src/main.ts');
 patch(main,[
  ["canvas.style.width = cssWidth + 'px';\n            canvas.style.height = cssHeight + 'px';","canvas.style.width = cssWidth + 'px';\n            canvas.style.height = cssHeight + 'px';\n            // Record the complete canvas geometry for viewport CSS, not 100% of a clipped root.\n            atlantisRoot.style.setProperty('--atlantis-screen-width', cssWidth + 'px');"],
  ["atlantisRoot.style.removeProperty('--atlantis-screen-height');","atlantisRoot.style.removeProperty('--atlantis-screen-height');\n    atlantisRoot.style.removeProperty('--atlantis-screen-width');"]
 ]);
 const adapter=path.join(root,'src/ui/AtlantisLiveHome.ts');
 patch(adapter,[["if(visible)document.documentElement.classList.remove('atlantis-live-home');","void visible; // HomeScreen owns the class; never clear it from the artwork adapter."]]);
 fs.appendFileSync(path.join(root,'public/golden-home-polish.css'),`
/* J.13.2: Home's viewport is opaque even if WebKit reports a clipped standalone viewport.
   No other screen is targeted. Do not allow the legacy scene to fill the native bottom gap. */
html.golden-immersive.atlantis-live-home {
 background:#553019 linear-gradient(#245583,#173e45 68%,#553019 89%,#553019 100%)!important;
}
html.golden-immersive.atlantis-live-home #makar-viewport-backdrop,
html.golden-immersive.atlantis-live-home #golden-screen-recover {display:none!important}
html.golden-immersive.atlantis-live-home body:not(.premium-map-page) {background:transparent!important;}
html.golden-immersive.atlantis-live-home.atlantis-viewport-stable,
html.golden-immersive.atlantis-live-home.atlantis-viewport-stable body:not(.premium-map-page) {
 position:absolute!important;inset:0 auto auto 0!important;
 width:var(--atlantis-screen-width,100vw)!important;
 height:var(--atlantis-screen-height)!important;
 min-height:var(--atlantis-screen-height)!important;max-height:none!important;
 overflow:hidden!important;
}
html.golden-immersive.atlantis-live-home.atlantis-viewport-stable body>canvas {
 position:absolute!important;inset:0 auto auto 0!important;
 width:var(--atlantis-screen-width,100vw)!important;
 height:var(--atlantis-screen-height)!important;
 min-height:var(--atlantis-screen-height)!important;max-height:none!important;
}
`);
 // The prior tests already ran before this overlay. Assert updated lifecycle behavior as well.
 const test=path.join(root,'scripts/atlantis-viewport-test.mjs');
 let checkSource=fs.readFileSync(test,'utf8');
 // The fourth bounded settle call adds exactly one callback after the initial settle.
 checkSource=checkSource.replace(/check\(calls,([4-7])\)/g,(_,n)=>'check(calls,'+(Number(n)+1)+')');
 fs.writeFileSync(test,checkSource);
 execFileSync(process.execPath,[test],{stdio:'inherit'});

}
console.log('Atlantis J.13.2: spiral behind complete flowers, aligned captions, opaque contiguous dock and synchronized viewport.');

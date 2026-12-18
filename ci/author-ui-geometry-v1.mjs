import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const root=process.argv[2]||'puzzling-potions', review=path.join(root,'public/atlantis-j-review');
const layoutPath=path.join(review,'layout.json'), rendererPath=path.join(review,'atlantis-home.mjs'), typePath=path.join(review,'atlantis-typography.mjs'), cssPath=path.join(root,'public/golden-home-polish.css');
const manifest=JSON.parse(fs.readFileSync(layoutPath,'utf8'));
const before=structuredClone(manifest);
let renderer=fs.readFileSync(rendererPath,'utf8'),type=fs.readFileSync(typePath,'utf8'),css=fs.readFileSync(cssPath,'utf8');
const one=(s,a,b)=>{assert.equal(s.split(a).length,2,'Home geometry anchor: '+a.slice(0,120));return s.replace(a,()=>b);};
const [W,H]=manifest.reference;assert.equal(W,709);assert.equal(H,1536);
function get(name){const a=manifest.top.filter(e=>e.asset.endsWith('/'+name));assert.equal(a.length,1,'HUD '+name);return a[0];}
function place(e,x,y,w,h){Object.assign(e,{x,y,width:w,height:h,normalized:[x/W,y/H,w/W,h/H]});}
const centerY=(e,h,y)=>place(e,e.x,y-h/2,e.width,h);
const marker='Author UI geometry V1';
if(!String(manifest.notes).includes(marker)){
    // Equal rails and common optical axis. Preserve horizontal positions and artwork.
    for(const name of ['A03_coins_plaque.png','A04_lives_plaque.png','A05_gems_plaque.png']) centerY(get(name),42,199);
    for(const e of manifest.top.filter(e=>e.asset.endsWith('/J1_A13_green_plus.png'))) centerY(e,e.height,199);
    for(const name of ['A07_settings_base.png','A08_settings_gear.png','J1_A10_coin_M.png','J1_A11_heart_empty.png','J1_A12_purple_diamond.png']){
        const e=get(name);centerY(e,e.height,199);
    }
    // Same center, same artwork; lighter vertical footprint, retain a readable fill.
    for(const name of ['B02_R2_progress_outer_frame.png','B03_R2_progress_empty_base.png']){
        const e=get(name);centerY(e,54,320);
    }
    centerY(get('B05_progress_gold_star.png'),33,320);
    manifest.progressFill.box=[242,310,194,20];
    manifest.notes=String(manifest.notes)+' / '+marker+': aligned resource rails, slimmer progress, adaptive action drop, optical dock sizing.';
    type=one(type,"[319,182,40,33],31","[319,182.5,40,33],31");
    type=one(type,"[372,186,66,24],17","[372,187,66,24],17");
    type=one(type,"[442,307,65,25],24","[442,307.5,65,25],24");
    renderer=one(renderer,"const mainShift=(sceneScale<1?0:delta*.48)-15;",`const legacyMainShift=(sceneScale<1?0:delta*.48)-15;
 // A modest 18 reference-pixel downward shift where available, never worsen
 // clearance on a compact phone. Move lighting, labels and hit targets together.
 const maxMainShift=(1310+delta-8-345)/sceneScale-(1282-345);
 const mainShift=Math.max(legacyMainShift,Math.min(legacyMainShift+18,maxMainShift));`);
    renderer=one(renderer,"const r=Math.min(1,(bottom-top)/e.height),iw=e.width*r,ih=e.height*r;","const r=Math.min(1.04,(bottom-top)/e.height,(W/5-10)/e.width),iw=e.width*r,ih=e.height*r;");
    // Avoid existing overlap between adjacent header tap targets.
    renderer=one(renderer,"box:[258,158+topShift,55,80]","box:[251,158+topShift,55,80]");
    renderer=one(renderer,"box:[575,158+topShift,55,80]","box:[575,158+topShift,50,80]");
    // Live Home uses the shared DOM dock; keep active lens and all slot hitboxes.
    assert.ok(!css.includes('Author UI geometry V1'),'CSS marker already present');
    css+=`
/* Author UI geometry V1 — existing inactive icons, slightly stronger footprint.
   Do not alter slot positions, safe area, active icon, artwork or routing. */
@media (orientation:portrait){
 #makar-shared-dock .makar-dock-slots .makar-dock-tab:not([aria-current="page"]) .makar-dock-icon,
 html.golden-immersive.golden-native-clipped #makar-shared-dock .makar-dock-slots .makar-dock-tab:not([aria-current="page"]) .makar-dock-icon{
  width:min(80%,56px)!important;
  height:clamp(24px,calc(var(--slot-height) - 12px),46px)!important;
 }
}
`;
    for(const key of ['assets','environment','foreground','puzzle','main','navigation','decorations','navEdges','play'])assert.deepEqual(manifest[key],before[key],'geometry changed protected '+key);
    fs.writeFileSync(layoutPath,JSON.stringify(manifest,null,2)+'\n');
    fs.writeFileSync(rendererPath,renderer);fs.writeFileSync(typePath,type);fs.writeFileSync(cssPath,css);
}
for(const name of ['A03_coins_plaque.png','A04_lives_plaque.png','A05_gems_plaque.png']){const e=get(name);assert.equal(e.height,42);assert.equal(e.y+e.height/2,199);}
for(const name of ['B02_R2_progress_outer_frame.png','B03_R2_progress_empty_base.png']){const e=get(name);assert.equal(e.height,54);assert.equal(e.y+e.height/2,320);}
assert.deepEqual(manifest.progressFill.box,[242,310,194,20]);
const {geometry}=await import(pathToFileURL(path.resolve(rendererPath)).href);
let checked=0;for(const w of [320,360,375,390,414,430,540])for(const ratio of [1.65,1.78,1.9,2,2.165,2.3,2.5])for(const insets of [{top:0,bottom:0},{top:44,bottom:34},{top:59,bottom:34}]){
 const h=Math.round(w*ratio),g=geometry(w,h,insets);
 const legacy=(g.sceneScale<1?0:g.delta*.48)-15;
 assert.ok(g.mainShift>=legacy-1e-8&&g.mainShift<=legacy+18+1e-8);
 const bottom=y=>345+(1282+y-345)*g.sceneScale;
 if(bottom(legacy)<=1310+g.delta-8+1e-8)assert.ok(bottom(g.mainShift)<=1310+g.delta-8+1e-8);
 assert.ok(Math.abs(g.sceneScale-Math.min(1,Math.max(.5,(1320+g.delta-8-345)/(1282-345))))<1e-10);
 assert.ok(g.supported);checked++;
}
assert.equal(geometry(709,1536).mainShift,3);
console.log('Author UI geometry V1: '+checked+' portrait viewport combinations verified; original art, puzzle, character, routing and scene geometry unchanged.');

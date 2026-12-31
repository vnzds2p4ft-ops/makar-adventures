import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../../puzzling-potions'),base=path.join(root,'public/adventure-crafted/home-v3');
const replace=(s,a,b)=>{assert.equal(s.split(a).length,2,'HUD V4 anchor '+a.slice(0,90));return s.replace(a,b);};
const edit=(name,fn)=>{const p=path.join(root,name);fs.writeFileSync(p,fn(fs.readFileSync(p,'utf8')));};
const dst=path.join(base,'assets/hud-v4');fs.mkdirSync(dst,{recursive:true});
for(const m of JSON.parse(fs.readFileSync(path.join(here,'assets.json'),'utf8'))){
 const b=fs.readFileSync(path.join(here,'assets',m.name));assert.equal(b.length,m.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),m.sha256);fs.writeFileSync(path.join(dst,m.name),b);
}
fs.copyFileSync(path.join(here,'hud-v4.mjs'),path.join(base,'hud-v4.mjs'));
edit('public/adventure-crafted/home-v3/runtime.mjs',s=>{
 s=replace(s,'const REF_W=941,REF_H=1672;', "import {HUD_ASSETS,hudLayoutV4,paintHudV4} from './hud-v4.mjs?v=1';\nconst REF_W=941,REF_H=1672;");
 s=replace(s,"const imageUrl=name=>dockIconNames[name]?","const imageUrl=name=>name.startsWith('hud-v4/')?new URL('assets/'+name+'.png?v=1',import.meta.url).href:dockIconNames[name]?");
 s=replace(s,"const list=[...fixed,'scenes/'","const list=[...fixed,...HUD_ASSETS,'scenes/'");
 s=replace(s,'const next=layout(w,h,safe,world),q=', 'const next=hudLayoutV4(layout(w,h,safe,world)),q=');
 s=replace(s,'   paintTop(ctx,assets,l,state,profile,view,switchMotion?switchSlide:undefined,captureSwitchBackdrop);','   paintHudV4(ctx,assets,l,state,profile,bannerSourceCrop);\n   paintPageButtons(ctx,l,state,view);');
 s=replace(s,"banner-motion.mjs?v=5","banner-motion.mjs?v=5&hud=1");
 return s;
});
edit('public/adventure-crafted/home-v3/banner-motion.mjs',s=>{
 s=replace(s,'panoramaCtx.roundRect(border,border,pw-2*border,ph-2*border,geometry?Math.max(1,geometry.u*.019*ph/box[3]-border):ph*.23);panoramaCtx.clip();',`if(geometry?.hudV4){
     const k=pw/470,j=ph/146;panoramaCtx.moveTo(0,0);panoramaCtx.lineTo(421*k,0);panoramaCtx.quadraticCurveTo(pw,0,pw,47*j);panoramaCtx.lineTo(pw,99*j);panoramaCtx.quadraticCurveTo(pw,ph,421*k,ph);panoramaCtx.lineTo(0,ph);panoramaCtx.closePath();
    }else panoramaCtx.roundRect(border,border,pw-2*border,ph-2*border,geometry?Math.max(1,geometry.u*.019*ph/box[3]-border):ph*.23);panoramaCtx.clip();`);
 s=replace(s,"if(geometry){\n     const seam=", "if(geometry&&!geometry.hudV4){\n     const seam=");
 return s;
});
edit('src/ui/AdventureCraftedHome.ts',s=>replace(s,'home-v3/runtime.mjs?v=35','home-v3/runtime.mjs?v=36'));
// Existing dock regression's cached import version is deliberately advanced.
const dockReg=path.join(here,'../ui-dock-32/regression.mjs');
// Do not rewrite repository fixtures in the build step; its version assertion
// is updated in the source commit instead.
const pkgPath=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath,'utf8'));
for(const k of ['prebuild','test:build-output'])pkg.scripts[k]='node ../ci/hud-v4/regression.mjs && '+pkg.scripts[k];
fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');
console.log('[HUD A V4] exact approved sprites, responsive centered profile, rectangular banner, no star, no hidden gem hit.');

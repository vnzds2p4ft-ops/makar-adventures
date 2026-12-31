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
 s=replace(s,'const REF_W=941,REF_H=1672;', "import {HUD_ASSETS,hudLayoutV4,paintHudV4,paintHudV4Button} from './hud-v4.mjs?v=2';\nconst REF_W=941,REF_H=1672;");
 s=replace(s,"const imageUrl=name=>dockIconNames[name]?","const imageUrl=name=>name.startsWith('hud-v4/')?new URL('assets/'+name+'.png?v=1',import.meta.url).href:dockIconNames[name]?");
 s=replace(s,"const list=[...fixed,'scenes/'","const list=[...fixed,...HUD_ASSETS,'scenes/'");
 s=replace(s,'const next=layout(w,h,safe,world),q=', 'const next=hudLayoutV4(layout(w,h,safe,world)),q=');
 s=replace(s,'   paintTop(ctx,assets,l,state,profile,view,switchMotion?switchSlide:undefined,captureSwitchBackdrop);','   paintHudV4(ctx,assets,l,state,profile,bannerSourceCrop);\n   paintPageButtons(ctx,l,state,view);');
 s=replace(s,"banner-motion.mjs?v=5","banner-motion.mjs?v=5&hud=2");
 s=replace(s,'paintHudRim(c,b,b[2]*.29,l.u,true);','paintHudV4Button(c,b,b[2]*.29,l.u,active);');
 s=replace(s,'paintHudRim(c,b,b[3]*.38,l.u,true);','paintHudV4Button(c,b,b[3]*.38,l.u);');
 s=replace(s,"gradient.addColorStop(0,'#2c5089');gradient.addColorStop(1,'#19345f');","gradient.addColorStop(0,'#4f229b');gradient.addColorStop(1,'#290d68');");
 s=replace(s,"['#b4d1f1','#8eb7e6','#6898d0','#4d77b1','#2f528b','#193762']","['#ead8ff','#c5a0ff','#995ce9','#7539cc','#4c1c9f','#2b096a']");
 s=replace(s,`  const face=c.createLinearGradient(x,y,x+w,y+h);
  face.addColorStop(0,selected?'#548fcd':'#3e6da9');face.addColorStop(.34,selected?'#407cbe':'#315993');face.addColorStop(1,selected?'#2c5593':'#203e72');
  round(c,[x+.45,y+.45,w-.9,h-.9],u*.012);c.fillStyle=face;c.fill();
  c.lineWidth=.85;c.strokeStyle='#193761';c.stroke();`,
 `  paintHudV4Button(c,[x+.45,y+.45,w-.9,h-.9],u*.013,u,selected,true);`);
 return s;
});
edit('public/adventure-crafted/home-v3/banner-motion.mjs',s=>{
 s="import {bannerOpeningPath} from './hud-v4.mjs?v=2';\n"+s;
 s=replace(s,'panoramaCtx.roundRect(border,border,pw-2*border,ph-2*border,geometry?Math.max(1,geometry.u*.019*ph/box[3]-border):ph*.23);panoramaCtx.clip();',`if(geometry?.hudV4){
     bannerOpeningPath(panoramaCtx,0,0,pw,ph);
    }else panoramaCtx.roundRect(border,border,pw-2*border,ph-2*border,geometry?Math.max(1,geometry.u*.019*ph/box[3]-border):ph*.23);panoramaCtx.clip();`);
 s=replace(s,"if(geometry){\n     const seam=", "if(geometry&&!geometry.hudV4){\n     const seam=");
 return s;
});
edit('src/ui/AdventureCraftedHome.ts',s=>replace(s,'home-v3/runtime.mjs?v=35','home-v3/runtime.mjs?v=37'));
// Late, material-only override: no changes to expanding slots or routes.
fs.copyFileSync(path.join(here,'hud-v4.css'),path.join(root,'public/adventure-crafted/hud-v4.css'));
for(const page of ['index.html','public/campaign.html'])
 edit(page,s=>replace(s,'</head>','<link rel="stylesheet" href="./adventure-crafted/hud-v4.css?v=2">\n</head>'));
// Existing dock regression's cached import version is deliberately advanced.
const dockReg=path.join(here,'../ui-dock-32/regression.mjs');
// Do not rewrite repository fixtures in the build step; its version assertion
// is updated in the source commit instead.
const pkgPath=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath,'utf8'));
for(const k of ['prebuild','test:build-output'])pkg.scripts[k]='node ../ci/hud-v4/regression.mjs && '+pkg.scripts[k];
fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');
console.log('[HUD A V4.1] original sprites, portrait overhang, gapless animated banner and violet dock; no route changes.');


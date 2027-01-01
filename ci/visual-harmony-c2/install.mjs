import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import crypto from 'node:crypto';import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(dir,'../../puzzling-potions'),pub=path.join(root,'public'),home=path.join(pub,'adventure-crafted/home-v3'),target=path.join(home,'assets/visual-harmony-c2');
const read=f=>fs.readFileSync(f,'utf8'),write=(f,s)=>fs.writeFileSync(f,s);
const one=(s,a,b)=>{assert.equal(s.split(a).length,2,'C2 anchor: '+a.slice(0,100));return s.replace(a,b);};
const assets=JSON.parse(read(path.join(dir,'assets.json'))),palette=JSON.parse(read(path.join(dir,'palette.json')));
fs.mkdirSync(target,{recursive:true});
for(const {name,sha256,bytes} of assets){const art=fs.readFileSync(path.join(dir,'assets',name));assert.equal(art.length,bytes);assert.equal(crypto.createHash('sha256').update(art).digest('hex'),sha256);fs.writeFileSync(path.join(target,name),art);}
fs.copyFileSync(path.join(dir,'banner-grade.mjs'),path.join(home,'banner-grade-c2.mjs'));
const colorize=s=>s.replace(/#[0-9a-fA-F]{6}(?:[0-9a-fA-F]{2})?/g,m=>palette[m]||m);
const rt=path.join(home,'runtime.mjs');let s=read(rt);
s=one(s,"import {dockC0401Metrics,dockC0401Layout} from './dock-c0401.mjs?v=2';","import {dockC0401Metrics,dockC0401Layout} from './dock-c0401.mjs?v=2';\nimport {gradeBanner} from './banner-grade-c2.mjs?v=1';");
s=one(s,"const image=url=>new Promise",`const harmonyUrl=name=>new URL('assets/visual-harmony-c2/'+name+'?v=1',import.meta.url).href;
const harmonyHud=new Set(['hud-v4/frame','hud-v4/counter','hud-v4/banner','hud-v4/gear']);
const harmonyAsset=name=>harmonyHud.has(name)?harmonyUrl(name.slice(7)+'.png'):dockIconNames[name]?harmonyUrl('dock-'+dockIconNames[name]+'.webp'):null;
const image=url=>new Promise`);
s=one(s,'const clamp=(x,a,b)=>',`// Both the static HUD and banner motion receive the same decoded C2 image.
const loadAppearance=async(kind,id)=>{
 if(kind!=='banner')return image(appearanceUrl(kind,id));
 if(id==='atlantis')return image(harmonyUrl('atlantis.webp')).catch(()=>image(appearanceUrl(kind,id)).then(gradeBanner));
 return image(appearanceUrl(kind,id)).then(gradeBanner);
};
const clamp=(x,a,b)=>`);
s=one(s,'await image(imageUrl(key)).catch(error=>','await (harmonyAsset(key)?image(harmonyAsset(key)).catch(()=>image(imageUrl(key))):image(imageUrl(key))).catch(error=>');
s=one(s,"image(new URL('assets/home-c03/scene.webp?v=1',import.meta.url).href).catch(()=>null)","image(harmonyUrl('scene.webp')).catch(()=>image(new URL('assets/home-c03/scene.webp?v=1',import.meta.url).href)).catch(()=>null)");
s=one(s,'profile[kind]=await image(appearanceUrl(kind,wanted[kind]))','profile[kind]=await loadAppearance(kind,wanted[kind])');
s=one(s,'image(appearanceUrl(kind,id)).then(im=>{if(!disposed','loadAppearance(kind,id).then(im=>{if(!disposed');
const i=s.indexOf('function paintDock('),j=s.indexOf('export async function createAdventureCraftedHome');assert(i>=0&&j>i);s=s.slice(0,i)+colorize(s.slice(i,j))+s.slice(j);write(rt,s);
const css=path.join(pub,'adventure-crafted/dock-c0401/dock.css');write(css,colorize(read(css)));
const shared=path.join(pub,'shared-dock.js');let d=read(shared);
d=one(d,"   im.src=url(tabs[i]);im.alt='';","   im.src=new URL('adventure-crafted/home-v3/assets/visual-harmony-c2/dock-'+tabs[i]+'.webp?v=1',document.baseURI).href;im.alt='';");
d=one(d,"   im.onerror=()=>{im.onerror=()=>{im.onerror=null;im.src=new URL('adventure-crafted/home-v3/assets/icons/'+(tabs[i]==='rating'?'ranking':tabs[i])+'.webp',document.baseURI).href;};im.src=legacyUrl(tabs[i]);};","   im.onerror=()=>{im.onerror=()=>{im.onerror=()=>{im.onerror=null;im.src=new URL('adventure-crafted/home-v3/assets/icons/'+(tabs[i]==='rating'?'ranking':tabs[i])+'.webp',document.baseURI).href;};im.src=legacyUrl(tabs[i]);};im.src=url(tabs[i]);};");write(shared,d);
for(const f of [path.join(root,'index.html'),path.join(pub,'campaign.html')])if(fs.existsSync(f)){let html=read(f);html=one(html,'dock-c0401/dock.css?v=1&polish=2','dock-c0401/dock.css?v=1&polish=2&harmony=c2');html=one(html,'shared-dock.js?v=3&dock=b10&icons=c0401','shared-dock.js?v=3&dock=b10&icons=c0401&harmony=c2');write(f,html);}
const host=path.join(root,'src/ui/AdventureCraftedHome.ts');write(host,one(read(host),'home-v3/runtime.mjs?v=44&badge=1','home-v3/runtime.mjs?v=44&badge=1&harmony=c2'));
const pkgPath=path.join(root,'package.json'),pkg=JSON.parse(read(pkgPath));for(const k of ['prebuild','test:build-output'])pkg.scripts[k]='node ../ci/visual-harmony-c2/regression.mjs && '+pkg.scripts[k];write(pkgPath,JSON.stringify(pkg,null,2)+'\n');
console.log('[Visual Harmony C2] lossless pre-graded scene, HUD, Atlantis and dock; original geometry, dynamic text and motion preserved.');

// The approved R3A frame material follows C2; no experimental dock faces.
await import('../frames-r3a/install.mjs');

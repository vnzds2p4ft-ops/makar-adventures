import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import crypto from 'node:crypto';import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(dir,'../../puzzling-potions'),pub=path.join(root,'public'),home=path.join(pub,'adventure-crafted/home-v3'),target=path.join(home,'assets/frames-r3a');
const read=p=>fs.readFileSync(p,'utf8'),write=(p,s)=>fs.writeFileSync(p,s);
const one=(s,a,b)=>{assert.equal(s.split(a).length,2,'R3A anchor: '+a.slice(0,100));return s.replace(a,b);};
const manifest=JSON.parse(read(path.join(dir,'assets.json')));fs.mkdirSync(target,{recursive:true});
for(const a of manifest){const b=fs.readFileSync(path.join(dir,'assets',a.name));assert.equal(b.length,a.bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),a.sha256);assert.equal(b.readUInt32BE(16),a.width);assert.equal(b.readUInt32BE(20),a.height);fs.writeFileSync(path.join(target,a.name),b);}
const hud=path.join(home,'hud-v4.mjs');let h=read(hud);
h=one(h,`export function bannerOpeningPath(c,x,y,w,h){
 const r=w*49/474,t=h*47/146;
 c.beginPath();c.moveTo(x,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+t);
 c.lineTo(x+w,y+h-t);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);c.lineTo(x,y+h);c.closePath();
}`,`// R3A: precise flat chamfer, shared with the animation layer.
export function bannerOpeningPath(c,x,y,w,h){
 const r=w*28/474,t=h*28/146;
 c.beginPath();c.moveTo(x,y);c.lineTo(x+w-r,y);c.lineTo(x+w,y+t);
 c.lineTo(x+w,y+h-t);c.lineTo(x+w-r,y+h);c.lineTo(x,y+h);c.closePath();
}`);
h=one(h,'c.roundRect(545,45,178,178,35);','c.moveTo(565,45);c.lineTo(703,45);c.lineTo(723,65);c.lineTo(723,203);c.lineTo(703,223);c.lineTo(565,223);c.lineTo(545,203);c.lineTo(545,65);c.closePath();');write(hud,h);
const motion=path.join(home,'banner-motion.mjs');write(motion,one(read(motion),"./hud-v4.mjs?v=2'","./hud-v4.mjs?v=2&frames=r3a'"));
const rt=path.join(home,'runtime.mjs');let s=read(rt);
s=one(s,"./hud-v4.mjs?v=2&font=c0402'","./hud-v4.mjs?v=2&font=c0402&frames=r3a'");
s=one(s,"./banner-motion.mjs?v=5&hud=2'","./banner-motion.mjs?v=5&hud=2&frames=r3a'");
s=one(s,'const image=url=>new Promise',`const facetedHud=new Set(['hud-v4/frame','hud-v4/counter','hud-v4/gear']);
const facetedAsset=name=>facetedHud.has(name)?new URL('assets/frames-r3a/'+name.slice(7)+'.png?v=1',import.meta.url).href:null;
const image=url=>new Promise`);
s=one(s,'await (harmonyAsset(key)?image(harmonyAsset(key)).catch(()=>image(imageUrl(key))):image(imageUrl(key))).catch(error=>','await (facetedAsset(key)?image(facetedAsset(key)).catch(()=>image(harmonyAsset(key)).catch(()=>image(imageUrl(key)))):harmonyAsset(key)?image(harmonyAsset(key)).catch(()=>image(imageUrl(key))):image(imageUrl(key))).catch(error=>');
s=one(s,"[[0,'#3e1f64'],[.10,'#7951b1'],[.23,'#ab8fd5'],[.32,'#cfbde8'],[.40,'#b79ddb'],[.52,'#997ac6'],[.68,'#7c57ac'],[.83,'#5e3b8b'],[1,'#3e2264']]","[[0,'#62428e'],[.15,'#62428e'],[.15,'#bea6e5'],[.42,'#b09ad7'],[.42,'#967bc7'],[.66,'#967bc7'],[.66,'#67489a'],[.85,'#67489a'],[.85,'#493173'],[1,'#493173']]");
s=one(s,'c.roundRect(x+1,y+1,w-2,h-1,[5,5,0,0]);','c.moveTo(x+1,y+5);c.lineTo(x+5,y+1);c.lineTo(x+w-5,y+1);c.lineTo(x+w-1,y+5);c.lineTo(x+w-1,y+h);c.lineTo(x+1,y+h);c.closePath();');write(rt,s);
const css=path.join(pub,'adventure-crafted/dock-c0401/dock.css');let d=read(css);
d=one(d,'linear-gradient(180deg,#3e1f64 0%,#7951b1 10%,#ab8fd5 23%,#cfbde8 32%,#b79ddb 40%,#997ac6 52%,#7c57ac 68%,#5e3b8b 83%,#3e2264 100%)','linear-gradient(180deg,#62428e 0%,#62428e 15%,#bea6e5 15%,#b09ad7 42%,#967bc7 42%,#967bc7 66%,#67489a 66%,#67489a 85%,#493173 85%,#493173 100%)');
d=one(d,'border-radius:5px 5px 0 0!important;','border-radius:0!important;\n clip-path:polygon(4px 0,calc(100% - 4px) 0,100% 4px,100% 100%,0 100%,0 4px);');write(css,d);
for(const f of [path.join(root,'index.html'),path.join(pub,'campaign.html')])if(fs.existsSync(f))write(f,one(read(f),'dock-c0401/dock.css?v=1&polish=2&harmony=c2','dock-c0401/dock.css?v=1&polish=2&harmony=c2&frames=r3a'));
const host=path.join(root,'src/ui/AdventureCraftedHome.ts');write(host,one(read(host),'home-v3/runtime.mjs?v=44&badge=1&harmony=c2','home-v3/runtime.mjs?v=44&badge=1&harmony=c2&frames=r3a'));
const pkgPath=path.join(root,'package.json'),pkg=JSON.parse(read(pkgPath));for(const k of ['prebuild','test:build-output'])pkg.scripts[k]='node ../ci/frames-r3a/regression.mjs && '+pkg.scripts[k];write(pkgPath,JSON.stringify(pkg,null,2)+'\n');
console.log('[R3A] Three approved faceted HUD textures, shared static/animated mask, fixed rail. C2 tab face gradients and hit targets unchanged.');

// C04.02: approved Sapphire Arena rating V3, with live data and controls.
await import('../rating-r3a/install.mjs');

// C04.03 Map: approved Expedition V4, original routes and chapter progress.
await import('../map-expedition-v4/install.mjs');

// C04.04: Team V3, approved matte style and real existing controls.
await import('../team-r3a-v3/install.mjs');

// C04.05: Approved Shop V1, presentation-only and real economy intact.
await import('../shop-r3a-v1/install.mjs');

// C04.06: full-screen Settings V5 and shared mastheads; native settings retained.
await import('../settings-r3a-v5/install.mjs');

// C04.07: approved anchored activity hub and native V5 full-screen routes.
await import('../activities-v1/install.mjs');

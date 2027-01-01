import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import crypto from 'node:crypto';import {fileURLToPath,pathToFileURL} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url)),pub=path.resolve(process.argv[2]||'public'),home=path.join(pub,'adventure-crafted/home-v3'),read=f=>fs.readFileSync(f,'utf8');
const manifest=JSON.parse(read(path.join(dir,'assets.json')));
for(const a of manifest){const b=fs.readFileSync(path.join(home,'assets/frames-r3a',a.name));assert.equal(b.length,a.bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),a.sha256);assert.equal(b.readUInt32BE(16),a.width);assert.equal(b.readUInt32BE(20),a.height);}
assert.equal(manifest.length,3);
const rt=read(path.join(home,'runtime.mjs')),css=read(path.join(pub,'adventure-crafted/dock-c0401/dock.css')),motion=read(path.join(home,'banner-motion.mjs'));
assert(rt.includes('assets/frames-r3a/')&&rt.includes('image(facetedAsset(key)).catch(()=>image(harmonyAsset(key))')&&motion.includes('hud-v4.mjs?v=2&frames=r3a')&&motion.includes('bannerOpeningPath(panoramaCtx,0,0,pw,ph)'));
assert(css.includes('#62428e 15%,#bea6e5 15%')&&css.includes('#b09ad7 42%,#967bc7 42%')&&css.includes('clip-path:polygon(4px 0'));
assert(rt.includes("[.15,'#62428e'],[.15,'#bea6e5']")&&rt.includes('c.moveTo(x+1,y+5);c.lineTo(x+5,y+1)'));
assert(css.includes('#916fc1 0%,#825bb5 15%,#734ca6 53%,#644098 82%,#543485 100%'));
assert(css.includes('#bfa6e1 0%,#ae8cd6 12%,#9d7acc 42%,#8b67be 74%,#744fa6 100%'));
assert(rt.includes("[[0,'#916fc1'],[.15,'#825bb5'],[.53,'#734ca6'],[.82,'#644098'],[1,'#543485']]"));
assert(rt.includes("[[0,'#bfa6e1'],[.12,'#ae8cd6'],[.42,'#9d7acc'],[.74,'#8b67be'],[1,'#744fa6']]"));
const {bannerOpeningPath,avatarPlacement,hudLayoutV4}=await import(pathToFileURL(path.join(home,'hud-v4.mjs')));
const {layout}=await import(pathToFileURL(path.join(home,'layout.mjs')));
const calls=[];const ctx=new Proxy({},{get:(_,name)=>(...args)=>calls.push([name,...args])});bannerOpeningPath(ctx,0,0,474,146);
assert.deepEqual(calls,[['beginPath'],['moveTo',0,0],['lineTo',446,0],['lineTo',474,28],['lineTo',474,118],['lineTo',446,146],['lineTo',0,146],['closePath']]);
for(const [w,h,top,bottom] of [[320,568,20,0],[390,844,47,34],[420,912,62,34],[430,932,59,34],[768,1024,24,20]]){const l=hudLayoutV4(layout(w,h,{top,bottom},'atlantis'));assert(l.avatarHit[1]>=top&&l.avatarHit[1]<l.avatar[1]);assert(l.avatarHit[0]+l.avatarHit[2]<l.bannerHit[0]);assert(l.gear[1]+l.gear[3]>l.shell[1]+l.shell[3]);}
for(const f of [.025,.08,.18]){const [,y,size]=avatarPlacement(f);assert(Math.abs(y+size-223)<1e-7);assert(Math.abs(y+f*size+16)<1e-7);}
console.log('[R3A] PASS exact art checksums, five viewport layouts, avatar head, faceted static/moving aperture and both unchanged C2 tab face palettes.');

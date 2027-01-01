import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import crypto from 'node:crypto';import {fileURLToPath} from 'node:url';
import {gradeBannerPixels} from './banner-grade.mjs';
const dir=path.dirname(fileURLToPath(import.meta.url)),pub=path.resolve(process.argv[2]||'public'),home=path.join(pub,'adventure-crafted/home-v3'),target=path.join(home,'assets/visual-harmony-c2'),read=f=>fs.readFileSync(f,'utf8');
const manifest=JSON.parse(read(path.join(dir,'assets.json')));assert.equal(manifest.length,11);
for(const a of manifest){const bytes=fs.readFileSync(path.join(target,a.name));assert.equal(bytes.length,a.bytes);assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),a.sha256);}
const rt=read(path.join(home,'runtime.mjs')),dock=read(path.join(pub,'shared-dock.js')),css=read(path.join(pub,'adventure-crafted/dock-c0401/dock.css'));
assert(rt.includes("image(harmonyUrl('scene.webp')).catch(")&&rt.includes('homeControlMotion.frame(')&&rt.includes('profile.banner,profile.bannerId'));
assert(rt.includes('profile[kind]=await loadAppearance(')&&rt.includes('loadAppearance(kind,id).then(')&&rt.includes('paintReferenceHome(ctx,reference,badge')&&rt.includes('paintHudV4(ctx,assets,l,state,profile'));
assert(dock.includes('assets/visual-harmony-c2/dock-')&&dock.includes('im.src=url(tabs[i])'));
assert(css.includes('#916fc1')&&rt.includes('#916fc1'));
const railColor=rt.includes('assets/frames-r3a/')?'#bea6e5':'#ab8fd5';assert(css.includes(railColor)&&rt.includes(railColor));
const rgba=new Uint8ClampedArray([0,150,255,255,200,100,50,230,12,20,30,0]);gradeBannerPixels(rgba);assert.deepEqual([...rgba],[48,141,206,255,185,104,64,230,12,20,30,0]);
console.log('[Visual Harmony C2] PASS 11 lossless assets verified, matching render paths, palette, fallback, unchanged alpha.');

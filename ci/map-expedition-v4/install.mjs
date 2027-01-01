import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../../puzzling-potions'),pub=path.join(root,'public'),map=path.join(pub,'adventure-crafted/map'),target=path.join(pub,'adventure-crafted/map-expedition-v4');
const read=p=>fs.readFileSync(p,'utf8');
fs.mkdirSync(target,{recursive:true});
for(const a of JSON.parse(read(path.join(here,'assets.json')))){
 assert.match(a.name,/^[a-z]+\.png$/);const b=Buffer.from(a.data,'base64');assert.equal(b.length,a.bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),a.sha256);fs.writeFileSync(path.join(target,a.name),b);
}
const original=read(path.join(map,'chapter-gallery.mjs'));assert(original.includes('export function galleryModel')&&original.includes('export function mountChapterGallery'));
for(const file of ['chapter-gallery.mjs','route-motion.mjs'])fs.copyFileSync(path.join(here,file),path.join(map,file));
fs.copyFileSync(path.join(here,'expedition.css'),path.join(target,'expedition.css'));
function replace(p,from,to){const t=read(p);if(t.includes(to))return;assert(t.includes(from),'Missing install anchor: '+p);fs.writeFileSync(p,t.replaceAll(from,to))}
replace(path.join(map,'live-map.mjs'),"./chapter-gallery.mjs?v=8","./chapter-gallery.mjs?v=8&route=v4");
const css='<link rel="stylesheet" href="./adventure-crafted/map-expedition-v4/expedition.css?v=4">';
for(const f of [path.join(root,'index.html'),path.join(pub,'campaign.html')]){
 const s=read(f);if(!s.includes(css)){const anchor=/<link\b[^>]*href=["'][^"']*rating-r3a\/rating-r3a\.css\?v=3["'][^>]*>/g;assert.equal([...s.matchAll(anchor)].length,1);fs.writeFileSync(f,s.replace(anchor,m=>m+css))}
}
replace(path.join(pub,'campaign.html'),'adventure-crafted/map/live-map.mjs','adventure-crafted/map/live-map.mjs?v=4');
// Cache-bust the actual TypeScript loader without assuming its screen ownership.
const bumpSource=dir=>{for(const d of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,d.name);if(d.isDirectory())bumpSource(f);else if(/\.tsx?$/.test(f)){const s=read(f);if(s.includes('adventure-crafted/map/live-map.mjs')&&!s.includes('adventure-crafted/map/live-map.mjs?v=4'))fs.writeFileSync(f,s.replaceAll('adventure-crafted/map/live-map.mjs','adventure-crafted/map/live-map.mjs?v=4'))}}};
bumpSource(path.join(root,'src'));
const pkgPath=path.join(root,'package.json'),pkg=JSON.parse(read(pkgPath));
for(const k of ['prebuild','test:build-output']){assert.equal(typeof pkg.scripts[k],'string');if(!pkg.scripts[k].includes('ci/map-expedition-v4/regression.mjs'))pkg.scripts[k]='node ../ci/map-expedition-v4/regression.mjs && '+pkg.scripts[k]}
fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');
console.log('[Map V4] Chronological route, actual progress, chapter reveal and approved original art installed; no economy or campaign changes.');

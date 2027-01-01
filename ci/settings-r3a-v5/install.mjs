import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../../puzzling-potions'),pub=path.join(root,'public'),target=path.join(pub,'adventure-crafted/settings-r3a-v5');
const read=p=>fs.readFileSync(p,'utf8');
fs.mkdirSync(target,{recursive:true});
for(const a of JSON.parse(read(path.join(here,'assets.json')))){
 assert.match(a.name,/^[a-z-]+\.png$/);const b=Buffer.from(a.data,'base64');assert.equal(b.length,a.bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),a.sha256);fs.writeFileSync(path.join(target,a.name),b);
}
for(const f of ['settings-v5.css','settings-v5.js'])fs.copyFileSync(path.join(here,f),path.join(target,f));
const link='<link rel="stylesheet" href="./adventure-crafted/settings-r3a-v5/settings-v5.css?v=5">',script='<script defer src="./adventure-crafted/settings-r3a-v5/settings-v5.js?v=5"></script>';
for(const [file,withScript] of [[path.join(root,'index.html'),true],[path.join(pub,'campaign.html'),false]]){
 const html=read(file);if(!html.includes(link)){const re=/<link\b[^>]*href=["'][^"']*rating-r3a\/rating-r3a\.css\?v=3["'][^>]*>/g;assert.equal([...html.matchAll(re)].length,1,'V5 header placed before prior skin layers');fs.writeFileSync(file,html.replace(re,m=>link+(withScript?script:'')+m))}
}
const p=path.join(root,'package.json'),pkg=JSON.parse(read(p));
for(const k of ['prebuild','test:build-output']){assert.equal(typeof pkg.scripts[k],'string');if(!pkg.scripts[k].includes('../ci/settings-r3a-v5/regression.mjs'))pkg.scripts[k]='node ../ci/settings-r3a-v5/regression.mjs && '+pkg.scripts[k]}
fs.writeFileSync(p,JSON.stringify(pkg,null,2)+'\n');
console.log('[Settings V5] Native settings full-screen; a shared page header for settings/map/ranking/team/shop; no new economy or backend changes.');

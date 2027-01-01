import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../../puzzling-potions'),pub=path.join(root,'public'),target=path.join(pub,'adventure-crafted/shop-r3a-v1');
const read=p=>fs.readFileSync(p,'utf8');
fs.mkdirSync(target,{recursive:true});
for(const a of JSON.parse(read(path.join(here,'assets.json')))){
 assert.match(a.name,/^[a-z]+\.png$/);const b=Buffer.from(a.data,'base64');assert.equal(b.length,a.bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),a.sha256);fs.writeFileSync(path.join(target,a.name),b);
}
for(const f of ['shop-v1.css','shop-v1.js'])fs.copyFileSync(path.join(here,f),path.join(target,f));
const index=path.join(root,'index.html'),html=read(index);
const link='<link rel="stylesheet" href="./adventure-crafted/shop-r3a-v1/shop-v1.css?v=1"><script defer src="./adventure-crafted/shop-r3a-v1/shop-v1.js?v=1"></script>';
if(!html.includes(link)){const re=/<script\b[^>]*src=["'][^"']*team-r3a-v3\/team-v3\.js\?v=3["'][^>]*><\/script>/g;assert.equal([...html.matchAll(re)].length,1,'Shop V1 loaded after Team V3');fs.writeFileSync(index,html.replace(re,m=>m+link))}
const p=path.join(root,'package.json'),pkg=JSON.parse(read(p));
for(const k of ['prebuild','test:build-output']){assert.equal(typeof pkg.scripts[k],'string');if(!pkg.scripts[k].includes('../ci/shop-r3a-v1/regression.mjs'))pkg.scripts[k]='node ../ci/shop-r3a-v1/regression.mjs && '+pkg.scripts[k]}
fs.writeFileSync(p,JSON.stringify(pkg,null,2)+'\n');
console.log('[Shop V1] Original matte shop controls, real currency and art, live native shop routes and purchase authority unchanged.');

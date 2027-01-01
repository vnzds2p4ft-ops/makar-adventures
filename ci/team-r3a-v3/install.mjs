import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../../puzzling-potions'),target=path.join(root,'public/adventure-crafted/team-r3a-v3');
const read=p=>fs.readFileSync(p,'utf8');
fs.mkdirSync(target,{recursive:true});
for(const a of JSON.parse(read(path.join(here,'assets.json')))){
 assert.match(a.name,/^[a-z]+\.png$/);const b=Buffer.from(a.data,'base64');assert.equal(a.bytes,b.length);assert.equal(a.sha256,crypto.createHash('sha256').update(b).digest('hex'));fs.writeFileSync(path.join(target,a.name),b);
}
for(const f of ['team-v3.css','team-v3.js'])fs.copyFileSync(path.join(here,f),path.join(target,f));
const index=path.join(root,'index.html'),html=read(index);
const link='<link rel="stylesheet" href="./adventure-crafted/team-r3a-v3/team-v3.css?v=3"><script defer src="./adventure-crafted/team-r3a-v3/team-v3.js?v=3"></script>';
if(!html.includes(link)){
 const anchor=/<link\b[^>]*href=["'][^"']*map-expedition-v4\/expedition\.css\?v=4["'][^>]*>/g;
 assert.equal([...html.matchAll(anchor)].length,1,'Team V3 load after map and rating');fs.writeFileSync(index,html.replace(anchor,m=>m+link))
}
const p=path.join(root,'package.json'),pkg=JSON.parse(read(p));
for(const k of ['prebuild','test:build-output']){assert.equal(typeof pkg.scripts[k],'string');if(!pkg.scripts[k].includes('../ci/team-r3a-v3/regression.mjs'))pkg.scripts[k]='node ../ci/team-r3a-v3/regression.mjs && '+pkg.scripts[k]}
fs.writeFileSync(p,JSON.stringify(pkg,null,2)+'\n');
console.log('[Team V3] Approved matte controls, compact access screen and data-driven joined presentation installed. Authority and backend unchanged.');

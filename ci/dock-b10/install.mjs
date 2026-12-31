import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(dir,'../../puzzling-potions'),pub=path.join(root,'public'),home=path.join(pub,'adventure-crafted/home-v3');
const r=p=>fs.readFileSync(p,'utf8'),w=(p,s)=>fs.writeFileSync(p,s);
const replace=(s,a,b)=>{assert.equal(s.split(a).length,2,'Dock B10 anchor: '+a.slice(0,100));return s.replace(a,b);};
const assets=path.join(pub,'adventure-crafted/dock-b10');
fs.mkdirSync(assets,{recursive:true});
for(const m of JSON.parse(r(path.join(dir,'assets.json')))){
 const b=fs.readFileSync(path.join(dir,'assets',m.name));
 assert.equal(b.length,m.bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),m.sha256);
 assert(b.subarray(0,4).toString()==='RIFF'&&b.subarray(8,12).toString()==='WEBP');
 fs.writeFileSync(path.join(assets,m.name),b);
}
fs.copyFileSync(path.join(dir,'dock.css'),path.join(assets,'dock.css'));
const shared=path.join(pub,'shared-dock.js');
let s=r(shared);
s=replace(s,"adventure-crafted/dock-32/'+name+'.webp?v=1","adventure-crafted/dock-b10/'+name+'.webp?v=1");
s=replace(s,'reduced?0:190','reduced?0:280');
w(shared,s);
const rt=path.join(home,'runtime.mjs');
s=r(rt);
s=replace(s,"../dock-32/'+dockIconNames[name]+'.webp?v=1","../dock-b10/'+dockIconNames[name]+'.webp?v=1");
const start=s.indexOf('function paintDock('),end=s.indexOf('export async function createAdventureCraftedHome',start);
assert(start>0&&end>start);s=s.slice(0,start)+r(path.join(dir,'fallback.txt'))+s.slice(end);
w(rt,s);
for(const entry of ['index.html','public/campaign.html']){
 const file=path.join(root,entry);s=r(file);
 s=replace(s,'shared-dock.js?v=3','shared-dock.js?v=3&dock=b10');
 s=replace(s,'</head>','<link rel="stylesheet" href="./adventure-crafted/dock-b10/dock.css?v=1">\n</head>');
 w(file,s);
}
const host=path.join(root,'src/ui/AdventureCraftedHome.ts');
w(host,replace(r(host),'home-v3/runtime.mjs?v=37','home-v3/runtime.mjs?v=38'));
const pkgPath=path.join(root,'package.json'),pkg=JSON.parse(r(pkgPath));
for(const k of ['prebuild','test:build-output'])pkg.scripts[k]='node ../ci/dock-b10/regression.mjs && '+pkg.scripts[k];
w(pkgPath,JSON.stringify(pkg,null,2)+'\n');
console.log('[Dock B10] approved square faces, single upper rail, five new alpha icons and 280ms native transitions.');

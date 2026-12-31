import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(dir,'../../puzzling-potions'),pub=path.join(root,'public');
const read=p=>fs.readFileSync(p,'utf8'),write=(p,s)=>fs.writeFileSync(p,s);
const replace=(s,a,b)=>{assert.equal(s.split(a).length,2,'C04.01 icon anchor: '+a.slice(0,120));return s.replace(a,b);};
const dest=path.join(pub,'adventure-crafted/dock-c0401-icons');fs.mkdirSync(dest,{recursive:true});
for(const m of JSON.parse(read(path.join(dir,'assets.json')))){
 const b=fs.readFileSync(path.join(dir,'assets',m.name));
 assert.equal(b.length,m.bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),m.sha256);
 assert(b.subarray(0,4).toString()==='RIFF'&&b.subarray(8,12).toString()==='WEBP');
 fs.writeFileSync(path.join(dest,m.name),b);
}
const shared=path.join(pub,'shared-dock.js');let s=read(shared);
s=replace(s,"const url=name=>new URL('adventure-crafted/dock-b10/'+name+'.webp?v=1',document.baseURI).href;",
 "const legacyUrl=name=>new URL('adventure-crafted/dock-b10/'+name+'.webp?v=1',document.baseURI).href;\n const url=name=>new URL('adventure-crafted/dock-c0401-icons/'+name+'.webp?v=1',document.baseURI).href;");
s=replace(s,"im.onerror=()=>{im.onerror=null;im.src=new URL('adventure-crafted/home-v3/assets/icons/'+(tabs[i]==='rating'?'ranking':tabs[i])+'.webp',document.baseURI).href;};",
 "im.onerror=()=>{im.onerror=()=>{im.onerror=null;im.src=new URL('adventure-crafted/home-v3/assets/icons/'+(tabs[i]==='rating'?'ranking':tabs[i])+'.webp',document.baseURI).href;};im.src=legacyUrl(tabs[i]);};");
write(shared,s);
const runtime=path.join(pub,'adventure-crafted/home-v3/runtime.mjs');s=read(runtime);
s=replace(s,"const imageUrl=name=>", "const legacyDockIconUrl=name=>new URL('../dock-b10/'+dockIconNames[name]+'.webp?v=1',import.meta.url).href;\nconst imageUrl=name=>");
s=replace(s,"dockIconNames[name]?new URL('../dock-b10/'+dockIconNames[name]+'.webp?v=1',import.meta.url).href:", "dockIconNames[name]?new URL('../dock-c0401-icons/'+dockIconNames[name]+'.webp?v=1',import.meta.url).href:");
s=replace(s,"if(dockIconNames[key])return image(new URL('assets/'+key+'.webp',import.meta.url).href);","if(dockIconNames[key])return image(legacyDockIconUrl(key)).catch(()=>image(new URL('assets/'+key+'.webp',import.meta.url).href));");
write(runtime,s);
for(const entry of ['index.html','public/campaign.html']){
 const p=path.join(root,entry);write(p,replace(read(p),'shared-dock.js?v=3&dock=b10','shared-dock.js?v=3&dock=b10&icons=c0401'));
}
const host=path.join(root,'src/ui/AdventureCraftedHome.ts');
write(host,replace(read(host),'home-v3/runtime.mjs?v=40','home-v3/runtime.mjs?v=41'));
const p=path.join(root,'package.json'),pkg=JSON.parse(read(p));
for(const k of ['prebuild','test:build-output'])pkg.scripts[k]='node ../ci/dock-c0401-icons/regression.mjs && '+pkg.scripts[k];
write(p,JSON.stringify(pkg,null,2)+'\n');
console.log('[Dock C04.01 Icons] reference glyph set: two red crosses, star podium, green tent, three people, red-white stall; independent alpha sprites, existing violet panel and native routes.');

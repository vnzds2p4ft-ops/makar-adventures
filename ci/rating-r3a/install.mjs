import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,'../../puzzling-potions');
const pub=path.join(root,'public'),target=path.join(pub,'adventure-crafted/rating-r3a');
const read=p=>fs.readFileSync(p,'utf8');
fs.mkdirSync(target,{recursive:true});
const manifest=JSON.parse(read(path.join(here,'assets.json')));
for(const a of manifest){
 assert.match(a.name,/^[a-z0-9-]+\.png$/);
 const b=Buffer.from(a.data,'base64');
 assert.equal(crypto.createHash('sha256').update(b).digest('hex'),a.sha256);
 assert.equal(b.length,a.bytes);
 fs.writeFileSync(path.join(target,a.name),b);
}
fs.copyFileSync(path.join(here,'rating-r3a.css'),path.join(target,'rating-r3a.css'));
const link='<link rel="stylesheet" href="./adventure-crafted/rating-r3a/rating-r3a.css?v=3">';
for(const f of [path.join(root,'index.html'),path.join(pub,'campaign.html')]){
 if(!fs.existsSync(f))continue;
 const text=read(f);
 if(text.includes(link))continue;
 // The V3 layer must come after all prior category and dock resources.
 const anchor=/<link\b[^>]*href=["'][^"']*dock-c0401\/dock\.css\?[^"']*frames=r3a[^"']*["'][^>]*>/g;
 assert.equal([...text.matchAll(anchor)].length,1,'R3A rating CSS link anchor: '+f);
 fs.writeFileSync(f,text.replace(anchor,m=>m+link));
}
// Presentation adapter: split the exact real team notice into the two approved
// V3 panels. No game state/backend calls are added or replaced. Unrecognized
// future copy is left intact instead of silently truncating it.
const adapter=path.join(pub,'adventure-crafted/categories-v4.js');
const base=read(adapter),anchor="if(tabs&&filters&&tabs.parentNode!==rating)rating.insertBefore(tabs,filters);";
const addition=`
   // The rating body is re-rendered asynchronously when a tab changes.
   // Observe only child changes and tab selection, never styles (apply writes CSS variables).
   if(!watched.has(rating)){
    watched.add(rating);
    new MutationObserver(apply).observe(rating,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed']});
   }
   const card=rating.querySelector('.rating-empty'),copy=card?.querySelector?.('p');
   const teamSelected=tabs?.querySelector?.('.rating-tab:nth-child(3)[aria-pressed=true]');
   const exact='Командные очки пока не подключены. Управление командой — в нижней вкладке «Команда».';
   if(teamSelected&&copy?.textContent.trim()===exact){
    copy.textContent='Командные очки пока не подключены.';
    const guide=document.createElement('div');guide.className='rating-r3a-team-guide';
    guide.textContent='Управление командой — в нижней вкладке «Команда».';
    card.after(guide);
   }
`;
if(!base.includes('rating-r3a-team-guide')){
 assert.equal(base.split(anchor).length,2);
 fs.writeFileSync(adapter,base.replace(anchor,anchor+addition));
}
const pkgPath=path.join(root,'package.json'),pkg=JSON.parse(read(pkgPath));
for(const k of ['prebuild','test:build-output']){
 assert.equal(typeof pkg.scripts[k],'string');
 if(!pkg.scripts[k].includes('ci/rating-r3a/regression.mjs'))pkg.scripts[k]='node ../ci/rating-r3a/regression.mjs && '+pkg.scripts[k];
}
fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');
console.log('[Rating R3A V3] Approved isolated frame, medal/podium art and gradient installed; all live controls preserved.');

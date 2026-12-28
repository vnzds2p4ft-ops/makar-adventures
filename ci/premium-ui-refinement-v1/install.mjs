import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(dir,'../../puzzling-potions');
const read=f=>fs.readFileSync(path.join(root,f),'utf8'),write=(f,s)=>fs.writeFileSync(path.join(root,f),s);
function patch(f,from,to){
 const s=read(f);if(s.includes(to))return;
 assert.equal(s.split(from).length,2,'Premium UI anchor: '+f);
 write(f,s.replace(from,to));
}
const css='public/adventure-crafted/premium-ui-refinement-v1.css';
fs.copyFileSync(path.join(dir,'refinement.css'),path.join(root,css));
const tag='<link rel="stylesheet" href="./adventure-crafted/premium-ui-refinement-v1.css?v=1">';
for(const page of ['index.html','public/campaign.html']){
 if(!read(page).includes(tag))patch(page,'</head>',tag+'</head>');
}
// Sharpen the existing canvas material without moving avatar, banner or HUD.
// The same gradient calls and cached grain/edge rendering remain in use.
const runtime='public/adventure-crafted/home-v3/runtime.mjs';
patch(runtime,"if(bright){g.addColorStop(0,'#6194b1');g.addColorStop(.40,'#4380a0');g.addColorStop(1,'#2d5c79');}","if(bright){g.addColorStop(0,'#527b90');g.addColorStop(.40,'#3c6c88');g.addColorStop(1,'#2d5c79');}");
patch(runtime,"else{g.addColorStop(0,'#4f88a7');g.addColorStop(.46,'#377a9a');g.addColorStop(1,'#24506d');}","else{g.addColorStop(0,'#4a768d');g.addColorStop(.46,'#386680');g.addColorStop(1,'#254c67');}");
const p=JSON.parse(read('package.json')),cmd='node ../ci/premium-ui-refinement-v1/regression.cjs && ';
for(const n of ['prebuild','test:build-output']){
 assert.equal(typeof p.scripts[n],'string','Missing test script '+n);
 if(!p.scripts[n].startsWith(cmd))p.scripts[n]=cmd+p.scripts[n];
}
write('package.json',JSON.stringify(p,null,2)+'\n');
console.log('[Premium UI Refinement 1.0] materials and typography installed, original art and geometry retained');

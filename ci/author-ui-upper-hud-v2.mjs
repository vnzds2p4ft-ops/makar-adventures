import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=process.argv[2]||'puzzling-potions';
const review=path.join(root,'public/atlantis-j-review');
const layoutPath=path.join(review,'layout.json'), rendererPath=path.join(review,'atlantis-home.mjs');
const source=process.env.AUTHOR_HUD_SOURCE||fileURLToPath(new URL('./assets/author-ui-upper-hud-v2/',import.meta.url));
const dest=path.join(review,'assets/Author_UI_2_1');
const dims=JSON.parse(fs.readFileSync(path.join(source,'dimensions.json'),'utf8'));
const m=JSON.parse(fs.readFileSync(layoutPath,'utf8')), original=structuredClone(m);
assert.ok(String(m.notes).includes('Author UI geometry V1'),'approved geometry prerequisite');
fs.mkdirSync(dest,{recursive:true});
for(const [n,[w,h]] of Object.entries(dims)){
 const a=fs.readFileSync(path.join(source,n));
 assert.equal(a.toString('hex',0,8),'89504e470d0a1a0a');
 assert.equal(a.readUInt32BE(16),w);assert.equal(a.readUInt32BE(20),h);assert.equal(a[25],6,'RGBA output');
 fs.writeFileSync(path.join(dest,n),a);
}
const prefix='Author_UI_2_1/';
const oldBase='B03_R2_progress_empty_base.png';
const art=p=>Object.hasOwn(dims,path.basename(p));
const replace=p=>art(p)?prefix+path.basename(p):p;
if(!String(m.notes).includes('Author UI 2.1 upper HUD')){
  // The approved progress artwork includes its empty inset, so no duplicate base layer.
  m.assets=[...new Set(m.assets.map(replace))];
  for(const e of m.top)if(art(e.asset)){
    const [w,h]=dims[path.basename(e.asset)];e.asset=replace(e.asset);e.source_crop=[0,0,w,h];
  }
  m.progressFill.asset=replace(m.progressFill.asset);
  const [w,h]=dims[path.basename(m.progressFill.asset)];m.progressFill.crop=[0,0,w,h];
  m.notes=String(m.notes)+' / Author UI 2.1 upper HUD: approved splash-harmonized original sprites.';
  let r=fs.readFileSync(rendererPath,'utf8');
  const before='manifest.top.filter(e=>hudIconNames.some(n=>e.asset.endsWith(\'/\'+n)))';
  const after='manifest.top.filter(e=>!e.asset.startsWith(\'Author_UI_2_1/\')&&hudIconNames.some(n=>e.asset.endsWith(\'/\'+n)))';
  assert.equal(r.split(before).length,2,'legacy contrast pass');
  r=r.replace(before,after);
  const baseDraw='for(const e of manifest.top){const dy=';
  assert.equal(r.split(baseDraw).length,2,'Home HUD draw anchor');
  r=r.replace(baseDraw,"for(const e of manifest.top){if(e.asset.endsWith('/B03_R2_progress_empty_base.png'))continue;const dy=");
  for(const e of m.top){const prev=original.top.find(p=>path.basename(p.asset)===path.basename(e.asset)&&p.x===e.x&&p.y===e.y);assert.ok(prev);for(const k of ['x','y','width','height','normalized','z'])assert.deepEqual(e[k],prev[k]);}
  for(const k of ['environment','foreground','puzzle','main','navigation','decorations','navEdges','play'])assert.deepEqual(m[k],original[k]);
  assert.deepEqual(m.progressFill.box,original.progressFill.box);
  fs.writeFileSync(layoutPath,JSON.stringify(m,null,2)+'\n');fs.writeFileSync(rendererPath,r);
}
assert.equal(m.top.filter(e=>e.asset.startsWith(prefix)).length,14); // 13 art pieces + duplicate plus
assert.ok(m.assets.includes(m.progressFill.asset));
assert.ok(m.top.some(e=>e.asset.endsWith('/'+oldBase))); // compatibility; drawing is skipped
console.log('Author UI 2.1 upper HUD: sprites installed, approved geometry and game state preserved.');

// Update the published-output gate to the approved Author UI 2.6 assets.
// All existing geometry, font, and compiled adapter checks remain enabled.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=process.argv[2]||'puzzling-potions';
const review=path.join(root,'public/atlantis-j-review');
const auditFile=path.join(root,'scripts/atlantis-j-live-output.mjs');
const source=process.env.AUTHOR_FINAL_SOURCE||fileURLToPath(new URL('./assets/author-ui-home-final/',import.meta.url));
const records=JSON.parse(fs.readFileSync(path.join(source,'assets.json'),'utf8'));
const manifest=JSON.parse(fs.readFileSync(path.join(review,'layout.json'),'utf8'));
assert.equal(records.length,50);
assert.equal(manifest.assets.length,78);
assert.equal(new Set(manifest.assets).size,78);
assert.equal(manifest.assets.filter(p=>p.startsWith('Author_UI_')).length,49);
assert.ok(String(manifest.notes).includes('Author UI 2.6 WebP release'));
let audit=fs.readFileSync(auditFile,'utf8');
const marker='Author UI 2.6 published WebP integrity';
function replace(old,next){assert.equal(audit.split(old).length,2,'audit anchor '+old);audit=audit.replace(old,next);}
if(!audit.includes(marker)){
 replace('assert.equal(manifest.assets.length,83);','assert.equal(manifest.assets.length,78);\nassert.equal(new Set(manifest.assets).size,78);');
 replace("assert.ok(manifest.assets.includes('E_Bottom_Navigation/E01_bottom_stone_strip.png'));","assert.ok(manifest.assets.includes('Author_UI_2_3/nav-base.webp'));");
 replace("assert.ok(manifest.assets.includes('E_Bottom_Navigation/E02_universal_tab_seating.png'));","assert.ok(fs.statSync(path.join(review,'assets/Author_UI_2_3/nav-seat.webp')).size>0,'shared dock seat');");
 replace("assert.ok(manifest.assets.includes('H_Scene_Environment/J13/NEW_14A_atlantis_spiral_stone.png'));","assert.ok(manifest.assets.includes('Author_UI_2_4_Stones/NEW_14A_atlantis_spiral_stone.webp'));");
 replace("assert.ok(manifest.assets.includes('G_Makar_Character_Foreground/G01_R3_makar_coin_backpack.png'));","assert.ok(manifest.assets.includes('Author_UI_2_5_Makar/G01_R3_makar_coin_backpack.webp'));");
 replace('all 83 J.13.1 optimized assets and font published.','all 78 Author UI 2.6 assets and font published.');
 const integrity=`\n// ${marker}\nconst publishedRecords=${JSON.stringify(records.map(({target,sha256,webp_bytes})=>({target,sha256,webp_bytes})))};\nconst digest=(await import('node:crypto')).createHash;\nconst sceneAssets=publishedRecords.filter(r=>r.target!=='Author_UI_2_3/nav-seat.webp');\nassert.deepEqual(manifest.assets.filter(p=>p.startsWith('Author_UI_')).sort(),sceneAssets.map(r=>r.target).sort());\nassert.equal(manifest.puzzle.mask_paths.length,25);\nassert.equal(new Set(manifest.puzzle.mask_paths).size,25);\nfor(const file of manifest.puzzle.mask_paths)assert.ok(manifest.assets.includes(file));\nassert.equal(manifest.foreground.filter(e=>e.asset==='Author_UI_2_5_Makar/G01_R3_makar_coin_backpack.webp'&&e.clip?.type==='waterline_alpha_fade').length,1);\nfor(const nav of manifest.navigation){assert.equal(nav.filter(e=>e.kind==='active icon').length,1);assert.equal(nav.filter(e=>e.kind==='inactive icon').length,4);assert.ok(nav.some(e=>e.kind==='dock strip'&&e.asset==='Author_UI_2_3/nav-base.webp'));}\nfor(const r of publishedRecords){const data=fs.readFileSync(path.join(review,'assets',r.target));assert.equal(data.length,r.webp_bytes,r.target);assert.equal(data.toString('ascii',0,4),'RIFF',r.target);assert.equal(data.toString('ascii',8,12),'WEBP',r.target);assert.equal(digest('sha256').update(data).digest('hex'),r.sha256,r.target);}\nconst dockCss=fs.readFileSync(path.join(root,'golden-home-polish.css'),'utf8');assert.ok(dockCss.includes('Author_UI_2_3/nav-seat.webp'));\nconsole.log('Author UI 2.6: all 50 published WebP assets byte-verified; 25 masks and nav routing verified.');\n`;
 audit+=integrity;
 fs.writeFileSync(auditFile,audit);
}
console.log('Author UI 2.6: output gate synchronized with production manifest and exact WebP hashes.');

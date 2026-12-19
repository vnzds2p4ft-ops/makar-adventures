// Author Collection 2.0 — approved shared skin, six-world read-only projection.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {fileURLToPath} from 'node:url';
const root=path.resolve(process.argv[2]||'puzzling-potions'),runtime=process.env.COLLECTION_V2_RUNTIME||fileURLToPath(new URL('./author-collection-v2/',import.meta.url));
const frozen=['src/match3/Campaign.ts','src/match3/CampaignProgress.ts','src/match3/Economy.ts','src/match3/PaintingAdventure.ts','src/screens/GameScreen.ts','public/painting-collection-model.mjs','public/painting-collection-data.mjs'].filter(p=>fs.existsSync(path.join(root,p)));
const hash=p=>createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex'),before=frozen.map(hash);
const gallery=path.join(root,'src/popups/PaintingGalleryPopup.ts');
assert.ok(fs.readFileSync(gallery,'utf8').includes('PaintingGalleryPopup'),'original gallery required');
for(const [a,b] of [['PaintingGalleryPopup.ts','src/popups/PaintingGalleryPopup.ts'],['CollectionModel.ts','src/ui/CollectionModel.ts'],['painting-collection-ui.mjs','public/painting-collection-ui.mjs'],['collection.css','public/author-collection-v2.css'],['live-output.mjs','scripts/author-collection-v2-live-output.mjs']])fs.copyFileSync(path.join(runtime,a),path.join(root,b));
const map=path.join(root,'public/campaign.html');let html=fs.readFileSync(map,'utf8');
assert.ok(html.includes('painting-collection-preview')&&html.includes('painting-collection-ui.mjs'));
if(!html.includes('author-collection-v2.css')){assert.equal(html.split('</head>').length,2);html=html.replace('</head>','<link rel="stylesheet" href="./author-collection-v2.css"></head>');fs.writeFileSync(map,html);}
const p=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(p,'utf8'));
assert.ok(pkg.scripts['test:build-output'].includes('author-world-transition-live-output.mjs'));
if(!pkg.scripts['test:build-output'].includes('author-collection-v2-live-output.mjs')){pkg.scripts['test:build-output']+=' && node scripts/author-collection-v2-live-output.mjs';fs.writeFileSync(p,JSON.stringify(pkg,null,2)+'\n');}
assert.deepEqual(frozen.map(hash),before,'authoritative game, rewards and map projection unchanged');
console.log('Collection 2.0: actual shared popup and map diary, six-world status, earned painting view.');

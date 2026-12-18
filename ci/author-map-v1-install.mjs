// Install approved Author Map artwork and presentation after existing map/game generation.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';import {createHash} from 'node:crypto';
const root=process.argv[2]||'puzzling-potions',pub=path.join(root,'public'),htmlPath=path.join(pub,'campaign.html'),dest=path.join(pub,'author-map-v1');
const source=process.env.AUTHOR_MAP_SOURCE||fileURLToPath(new URL('./assets/author-map-v1/',import.meta.url));
const runtime=process.env.AUTHOR_MAP_RUNTIME||fileURLToPath(new URL('./author-map-v1/',import.meta.url));
const manifest=JSON.parse(fs.readFileSync(path.join(source,'manifest.json'),'utf8'));
const marker='Author Map 1.0 runtime';
assert.equal(manifest.records.length,15);assert.equal(manifest.segments.length,3);
for(const r of manifest.records){
 assert.match(r.file,/^(atlantis\/atlantis-0[123]\.jpg|ui\/[a-z-]+\.webp)$/);
 const data=fs.readFileSync(path.join(source,r.file));assert.equal(data.length,r.bytes);assert.equal(createHash('sha256').update(data).digest('hex'),r.sha256);
 const target=path.join(dest,r.file);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,data);
}
for(const file of ['map-model.mjs','map.mjs','map.css'])fs.copyFileSync(path.join(runtime,file),path.join(dest,file));
fs.copyFileSync(path.join(source,'manifest.json'),path.join(dest,'manifest.json'));
const digest=p=>createHash('sha256').update(fs.readFileSync(path.join(pub,p))).digest('hex');
const preserved=['story-state.mjs','campaign-regions.mjs','resource-view.mjs','shared-dock.js','tutorial-ui.mjs','painting-collection-ui.mjs','chapter-rewards-ui.mjs'];
const frozen=preserved.map(p=>[p,digest(p)]);
let html=fs.readFileSync(htmlPath,'utf8');
if(!html.includes(marker)){
 assert.equal(html.split('</head>').length,2);
 assert.equal(html.split('</script><script src="./shared-dock.js">').length,2,'map script and shared dock anchor');
 assert.ok(html.includes('const current=')||html.includes('current=progress.unlocked'),'existing progress state');
 html=html.replace('</head>','<link rel="stylesheet" href="./author-map-v1/map.css"></head>');
 // Dynamic import deliberately keeps the already-rendered legacy page available on any loading failure.
 html=html.replace('</script><script src="./shared-dock.js">',`\n// ${marker}\nvoid import('./author-map-v1/map.mjs').then(({mountAuthorMap})=>mountAuthorMap({regions,progress,wallet,regionStatus,mapDifficulty,mapResourceSummary,storage})).catch(error=>console.warn('[Author Map] legacy map retained:',error));\n</script><script src="./shared-dock.js">`);
 fs.writeFileSync(htmlPath,html);
}
assert.deepEqual(preserved.map(p=>[p,digest(p)]),frozen,'existing map state/routes changed');
const pkgPath=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath,'utf8'));assert.ok(pkg.scripts['test:build-output']);
if(!pkg.scripts['test:build-output'].includes('author-map-live-output.mjs')){pkg.scripts['test:build-output']+=' && node scripts/author-map-live-output.mjs';fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');}
fs.mkdirSync(path.join(root,'scripts'),{recursive:true});
fs.copyFileSync(path.join(runtime,'author-map-live-output.mjs'),path.join(root,'scripts/author-map-live-output.mjs'));
console.log('Author Map 1.0: 15 verified graphics installed; existing campaign state and shared dock untouched.');

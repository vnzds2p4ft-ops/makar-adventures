// Author Team 1.0 — attach approved artwork, reuse the Rating assets.
// No team service, access rules, gameplay, navigation, or player data are changed.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {fileURLToPath} from 'node:url';
const root=process.argv[2]||'puzzling-potions',pub=path.join(root,'public'),base=path.join(pub,'premium-team'),dest=path.join(base,'author-v1'),cssPath=path.join(base,'team.css');
const source=process.env.AUTHOR_TEAM_SOURCE||fileURLToPath(new URL('./assets/author-team-v1/',import.meta.url));
const runtime=process.env.AUTHOR_TEAM_RUNTIME||fileURLToPath(new URL('./author-team-v1/',import.meta.url));
const marker='Author Team 1.0 — approved sunny Atlantis';
const legacy=fs.readFileSync(cssPath,'utf8'),css=fs.readFileSync(path.join(runtime,'team.css'),'utf8');
for(const selector of ['.team-header','.team-info','.team-crest','.team-tabs','.team-card','.team-empty-art','.team-duel','.team-controls'])assert.ok(legacy.includes(selector),selector);
assert.ok(fs.readFileSync(path.join(root,'index.html'),'utf8').includes('premium-team/team.css'));
assert.ok(css.includes(marker));
const manifest=JSON.parse(fs.readFileSync(path.join(source,'manifest.json'),'utf8'));
const names=['expedition-camp.jpg','ui/title-plaque.webp','ui/team-crest.webp','ui/duel-emblem.webp','ui/rewards-emblem.webp'];
assert.deepEqual(manifest.assets.map(r=>r.file).sort(),names.sort());
const assets=manifest.assets.map(r=>{const data=fs.readFileSync(path.join(source,r.file));assert.equal(data.length,r.bytes,r.file);assert.equal(createHash('sha256').update(data).digest('hex'),r.sha256,r.file);assert.ok(css.includes('./author-v1/'+r.file),r.file);return [r,data]});
const shared=manifest.shared_resources;assert.equal(shared.base,'premium-rating/author-v1');
const sharedFiles=['background.jpg','ui/button-wood.webp','ui/button-gold.webp','ui/player-row.webp','ui/refresh.webp'];
assert.deepEqual([...shared.files].sort(),sharedFiles.sort());
const sharedManifest=JSON.parse(fs.readFileSync(path.join(pub,shared.base,'manifest.json'),'utf8'));
for(const f of shared.files){const record=sharedManifest.assets.find(a=>a.file===f);assert.ok(record,f);const data=fs.readFileSync(path.join(pub,shared.base,f));assert.equal(createHash('sha256').update(data).digest('hex'),record.sha256,f);assert.ok(css.includes('../'+shared.base+'/'+f),f)}
assert.ok(fs.statSync(path.join(pub,'atlantis-j-review/assets/Author_UI_2_1/A06_avatar_frame.webp')).size>0);
const pkgPath=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath,'utf8'));assert.ok(pkg.scripts['test:build-output'].includes('author-rating-live-output.mjs'),'Rating stage must precede Team');
const audit=fs.readFileSync(path.join(runtime,'team-live-output.mjs'),'utf8');
// All input data checked before any writes.
for(const [r,data] of assets){const p=path.join(dest,r.file);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,data);}
fs.writeFileSync(path.join(dest,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
if(!legacy.includes(marker))fs.writeFileSync(cssPath,legacy+'\n'+css+'\n');
if(!pkg.scripts['test:build-output'].includes('author-team-live-output.mjs')){pkg.scripts['test:build-output']+=' && node scripts/author-team-live-output.mjs';fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n')}
fs.mkdirSync(path.join(root,'scripts'),{recursive:true});fs.writeFileSync(path.join(root,'scripts/author-team-live-output.mjs'),audit);
console.log('Author Team: 5 exact new graphics; 5 original Rating graphics reused without duplication. Existing team state untouched.');

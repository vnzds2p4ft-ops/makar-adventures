// Author Rating 1.0 — attach approved artwork to the existing ranking screen.
// No ranking data, economy, service permission or navigation logic is changed.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=process.argv[2]||'puzzling-potions';
const pub=path.join(root,'public'),base=path.join(pub,'premium-rating'),cssFile=path.join(base,'rating.css'),dest=path.join(base,'author-v1');
const source=process.env.AUTHOR_RATING_SOURCE||fileURLToPath(new URL('./assets/author-rating-v1/',import.meta.url));
const runtime=process.env.AUTHOR_RATING_RUNTIME||fileURLToPath(new URL('./author-rating-v1/',import.meta.url));
const marker='Author Rating 1.0 — approved sunny Atlantis';
const css=fs.readFileSync(cssFile,'utf8'),overlay=fs.readFileSync(path.join(runtime,'rating.css'),'utf8');
for(const selector of ['.rating-header','.rating-tabs','.rating-filters','.rating-modes','.rating-banner','.rating-body','.rating-empty','.rating-controls'])assert.ok(css.includes(selector),selector);
assert.ok(overlay.includes(marker));
const oldIndex=fs.readFileSync(path.join(root,'index.html'),'utf8');assert.ok(oldIndex.includes('premium-rating/rating.css'),'existing rating CSS link');
const manifest=JSON.parse(fs.readFileSync(path.join(source,'manifest.json'),'utf8'));
const names=['background.jpg','ui/title-plaque.webp','ui/button-wood.webp','ui/button-gold.webp','ui/player-row.webp','ui/tournament-banner.webp','ui/score-pill.webp','ui/medal-gold.webp','ui/medal-silver.webp','ui/medal-bronze.webp','ui/rank-stone.webp','ui/refresh.webp','ui/treasure-chest.webp'];
assert.deepEqual(manifest.assets.map(r=>r.file).sort(),names.sort());
const checked=manifest.assets.map(r=>{
 const data=fs.readFileSync(path.join(source,r.file));assert.equal(data.length,r.bytes,r.file);assert.equal(createHash('sha256').update(data).digest('hex'),r.sha256,r.file);
 assert.ok(overlay.includes('./author-v1/'+r.file),r.file+' not referenced');
 return [r,data];
});
for(const p of ['A06_avatar_frame.webp','B05_progress_gold_star.webp'])assert.ok(fs.statSync(path.join(pub,'atlantis-j-review/assets/Author_UI_2_1',p)).size>0,p);
const pkgPath=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath,'utf8'));assert.ok(pkg.scripts['test:build-output']);
const audit=fs.readFileSync(path.join(runtime,'rating-live-output.mjs'),'utf8');
// Label-only compatibility with the original four categories: omit legacy emoji from the caption,
// never change their bindings or selected state. Other screens and strings are not touched.
const labels=[['🏆 Кампания','Кампания'],['👥 Друзья','Друзья'],['🌐 Игроки','Игроки'],['🛡 Команды','Команды']];
function listTs(dir){return fs.existsSync(dir)?fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?listTs(path.join(dir,e.name)):e.isFile()&&/\.(tsx?|mjs)$/.test(e.name)?[path.join(dir,e.name)]:[]):[]}
const found=listTs(path.join(root,'src')).flatMap(p=>{const s=fs.readFileSync(p,'utf8');return s.includes('rating-tab')&&labels.every(([a])=>s.split(a).length===2)?[[p,s]]:[]});
let labelChange=null;
if(found.length===1){let [p,s]=found[0];for(const [a,b] of labels)s=s.replace(a,b);labelChange=[p,s]}
else if(found.length>1)console.warn('Rating labels ambiguous; preserving previous text exactly.');
// All anchors, image bytes and dependencies validated before publication.
for(const [r,data] of checked){const target=path.join(dest,r.file);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,data)}
fs.writeFileSync(path.join(dest,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
if(!css.includes(marker))fs.writeFileSync(cssFile,css+'\n'+overlay+'\n');
if(labelChange)fs.writeFileSync(...labelChange);
if(!pkg.scripts['test:build-output'].includes('author-rating-live-output.mjs')){pkg.scripts['test:build-output']+=' && node scripts/author-rating-live-output.mjs';fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n')}
fs.mkdirSync(path.join(root,'scripts'),{recursive:true});fs.writeFileSync(path.join(root,'scripts/author-rating-live-output.mjs'),audit);
console.log('Author Rating 1.0: 13 verified original resources; existing categories and permission gates preserved; '+(labelChange?'clean tab captions.':'existing tab captions.'));

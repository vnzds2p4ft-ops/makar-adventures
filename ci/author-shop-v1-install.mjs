// Author Shop 1.0 — visual assets and single-number life counter only.
// Original Economy, ShopConfirmation, payment availability, reward and dock behavior retained.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {fileURLToPath,pathToFileURL} from 'node:url';
const root=process.argv[2]||'puzzling-potions',pub=path.join(root,'public'),base=path.join(pub,'premium-shop'),dest=path.join(base,'author-v1'),cssPath=path.join(base,'shop.css');
const source=process.env.AUTHOR_SHOP_SOURCE||fileURLToPath(new URL('./assets/author-shop-v1/',import.meta.url));
const runtime=process.env.AUTHOR_SHOP_RUNTIME||fileURLToPath(new URL('./author-shop-v1/',import.meta.url));
const {patchShopPresentation,SHOP_ART}=await import(pathToFileURL(path.join(runtime,'shop-presentation.mjs')));
const marker='Author Shop 1.0 — approved sunny Atlantis';
const legacy=fs.readFileSync(cssPath,'utf8'),css=fs.readFileSync(path.join(runtime,'shop.css'),'utf8');
for(const selector of ['.shop-header','.shop-wallet','.shop-tabs','.shop-featured','.shop-card','.shop-price','.shop-buy'])assert.ok(legacy.includes(selector),selector);
assert.ok(fs.readFileSync(path.join(root,'index.html'),'utf8').includes('premium-shop/shop.css'));
assert.ok(css.includes(marker));
const manifest=JSON.parse(fs.readFileSync(path.join(source,'manifest.json'),'utf8'));
const names=['title-plaque','featured-chest','standard-chest','super-chest','epic-chest','legendary-chest','gift','coin-stack','crystal-cluster','category-chest'].map(n=>'ui/'+n+'.webp');
assert.deepEqual(manifest.assets.map(r=>r.file).sort(),names.sort());
const assets=manifest.assets.map(r=>{const b=fs.readFileSync(path.join(source,r.file));assert.equal(b.length,r.bytes,r.file);assert.equal(createHash('sha256').update(b).digest('hex'),r.sha256,r.file);assert.ok(Object.values(SHOP_ART).includes('premium-shop/author-v1/'+r.file),r.file);return [r,b]});
const shared=manifest.shared_resources;assert.equal(shared.rating_base,'premium-rating/author-v1');assert.equal(shared.home_base,'atlantis-j-review/assets/Author_UI_2_1');
const rating=JSON.parse(fs.readFileSync(path.join(pub,shared.rating_base,'manifest.json'),'utf8'));
for(const f of shared.rating_files){const r=rating.assets.find(r=>r.file===f);assert.ok(r,f);assert.equal(createHash('sha256').update(fs.readFileSync(path.join(pub,shared.rating_base,f))).digest('hex'),r.sha256,f);assert.ok(css.includes('../'+shared.rating_base+'/'+f),f)}
for(const f of shared.home_files){assert.ok(fs.statSync(path.join(pub,shared.home_base,f)).size>0,f);assert.ok(css.includes('../'+shared.home_base+'/'+f)||Object.values(SHOP_ART).includes(shared.home_base+'/'+f),f);}
const srcFile=path.join(root,'src/ui/PremiumShop.ts'),oldSource=fs.readFileSync(srcFile,'utf8'),newSource=patchShopPresentation(oldSource);
const frozen=['src/match3/Economy.ts','src/match3/ShopConfirmation.ts','src/popups/RewardsPopup.ts','src/screens/HomeScreen.ts','public/shared-dock.js'];
const hash=p=>createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex'),before=frozen.map(hash);
const pkgPath=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath,'utf8'));assert.ok(pkg.scripts['test:build-output'].includes('author-team-live-output.mjs'),'Team stage must precede Shop');
const audit=fs.readFileSync(path.join(runtime,'shop-live-output.mjs'),'utf8');
// Validate every asset, dependency and exact source anchor before writing.
for(const [r,b] of assets){const p=path.join(dest,r.file);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,b)}
fs.writeFileSync(path.join(dest,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
if(!legacy.includes(marker))fs.writeFileSync(cssPath,legacy+'\n'+css+'\n');
if(oldSource!==newSource)fs.writeFileSync(srcFile,newSource);
if(!pkg.scripts['test:build-output'].includes('author-shop-live-output.mjs')){pkg.scripts['test:build-output']+=' && node scripts/author-shop-live-output.mjs';fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n')}
fs.mkdirSync(path.join(root,'scripts'),{recursive:true});fs.writeFileSync(path.join(root,'scripts/author-shop-live-output.mjs'),audit);
assert.deepEqual(frozen.map(hash),before,'existing wallet/confirmation/dock code changed');
console.log('Author Shop: 10 exact new graphics; existing rating/HUD art reused; only art URLs and life display updated.');

import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const dir=path.resolve(process.argv[2]||'dist'),base=path.join(dir,'premium-shop/author-v1'),css=fs.readFileSync(path.join(dir,'premium-shop/shop.css'),'utf8');
assert.ok(fs.readFileSync(path.join(dir,'index.html'),'utf8').includes('premium-shop/shop.css'));
assert.equal(css.split('Author Shop 1.0 — approved sunny Atlantis').length,2);
const manifest=JSON.parse(fs.readFileSync(path.join(base,'manifest.json'),'utf8'));assert.equal(manifest.assets.length,10);
const bundles=fs.readdirSync(path.join(dir,'assets')).filter(n=>n.endsWith('.js')).map(n=>fs.readFileSync(path.join(dir,'assets',n),'utf8')).join('\n');
for(const r of manifest.assets){const b=fs.readFileSync(path.join(base,r.file));assert.equal(b.length,r.bytes,r.file);assert.equal(createHash('sha256').update(b).digest('hex'),r.sha256,r.file);assert.ok(bundles.includes('premium-shop/author-v1/'+r.file),r.file+' referenced in production JS')}
const shared=manifest.shared_resources,rating=JSON.parse(fs.readFileSync(path.join(dir,shared.rating_base,'manifest.json'),'utf8'));
for(const f of shared.rating_files){const r=rating.assets.find(r=>r.file===f);assert.ok(r,f);assert.equal(createHash('sha256').update(fs.readFileSync(path.join(dir,shared.rating_base,f))).digest('hex'),r.sha256,f)}
for(const f of shared.home_files){assert.ok(fs.statSync(path.join(dir,shared.home_base,f)).size>0,f);assert.ok(css.includes('../'+shared.home_base+'/'+f)||bundles.includes(shared.home_base+'/'+f),f)}
assert.ok(bundles.includes('Подтвердить покупку')&&bundles.includes('Оплата реальными деньгами не подключена'),'existing purchase and payment status UI');
assert.ok(fs.statSync(path.join(dir,'shared-dock.js')).size>0);
console.log('Author Shop: 10 exact new graphics, all shared dependencies, production artwork mapping and purchase captions verified.');

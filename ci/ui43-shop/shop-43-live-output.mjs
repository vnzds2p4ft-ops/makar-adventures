import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const dir=path.resolve(process.argv[2]||'dist');
const css=fs.readFileSync(path.join(dir,'golden-home-polish.css'),'utf8');
const js=fs.readdirSync(path.join(dir,'assets')).filter(n=>n.endsWith('.js')).map(n=>fs.readFileSync(path.join(dir,'assets',n),'utf8')).join('\n');
const manifest=JSON.parse(fs.readFileSync('scripts/shop43-assets.json','utf8'));
assert.match(css,/AUTHOR_UI_SHOP_43/);assert.match(css,/premium-shop\/ui43\/hero\.webp/);
for(const r of manifest){
 const asset='premium-shop/ui43/'+r.name,b=fs.readFileSync(path.join(dir,asset));
 assert.equal(b.length,r.size,asset);assert.equal(createHash('sha256').update(b).digest('hex'),r.sha,asset);
 if(r.name!=='hero.webp')assert.ok(js.includes(asset),asset+' must be referenced by shop bundle');
}
for(const name of ['Набор сокровищ','Смотреть','Подтвердить покупку','Оплата реальными деньгами не подключена'])assert.ok(js.includes(name),name);
console.log('Shop 4.3: final bundle contains verified shop assets and real purchase-state controls.');

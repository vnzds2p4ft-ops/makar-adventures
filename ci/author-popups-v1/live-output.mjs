import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const root=path.resolve(process.argv[2]||'dist'),base=path.join(root,'premium-popups/author-v1');
const manifest=JSON.parse(fs.readFileSync(path.join(base,'manifest.json'),'utf8'));
assert.equal(manifest.assets.length,17);
const css=fs.readFileSync(path.join(root,'premium-windows.css'),'utf8');
assert.equal(css.split('Author Popups 1.0 — only auxiliary').length,2);
const bundle=fs.readdirSync(path.join(root,'assets')).filter(n=>n.endsWith('.js')).map(n=>fs.readFileSync(path.join(root,'assets',n),'utf8')).join('\n');
assert.ok(bundle.includes('premium-popups/author-v1/ui/')&&bundle.includes('[Author Popups] Artwork fallback:'));
for(const a of manifest.assets){const b=fs.readFileSync(path.join(base,a.file));assert.equal(b.length,a.bytes,a.file);assert.equal(createHash('sha256').update(b).digest('hex'),a.sha256,a.file);assert.ok(bundle.includes(path.basename(a.file,'.webp')),a.file);}
for(const name of ['Выйти из уровня?','Ходы закончились!','Победа!','Настройки','Награды и магазин','Продолжить'])assert.ok(bundle.includes(name),name);
for(const f of ['atlantis-j-review/assets/Author_UI_2_1/J1_A10_coin_M.webp','premium-shop/author-v1/ui/epic-chest.webp'])assert.ok(fs.statSync(path.join(root,f)).size>0);
console.log('Author Popups output: exact WebPs, shared references, bundled art and retained labels verified.');

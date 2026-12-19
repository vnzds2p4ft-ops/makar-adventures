import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
const root=path.resolve(process.argv[2]||'dist'),dir=path.join(root,'assets');
const js=fs.readdirSync(dir).filter(f=>f.endsWith('.js')).map(f=>fs.readFileSync(path.join(dir,f),'utf8')).join('\n');
for(const key of ['authorRewardMotion','[Reward Animation] visual fallback','[Reward Animation] shop fallback','claimPainting','J1_A10_coin_M.webp','J1_A12_purple_diamond.webp','B05_progress_gold_star.webp','J1_A11_heart_empty.webp'])assert.ok(js.includes(key),'Missing live reward motion '+key);
for(const k of ['J1_A10_coin_M','J1_A12_purple_diamond','B05_progress_gold_star','J1_A11_heart_empty'])assert.ok(fs.existsSync(path.join(root,'atlantis-j-review/assets/Author_UI_2_1',k+'.webp')));
console.log('Reward Animation 2.0 output: integrated Home/Shop, authored sprites and visual-only observer.');

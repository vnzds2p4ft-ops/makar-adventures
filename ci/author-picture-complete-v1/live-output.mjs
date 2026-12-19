import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
const root=path.resolve(process.argv[2]||'dist');
const r=fs.readFileSync(path.join(root,'atlantis-j-review/atlantis-home.mjs'),'utf8');
assert.ok(r.includes('AUTHOR_PICTURE_COMPLETE_V1')&&r.includes('completionPictureArt')&&r.includes('Картина собрана!'));
const js=fs.readdirSync(path.join(root,'assets')).filter(s=>s.endsWith('.js')).map(s=>fs.readFileSync(path.join(root,'assets',s),'utf8')).join('\n');
assert.ok(js.includes('completionPictureArt')&&js.includes('[Picture Complete] visual fallback'));
console.log('Picture Complete 1.0 output: approved plaque, 25th-piece visual celebration and fallback verified.');

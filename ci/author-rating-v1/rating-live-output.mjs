import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const dir=path.resolve(process.argv[2]||'dist'),css=fs.readFileSync(path.join(dir,'premium-rating/rating.css'),'utf8'),base=path.join(dir,'premium-rating/author-v1');
const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
assert.ok(html.includes('premium-rating/rating.css'),'production rating stylesheet');
assert.equal(css.split('Author Rating 1.0 — approved sunny Atlantis').length,2,'one rating overlay');
const manifest=JSON.parse(fs.readFileSync(path.join(base,'manifest.json'),'utf8'));assert.equal(manifest.assets.length,13);
for(const r of manifest.assets){const b=fs.readFileSync(path.join(base,r.file));assert.equal(b.length,r.bytes,r.file);assert.equal(createHash('sha256').update(b).digest('hex'),r.sha256,r.file);assert.ok(css.includes('./author-v1/'+r.file),r.file)}
for(const p of ['A06_avatar_frame.webp','B05_progress_gold_star.webp'])assert.ok(fs.statSync(path.join(dir,'atlantis-j-review/assets/Author_UI_2_1',p)).size>0,p);
assert.ok(fs.statSync(path.join(dir,'shared-dock.js')).size>0);
console.log('Author Rating: 13 exact deployed-art resources, existing stylesheet and dock verified.');

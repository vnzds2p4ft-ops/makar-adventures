import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const dir=path.resolve(process.argv[2]||'dist'),base=path.join(dir,'premium-team/author-v1'),css=fs.readFileSync(path.join(dir,'premium-team/team.css'),'utf8');
assert.ok(fs.readFileSync(path.join(dir,'index.html'),'utf8').includes('premium-team/team.css'));
assert.equal(css.split('Author Team 1.0 — approved sunny Atlantis').length,2);
const manifest=JSON.parse(fs.readFileSync(path.join(base,'manifest.json'),'utf8'));assert.equal(manifest.assets.length,5);
for(const r of manifest.assets){const b=fs.readFileSync(path.join(base,r.file));assert.equal(b.length,r.bytes,r.file);assert.equal(createHash('sha256').update(b).digest('hex'),r.sha256,r.file);assert.ok(css.includes('./author-v1/'+r.file),r.file)}
const shared=manifest.shared_resources;assert.equal(shared.base,'premium-rating/author-v1');const other=JSON.parse(fs.readFileSync(path.join(dir,shared.base,'manifest.json'),'utf8'));
for(const f of shared.files){const rec=other.assets.find(r=>r.file===f);assert.ok(rec,f);assert.equal(createHash('sha256').update(fs.readFileSync(path.join(dir,shared.base,f))).digest('hex'),rec.sha256,f);}
assert.ok(fs.statSync(path.join(dir,'shared-dock.js')).size>0);
console.log('Author Team: clean production UI, 5 exact new assets and 5 shared Rating dependencies verified.');

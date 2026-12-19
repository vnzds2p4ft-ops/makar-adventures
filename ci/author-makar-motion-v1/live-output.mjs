import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const root=path.resolve(process.argv[2]||'dist'),base=path.join(root,'author-makar-motion-v1');
const m=JSON.parse(fs.readFileSync(path.join(base,'manifest.json'),'utf8'));
assert.equal(m.assets.length,7);
const js=fs.readdirSync(path.join(root,'assets')).filter(f=>f.endsWith('.js')).map(f=>fs.readFileSync(path.join(root,'assets',f),'utf8')).join('\n');
assert.ok(js.includes('author-makar-motion-v1/portrait/'));
for(const a of m.assets){const b=fs.readFileSync(path.join(base,a.file));assert.equal(b.length,a.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),a.sha256);assert.ok(js.includes(a.role),a.role)}
console.log('Author Makar Motion output verified: seven exact transparent sprites and existing portrait integration.');

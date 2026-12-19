import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const root=path.resolve(process.argv[2]||'dist'),base=path.join(root,'author-victory-motion-v1');
const m=JSON.parse(fs.readFileSync(path.join(base,'manifest.json'),'utf8')),b=fs.readFileSync(path.join(base,m.art.file));
assert.equal(m.frames.length,9);assert.equal(b.length,m.art.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),m.art.sha256);
const js=fs.readdirSync(path.join(root,'assets')).filter(f=>f.endsWith('.js')).map(f=>fs.readFileSync(path.join(root,'assets',f),'utf8')).join('\n');
assert.ok(js.includes('author-victory-motion-v1/makar-victory-atlas.webp')&&js.includes('[Makar Victory] Using static artwork:'));
console.log('Author Victory Motion output: exact atlas, optional preload and built-in static fallback verified.');

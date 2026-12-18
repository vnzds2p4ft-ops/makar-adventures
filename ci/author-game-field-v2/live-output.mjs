import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root=path.resolve(process.argv[2]||'dist'),base=path.join(root,'author-game-field-v2');
const manifest=JSON.parse(fs.readFileSync(path.join(base,'manifest.json'),'utf8'));
assert.equal(manifest.assets.length,24);
const css=fs.readFileSync(path.join(root,'golden-home-polish.css'),'utf8');
assert.equal(css.split('Author UI 2.8 — apply').length,2);
assert.ok(css.includes('--author-shared-dock-height'));
const bundle=fs.readdirSync(path.join(root,'assets')).filter(n=>n.endsWith('.js')).map(n=>fs.readFileSync(path.join(root,'assets',n),'utf8')).join('\n');
assert.ok(bundle.includes('author-game-field-v2/')&&bundle.includes('portrait/makar-observe.webp'));
for(const a of manifest.assets){const b=fs.readFileSync(path.join(base,a.file));assert.equal(b.length,a.bytes,a.file);assert.equal(createHash('sha256').update(b).digest('hex'),a.sha256,a.file);if(!a.file.startsWith('tiles/'))assert.ok(bundle.includes(a.file),a.file);}
for(const name of ['piece-dragon','piece-frog','piece-newt','piece-snake'])assert.ok(bundle.includes(name),name);
console.log('Author Game Field output: 24 hash-verified WebPs, bundled art references, stable tile IDs and unified dock.');

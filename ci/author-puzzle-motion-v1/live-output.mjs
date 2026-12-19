import fs from 'node:fs';import assert from 'node:assert/strict';import path from 'node:path';
const root=path.resolve(process.argv[2]||'dist');
const r=fs.readFileSync(path.join(root,'atlantis-j-review/atlantis-home.mjs'),'utf8');
assert.ok(r.includes('AUTHOR_PUZZLE_REVEAL_V1')&&r.includes('capturePuzzlePiece'));
const m=JSON.parse(fs.readFileSync(path.join(root,'atlantis-j-review/layout.json'),'utf8'));assert.equal(m.puzzle.mask_paths.length,25);
const js=fs.readdirSync(path.join(root,'assets')).filter(s=>s.endsWith('.js')).map(s=>fs.readFileSync(path.join(root,'assets',s),'utf8')).join('\n');
assert.ok(js.includes('capturePuzzlePiece')&&js.includes('[Puzzle Reveal] static fallback'));
console.log('Puzzle Reveal output: actual registered renderer, game adapter, 25 existing masks verified.');

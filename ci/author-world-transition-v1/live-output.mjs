import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
const root=path.resolve(process.argv[2]||'dist');
const js=fs.readdirSync(path.join(root,'assets')).filter(s=>s.endsWith('.js')).map(s=>fs.readFileSync(path.join(root,'assets',s),'utf8')).join('\n');
assert.ok(js.includes('[World Transition] painting unavailable:')&&js.includes('[World Transition] existing reward claim deferred')&&js.includes('Таинственные джунгли'));
console.log('World Transition output: compiled chapter view and existing reward fallback verified.');

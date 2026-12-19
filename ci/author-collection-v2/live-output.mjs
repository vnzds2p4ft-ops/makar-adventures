import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
const root=path.resolve(process.argv[2]||'dist');
const html=fs.readFileSync(path.join(root,'campaign.html'),'utf8');assert.ok(html.includes('author-collection-v2.css')&&html.includes('painting-collection-preview'));
const ui=fs.readFileSync(path.join(root,'painting-collection-ui.mjs'),'utf8');assert.ok(ui.includes('collection-fullscreen')&&ui.includes('readCollection')&&!ui.includes('localStorage.setItem'));
assert.ok(fs.existsSync(path.join(root,'author-collection-v2.css')));
const js=fs.readdirSync(path.join(root,'assets')).filter(s=>s.endsWith('.js')).map(s=>fs.readFileSync(path.join(root,'assets',s),'utf8')).join('\n');
assert.ok(js.includes('из 6 картин в коллекции')&&js.includes('Смотреть картину'));
console.log('Collection 2.0 output: native popup, map styling and read-only image viewer verified.');

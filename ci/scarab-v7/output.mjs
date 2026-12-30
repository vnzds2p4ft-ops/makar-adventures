import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const root='dist/adventure-crafted/bonuses/';const m=JSON.parse(fs.readFileSync(root+'scarab-v7.json','utf8'));
for(const c of Object.values(m.variants))for(const f of Object.values(c)){const b=fs.readFileSync(root+f.file);assert.equal(b.length,f.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),f.sha256);}
assert.equal(m.release,'scarab-v12');
const js=fs.readdirSync('dist/assets').filter(f=>f.endsWith('.js')).map(f=>fs.readFileSync('dist/assets/'+f,'utf8')).join('');
assert.ok(js.includes('scarab-v12-orbit-')&&js.includes('scarab-v12-flight-'),'live bundle selects both scarab atlases');
console.log('[Scarab V7] Four published atlas hashes and active runtime registrations verified.');


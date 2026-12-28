import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const root='dist/adventure-crafted/bonuses/';
const flight=JSON.parse(fs.readFileSync(root+'phoenix-b185-flight.json','utf8'));
const impact=JSON.parse(fs.readFileSync(root+'phoenix-b185-impact.json','utf8'));
for(const m of [flight,impact])for(const v of Object.values(m.variants)){
 const bytes=fs.readFileSync(root+v.file);assert.equal(bytes.length,v.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),v.sha256);
}
const files=fs.readdirSync('dist/assets').filter(f=>f.endsWith('.js'));
const js=files.map(f=>fs.readFileSync('dist/assets/'+f,'utf8')).join('');
assert.ok(js.includes('ac-phoenix-b185-flight-')&&js.includes('ac-phoenix-b185-impact-'),'live bundle selects B18.5 art');
console.log('B18.5 published: 4 exact WebP asset hashes and actual flight bundle verified.');

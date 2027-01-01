import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,'../../puzzling-potions'),pub=path.resolve(process.argv[2]||'public'),target=path.join(pub,'adventure-crafted/rating-r3a');
const manifest=JSON.parse(fs.readFileSync(path.join(here,'assets.json'),'utf8'));
assert.equal(manifest.length,16);
for(const a of manifest){
 const b=fs.readFileSync(path.join(target,a.name));
 assert.equal(b.length,a.bytes);
 assert.equal(crypto.createHash('sha256').update(b).digest('hex'),a.sha256);
 assert.equal(b.readUInt32BE(16),a.width);assert.equal(b.readUInt32BE(20),a.height);
}
const css=fs.readFileSync(path.join(target,'rating-r3a.css'),'utf8');
assert.equal(css,fs.readFileSync(path.join(here,'rating-r3a.css'),'utf8'));
assert(css.includes('radial-gradient(ellipse 92% 58% at 50% 13%')&&!css.includes('atlantis-landscape')&&!css.includes('jungle-landscape'));
assert(css.includes("background-image:url('./pedestal-1.png')")&&css.includes("background-image:url('./pedestal-2.png')")&&css.includes("background-image:url('./pedestal-3.png')"));
assert(css.includes('var(--mc-own-avatar)')&&css.includes('rating43-podium-caption .rating-name')&&css.includes('rating43-podium-seat.vacant'));
assert(!/Макс|Луна|Даниил|1280|1125/.test(css),'Demo data must not ship');
assert(css.includes('.rating43-advanced[open]')&&css.includes('.rating-controls')&&css.includes('.rating-r3a-team-guide'));
const adapter=fs.readFileSync(path.join(pub,'adventure-crafted/categories-v4.js'),'utf8');
assert(adapter.includes('rating-r3a-team-guide')&&adapter.includes('copy?.textContent.trim()===exact'));
for(const f of [path.join(root,'index.html'),path.join(pub,'campaign.html')]){
 if(fs.existsSync(f)){const html=fs.readFileSync(f,'utf8');assert.equal(html.split('rating-r3a/rating-r3a.css?v=3').length,2);assert(html.indexOf('rating-r3a/rating-r3a.css?v=3')>html.indexOf('dock-c0401/dock.css')); }
}
console.log('[Rating R3A V3] PASS 16 exact artwork assets; isolated gradient, true rank states, team notice and existing controls.');

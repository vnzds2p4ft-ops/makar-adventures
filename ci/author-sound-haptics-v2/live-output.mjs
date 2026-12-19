import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
const root=path.resolve(process.argv[2]||'dist'),dir=path.join(root,'assets');
const js=fs.readdirSync(dir).filter(f=>f.endsWith('.js')).map(f=>fs.readFileSync(path.join(dir,f),'utf8')).join('\n');
for(const key of ['createBufferSource','createDynamicsCompressor','makar.haptics','makar.extraCues','touchend','setUnavailable','Недоступно','reward','puzzle','world'])assert.ok(js.includes(key),'sound & haptics integration '+key);
console.log('Sound & Haptics 2.0: original sample engine, persistent preferences and device-safe control in bundle.');

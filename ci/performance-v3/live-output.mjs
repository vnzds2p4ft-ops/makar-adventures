import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
const root=path.resolve(process.argv[2]||'dist'),dir=path.join(root,'assets');
const js=fs.readdirSync(dir).filter(f=>f.endsWith('.js')).map(f=>fs.readFileSync(path.join(dir,f),'utf8')).join('\n');
for(const key of ['isScreenTransitioning','Optional warmup failed'])assert.ok(js.includes(key),'Performance V3 '+key);
const font=fs.readFileSync(path.join(root,'atlantis-j-review/atlantis-typography.mjs'),'utf8');
for(const key of ['MAKAR_PERFORMANCE_V3','fontRequests','MAX_FIT_CACHE','measureFit'])assert.ok(font.includes(key),'Performance V3 '+key);
console.log('Performance V3: bounded typography and registered route protection in build.');

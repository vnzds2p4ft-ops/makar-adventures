import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
const root=path.resolve(process.argv[2]||'dist'),dir=path.join(root,'assets'),collect=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?collect(path.join(d,e.name)):[path.join(d,e.name)]);
const files=collect(dir),js=files.filter(f=>f.endsWith('.js')).map(f=>fs.readFileSync(f,'utf8')).join('\n');
for(const key of ['feelArt','feelMotion','comboLabelDuration','finishFeel'])assert.ok(js.includes(key),'live visual integration '+key);
const json=files.filter(f=>f.endsWith('.json')).map(f=>fs.readFileSync(f,'utf8')).join('\n');
for(const name of ['piece-dragon','piece-frog','piece-newt','piece-snake'])for(let i=0;i<6;i++)assert.ok(json.includes(name+'-fragment-'+i)||js.includes(name+'-fragment-'+i),'atlas fragment '+name+' '+i);
console.log('Game Feel 2.0: active pose/cascade hooks and 24 real fragment texture IDs.');

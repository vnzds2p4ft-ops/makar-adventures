// BETA 10.2.2.1 — test the previous Home fallback and the real reference layer separately.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const p='puzzling-potions/scripts/premium646-regression.cjs';
let s=fs.readFileSync(p,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Home mock patch mismatch: '+a);s=s.replace(a,b);}
edit("'../ui/Label':{Label}","'../ui/Label':{Label},'./Label':{Label}");
edit("async load(url){const name=url.split('/').pop();","async load(url){if(url.includes('/premium-home/reference/'))throw Error('Intentional reference load failure: legacy fallback coverage');const name=url.split('/').pop();");
fs.writeFileSync(p,s);
fs.writeFileSync('puzzling-potions/scripts/reference10221-regression.cjs',fs.readFileSync(new URL('./beta10221-overlay-test.cjs.txt',import.meta.url),'utf8'));
console.log('Legacy fallback test and dedicated reference overlay regression installed; production source and artwork unchanged');

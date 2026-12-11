// Keep legacy regression scenarios consistent with the approved solid obstacle damage rules.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const path='puzzling-potions/scripts/regression.cjs';
let s=fs.readFileSync(path,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Legacy obstacle regression mismatch: '+a);s=s.replace(a,b);}
edit("['flower',false,true,true]","['flower',true,true,true]");
// The honey-spread fixture requires an occupied ice cell after one adjacent hit.
edit("{kind:'ice',row:0,column:1,hp:1}","{kind:'ice',row:0,column:1,hp:2}");
edit("check(!honeyState.spreadHoney(2,2),'honey damage suppresses next spread');","check(!honeyState.spreadHoney(2,2),'honey damage suppresses next spread');\ncheck(honeyState.cells.some(o=>o.kind==='ice'&&o.hp===1),'neighboring ice remains after one hit');");
fs.writeFileSync(path,s);
console.log('Legacy regression updated for solid flowers and two-hit ice; production logic unchanged.');

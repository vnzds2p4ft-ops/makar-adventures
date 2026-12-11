// BETA 8.2.8.4 — special impacts are confined to the ability's explicit cells.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='puzzling-potions/';
function edit(file,a,b){const p=root+file,s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Patch mismatch '+file+' / '+a);fs.writeFileSync(p,s.replace(a,b));}
const state='src/match3/ObstacleState.ts';
edit(state,"    switch (kind) {\n        case 'ice':", "    // A bonus already declares all affected cells (including the snitch cross).\n    // Never expand a special impact to neighbors a second time.\n    if (special && distance !== 0) return false;\n    switch (kind) {\n        case 'ice':");
edit(state,"case 'chest': return distance === 1;", "case 'chest': return special ? distance === 0 : distance === 1;");
edit(state,"// A chest opens from a neighboring removal, so a snitch should target its neighbor.", "// A bonus targets a chest directly; ordinary matches still open it from a neighbor.");
const rules='scripts/obstacle-rules-regression.cjs';
edit(rules,"const specialDirect=new Set(['stone','shell','platform','idol']);\nconst specialAdjacent=new Set(['vine','flower','gear']);", "const specialDirect=new Set(['stone','shell','platform','idol','chest']);");
edit(rules,"||(distance===1&&(adjacent.has(kind)||(special&&specialAdjacent.has(kind))))", "||(!special&&distance===1&&adjacent.has(kind))");
const legacy='scripts/regression.cjs';
edit(legacy,"['vegetation',true,true,true], ['flower',true,true,true]", "['vegetation',true,false,true], ['flower',true,false,true]");
edit(legacy,"['gear',false,true,true]", "['gear',false,false,true]");
edit(legacy,"check(s.priority(center)===0,'chest itself not a useful snitch target');\n check(s.priority(neighbor)===150&&s.priority(neighbor,()=>false)===0,'adjacent chest priority only when needed');\n check(s.hit(center,true).damaged.length===0,'direct chest hit not counted');", "check(s.priority(center)===150&&s.priority(center,()=>false)===0,'direct chest useful bonus target');\n check(s.priority(neighbor)===0,'no indirect bonus target');\n check(s.hit(center,false).damaged.length===0,'normal direct chest hit not counted');");
edit(legacy,"check(s.hit({row:1,column:2},true).destroyed.length===1&&s.cells.length===0,'adjacent special hit opens chest');", "check(s.hit({row:1,column:2},true).damaged.length===0,'adjacent special leaves chest alone');\n check(s.hit(center,true).destroyed.length===1&&s.cells.length===0,'direct special opens chest');");
console.log('BETA 8.2.8.4: explicit bonus impact cells only');

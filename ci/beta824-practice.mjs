// BETA development service: explicit practice URL; normal lives and progress are unchanged.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const p='puzzling-potions/src/main.ts';
let s=fs.readFileSync(p,'utf8');
function one(a,b){assert.equal(s.split(a).length,2,'Practice route mismatch: '+a);s=s.replace(a,b);}
one("import { chooseCustomLevel, chooseLevel } from './match3/Campaign';","import { campaignLevel, campaignSize, chooseCustomLevel, chooseLevel, unlockedLevel } from './match3/Campaign';");
one("        if (getUrlParam('custom') !== null) {",[
"        if (getUrlParam('practice') === '1') {",
"            const requested = levelParam === null ? unlockedLevel() : Number(levelParam);",
"            const id = Math.max(1, Math.min(campaignSize, Number.isFinite(requested) ? Math.trunc(requested) : unlockedLevel()));",
"            // Custom level ID 0 uses the existing economy practice ticket and isolated inventory.",
"            chooseCustomLevel(campaignLevel(id));",
"        } else if (getUrlParam('custom') !== null) {"
].join('\n'));
fs.writeFileSync(p,s);
console.log('Explicit practice URL enabled for beta service');

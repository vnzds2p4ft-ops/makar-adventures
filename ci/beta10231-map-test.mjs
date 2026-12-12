// BETA 10.2.3.1 — align the second legacy regression with the approved always-visible treasure panel.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const p='puzzling-potions/scripts/premium657-regression.mjs';
const s=fs.readFileSync(p,'utf8');
const a="nodes['map-rewards'].open===(ready>0)";
assert.equal(s.split(a).length,2,'Legacy treasure disclosure regression anchor');
fs.writeFileSync(p,s.replace(a,"nodes['map-rewards'].open===true"));
console.log('Map treasure initial disclosure regression aligned; actual reward counts, shortcuts, world navigation and current-level tests unchanged.');

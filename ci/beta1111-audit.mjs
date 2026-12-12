// BETA 11.1.1 — executable support audit; do not alter browser engine or public API.
import fs from 'node:fs';
const root='puzzling-potions/';
fs.copyFileSync(new URL('./beta1111-shadow.cjs.txt',import.meta.url),root+'server/campaign_shadow.cjs');
fs.copyFileSync(new URL('./beta1111-regression.cjs.txt',import.meta.url),root+'scripts/campaign1111-regression.cjs');
console.log('BETA 11.1.1 campaign shadow support boundary and multi-seed regression installed.');

// Stage 5 contact shadows: retain existing soft atlas, piece positions and obstacle profiles.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='puzzling-potions/';
function replace(path,a,b){const p=root+path,s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Stage 5 mismatch: '+path);fs.writeFileSync(p,s.replace(a,b));}
replace('src/ui/TilePolish.ts','export function tileShadowProfile(name: string): ShadowProfile { return profiles[name] ?? fallback; }',
'export function tileShadowProfile(name: string): ShadowProfile { const p = profiles[name] ?? fallback; return name.startsWith("piece-") ? { ...p, alpha: Math.min(.42, p.alpha * 1.18), height: Math.min(.24, p.height * 1.08) } : p; }');
replace('scripts/tile-polish-regression.cjs','rest.alpha<=.35','rest.alpha<=(name.startsWith("piece-")?.42:.35)');
const p=root+'scripts/tile-polish-regression.cjs';
fs.appendFileSync(p,'\nassert.ok(tileShadowProfile("piece-dragon").alpha>.35,"stronger normal piece contact shadow");\nassert.ok(tileShadowProfile("special-row").alpha<=.35,"unchanged bonus shadow");\n');
console.log('Stage 5 soft contact shadows applied; no changes to pieces, frame or gameplay.');

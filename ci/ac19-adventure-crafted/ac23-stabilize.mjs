// AC.23: run the legacy early-cascade fixture with a deterministic recipe-axis
// draw. Production RNG, the model, all old assertions, and the separate tests
// that exercise both random orientations are unchanged.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../puzzling-potions');
const file = path.join(root, 'scripts/dynamic-cascade-regression.cjs');
const original = fs.readFileSync(file, 'utf8');
if (!original.includes('early rocket') || original.includes('AC23_LEGACY_AXIS_FIXTURE')) {
    throw Error('Unexpected early-cascade fixture');
}
const prelude = `// AC23_LEGACY_AXIS_FIXTURE — choose a reproducible draw for legacy axis-specific expectations.
{
    const moduleApi = require('node:module');
    const previousLoad = moduleApi._load;
    const seen = new WeakSet();
    moduleApi._load = function(request, parent, isMain) {
        const exports = previousLoad.call(this, request, parent, isMain);
        if (/Match3Utility(?:\\.ts)?$/.test(request) && typeof exports.match3ResolveCreatedBonus === 'function' && !seen.has(exports)) {
            const resolveBonus = exports.match3ResolveCreatedBonus;
            exports.match3ResolveCreatedBonus = function(bonus, types, names, random) {
                return resolveBonus(bonus, types, names, random ?? (() => bonus === 'special-column' ? 0.75 : 0.25));
            };
            seen.add(exports);
        }
        return exports;
    };
}
`;
fs.writeFileSync(file, prelude + original);
console.log('AC.23: legacy early cascade uses deterministic fixture draw; both random outcomes covered by AC.21.02 and swap-bonus regressions.');

// AC.23: run the two legacy early-cascade and live-swap fixtures with a deterministic recipe-axis
// draw. Production RNG, the model, all old assertions, and the separate tests
// that exercise both random orientations are unchanged.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../puzzling-potions');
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
const fixtures = [
    ['dynamic-cascade-regression.cjs', 'early rocket'],
    ['live-match-regression.cjs', 'rocket at swapped cell'],
];
for (const [filename, expectedAssertion] of fixtures) {
    const file = path.join(root, 'scripts', filename);
    const original = fs.readFileSync(file, 'utf8');
    if (!original.includes(expectedAssertion) || original.includes('AC23_LEGACY_AXIS_FIXTURE')) {
        throw Error('Unexpected legacy fixture: ' + filename);
    }
    fs.writeFileSync(file, prelude + original);
}
console.log('AC.23: early cascade and live swap use deterministic fixture draws; original assertions intact, both orientations covered by AC.21.02 and swap-bonus regressions.');

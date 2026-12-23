// AC.25.08 — mechanical foundation. Original first-wave V2 model, legacy rule parity.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const here = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(here, '../../puzzling-potions');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const files = [["ObstacleRules2508.ts", "src/match3/ObstacleRules2508.ts", "340faa0c1eee5264a850a400947fa893c65d1fddf688035518eab2be3dd21236"], ["ObstacleField2508.ts", "src/match3/ObstacleField2508.ts", "1c792ef50d82d6cb12b597968128ca833a0d6e6247aed684e4e3a11de6a660d2"], ["ac2508-obstacle-regression.cjs", "scripts/ac2508-obstacle-regression.cjs", "6dc97750e315b6a1576042ee8cd340bed1607f71cec6d7813ac96bd8aec44df1"]];
const writes = files.map(([source, dest, hash]) => {
    const bytes = fs.readFileSync(path.join(here, 'ac2508-source', source));
    if (digest(bytes) !== hash) throw Error('AC.25.08 source checksum ' + source);
    const target = path.join(base, dest);
    if (fs.existsSync(target) && digest(fs.readFileSync(target)) !== hash) throw Error('AC.25.08 unexpected existing file ' + dest);
    return { target, bytes };
});
const stateFile = path.join(base, 'src/match3/ObstacleState.ts');
const state = fs.readFileSync(stateFile, 'utf8');
const from = "export function isSolidObstacle(kind: ObstacleSpec['kind']) {\n    return [\n        'ice',\n        'vine',\n        'crate',\n        'flower',\n        'vegetation',\n        'stone',\n        'lock',\n        'colorLock',\n        'generator',\n        'shell',\n        'honey',\n        'chain',\n    ].includes(kind);\n}\n/** Immobilization and visibility are independent. The actual chip is never baked into art. */\nexport function showsCoveredPiece(kind: ObstacleSpec['kind']) {\n    return ['ice', 'vine', 'flower', 'vegetation', 'honey', 'chain', 'lock', 'colorLock'].includes(kind);\n}\n/** Only ice and vines permit color matching through an immovable cover. */\nexport function isMatchableCover(kind: ObstacleSpec['kind']) {\n    return kind === 'ice' || kind === 'vine';\n}\nexport type HoneyGrowth = { from: Cell; to: Cell };\nexport function stagedObstacleHp(kind: ObstacleSpec['kind']): number | undefined {\n    return kind === 'ice' ? 2 : ['vine', 'crate', 'flower', 'vegetation'].includes(kind) ? 3 : undefined;\n}\n/** The same damage rule is used by hit resolution and target selection. */\nexport function obstacleAcceptsHit(kind: ObstacleSpec['kind'], distance: number, special: boolean): boolean {\n    // A bonus already declares all affected cells (including the snitch cross).\n    // Never expand a special impact to neighbors a second time.\n    if (special && distance !== 0) return false;\n    switch (kind) {\n        case 'ice':\n        case 'vine':\n        case 'flower':\n        case 'crate':\n        case 'vegetation':\n        case 'chain':\n        case 'honey':\n            return distance === 0 || distance === 1;\n        case 'hidden':\n        case 'storyItem':\n        case 'layered':\n        case 'key':\n        case 'ball':\n            return distance === 0;\n        case 'gear':\n            return distance === 0 || (special && distance === 1);\n        case 'stone':\n        case 'shell':\n        case 'platform':\n        case 'idol':\n            return special && distance === 0;\n        case 'chest':\n            return special ? distance === 0 : distance === 1;\n        default:\n            return false;\n    }\n}\n";
const to = "export function isSolidObstacle(kind: ObstacleSpec['kind']) {\n    return obstacleRule(kind).blocks;\n}\n/** Immobilization and visibility are independent. The actual chip is never baked into art. */\nexport function showsCoveredPiece(kind: ObstacleSpec['kind']) {\n    return obstacleRule(kind).showsPiece;\n}\n/** Only ice and vines permit color matching through an immovable legacy cover. */\nexport function isMatchableCover(kind: ObstacleSpec['kind']) {\n    return obstacleRule(kind).matchesThrough;\n}\nexport type HoneyGrowth = { from: Cell; to: Cell };\nexport function stagedObstacleHp(kind: ObstacleSpec['kind']): number | undefined {\n    return obstacleRule(kind).stages;\n}\n/** The same damage rule is used by hit resolution and target selection. */\nexport function obstacleAcceptsHit(kind: ObstacleSpec['kind'], distance: number, special: boolean): boolean {\n    return acceptsObstacleImpact(kind, distance, special);\n}\n";
const oldImport = "import { isBoardDevice } from './BoardDevices';";
const newImport = oldImport + "\nimport { acceptsObstacleImpact, obstacleRule } from './ObstacleRules2508';";
function exact(s, old, replacement) {
    if (s.includes(replacement)) return s;
    if (s.split(old).length !== 2) throw Error('AC.25.08 legacy state anchor mismatch');
    return s.replace(old, replacement);
}
const updated = exact(exact(state, from, to), oldImport, newImport);
const manifest = path.join(base, 'package.json');
const pkg = JSON.parse(fs.readFileSync(manifest, 'utf8'));
const command = 'node scripts/ac2508-obstacle-regression.cjs';
if (typeof pkg.scripts?.prebuild !== 'string') throw Error('AC.25.08 prebuild contract');
if (!pkg.scripts.prebuild.includes(command)) pkg.scripts.prebuild = command + ' && ' + pkg.scripts.prebuild;
for (const {target, bytes} of writes) {
    fs.mkdirSync(path.dirname(target), {recursive:true});
    fs.writeFileSync(target, bytes);
}
fs.writeFileSync(stateFile, updated);
fs.writeFileSync(manifest, JSON.stringify(pkg,null,2)+'\n');
console.log('AC.25.08: central obstacle rule registry and first-wave V2 field model installed; campaign unchanged.');

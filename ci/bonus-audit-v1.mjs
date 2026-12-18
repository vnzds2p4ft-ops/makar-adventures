import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=process.argv[2]||'puzzling-potions';
const volleyPath=path.join(root,'src/match3/ColourVolley.ts');
const comboPath=path.join(root,'src/match3/Match3Combo.ts');
let volley=fs.readFileSync(volleyPath,'utf8'), combo=fs.readFileSync(comboPath,'utf8');
const once=(s,a,b)=>{if(s.split(a).length!==2)throw Error('Bonus audit anchor mismatch: '+a.slice(0,120));return s.replace(a,()=>b);};
if(!volley.includes('export async function colourTransformVolley(')){
    // Convert each chip as its beam arrives. Keep every converted bonus on the
    // settled grid until all beam/creation animations have finished.
    const anchor='/** Ordinary disco: fire and resolve each target on impact, not as a batch. */';
    volley=once(volley,anchor,`/** Combination with a sphere: transform one chip per beam, trigger only after all transforms. */
export async function colourTransformVolley(
    board: VolleyBoard, origin: Match3Position, targets: Target[], bonus: Match3Type,
    transform: (target: Target) => Promise<void>
) {
    const epoch = board.getAnimationEpoch();
    const active = () => board.getAnimationEpoch() === epoch;
    const seen = new Set<string>();
    const converted: Target[] = [];
    const pending: Promise<void>[] = [];
    const errors: unknown[] = [];
    const candidates = targets.filter(target => {
        const key = \`\${target.position.row}:\${target.position.column}\`;
        if (!target.type || seen.has(key) || board.getTypeByPosition(target.position) !== target.type) return false;
        seen.add(key);
        return true;
    });
    const interval = colourBeamInterval(candidates.length, board.colourBeamMs);
    board.specialVisual('special-colour-start', origin, []);
    try {
        for (const target of candidates) {
            if (!active()) break;
            if (board.getTypeByPosition(target.position) !== target.type) continue;
            board.specialVisual('special-colour-hit', origin, [target.position], false, interval);
            if (!(await board.waitForSpecial(interval, epoch)) || !active()) break;
            if (board.getTypeByPosition(target.position) !== target.type) continue;
            converted.push(target);
            // spawnPiece updates the grid immediately, then animates. Let these
            // animations overlap the next beam, but never launch early.
            pending.push(transform(target).catch(error => { errors.push(error); }));
        }
    } finally {
        await Promise.all(pending);
    }
    if (errors.length) throw errors[0];
    if (!active()) return;
    const positions = converted.filter(t => board.getTypeByPosition(t.position) === bonus).map(t => t.position);
    if (!positions.length) return;
    if (!(await board.waitForSpecial(90, epoch)) || !active()) return;
    const surviving = positions.filter(p => board.getTypeByPosition(p) === bonus);
    if (!surviving.length) return;
    board.specialVisual('special-colour-release', origin, surviving);
    await board.popPieces(surviving, true);
}

`+anchor);
}
if(!combo.includes('await colourTransformVolley(')){
    combo=once(combo,"import { colourVolley } from './ColourVolley';","import { colourVolley, colourTransformVolley } from './ColourVolley';");
    const begin=combo.indexOf('            // All targets are marked before any conversion.');
    const end=combo.indexOf('            return;',begin);
    if(begin<0||end<0)throw Error('Bonus audit sphere combination missing');
    combo=combo.slice(0,begin)+`            // Each beam visibly converts its target immediately. Frozen cells
            // take exactly one hit and cannot become a bonus while frozen.
            await colourTransformVolley(board, origin, targets, other, async (target) => {
                if (!active() || board.getTypeByPosition(target.position) !== target.type) return;
                if (board.isFrozen?.(target.position)) await board.popPiece(target.position, true);
                else await board.spawnPiece(target.position, other);
            });
`+combo.slice(end);
}
fs.writeFileSync(volleyPath,volley);fs.writeFileSync(comboPath,combo);
execFileSync(process.execPath,[fileURLToPath(new URL('./bonus-pairs-regression.mjs',import.meta.url)),root],{stdio:'inherit'});
console.log('Bonus audit V1: sequential sphere transformations; combination rules unchanged.');

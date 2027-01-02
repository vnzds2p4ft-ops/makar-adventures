import { fieldDirections, hazardCells, isHazard, type FieldCell, type FieldObstacle, type FieldObstacleKind, type FrozenBonus } from './ObstacleField2508';
import { supportsStaticV2Parallel } from './ParallelObstaclePolicy';

// Only local, deterministic turn devices are supported. Rewards, linked devices
// and whole-board effects remain exclusive even when their first impact is local.
const GUARDED = new Set<FieldObstacleKind>([
    'dinoEgg', 'turtle', 'sandWorm', 'movingPlatform', 'movingGuardian',
    'chameleon', 'regeneratingCrystal', 'frostTotem', 'sandVortex',
    'iceGuardian', 'magicVortex', 'magicTrap', 'reinforcedChain',
]);
export const MAX_GUARDED_TURNS = 3;
export function supportsGuardedV2Parallel(items: readonly FieldObstacle[]): boolean {
    return items.some(o => GUARDED.has(o.kind)) &&
        items.every(o => GUARDED.has(o.kind) || supportsStaticV2Parallel([o]));
}

// Snapshot before the first accepted action. No independent action may own
// a source, neighbor, future hazard target or potential movement corridor.
// Global gravity remains exclusive in guarded mode.
export function guardedV2Footprint(
    items: readonly FieldObstacle[],
    frozen: readonly FrozenBonus[],
    active: (p: FieldCell) => boolean,
): FieldCell[] {
    const cells = new Map<string, FieldCell>();
    const add = (row: number, column: number) => {
        const p = { row, column };
        if (active(p)) cells.set(row + ':' + column, p);
    };
    function halo(p: FieldCell, radius = 1) {
        for (let r = -radius; r <= radius; r++)
            for (let c = -radius; c <= radius; c++)
                if (Math.abs(r) + Math.abs(c) <= radius) add(p.row+r, p.column+c);
    }
    for (const o of items) {
        if (!GUARDED.has(o.kind)) continue;
        halo(o);
        if (o.kind === 'turtle') {
            // Horizontal crawler may reverse and travel three tiles per ticket.
            for (let r = o.row-1; r <= o.row+1; r++)
                for (let c = 0; c < 7; c++) add(r,c);
        } else if (o.kind === 'sandWorm' || o.kind === 'movingPlatform' || o.kind === 'movingGuardian') {
            halo(o, MAX_GUARDED_TURNS + 1);
        } else if (isHazard(o)) {
            const directions = o.kind === 'magicVortex' ? fieldDirections : [o.direction];
            for (const direction of directions)
                for (const p of hazardCells({...o, direction}, active)) halo(p);
        }
    }
    for (const f of frozen) { halo(f.cell); halo(f.source); }
    return [...cells.values()];
}

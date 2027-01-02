import type { FieldCell, FieldObstacle, FieldObstacleKind } from './ObstacleField2508';
import { acceptsObstacleImpact } from './ObstacleRules2508';

/**
 * Only genuinely cell-bound obstacles may share a global turn checkpoint.
 * This is evaluated on the starting field, not after a device has vanished.
 * New field kinds default to exclusive until their turn/reward behavior is audited.
 */
const CELL_BOUND = new Set<FieldObstacleKind>([
    'crate', 'iceV2', 'moss', 'sand', 'coconut', 'sealedAmphora',
    'magicCrystal', 'ancientAltar', 'pearlShell', 'parrot', 'seeds',
    'fruitVine', 'glowingMushrooms', 'dinoCage', 'sarcophagus',
    'ancientGolem', 'magicBarrier', 'magma', 'sandAmphora', 'sandAmphoraFill',
]);

export function supportsStaticV2Parallel(items: readonly FieldObstacle[]): boolean {
    return items.every((o) => CELL_BOUND.has(o.kind));
}

/** Reserve each possibly damaged obstacle, including a solid neighbor which
 * can expose its hidden tile during a match. No speculative damage is applied. */
export function staticV2MatchFootprint(cells: readonly FieldCell[], items: readonly FieldObstacle[]): FieldCell[] {
    const result = new Map(cells.map(p => [p.row + ':' + p.column, { row: p.row, column: p.column }]));
    for (const obstacle of items) {
        // Growing seed/vine items collect directly when mature, and grow next to a match.
        const growth = obstacle.kind === 'seeds' || obstacle.kind === 'fruitVine';
        if (cells.some(p => {
            const distance = Math.abs(p.row - obstacle.row) + Math.abs(p.column - obstacle.column);
            return growth ? distance <= 1 : acceptsObstacleImpact(obstacle.kind, distance, false);
        })) {
            const p = { row: obstacle.row, column: obstacle.column };
            result.set(p.row + ':' + p.column, p);
        }
    }
    return [...result.values()];
}

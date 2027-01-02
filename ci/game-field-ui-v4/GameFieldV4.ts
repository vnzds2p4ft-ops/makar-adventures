/** V4 uses the approved 9-column x 11-row presentation. Authored V3
 * campaign data continues to use its original coordinates for historical
 * balancing, definition hashes, saved progress and compatibility. */
import type { LevelSpec } from './Campaign';
import type { FieldCell, FieldObstacle } from './ObstacleField2508';

export const V3_BOARD = Object.freeze({ rows: 9, columns: 7 });
export const V4_BOARD = Object.freeze({ rows: 11, columns: 9 });

/** Exact binary geometry, not a permissive ragged grid. */
export function fieldMaskGeometry(mask?: readonly string[]) {
    if (mask === undefined) return V3_BOARD;
    return [V3_BOARD, V4_BOARD].find(
        ({rows, columns}) => mask.length === rows &&
            mask.every(row => typeof row === 'string' && row.length === columns && /^[01]+$/.test(row))
    );
}
export function isV4Mask(mask?: readonly string[]) {
    return !!mask && fieldMaskGeometry(mask) === V4_BOARD;
}
export function v4Cell<T extends FieldCell>(p: T): T {
    return {...p, row: p.row + 1, column: p.column + 1};
}
export function v4Items<T extends FieldCell>(items: readonly T[]): T[] {
    return items.map(v4Cell);
}

/** Preserve every authored inner cell and permanent hole. Extend the
 * perimeter with the nearest authored boundary cell. E.g. a disconnected
 * island row remains empty, and a notched boundary extends its notch. */
export function v4Mask(mask?: readonly string[]): string[] {
    const geometry = fieldMaskGeometry(mask);
    if (!geometry) throw Error('Invalid authored field mask');
    if (geometry === V4_BOARD && mask) return [...mask];
    const at = (r:number, c:number) =>
        mask?.[Math.max(0, Math.min(V3_BOARD.rows - 1, r))]?.[Math.max(0, Math.min(V3_BOARD.columns - 1, c))] ?? '1';
    return Array.from({length: V4_BOARD.rows}, (_,r) =>
        Array.from({length: V4_BOARD.columns}, (_,c) => at(r-1,c-1)).join('')
    );
}

/** Idols must remain on the inward-facing edge of their playable segment.
 * If the old outer edge was extended, move the idol onto the new perimeter. */
export function v4FieldItems(items: readonly FieldObstacle[], mask: readonly string[]): FieldObstacle[] {
    return v4Items(items).map(o => {
        if (o.kind !== 'rayIdol') return o;
        const backward = o.direction === 'right' ? -1 : 1;
        let column = o.column;
        while (mask[o.row]?.[column + backward] === '1') column += backward;
        return {...o, column};
    });
}

/** Called AFTER all legacy balance/design/variety/playtest stages. Never
 * rewrite the authored definition or change a player's level id or paid
 * progress. Goal quotas are copied here; campaign-only calibration is separate. */
export function adaptGameFieldV4<T extends {items: readonly FieldObstacle[]}>(spec: LevelSpec, encounter?: T):
    {spec: LevelSpec; encounter?: T} {
    const native = isV4Mask(spec.mask);
    const next: LevelSpec = {
        ...spec, mask: v4Mask(spec.mask),
        goals: spec.goals.map(g => ({...g})),
        obstacles: native ? spec.obstacles.map(o => ({...o})) : v4Items(spec.obstacles),
    };
    const nextEncounter = encounter ? {
        ...encounter, items: native ? encounter.items.map(o => ({...o})) : v4FieldItems(encounter.items, next.mask!),
    } : undefined;
    return {spec: next, encounter: nextEncounter};
}

/** Larger fields have substantially more legal opening moves. Keep all
 * obstacle goals/moves intact; lightly tune only campaign chip collection,
 * after historical balancing. Tutorial, vine and custom levels stay intact. */
export function balanceGameFieldV4(spec: LevelSpec, encounter?: {intro?: boolean}): LevelSpec {
    if (spec.id <= 10 || encounter?.intro || spec.obstacles.some(o => o.kind === 'vine')) return spec;
    const factor = encounter ? 1.10 : 1.15;
    return {...spec, goals: spec.goals.map(g => g.name.startsWith('piece-')
        ? {...g, count: Math.min(999, Math.ceil(g.count * factor))} : {...g})};
}

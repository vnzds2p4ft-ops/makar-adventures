import { acceptsObstacleImpact, obstacleRule } from './ObstacleRules2508';

export type FieldCell = Readonly<{ row: number; column: number }>;
export type FieldObstacleKind =
    | 'crate'
    | 'iceV2'
    | 'magicWater'
    | 'moss'
    | 'ancientAltar'
    | 'gemChest'
    | 'sealedAmphora'
    | 'magicCrystal'
    | 'sand'
    | 'rayIdol'
    | 'dinoEgg'
    | 'turtle'
    | 'coconut'
    | 'magicTrap'
    | 'frostTotem'
    | 'sandVortex'
    | 'pearlShell'
    | 'parrot'
    | 'seeds'
    | 'ancientStatue'
    | 'atlantisHeart'
    | 'rotatingDisc'
    | 'glowingMushrooms'
    | 'dinoCage'
    | 'windTotem';
export type HazardPhase = 'warning' | 'cooldown';
export const fieldDirections = ['right', 'up', 'left', 'down'] as const;
export type FieldDirection = (typeof fieldDirections)[number];
export function fieldStep(p: FieldCell, direction: FieldDirection): FieldCell {
    return {
        row: p.row + (direction === 'down' ? 1 : direction === 'up' ? -1 : 0),
        column: p.column + (direction === 'right' ? 1 : direction === 'left' ? -1 : 0),
    };
}
export function fieldRay(origin: FieldCell, direction: FieldDirection, active: (p: FieldCell) => boolean): FieldCell[] {
    const cells: FieldCell[] = [];
    for (let p = fieldStep(origin, direction); valid(p) && active(p) && cells.length < 64; p = fieldStep(p, direction))
        cells.push(p);
    return cells;
}
const opposite = (direction: FieldDirection): FieldDirection =>
    fieldDirections[(fieldDirections.indexOf(direction) + 2) % 4];
export const fieldColors = ['coral', 'aqua', 'leaf', 'gold'] as const;
export type FieldColor = (typeof fieldColors)[number];
const chipByColor: Readonly<Record<FieldColor, string>> = {
    coral: 'piece-dragon',
    aqua: 'piece-frog',
    leaf: 'piece-newt',
    gold: 'piece-snake',
};
export function fieldColorForChip(name?: string): FieldColor | undefined {
    return fieldColors.find((color) => chipByColor[color] === name);
}
export function fieldChipForColor(color: FieldColor): string {
    return chipByColor[color];
}
export type FieldObstacle = FieldCell &
    Readonly<{
        kind: FieldObstacleKind;
        value: number;
        color?: FieldColor;
        direction?: FieldDirection;
        phase?: HazardPhase;
        /** The three independent rune cells already activated, as a bitmask. */
        runeMask?: number;
    }>;
export type FieldImpact = Readonly<{
    id: string;
    type: 'match' | 'bonus';
    cells: readonly FieldCell[];
    /** Explicit activation cell, necessary for positive water propagation by bonuses. */
    origin?: FieldCell;
    color?: FieldColor;
}>;
export type FieldChange = Readonly<{
    cell: FieldCell;
    kind: FieldObstacleKind;
    before: number;
    after: number;
    action:
        | 'damage'
        | 'spread'
        | 'charge'
        | 'artifact'
        | 'collect'
        | 'reject'
        | 'beam'
        | 'move'
        | 'turn'
        | 'phase'
        | 'freeze'
        | 'thaw'
        | 'absorb'
        | 'grow'
        | 'gust';
    color?: FieldColor;
    direction?: FieldDirection;
    from?: FieldCell;
    source?: FieldCell;
}>;
const key = (p: FieldCell) => p.row + ':' + p.column;
const dist = (a: FieldCell, b: FieldCell) => Math.abs(a.row - b.row) + Math.abs(a.column - b.column);
const valid = (p: FieldCell) => Number.isInteger(p.row) && Number.isInteger(p.column) && p.row >= 0 && p.column >= 0;
const kinds = new Set<FieldObstacleKind>([
    'crate',
    'iceV2',
    'magicWater',
    'moss',
    'ancientAltar',
    'gemChest',
    'sealedAmphora',
    'magicCrystal',
    'sand',
    'rayIdol',
    'dinoEgg',
    'turtle',
    'coconut',
    'magicTrap',
    'frostTotem',
    'sandVortex',
    'pearlShell',
    'parrot',
    'seeds',
    'ancientStatue',
    'atlantisHeart',
    'rotatingDisc',
    'glowingMushrooms',
    'dinoCage',
    'windTotem',
]);
const heartDirections = ['up', 'left', 'right'] as const;
export function heartRunes(o: FieldObstacle): { cell: FieldCell; bit: number; charged: boolean }[] {
    return o.kind === 'atlantisHeart'
        ? heartDirections.map((direction, i) => ({ cell: fieldStep(o, direction), bit: 1 << i, charged: !!((o.runeMask ?? 0) & (1 << i)) }))
        : [];
}
const runeCount = (mask: number) => [1, 2, 4].filter((bit) => mask & bit).length;
export type FrozenBonus = Readonly<{ cell: FieldCell; source: FieldCell }>;
export function isHazard(o: FieldObstacle): boolean {
    return o.kind === 'frostTotem' || o.kind === 'sandVortex';
}
export function hazardCells(o: FieldObstacle, active: (p: FieldCell) => boolean): FieldCell[] {
    if (!isHazard(o) || !o.direction) return [];
    const dirs = o.kind === 'frostTotem' ? [o.direction, opposite(o.direction)] : [o.direction];
    return dirs.map((d) => fieldStep(o, d)).filter((p) => valid(p) && active(p));
}

/** V2 independent cell-bound model. The game owns animation, board moves and level goals.
 * A single impact contains the entire logical match/effect footprint. */
export class ObstacleField2508 {
    private readonly entries = new Map<string, FieldObstacle>();
    private readonly seen = new Set<string>();
    private readonly frozen = new Map<string, FrozenBonus>();
    private readonly releasedThisTurn = new Set<string>();
    constructor(
        private readonly active: (p: FieldCell) => boolean,
        private readonly blockedByLegacy: (p: FieldCell) => boolean = () => false,
    ) {}
    private slot(p: FieldCell, kind: FieldObstacleKind) {
        return key(p) + ':' + obstacleRule(kind).layer;
    }
    public reset(items: readonly FieldObstacle[]) {
        const next = new Map<string, FieldObstacle>();
        for (const o of items) {
            if (!kinds.has(o.kind) || !valid(o) || !this.active(o)) throw Error('Invalid obstacle cell');
            const limit = obstacleRule(o.kind).stages ?? 1;
            const charging = o.kind === 'ancientAltar' || o.kind === 'magicCrystal' || o.kind === 'rayIdol' || o.kind === 'atlantisHeart' || o.kind === 'windTotem';
            const colored = o.kind === 'gemChest' || o.kind === 'magicCrystal' || o.kind === 'parrot';
            if (o.kind === 'atlantisHeart') {
                const mask = o.runeMask ?? 0;
                if (!Number.isInteger(mask) || mask < 0 || mask > 6 || runeCount(mask) !== o.value ||
                    !heartRunes(o).every((r) => valid(r.cell) && this.active(r.cell) && !this.blockedByLegacy(r.cell)))
                    throw Error('Invalid Atlantis heart runes');
            } else if (o.runeMask !== undefined) throw Error('Unexpected rune mask');
            if (colored ? !o.color || !fieldColors.includes(o.color) : o.color !== undefined)
                throw Error('Invalid obstacle color');
            const directional = o.kind === 'rayIdol' || o.kind === 'windTotem' || o.kind === 'turtle' || isHazard(o);
            if (directional ? !o.direction || !fieldDirections.includes(o.direction) : o.direction !== undefined)
                throw Error('Invalid obstacle direction');
            if ((o.kind === 'rayIdol' || o.kind === 'windTotem') && !fieldRay(o, o.direction!, this.active).length)
                throw Error('Directional device faces no cells');
            if (
                isHazard(o)
                    ? o.phase !== undefined && o.phase !== 'warning' && o.phase !== 'cooldown'
                    : o.phase !== undefined
            )
                throw Error('Invalid hazard phase');
            if (isHazard(o) && !hazardCells(o, this.active).length) throw Error('Hazard faces no cells');
            const lower = charging ? 0 : 1;
            const upper = charging ? limit - 1 : limit;
            if (!Number.isInteger(o.value) || o.value < lower || o.value > upper) throw Error('Invalid obstacle state');
            const slot = this.slot(o, o.kind);
            if (next.has(slot)) throw Error('Duplicate obstacle layer');
            next.set(slot, isHazard(o) ? { ...o, phase: o.phase ?? 'warning' } : { ...o });
        }
        // A solid object cannot simultaneously contain a covered chip or another ground layer.
        for (const o of next.values())
            if (obstacleRule(o.kind).layer === 'solid' && (next.has(key(o) + ':cover') || next.has(key(o) + ':ground')))
                throw Error('Conflicting solid obstacle layers');
        for (const o of next.values())
            if (o.kind === 'atlantisHeart' && heartRunes(o).some((r) => next.has(key(r.cell) + ':solid') || next.has(key(r.cell) + ':cover')))
                throw Error('Atlantis rune cell blocked');
        this.entries.clear();
        for (const [slot, o] of next) this.entries.set(slot, o);
        this.seen.clear();
        this.frozen.clear();
        this.releasedThisTurn.clear();
    }
    public snapshot(): FieldObstacle[] {
        return [...this.entries.values()].map((o) => ({ ...o }));
    }
    public isBlocked(p: FieldCell) {
        return this.blockedByLegacy(p) || this.entries.has(key(p) + ':solid') || this.entries.has(key(p) + ':cover');
    }
    public hasTrap(p: FieldCell): boolean {
        return this.entries.get(key(p) + ':ground')?.kind === 'magicTrap';
    }
    /** A trap is not a wall for ordinary chips; a live special reserves its cell. */
    public isHeld(p: FieldCell, hasBonus: boolean): boolean {
        return hasBonus && (this.hasTrap(p) || this.frozen.has(key(p)));
    }
    public frozenBonuses(): FrozenBonus[] {
        return [...this.frozen.values()].map((f) => ({ cell: { ...f.cell }, source: { ...f.source } }));
    }
    public warningCells(): { cell: FieldCell; kind: 'frostTotem' | 'sandVortex'; source: FieldCell }[] {
        return this.snapshot().flatMap((o) =>
            (o.kind === 'frostTotem' || o.kind === 'sandVortex') && o.phase === 'warning'
                ? hazardCells(o, this.active).map((cell) => ({
                      cell,
                      kind: o.kind as 'frostTotem' | 'sandVortex',
                      source: { row: o.row, column: o.column },
                  }))
                : [],
        );
    }
    private thaw(where: (f: FrozenBonus) => boolean): FieldChange[] {
        const changes: FieldChange[] = [];
        for (const [k, f] of this.frozen)
            if (where(f)) {
                this.frozen.delete(k);
                this.releasedThisTurn.add(k);
                changes.push({
                    cell: f.cell,
                    source: f.source,
                    kind: 'frostTotem',
                    action: 'thaw',
                    before: 1,
                    after: 0,
                });
            }
        return changes;
    }
    /** A settled, accepted move expires the old ice, then resolves only
     * explicitly warned cells. Reserved targets cannot be claimed twice. */
    public advanceHazards(canAffect: (p: FieldCell) => boolean): FieldChange[] {
        const result = this.thaw(() => true);
        const claimed = new Set(this.releasedThisTurn);
        this.releasedThisTurn.clear();
        // A thawed special gets a full move of freedom even if another active
        // source points at it; it cannot be instantly re-frozen or eaten.
        for (const c of result) claimed.add(key(c.cell));
        for (const o of this.snapshot()) {
            if (!isHazard(o)) continue;
            const cell = { row: o.row, column: o.column },
                warning = o.phase === 'warning';
            this.entries.set(this.slot(o, o.kind), { ...o, phase: warning ? 'cooldown' : 'warning' });
            result.push({
                cell,
                kind: o.kind,
                action: 'phase',
                before: o.value,
                after: o.value,
                direction: o.direction,
            });
            if (!warning) continue;
            for (const target of hazardCells(o, this.active)) {
                const k = key(target);
                if (claimed.has(k) || this.isBlocked(target) || this.isHeld(target, true) || !canAffect(target))
                    continue;
                claimed.add(k);
                if (o.kind === 'frostTotem') {
                    this.frozen.set(k, { cell: target, source: cell });
                    result.push({ cell: target, source: cell, kind: o.kind, action: 'freeze', before: 0, after: 1 });
                } else result.push({ cell: target, source: cell, kind: o.kind, action: 'absorb', before: 1, after: 0 });
            }
        }
        return result;
    }
    public isMatchableCover(p: FieldCell) {
        const o = this.entries.get(key(p) + ':cover');
        return !!o && obstacleRule(o.kind).matchesThrough;
    }
    public waterCount() {
        return [...this.entries.values()].filter((o) => o.kind === 'magicWater').length;
    }
    /** Pass the live board's normal-chip availability check. Each turtle can only
     * use its advertised step; occupied-at-start cells and new reservations stay unavailable. */
    public advanceTurtles(canEnter: (from: FieldCell, to: FieldCell) => boolean): FieldChange[] {
        const occupied = new Set(this.snapshot().map(key));
        const result: FieldChange[] = [];
        for (const o of this.snapshot()) {
            if (o.kind !== 'turtle' || !o.direction) continue;
            const from = { row: o.row, column: o.column },
                to = fieldStep(from, o.direction);
            if (!valid(to) || !this.active(to) || occupied.has(key(to)) || this.isBlocked(to) || !canEnter(from, to)) {
                const direction = opposite(o.direction);
                this.entries.set(this.slot(o, o.kind), { ...o, direction });
                result.push({ cell: from, kind: o.kind, before: o.value, after: o.value, action: 'turn', direction });
                continue;
            }
            occupied.add(key(to));
            this.entries.delete(this.slot(o, o.kind));
            this.entries.set(this.slot(to, o.kind), { ...o, ...to });
            result.push({
                cell: to,
                from,
                kind: o.kind,
                before: o.value,
                after: o.value,
                action: 'move',
                direction: o.direction,
            });
        }
        return result;
    }
    public apply(event: FieldImpact): FieldChange[] {
        if (!event.id || this.seen.has(event.id)) return [];
        const targets = [
            ...new Map(event.cells.filter((p) => valid(p) && this.active(p)).map((p) => [key(p), p])).values(),
        ];
        if (!targets.length) return [];
        this.seen.add(event.id);
        const special = event.type === 'bonus';
        const before = this.snapshot();
        const hasWater = (p: FieldCell) => before.some((o) => o.kind === 'magicWater' && key(o) === key(p));
        const spread = special ? !!event.origin && hasWater(event.origin) : targets.some(hasWater);
        // Eligibility is a snapshot: a cell freed by this same event does not also acquire water.
        const canSpread = targets.filter((p) => !this.isBlocked(p) && !this.entries.has(key(p) + ':ground'));
        const result: FieldChange[] = special ? this.thaw((f) => targets.some((p) => key(p) === key(f.cell))) : [];
        for (const o of before) {
            if (o.kind === 'magicWater') continue;
            if (o.kind === 'atlantisHeart') {
                // Only committed matches on one of the distinct marked cells activate a rune.
                // Even a match covering two rune cells charges exactly one (stable visual order).
                if (special) continue;
                const rune = heartRunes(o).find((r) => !r.charged && targets.some((p) => key(p) === key(r.cell)));
                if (!rune) continue;
                const mask = (o.runeMask ?? 0) | rune.bit;
                const after = runeCount(mask);
                const cell = { row: o.row, column: o.column };
                if (after === 3) this.entries.delete(this.slot(o, o.kind));
                else this.entries.set(this.slot(o, o.kind), { ...o, value: after, runeMask: mask });
                result.push({ cell, kind: o.kind, before: o.value, after, action: after === 3 ? 'collect' : 'charge', source: rune.cell });
                continue;
            }
            if (o.kind === 'seeds') {
                const direct = targets.some((p) => dist(o, p) === 0);
                const beside = !special && targets.some((p) => dist(o, p) === 1);
                const cell = { row: o.row, column: o.column };
                if (o.value === 3 && direct) {
                    this.entries.delete(this.slot(o, o.kind));
                    result.push({ cell, kind: o.kind, before: 3, after: 0, action: 'collect' });
                } else if (o.value < 3 && beside) {
                    this.entries.set(this.slot(o, o.kind), { ...o, value: o.value + 1 });
                    result.push({ cell, kind: o.kind, before: o.value, after: o.value + 1, action: 'grow' });
                }
                continue;
            }
            if (!targets.some((p) => acceptsObstacleImpact(o.kind, dist(o, p), special))) continue;
            const cell = { row: o.row, column: o.column },
                slot = this.slot(o, o.kind);
            const altar = o.kind === 'ancientAltar',
                crystal = o.kind === 'magicCrystal',
                idol = o.kind === 'rayIdol',
                wind = o.kind === 'windTotem';
            const detail = {
                ...(o.color ? { color: o.color } : {}),
                ...(o.direction ? { direction: o.direction } : {}),
            };
            if (
                ((idol || wind) && special) ||
                (o.kind === 'parrot' && (special || event.color !== o.color)) ||
                ((o.kind === 'gemChest' || crystal) && ((!special && event.color !== o.color) || (crystal && special)))
            ) {
                result.push({ cell, kind: o.kind, before: o.value, after: o.value, action: 'reject', ...detail });
                continue;
            }
            const completed = altar && o.value === 2;
            const fired = idol && o.value === 2;
            const gust = wind && o.value === 2;
            const after = altar || idol || wind ? (o.value + 1) % 3 : crystal ? o.value + 1 : o.value - 1;
            const collected = crystal && after === 3;
            if (collected || (!altar && !crystal && !idol && !wind && after === 0)) this.entries.delete(slot);
            else this.entries.set(slot, { ...o, value: after, ...(isHazard(o) ? { phase: 'cooldown' as const } : {}) });
            if (o.kind === 'frostTotem') result.push(...this.thaw((f) => key(f.source) === key(o)));
            if (o.kind === 'magicTrap' && after === 0) this.releasedThisTurn.add(key(cell));
            result.push({
                cell,
                kind: o.kind,
                before: o.value,
                after,
                action: gust
                    ? 'gust'
                    : fired
                    ? 'beam'
                    : completed
                      ? 'artifact'
                      : collected
                        ? 'collect'
                        : altar || crystal || idol || wind
                          ? 'charge'
                          : 'damage',
                ...detail,
            });
        }
        if (spread)
            for (const p of canSpread) {
                this.entries.set(this.slot(p, 'magicWater'), { ...p, kind: 'magicWater', value: 1 });
                result.push({ cell: { ...p }, kind: 'magicWater', before: 0, after: 1, action: 'spread' });
            }
        return result;
    }
}

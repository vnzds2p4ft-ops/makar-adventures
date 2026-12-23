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
    | 'windTotem'
    | 'seekerBird'
    | 'stormCrystal'
    | 'shockTotem'
    | 'treasury'
    | 'treasuryKey'
    | 'fruitVine'
    | 'sarcophagus'
    | 'ancientGolem'
    | 'iceGuardian'
    | 'pairedRune'
    | 'reinforcedChain'
    | 'sandWorm'
    | 'lightningOrb'
    | 'magma'
    | 'regeneratingCrystal'
    | 'sandAmphora'
    | 'sandAmphoraFill'
    | 'magicBarrier'
    | 'movingPlatform'
    | 'waterAltar'
    | 'prismCrystal'
    | 'movingGuardian'
    | 'chameleon'
    | 'magicVortex';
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
        treasuryId?: string;
        pairId?: string;
        pairGlyph?: number;
        /** Number of settled undamaged player moves since the last impact or repair (0–1). */
        regenWait?: number;
        keyMask?: number;
        keyIndex?: number;
    }>;
export type FieldImpact = Readonly<{
    id: string;
    type: 'match' | 'bonus';
    cells: readonly FieldCell[];
    /** Explicit activation cell, necessary for positive water propagation by bonuses. */
    origin?: FieldCell;
    color?: FieldColor;
    /** A direct tool/plain hit is not a confirmed bonus activation. */
    confirmedSpecial?: boolean;
    /** Device-originated impacts cannot artificially recharge a storm crystal. */
    device?: boolean;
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
        | 'gust'
        | 'seek'
        | 'storm'
        | 'shock'
        | 'key'
        | 'pair-release'
        | 'lightning'
        | 'regenerate'
        | 'reveal'
        | 'expose'
        | 'flood'
        | 'refract';
    color?: FieldColor;
    direction?: FieldDirection;
    from?: FieldCell;
    source?: FieldCell;
    keyMask?: number;
    keyIndex?: number;
    pairGlyph?: number;
    regenWait?: number;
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
    'seekerBird',
    'stormCrystal',
    'shockTotem',
    'treasury',
    'treasuryKey',
    'fruitVine',
    'sarcophagus',
    'ancientGolem',
    'iceGuardian',
    'pairedRune',
    'reinforcedChain',
    'sandWorm',
    'lightningOrb',
    'magma',
    'regeneratingCrystal',
    'sandAmphora',
    'sandAmphoraFill',
    'magicBarrier',
    'movingPlatform',
    'waterAltar',
    'prismCrystal',
    'movingGuardian',
    'chameleon',
    'magicVortex',
]);
const heartDirections = ['up', 'left', 'right'] as const;
export function heartRunes(o: FieldObstacle): { cell: FieldCell; bit: number; charged: boolean }[] {
    return o.kind === 'atlantisHeart'
        ? heartDirections.map((direction, i) => ({ cell: fieldStep(o, direction), bit: 1 << i, charged: !!((o.runeMask ?? 0) & (1 << i)) }))
        : [];
}
const runeCount = (mask: number) => [1, 2, 4].filter((bit) => mask & bit).length;
export function strikeCells(o: FieldCell & { kind: FieldObstacleKind }, active: (p: FieldCell) => boolean): FieldCell[] {
    const result: FieldCell[] = [];
    if (o.kind === 'prismCrystal') return fieldDirections.map(d => fieldStep(o,d)).filter(p => valid(p) && active(p));
    if (o.kind === 'lightningOrb') return fieldDirections.map((d) => fieldStep(fieldStep(o, d), d)).filter((p) => valid(p) && active(p));
    if (o.kind !== 'stormCrystal' && o.kind !== 'shockTotem') return result;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if ((!dr && !dc) || (o.kind === 'stormCrystal' && (!dr || !dc))) continue;
        const cell = { row: o.row + dr, column: o.column + dc };
        if (valid(cell) && active(cell)) result.push(cell);
    }
    return result;
}
export function seekerGoalKind(kind: FieldObstacleKind): FieldObstacleKind {
    return kind === 'treasuryKey' ? 'treasury' : kind === 'sandAmphoraFill' ? 'sandAmphora' : kind;
}
export function seekerCanCollect(o: FieldObstacle): boolean {
    return o.kind === 'seeds' || o.kind === 'fruitVine' ? o.value === 3 : o.value === 1 && [
        'crate', 'iceV2', 'moss', 'gemChest', 'sealedAmphora', 'sand', 'dinoEgg', 'turtle', 'coconut',
        'pearlShell', 'ancientStatue', 'rotatingDisc', 'glowingMushrooms', 'dinoCage', 'treasuryKey', 'ancientGolem', 'iceGuardian', 'regeneratingCrystal',
    ].includes(o.kind);
}
export type FrozenBonus = Readonly<{ cell: FieldCell; source: FieldCell }>;
export function isHazard(o: FieldObstacle): boolean {
    return o.kind === 'frostTotem' || o.kind === 'sandVortex' || o.kind === 'iceGuardian' || o.kind === 'magicVortex';
}
export function hazardCells(o: FieldObstacle, active: (p: FieldCell) => boolean): FieldCell[] {
    if (o.kind === 'iceGuardian') return fieldDirections.map((d) => fieldStep(o, d)).filter((p) => valid(p) && active(p));
    if (!isHazard(o) || !o.direction) return [];
    const dirs = o.kind === 'frostTotem' || o.kind === 'magicVortex' ? [o.direction, opposite(o.direction)] : [o.direction];
    return dirs.map((d) => fieldStep(o, d)).filter((p) => valid(p) && active(p));
}

/** V2 independent cell-bound model. The game owns animation, board moves and level goals.
 * A single impact contains the entire logical match/effect footprint. */
export class ObstacleField2508 {
    private readonly entries = new Map<string, FieldObstacle>();
    private readonly seen = new Set<string>();
    private readonly frozen = new Map<string, FrozenBonus & { kind: 'frostTotem' | 'iceGuardian' }>();
    private readonly releasedThisTurn = new Set<string>();
    private readonly damagedRegeneration = new Set<string>();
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
            const charging = o.kind === 'ancientAltar' || o.kind === 'magicCrystal' || o.kind === 'rayIdol' || o.kind === 'atlantisHeart' || o.kind === 'windTotem' || o.kind === 'seekerBird' || o.kind === 'stormCrystal' || o.kind === 'shockTotem' || o.kind === 'treasury' || o.kind === 'lightningOrb' || o.kind === 'waterAltar';
            const colored = o.kind === 'gemChest' || o.kind === 'magicCrystal' || o.kind === 'parrot' || o.kind === 'magicBarrier' || o.kind === 'prismCrystal' || o.kind === 'chameleon';
            if (o.kind === 'atlantisHeart') {
                const mask = o.runeMask ?? 0;
                if (!Number.isInteger(mask) || mask < 0 || mask > 6 || runeCount(mask) !== o.value ||
                    !heartRunes(o).every((r) => valid(r.cell) && this.active(r.cell) && !this.blockedByLegacy(r.cell)))
                    throw Error('Invalid Atlantis heart runes');
            } else if (o.runeMask !== undefined) throw Error('Unexpected rune mask');
            if (colored ? !o.color || !fieldColors.includes(o.color) : o.color !== undefined)
                throw Error('Invalid obstacle color');
            const directional = o.kind === 'rayIdol' || o.kind === 'windTotem' || o.kind === 'turtle' || o.kind === 'sandWorm' || o.kind === 'movingPlatform' || o.kind === 'movingGuardian' || o.kind === 'frostTotem' || o.kind === 'sandVortex' || o.kind === 'magicVortex';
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
            if (o.kind === 'treasury' || o.kind === 'treasuryKey') {
                if (!o.treasuryId || !/^[a-z0-9-]{1,32}$/.test(o.treasuryId)) throw Error('Invalid treasury link');
                if (o.kind === 'treasury') {
                    const mask = o.keyMask ?? 0;
                    if (!Number.isInteger(mask) || mask < 0 || mask > 6 || runeCount(mask) !== o.value || o.keyIndex !== undefined) throw Error('Invalid treasury mask');
                } else if (o.keyMask !== undefined || !Number.isInteger(o.keyIndex) || o.keyIndex! < 0 || o.keyIndex! > 2) throw Error('Invalid treasury key');
            } else if (o.treasuryId !== undefined || o.keyMask !== undefined || o.keyIndex !== undefined) throw Error('Unexpected treasury data');
            if (o.kind === 'pairedRune') {
                if (!o.pairId || !/^[a-z0-9-]{1,32}$/.test(o.pairId) || !Number.isInteger(o.pairGlyph) || o.pairGlyph! < 0 || o.pairGlyph! > 3) throw Error('Invalid paired rune link');
            } else if (o.pairId !== undefined || o.pairGlyph !== undefined) throw Error('Unexpected paired rune data');
            if (o.kind === 'regeneratingCrystal') {
                const wait = o.regenWait ?? 0;
                if (!Number.isInteger(wait) || wait < 0 || wait > 1 || (o.value === 3 && wait !== 0)) throw Error('Invalid crystal regeneration wait');
            } else if (o.regenWait !== undefined) throw Error('Unexpected regeneration wait');
            if ((o.kind === 'stormCrystal' || o.kind === 'shockTotem' || o.kind === 'lightningOrb' || o.kind === 'prismCrystal') && !strikeCells(o, this.active).length) throw Error('Empty device strike zone');
            const lower = charging ? 0 : 1;
            const upper = charging && o.kind !== 'seekerBird' ? limit - 1 : limit;
            if (!Number.isInteger(o.value) || o.value < lower || o.value > upper) throw Error('Invalid obstacle state');
            const slot = this.slot(o, o.kind);
            if (next.has(slot)) throw Error('Duplicate obstacle layer');
            next.set(slot, isHazard(o) ? { ...o, phase: o.phase ?? 'warning' } : o.kind === 'regeneratingCrystal' ? { ...o, regenWait: o.regenWait ?? 0 } : { ...o });
        }
        // A solid object cannot simultaneously contain a covered chip or another ground layer.
        for (const o of next.values())
            if (obstacleRule(o.kind).layer === 'solid' && (next.has(key(o) + ':cover') || next.has(key(o) + ':ground')))
                throw Error('Conflicting solid obstacle layers');
        for (const o of next.values())
            if (o.kind === 'atlantisHeart' && heartRunes(o).some((r) => next.has(key(r.cell) + ':solid') || next.has(key(r.cell) + ':cover')))
                throw Error('Atlantis rune cell blocked');
        const treasuries = new Map<string, FieldObstacle>();
        const keys = new Map<string, number>();
        for (const o of next.values()) {
            if (o.kind === 'treasury') {
                if (treasuries.has(o.treasuryId!)) throw Error('Duplicate treasury link');
                treasuries.set(o.treasuryId!, o);
            } else if (o.kind === 'treasuryKey') {
                const bit = 1 << o.keyIndex!, mask = keys.get(o.treasuryId!) ?? 0;
                if (mask & bit) throw Error('Duplicate treasury key');
                keys.set(o.treasuryId!, mask | bit);
            }
        }
        for (const id of keys.keys()) if (!treasuries.has(id)) throw Error('Orphan treasury key');
        for (const [id, o] of treasuries) if ((keys.get(id) ?? 0) !== (7 ^ (o.keyMask ?? 0))) throw Error('Missing or already collected treasury key');
        const pairs = new Map<string, FieldObstacle[]>();
        const glyphs = new Set<number>();
        for (const o of next.values()) if (o.kind === 'pairedRune') {
            const members = pairs.get(o.pairId!) ?? []; members.push(o); pairs.set(o.pairId!, members);
        }
        for (const members of pairs.values()) {
            if (members.length !== 2 || members[0].pairGlyph !== members[1].pairGlyph || members.every((o) => o.value === 2)) throw Error('Invalid paired rune members');
            const glyph = members[0].pairGlyph!;
            if (glyphs.has(glyph)) throw Error('Duplicate paired rune glyph');
            glyphs.add(glyph);
        }
        this.entries.clear();
        for (const [slot, o] of next) this.entries.set(slot, o);
        this.seen.clear();
        this.frozen.clear();
        this.releasedThisTurn.clear();
        this.damagedRegeneration.clear();
    }
    public snapshot(): FieldObstacle[] {
        return [...this.entries.values()].map((o) => ({ ...o }));
    }
    public isBlocked(p: FieldCell) {
        return this.blockedByLegacy(p) || this.entries.has(key(p) + ':solid') || this.entries.has(key(p) + ':cover');
    }
    public hasChain(p: FieldCell): boolean { return this.entries.get(key(p) + ':cover')?.kind === 'reinforcedChain'; }
    /** An intact two-layer vessel reserves its carrier until the shell is broken. */
    public hasAmphoraShell(p: FieldCell): boolean { return this.entries.get(key(p) + ':solid')?.kind === 'sandAmphora'; }
    public hasTrap(p: FieldCell): boolean {
        return this.entries.get(key(p) + ':ground')?.kind === 'magicTrap';
    }
    /** A trap is not a wall for ordinary chips; a live special reserves its cell. */
    public isHeld(p: FieldCell, hasBonus: boolean): boolean {
        return hasBonus && (this.hasTrap(p) || this.hasChain(p) || this.frozen.has(key(p)));
    }
    public frozenBonuses(): FrozenBonus[] {
        return [...this.frozen.values()].map((f) => ({ cell: { ...f.cell }, source: { ...f.source } }));
    }
    public frozenKind(p: FieldCell): 'frostTotem' | 'iceGuardian' | undefined { return this.frozen.get(key(p))?.kind; }
    public warningCells(): { cell: FieldCell; kind: 'frostTotem' | 'sandVortex' | 'iceGuardian' | 'magicVortex'; source: FieldCell }[] {
        return this.snapshot().flatMap((o) =>
            isHazard(o) && o.phase === 'warning'
                ? hazardCells(o, this.active).filter(cell => o.kind !== 'magicVortex' || this.bareForVortex(cell)).map((cell) => ({
                      cell,
                      kind: o.kind as 'frostTotem' | 'sandVortex' | 'iceGuardian' | 'magicVortex',
                      source: { row: o.row, column: o.column },
                  }))
                : [],
        );
    }
    /** Never take a chip attached to another obstacle or reserved cover. */
    public bareForVortex(p: FieldCell): boolean {
        return valid(p) && this.active(p) && !this.isBlocked(p) && ![...this.entries.values()].some(o => key(o) === key(p));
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
                    kind: f.kind,
                    action: 'thaw',
                    before: 1,
                    after: 0,
                });
            }
        return changes;
    }
    /** A settled, accepted move expires the old ice, then resolves only
     * explicitly warned cells. Reserved targets cannot be claimed twice. */
    public advanceHazards(canAffect: (p: FieldCell) => boolean, canPullCommon: (p: FieldCell) => boolean = () => false): FieldChange[] {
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
            const direction = o.kind === 'magicVortex' && !warning ? fieldDirections[(fieldDirections.indexOf(o.direction!) + 3) % 4] : o.direction;
            this.entries.set(this.slot(o, o.kind), { ...o, ...(direction ? { direction } : {}), phase: warning ? 'cooldown' : 'warning' });
            result.push({
                cell,
                kind: o.kind,
                action: 'phase',
                before: o.value,
                after: o.value,
                direction,
            });
            if (!warning) continue;
            for (const target of hazardCells(o, this.active)) {
                const k = key(target);
                if (claimed.has(k) || this.isBlocked(target) || this.isHeld(target, true) ||
                    (o.kind === 'magicVortex' ? !this.bareForVortex(target) || !canPullCommon(target) : !canAffect(target)))
                    continue;
                claimed.add(k);
                if (o.kind === 'frostTotem' || o.kind === 'iceGuardian') {
                    this.frozen.set(k, { cell: target, source: cell, kind: o.kind });
                    result.push({ cell: target, source: cell, kind: o.kind, action: 'freeze', before: 0, after: 1 });
                } else result.push({ cell: target, source: cell, kind: o.kind, action: 'absorb', before: 1, after: 0 });
            }
        }
        return result;
    }
    /** Camouflage changes on the settled-turn clock, never on a real-time timer or cascade. */
    public advanceCamouflage(): FieldChange[] {
        const changes: FieldChange[] = [];
        for (const o of this.snapshot()) if (o.kind === 'chameleon') {
            const color = fieldColors[(fieldColors.indexOf(o.color!) + 1) % fieldColors.length];
            this.entries.set(this.slot(o,o.kind),{...o,color});
            changes.push({cell:{row:o.row,column:o.column},kind:o.kind,before:o.value,after:o.value,action:'phase',color});
        }
        return changes;
    }
    /** Once per accepted settled player move: two whole undamaged moves restore one HP, not a cascade or animation tick. */
    public advanceRegeneration(): FieldChange[] {
        const result: FieldChange[] = [];
        for (const o of this.snapshot()) if (o.kind === 'regeneratingCrystal' && o.value < 3 && !this.damagedRegeneration.has(key(o))) {
            const heal = (o.regenWait ?? 0) === 1, after = o.value + (heal ? 1 : 0), regenWait = heal ? 0 : 1;
            this.entries.set(this.slot(o, o.kind), { ...o, value: after, regenWait });
            result.push({ cell: { row: o.row, column: o.column }, kind: o.kind, before: o.value, after, action: heal ? 'regenerate' : 'phase', regenWait });
        }
        this.damagedRegeneration.clear();
        return result;
    }
    public isMatchableCover(p: FieldCell) {
        const o = this.entries.get(key(p) + ':cover');
        return !!o && obstacleRule(o.kind).matchesThrough;
    }
    public waterCount() {
        return [...this.entries.values()].filter((o) => o.kind === 'magicWater').length;
    }
    /** Pass the live board's normal-chip availability check. Each mover can only
     * use its advertised step; occupied-at-start cells and new reservations stay unavailable. */
    public advanceTurtles(canEnter: (from: FieldCell, to: FieldCell, kind: FieldObstacleKind) => boolean): FieldChange[] {
        const occupied = new Set(this.snapshot().map(key));
        const result: FieldChange[] = [];
        for (const o of this.snapshot()) {
            if ((o.kind !== 'turtle' && o.kind !== 'sandWorm' && o.kind !== 'movingPlatform' && o.kind !== 'movingGuardian') || !o.direction) continue;
            const from = { row: o.row, column: o.column },
                to = fieldStep(from, o.direction);
            if (!valid(to) || !this.active(to) || occupied.has(key(to)) || this.isBlocked(to) || (o.kind === 'movingPlatform' && this.isBlocked(from)) || !canEnter(from, to, o.kind)) {
                const direction = o.kind === 'movingGuardian' ? fieldDirections[(fieldDirections.indexOf(o.direction) + 3) % 4] : opposite(o.direction);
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
    /** A uniquely linked key updates only its own treasury, even in a multi-key match. */
    private collectKey(o: FieldObstacle): FieldChange[] {
        const owner = this.snapshot().find((t) => t.kind === 'treasury' && t.treasuryId === o.treasuryId);
        if (!owner || o.keyIndex === undefined || (owner.keyMask ?? 0) & (1 << o.keyIndex)) return [];
        const keyMask = (owner.keyMask ?? 0) | (1 << o.keyIndex), after = runeCount(keyMask);
        const cell = { row: o.row, column: o.column }, ownerCell = { row: owner.row, column: owner.column };
        this.entries.delete(this.slot(o, o.kind));
        if (after === 3) this.entries.delete(this.slot(owner, owner.kind));
        else this.entries.set(this.slot(owner, owner.kind), { ...owner, value: after, keyMask });
        return [
            { cell, kind: 'treasuryKey', before: 1, after: 0, action: 'key', keyIndex: o.keyIndex },
            { cell: ownerCell, kind: 'treasury', before: owner.value, after, action: after === 3 ? 'collect' : 'charge', keyMask, source: cell },
        ];
    }
    public wormTrails(): { cell: FieldCell; origin: FieldCell }[] {
        const occupied = new Set(this.snapshot().map(key));
        return this.snapshot().filter((o) => o.kind === 'sandWorm' && !!o.direction).flatMap((o) => {
            const cell = fieldStep(o, o.direction!);
            return valid(cell) && this.active(cell) && !occupied.has(key(cell)) && !this.isBlocked(cell) ? [{ cell, origin: { row: o.row, column: o.column } }] : [];
        });
    }
    public markedStrikes(): { cell: FieldCell; origin: FieldCell; kind: 'stormCrystal' | 'shockTotem' | 'lightningOrb' | 'prismCrystal' }[] {
        const marks: { cell: FieldCell; origin: FieldCell; kind: 'stormCrystal' | 'shockTotem' | 'lightningOrb' | 'prismCrystal' }[] = [];
        for (const o of this.snapshot()) if (o.kind === 'stormCrystal' || o.kind === 'shockTotem' || o.kind === 'lightningOrb' || o.kind === 'prismCrystal')
            for (const cell of strikeCells(o, this.active)) marks.push({ cell, origin: { row: o.row, column: o.column }, kind: o.kind });
        return marks;
    }
    public readySeekers(): FieldObstacle[] {
        return this.snapshot().filter((o) => o.kind === 'seekerBird' && o.value === 3);
    }
    public seekerTarget(origin: FieldCell, useful: (kind: FieldObstacleKind) => boolean, eligible: (o: FieldObstacle) => boolean): FieldObstacle | undefined {
        if (!this.readySeekers().some((o) => key(o) === key(origin))) return undefined;
        return this.snapshot().filter((o) => seekerCanCollect(o) && useful(seekerGoalKind(o.kind)) && eligible(o))
            .sort((a, b) => dist(origin, a) - dist(origin, b) || a.row - b.row || a.column - b.column || a.kind.localeCompare(b.kind))[0];
    }
    /** Exact-object collection, never a fabricated pop, bonus activation or extra chip goal. */
    public completeSeeker(origin: FieldCell, target: FieldObstacle): FieldChange[] {
        const bird = this.entries.get(this.slot(origin, 'seekerBird'));
        const o = this.entries.get(this.slot(target, target.kind));
        if (!bird || bird.kind !== 'seekerBird' || bird.value !== 3 || !o || o.kind !== target.kind || !seekerCanCollect(o) ||
            o.treasuryId !== target.treasuryId || o.keyIndex !== target.keyIndex) return [];
        let result: FieldChange[];
        if (o.kind === 'treasuryKey') result = this.collectKey(o);
        else {
            this.entries.delete(this.slot(o, o.kind));
            result = [...(o.kind === 'iceGuardian' ? this.thaw((f) => key(f.source) === key(o)) : []), { cell: { row: o.row, column: o.column }, kind: o.kind, before: o.value, after: 0, action: 'collect', color: o.color, direction: o.direction }];
        }
        if (!result.length) return [];
        this.entries.set(this.slot(bird, bird.kind), { ...bird, value: 0 });
        return [{ cell: { row: bird.row, column: bird.column }, kind: 'seekerBird', before: 3, after: 0, action: 'seek', source: { row: o.row, column: o.column } }, ...result];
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
        const blockedRunes = new Set(before.filter((o) => (o.kind === 'pairedRune' || o.kind === 'sandAmphoraFill' || o.kind === 'magma' || o.kind === 'movingPlatform') && this.isBlocked(o)).map(key));
        const hasWater = (p: FieldCell) => before.some((o) => o.kind === 'magicWater' && key(o) === key(p));
        const spread = special ? !!event.origin && hasWater(event.origin) : targets.some(hasWater);
        // Eligibility is a snapshot: a cell freed by this same event does not also acquire water.
        const canSpread = targets.filter((p) => !this.isBlocked(p) && !this.entries.has(key(p) + ':ground'));
        // Water cannot overwrite an obstacle present before this event, even if the same event clears it.
        const occupiedAtStart = new Set(before.map(key));
        const bareAtStart = new Set(before.filter(o => o.kind === 'waterAltar').flatMap(o => fieldDirections.map(d => fieldStep(o,d))).filter(p => valid(p) && this.active(p) && !occupiedAtStart.has(key(p)) && !this.isBlocked(p)).map(key));
        const result: FieldChange[] = special ? this.thaw((f) => targets.some((p) => key(p) === key(f.cell))) : [];
        for (const o of before) {
            if (o.kind === 'magicWater' || o.kind === 'treasury') continue;
            if (o.kind === 'treasuryKey') {
                if (targets.some((p) => dist(o, p) === 0)) result.push(...this.collectKey(o));
                continue;
            }
            if (o.kind === 'waterAltar') {
                if (special || !targets.some(p => dist(p,o) === 1)) continue;
                const cell = { row:o.row, column:o.column }, after = o.value + 1;
                if (after < 3) {
                    this.entries.set(this.slot(o,o.kind), {...o,value:after});
                    result.push({cell,kind:o.kind,before:o.value,after,action:'charge'});
                } else {
                    this.entries.delete(this.slot(o,o.kind));
                    result.push({cell,kind:o.kind,before:o.value,after:3,action:'flood'});
                    for (const p of fieldDirections.map(d => fieldStep(o,d))) if (bareAtStart.has(key(p)) && !this.entries.has(key(p)+':ground') && !this.isBlocked(p)) {
                        this.entries.set(this.slot(p,'magicWater'),{...p,kind:'magicWater',value:1});
                        result.push({cell:p,kind:'magicWater',before:0,after:1,action:'spread',source:cell});
                    }
                }
                continue;
            }
            if (o.kind === 'prismCrystal') {
                if (special || !targets.some(p => dist(p,o) === 1)) continue;
                const cell = { row:o.row,column:o.column };
                if (event.color !== o.color) {
                    result.push({cell,kind:o.kind,before:o.value,after:o.value,action:'reject',color:o.color});
                    continue;
                }
                const after=o.value-1, color=fieldColors[(fieldColors.indexOf(o.color!) + 1) % fieldColors.length];
                if (after === 0) this.entries.delete(this.slot(o,o.kind));
                else this.entries.set(this.slot(o,o.kind),{...o,value:after,color});
                result.push({cell,kind:o.kind,before:o.value,after,action:after===0?'refract':'damage',color:after===0?o.color:color});
                continue;
            }
            if (o.kind === 'movingGuardian' && !special) {
                const front=fieldStep(o,o.direction!);
                if (!targets.some(p => dist(o,p)===1 && key(p)!==key(front))) continue;
            }
            if (o.kind === 'sandAmphoraFill') {
                if (special || blockedRunes.has(key(o)) || !targets.some((p) => dist(o, p) === 0)) continue;
                this.entries.delete(this.slot(o, o.kind));
                result.push({ cell: { row: o.row, column: o.column }, kind: o.kind, before: 1, after: 0, action: 'collect' });
                continue;
            }
            if (o.kind === 'sandAmphora') {
                if ((special && event.confirmedSpecial === false) || !targets.some((p) => acceptsObstacleImpact(o.kind, dist(o, p), special))) continue;
                const cell = { row: o.row, column: o.column }, after = o.value - 1;
                if (after > 0) {
                    this.entries.set(this.slot(o, o.kind), { ...o, value: after });
                    result.push({ cell, kind: o.kind, before: o.value, after, action: 'damage' });
                } else {
                    this.entries.delete(this.slot(o, o.kind));
                    this.entries.set(this.slot(o, 'sandAmphoraFill'), { ...cell, kind: 'sandAmphoraFill', value: 1 });
                    result.push({ cell, kind: o.kind, before: o.value, after, action: 'reveal' });
                    result.push({ cell, kind: 'sandAmphoraFill', before: 0, after: 1, action: 'expose' });
                }
                continue;
            }
            if (o.kind === 'pairedRune') {
                if (special || o.value !== 1 || blockedRunes.has(key(o)) || !targets.some((p) => dist(o, p) === 0)) continue;
                const cell = { row: o.row, column: o.column };
                const peer = [...this.entries.values()].find((r) => r.kind === 'pairedRune' && r.pairId === o.pairId && key(r) !== key(o));
                if (!peer) continue;
                const source = { row: peer.row, column: peer.column };
                if (peer.value === 2) {
                    this.entries.delete(this.slot(peer, peer.kind)); this.entries.delete(this.slot(o, o.kind));
                    result.push({ cell: source, kind: o.kind, before: 2, after: 0, action: 'pair-release', pairGlyph: o.pairGlyph });
                    result.push({ cell, kind: o.kind, before: 1, after: 0, action: 'collect', pairGlyph: o.pairGlyph, source });
                } else {
                    this.entries.set(this.slot(o, o.kind), { ...o, value: 2 });
                    result.push({ cell, kind: o.kind, before: 1, after: 2, action: 'charge', pairGlyph: o.pairGlyph, source });
                }
                continue;
            }
            if (o.kind === 'seekerBird' || o.kind === 'stormCrystal' || o.kind === 'shockTotem' || o.kind === 'lightningOrb') {
                const storm = o.kind === 'stormCrystal';
                if ((storm && (event.confirmedSpecial === false || event.device)) || !targets.some((p) => acceptsObstacleImpact(o.kind, dist(o, p), special))) continue;
                if (o.kind === 'seekerBird' && o.value === 3) continue;
                const charged = o.value + 1, fired = charged === 3 && o.kind !== 'seekerBird';
                const after = fired ? 0 : charged;
                this.entries.set(this.slot(o, o.kind), { ...o, value: after });
                result.push({ cell: { row: o.row, column: o.column }, kind: o.kind, before: o.value, after, action: fired ? (storm ? 'storm' : o.kind === 'lightningOrb' ? 'lightning' : 'shock') : 'charge' });
                continue;
            }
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
            if (o.kind === 'seeds' || o.kind === 'fruitVine') {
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
            if (special && event.confirmedSpecial === false && ['sarcophagus', 'ancientGolem', 'iceGuardian', 'reinforcedChain', 'sandWorm', 'regeneratingCrystal', 'magicBarrier', 'magma', 'movingPlatform', 'movingGuardian', 'chameleon', 'magicVortex'].includes(o.kind)) continue;
            if ((o.kind === 'magma' || o.kind === 'movingPlatform') && !special && blockedRunes.has(key(o))) continue;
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
                ((o.kind === 'gemChest' || o.kind === 'magicBarrier' || o.kind === 'chameleon' || crystal) && ((!special && event.color !== o.color) || (crystal && special)))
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
            else this.entries.set(slot, { ...o, value: after, ...(isHazard(o) ? { phase: 'cooldown' as const } : {}), ...(o.kind === 'regeneratingCrystal' ? { regenWait: 0 } : {}) });
            if (o.kind === 'regeneratingCrystal') this.damagedRegeneration.add(key(o));
            if (o.kind === 'frostTotem' || o.kind === 'iceGuardian') result.push(...this.thaw((f) => key(f.source) === key(o)));
            if ((o.kind === 'magicTrap' || o.kind === 'reinforcedChain') && after === 0) this.releasedThisTurn.add(key(cell));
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
                if (this.entries.has(key(p) + ':ground')) continue;
                this.entries.set(this.slot(p, 'magicWater'), { ...p, kind: 'magicWater', value: 1 });
                result.push({ cell: { ...p }, kind: 'magicWater', before: 0, after: 1, action: 'spread' });
            }
        return result;
    }
}

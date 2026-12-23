import {
    ObstacleField2508,
    fieldColorForChip,
    fieldRay,
    hazardCells,
    strikeCells,
    seekerGoalKind,
    type FieldDirection,
    type FieldColor,
    type FieldCell,
    type FieldChange,
    type FieldObstacle,
    type FieldObstacleKind,
} from './ObstacleField2508';

export const obstaclePreviewModes = [
    'crate',
    'water',
    'moss',
    'ice',
    'altar',
    'mixed',
    'chest',
    'amphora',
    'crystal',
    'sand',
    'mixed2',
    'idol',
    'egg',
    'turtle',
    'coconut',
    'mixed3',
    'trap',
    'frost',
    'vortex',
    'pearl',
    'mixed4',
    'parrot',
    'seeds',
    'statue',
    'heart',
    'mixed5',
    'disc',
    'mushrooms',
    'cage',
    'wind',
    'mixed6',
    'seeker',
    'storm',
    'shock',
    'treasury',
    'mixed7',
    'vine',
    'sarcophagus',
    'golem',
    'guardian',
    'mixed8',
    'runes',
    'chains',
    'worm',
    'lightning',
    'mixed9',
    'magma',
    'regeneration',
    'sandamphora',
    'barrier',
    'mixed10',
    'platform',
    'wateraltar',
    'prism',
    'patrol',
    'mixed11',
    'chameleon',
    'magicvortex',
    'mixed12',
] as const;
export type ObstaclePreviewMode = (typeof obstaclePreviewModes)[number];
export const obstaclePreviewLabels: Record<ObstaclePreviewMode, string> = {
    crate: 'Ящики',
    water: 'Волшебная вода',
    moss: 'Мох',
    ice: 'Лёд',
    altar: 'Алтарь',
    mixed: 'Смешанное поле',
    chest: 'Сундуки с самоцветами',
    amphora: 'Запечатанные амфоры',
    crystal: 'Магические кристаллы',
    sand: 'Песок',
    mixed2: 'Смешанное поле II',
    idol: 'Луч древнего идола',
    egg: 'Яйца динозавров',
    turtle: 'Черепахи',
    coconut: 'Кокосы',
    mixed3: 'Смешанное поле III',
    trap: 'Магические ловушки',
    frost: 'Морозные тотемы',
    vortex: 'Песчаные воронки',
    pearl: 'Жемчужные раковины',
    mixed4: 'Смешанное поле IV',
    parrot: 'Попугаи',
    seeds: 'Семена',
    statue: 'Древние статуи',
    heart: 'Сердце Атлантиды',
    mixed5: 'Смешанное поле V',
    disc: 'Вращающиеся диски',
    mushrooms: 'Светящиеся грибы',
    cage: 'Динозавры в клетках',
    wind: 'Ветряные тотемы',
    mixed6: 'Смешанное поле VI',
    seeker: 'Птица-искатель',
    storm: 'Грозовые кристаллы',
    shock: 'Ударные тотемы',
    treasury: 'Сокровищница',
    mixed7: 'Смешанное поле VII',
    vine: 'Плодоносящая лиана',
    sarcophagus: 'Саркофаги',
    golem: 'Древние големы',
    guardian: 'Ледяные стражи',
    mixed8: 'Смешанное поле VIII',
    runes: 'Парные руны',
    chains: 'Усиленные цепи',
    worm: 'Песчаные черви',
    lightning: 'Шары молний',
    mixed9: 'Смешанное поле IX',
    magma: 'Магма',
    regeneration: 'Восстанавливающиеся кристаллы',
    sandamphora: 'Песчаные амфоры',
    barrier: 'Магические барьеры',
    mixed10: 'Смешанное поле X',
    platform: 'Движущиеся платформы',
    wateraltar: 'Водные алтари',
    prism: 'Кристаллы-призмы',
    patrol: 'Подвижные стражи',
    mixed11: 'Смешанное поле XI',
    chameleon: 'Хамелеоны',
    magicvortex: 'Магические вихри',
    mixed12: 'Смешанное поле XII',
};
const key = (p: FieldCell) => p.row + ':' + p.column;
const object = (
    kind: FieldObstacleKind,
    row: number,
    column: number,
    value: number,
    color?: FieldColor,
    direction?: FieldDirection,
): FieldObstacle => ({
    kind,
    row,
    column,
    value,
    ...(color ? { color } : {}),
    ...(direction ? { direction } : {}),
});
export function validObstaclePreview(value: unknown): ObstaclePreviewMode | undefined {
    return obstaclePreviewModes.find((mode) => mode === value);
}
export const v2Goal = (kind: FieldObstacleKind) => 'obstacle-v2-' + kind;
export function v2GoalKind(name: string): FieldObstacleKind | undefined {
    return (
        [
            'crate',
            'magicWater',
            'moss',
            'iceV2',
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
            'stormCrystal',
            'shockTotem',
            'treasury',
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
            'magicBarrier',
            'movingPlatform',
            'waterAltar',
            'prismCrystal',
            'movingGuardian',
            'chameleon',
            'magicVortex',
        ] as const
    ).find((kind) => v2Goal(kind) === name);
}
export function obstaclePreview(mode: ObstaclePreviewMode) {
    const crates = [object('crate', 3, 1, 1), object('crate', 5, 1, 2), object('crate', 5, 5, 3)];
    const water = [object('magicWater', 4, 2, 1), object('magicWater', 4, 3, 1)];
    const moss = [object('moss', 6, 2, 1), object('moss', 6, 3, 2), object('moss', 6, 4, 2)];
    const ice = [object('iceV2', 3, 2, 1), object('iceV2', 4, 4, 2), object('iceV2', 5, 2, 2)];
    const altar = [object('ancientAltar', 2, 3, 0)];
    const chest = [object('gemChest', 3, 2, 3, 'coral'), object('gemChest', 5, 4, 3, 'aqua')];
    const amphora = [
        object('sealedAmphora', 3, 1, 1),
        object('sealedAmphora', 5, 1, 2),
        object('sealedAmphora', 5, 5, 3),
    ];
    const crystal = [object('magicCrystal', 2, 3, 0, 'leaf'), object('magicCrystal', 6, 3, 0, 'gold')];
    const sand = [object('sand', 7, 2, 1), object('sand', 7, 3, 2), object('sand', 7, 4, 2)];
    const idol = [object('rayIdol', 2, 1, 0, undefined, 'right'), object('rayIdol', 5, 5, 0, undefined, 'left')];
    const egg = [object('dinoEgg', 3, 1, 1), object('dinoEgg', 5, 1, 2), object('dinoEgg', 5, 5, 3)];
    const turtle = [object('turtle', 3, 2, 3, undefined, 'right'), object('turtle', 6, 4, 2, undefined, 'left')];
    const coconut = [object('coconut', 3, 1, 1), object('coconut', 5, 1, 2), object('coconut', 5, 5, 3)];
    const trap = [object('magicTrap', 4, 2, 1), object('magicTrap', 6, 4, 1)];
    const frost = [object('frostTotem', 3, 3, 2, undefined, 'right'), object('frostTotem', 6, 1, 1, undefined, 'up')];
    const vortex = [object('sandVortex', 4, 4, 2, undefined, 'left'), object('sandVortex', 7, 2, 1, undefined, 'up')];
    const pearl = [object('pearlShell', 3, 1, 2), object('pearlShell', 5, 1, 1), object('pearlShell', 5, 5, 2)];
    const parrot = [object('parrot', 3, 2, 3, 'coral'), object('parrot', 6, 4, 3, 'gold')];
    const seeds = [object('seeds', 5, 1, 1), object('seeds', 5, 3, 2), object('seeds', 6, 5, 3)];
    const statue = [object('ancientStatue', 3, 1, 3), object('ancientStatue', 5, 3, 2), object('ancientStatue', 5, 5, 1)];
    const heart = [object('atlantisHeart', 2, 2, 0), object('atlantisHeart', 6, 4, 0)];
    const disc = [object('rotatingDisc', 3, 2, 4), object('rotatingDisc', 6, 4, 2)];
    const mushrooms = [object('glowingMushrooms', 5, 1, 2), object('glowingMushrooms', 5, 3, 1), object('glowingMushrooms', 6, 5, 2)];
    const cage = [object('dinoCage', 2, 2, 3), object('dinoCage', 6, 4, 2)];
    const wind = [object('windTotem', 2, 1, 0, undefined, 'right'), object('windTotem', 6, 5, 0, undefined, 'left')];
    const seeker = [object('seekerBird', 2, 2, 0), object('seekerBird', 6, 4, 0)];
    const storm = [object('stormCrystal', 3, 2, 0), object('stormCrystal', 6, 4, 0)];
    const shock = [object('shockTotem', 3, 2, 0), object('shockTotem', 6, 4, 0)];
    const vault = (id: string, row: number, column: number, cells: readonly FieldCell[]): FieldObstacle[] => [
        { ...object('treasury', row, column, 0), treasuryId: id, keyMask: 0 },
        ...cells.map((p, keyIndex) => ({ ...object('treasuryKey', p.row, p.column, 1), treasuryId: id, keyIndex })),
    ];
    const vaultA = vault('atlantis-a', 5, 3, [{ row: 2, column: 1 }, { row: 4, column: 5 }, { row: 7, column: 2 }]);
    const vaultB = vault('atlantis-b', 2, 5, [{ row: 1, column: 4 }, { row: 6, column: 5 }, { row: 7, column: 4 }]);
    const vine = [object('fruitVine', 5, 1, 1), object('fruitVine', 5, 3, 2), object('fruitVine', 6, 5, 3)];
    const sarcophagus = [object('sarcophagus', 2, 2, 3), object('sarcophagus', 6, 4, 2)];
    const golem = [object('ancientGolem', 3, 2, 4), object('ancientGolem', 6, 4, 2)];
    const guardian = [object('iceGuardian', 3, 2, 3), object('iceGuardian', 6, 4, 2)];
    const runePair = (id: string, glyph: number, a: FieldCell, b: FieldCell): FieldObstacle[] => [a, b].map((p) => ({ ...p, kind: 'pairedRune', value: 1, pairId: id, pairGlyph: glyph }));
    const runeA = runePair('sun-pair', 0, { row: 2, column: 1 }, { row: 6, column: 5 });
    const runeB = runePair('tide-pair', 1, { row: 2, column: 5 }, { row: 6, column: 1 });
    const chains = [object('reinforcedChain', 3, 2, 3), object('reinforcedChain', 5, 4, 2), object('reinforcedChain', 6, 2, 1)];
    const worm = [object('sandWorm', 3, 2, 3, undefined, 'right'), object('sandWorm', 6, 4, 2, undefined, 'left')];
    const lightning = [object('lightningOrb', 3, 3, 0), object('lightningOrb', 6, 3, 0)];
    const magma = [object('magma', 5, 1, 3), object('magma', 5, 3, 2), object('magma', 6, 5, 1)];
    const regeneration = [object('regeneratingCrystal', 3, 2, 3), { ...object('regeneratingCrystal', 6, 4, 2), regenWait: 1 }];
    const sandamphora = [object('sandAmphora', 2, 2, 2), object('sandAmphora', 5, 4, 1), object('sandAmphoraFill', 7, 2, 1)];
    const chameleon = [object('chameleon', 3, 2, 3, 'leaf'), object('chameleon', 6, 4, 2, 'coral')];
    const magicvortex = [object('magicVortex', 3, 2, 3, undefined, 'right'), { ...object('magicVortex', 6, 4, 2, undefined, 'up'), phase: 'cooldown' as const }];
    const platform = [object('movingPlatform', 3, 1, 2, undefined, 'right'), object('movingPlatform', 6, 5, 1, undefined, 'left')];
    const wateraltar = [object('waterAltar', 3, 2, 0), object('waterAltar', 6, 4, 1)];
    const prism = [object('prismCrystal', 3, 2, 3, 'coral'), object('prismCrystal', 6, 4, 2, 'leaf')];
    const patrol = [object('movingGuardian', 3, 2, 3, undefined, 'right'), object('movingGuardian', 6, 4, 2, undefined, 'left')];
    const barrier = [object('magicBarrier', 3, 1, 3, 'coral'), object('magicBarrier', 3, 5, 2, 'aqua'), object('magicBarrier', 6, 1, 2, 'leaf'), object('magicBarrier', 6, 5, 1, 'gold')];
    const items = {
        crate: crates,
        water,
        moss,
        ice,
        altar,
        chest,
        amphora,
        crystal,
        sand,
        idol,
        egg,
        turtle,
        coconut,
        trap,
        frost,
        vortex,
        pearl,
        parrot,
        seeds,
        statue,
        heart,
        disc,
        mushrooms,
        cage,
        wind,
        seeker: [...seeker, object('pearlShell', 4, 1, 1), object('pearlShell', 6, 2, 2), object('seeds', 5, 5, 3)],
        storm,
        shock,
        treasury: [...vaultA, ...vaultB],
        vine,
        sarcophagus,
        golem,
        guardian,
        runes: [...runeA, ...runeB],
        chains,
        worm,
        lightning,
        magma,
        regeneration,
        sandamphora,
        barrier,
        platform,
        wateraltar,
        prism,
        patrol,
        chameleon,
        magicvortex,
        mixed12: [object('chameleon', 3, 2, 3, 'aqua'), object('magicVortex', 6, 4, 3, undefined, 'left')],
        mixed11: [object('movingPlatform', 6, 1, 2, undefined, 'right'), object('waterAltar', 3, 1, 0), object('prismCrystal', 3, 5, 3, 'aqua'), object('movingGuardian', 6, 5, 3, undefined, 'left')],
        mixed10: [object('magma', 6, 1, 2), object('regeneratingCrystal', 3, 2, 3), object('sandAmphora', 6, 4, 2), object('magicBarrier', 3, 5, 2, 'aqua')],
        mixed9: [...runeA, object('reinforcedChain', 4, 4, 3), object('sandWorm', 6, 2, 3, undefined, 'right'), object('lightningOrb', 3, 3, 0)],
        mixed8: [object('fruitVine', 6, 1, 2), object('sarcophagus', 2, 1, 3), object('ancientGolem', 5, 4, 3), object('iceGuardian', 3, 4, 3)],
        mixed7: [object('seekerBird', 1, 3, 0), object('stormCrystal', 3, 2, 0), object('shockTotem', 6, 4, 0), ...vaultA],
        mixed6: [disc[0], mushrooms[1], cage[1], wind[0]],
        mixed5: [parrot[1], seeds[0], object('ancientStatue', 7, 1, 3), heart[0]],
        mixed: [...crates, ...water, ...moss, ...altar],
        mixed2: [chest[0], crystal[1], amphora[0], amphora[2], ...sand],
        mixed3: [idol[0], egg[1], turtle[1], coconut[2]],
        mixed4: [trap[0], object('frostTotem', 2, 3, 2, undefined, 'right'), vortex[1], pearl[2]],
    }[mode];
    const kinds = [...new Set(items.filter((o) => o.kind !== 'treasuryKey' && o.kind !== 'seekerBird').map((o) => seekerGoalKind(o.kind)))];
    const goals = kinds.map((kind) => ({
        name: v2Goal(kind),
        count:
            kind === 'magicWater'
                ? 15
                : kind === 'ancientAltar'
                  ? 3
                  : kind === 'pairedRune' ? items.filter((o) => o.kind === kind).length / 2
                  : kind === 'sandAmphora' ? items.filter((o) => seekerGoalKind(o.kind) === kind).length
                  : kind === 'rayIdol' || kind === 'windTotem' || kind === 'stormCrystal' || kind === 'shockTotem' || kind === 'lightningOrb'
                    ? items.filter((o) => o.kind === kind).length * 2
                    : items.filter((o) => o.kind === kind).length,
    }));
    return {
        items,
        goals,
        moves: mode.startsWith('mixed') ? 35 : 28,
        title: obstaclePreviewLabels[mode],
    };
}
export const hazardPreviewModes: readonly ObstaclePreviewMode[] = ['trap', 'frost', 'vortex', 'pearl', 'mixed4', 'guardian', 'mixed8', 'chains', 'worm', 'mixed9', 'regeneration', 'sandamphora', 'mixed10', 'platform', 'patrol', 'mixed11', 'chameleon', 'magicvortex', 'mixed12'];
/** QA-only: put recognizable actual bonuses in advertised target cells, not fake visual chips.
 * Leave the second trap empty so natural falling/creation can be tested. */
export function hazardDemoBonuses(mode: ObstaclePreviewMode): { cell: FieldCell; name: string }[] {
    if (!hazardPreviewModes.includes(mode)) return [];
    const spec = obstaclePreview(mode);
    const result: { cell: FieldCell; name: string }[] = [];
    const firstTrap = spec.items.find((o) => o.kind === 'magicTrap');
    if (firstTrap) result.push({ cell: { row: firstTrap.row, column: firstTrap.column }, name: 'special-blast' });
    const chain = spec.items.find((o) => o.kind === 'reinforcedChain');
    if (chain) result.push({ cell: { row: chain.row, column: chain.column }, name: 'special-blast' });
    for (const o of spec.items) {
        if (o.kind !== 'frostTotem' && o.kind !== 'sandVortex' && o.kind !== 'iceGuardian') continue;
        const cells = hazardCells(o, activeCell).filter(
            (p) => !spec.items.some((s) => key(s) === key(p)) && !result.some((s) => key(s.cell) === key(p)),
        ).slice(0, o.kind === 'iceGuardian' ? 2 : 1);
        for (const cell of cells) result.push({ cell, name: o.kind === 'sandVortex' ? 'special-blast' : 'special-row' });
    }
    return result;
}
export function creditedGoal(change: FieldChange): string | undefined {
    return change.action === 'spread' ||
        change.action === 'artifact' ||
        change.action === 'beam' ||
        change.action === 'gust' ||
        change.action === 'storm' ||
        change.action === 'shock' ||
        change.action === 'lightning' ||
        change.action === 'flood' ||
        change.action === 'refract' ||
        change.action === 'collect' ||
        (change.action === 'damage' && change.after === 0)
        ? v2Goal(seekerGoalKind(change.kind))
        : undefined;
}

/** Bridge between real grouped match commits and per-cell special impacts.
 * Water targets are armed by an actual bonus plan and consumed only on confirmed hits. */
export type IdolRay = Readonly<{ origin: FieldCell; direction: FieldDirection; cells: FieldCell[] }>;
export type DeviceStrike = Readonly<{ origin: FieldCell; kind: 'stormCrystal' | 'shockTotem' | 'lightningOrb' | 'prismCrystal'; cells: FieldCell[] }>;
/** Rotate one step only inside the first unbroken corridor. Empty cells travel too. */
export function windShiftPlan<T>(cells: readonly FieldCell[], read: (p: FieldCell) => T | undefined): { from: FieldCell; to: FieldCell; payload: T }[] {
    const corridor: { cell: FieldCell; payload: T }[] = [];
    for (const cell of cells) {
        const payload = read(cell);
        if (payload === undefined) break;
        corridor.push({ cell, payload });
    }
    if (corridor.length < 2) return [];
    return corridor.map((entry, i) => ({ from: entry.cell, to: corridor[(i + 1) % corridor.length].cell, payload: entry.payload }));
}
const activeCell = (p: FieldCell) => p.row >= 0 && p.row < 9 && p.column >= 0 && p.column < 7;
export class ObstaclePreviewAdapter {
    public readonly field = new ObstacleField2508(activeCell);
    private readonly rays: IdolRay[] = [];
    private readonly gusts: IdolRay[] = [];
    private readonly strikes: DeviceStrike[] = [];
    private deviceDepth = 0;
    private generation = 0;
    private turnPending = false;
    private nextId = 0;
    private matchBatches = new WeakSet<Set<string>>();
    private hitBatches = new WeakMap<Set<string>, Set<string>>();
    private wetTargets = new Map<string, FieldCell>();
    public mode?: ObstaclePreviewMode;
    constructor(private readonly changes: (changes: FieldChange[]) => void) {}
    public reset(mode?: ObstaclePreviewMode) {
        this.mode = mode;
        this.generation++;
        this.deviceDepth = 0;
        this.nextId = 0;
        this.matchBatches = new WeakSet();
        this.hitBatches = new WeakMap();
        this.wetTargets.clear();
        this.rays.length = this.gusts.length = this.strikes.length = 0;
        this.turnPending = false;
        this.field.reset(mode ? obstaclePreview(mode).items : []);
    }
    private emit(changes: FieldChange[]) {
        for (const change of changes)
            if ((change.action === 'storm' && change.kind === 'stormCrystal') || (change.action === 'shock' && change.kind === 'shockTotem') || (change.action === 'lightning' && change.kind === 'lightningOrb') || (change.action === 'refract' && change.kind === 'prismCrystal'))
                this.strikes.push({ origin: change.cell, kind: change.kind, cells: strikeCells({ ...change.cell, kind: change.kind }, activeCell) });
            else if ((change.action === 'beam' || change.action === 'gust') && change.direction)
                (change.action === 'beam' ? this.rays : this.gusts).push({
                    origin: change.cell,
                    direction: change.direction,
                    cells: fieldRay(change.cell, change.direction, activeCell),
                });
        this.changes(changes);
    }
    public takeRays(): IdolRay[] {
        return this.rays.splice(0);
    }
    public takeGusts(): IdolRay[] {
        return this.gusts.splice(0);
    }
    public takeStrikes(): DeviceStrike[] { return this.strikes.splice(0); }
    public async withDeviceImpact(action: () => Promise<void>) {
        const generation = this.generation;
        this.deviceDepth++;
        try { await action(); } finally { if (generation === this.generation) this.deviceDepth--; }
    }
    public completeSeeker(origin: FieldCell, target: FieldObstacle) {
        if (this.mode) this.emit(this.field.completeSeeker(origin, target));
    }
    public beginTurn() {
        if (this.mode) this.turnPending = true;
    }
    public completeTurn(
        canEnter: (from: FieldCell, to: FieldCell, kind: FieldObstacleKind) => boolean,
        canAffect: (p: FieldCell) => boolean = () => false,
        canPullCommon: (p: FieldCell) => boolean = () => false,
    ): boolean {
        if (!this.mode || !this.turnPending) return false;
        this.turnPending = false;
        const changes = [...this.field.advanceTurtles(canEnter), ...this.field.advanceHazards(canAffect,canPullCommon), ...this.field.advanceRegeneration(), ...this.field.advanceCamouflage()];
        this.emit(changes);
        return changes.some((c) => c.action === 'move' || c.action === 'absorb');
    }
    public match(cells: readonly FieldCell[], batch: Set<string>, chipName?: string) {
        if (!this.mode || this.matchBatches.has(batch)) return;
        this.matchBatches.add(batch);
        this.emit(
            this.field.apply({ id: 'm' + ++this.nextId, type: 'match', cells, color: fieldColorForChip(chipName) }),
        );
    }
    public bonusPlan(origin: FieldCell, targets: readonly FieldCell[]) {
        if (!this.mode || !this.field.snapshot().some((o) => o.kind === 'magicWater' && key(o) === key(origin))) return;
        for (const target of targets) this.wetTargets.set(key(target), { ...origin });
    }
    public hit(p: FieldCell, special: boolean, batch?: Set<string>) {
        if (!this.mode || (!special && batch && this.matchBatches.has(batch))) return;
        if (batch) {
            let seen = this.hitBatches.get(batch);
            if (!seen) {
                seen = new Set();
                this.hitBatches.set(batch, seen);
            }
            if (seen.has(key(p))) return;
            seen.add(key(p));
        }
        const origin = special ? this.wetTargets.get(key(p)) : undefined;
        if (special) this.wetTargets.delete(key(p));
        // Single direct tool impact must not create a false match footprint.
        this.emit(this.field.apply({ id: 'h' + ++this.nextId, type: 'bonus', cells: [p], origin, confirmedSpecial: special, device: this.deviceDepth > 0 }));
    }
    public converted(p: FieldCell) {
        const origin = this.wetTargets.get(key(p));
        if (!origin || this.field.isBlocked(p)) return;
        this.wetTargets.delete(key(p));
        // Converting an exposed chip into a bonus can cover bare ground; it must not
        // damage an existing ground obstacle unless a later real impact hits it.
        if (this.field.snapshot().some((o) => key(o) === key(p))) return;
        this.emit(this.field.apply({ id: 'c' + ++this.nextId, type: 'bonus', cells: [p], origin }));
    }
    public finish() {
        this.wetTargets.clear();
        this.rays.length = this.gusts.length = this.strikes.length = 0;
        this.turnPending = false;
    }
    public priority(p: FieldCell, useful: (kind: FieldObstacleKind) => boolean) {
        return this.field
            .snapshot()
            .some(
                (o) =>
                    o.kind !== 'magicWater' &&
                    o.kind !== 'magicCrystal' &&
                    o.kind !== 'rayIdol' &&
                    o.kind !== 'windTotem' &&
                    o.kind !== 'seekerBird' &&
                    o.kind !== 'shockTotem' &&
                    o.kind !== 'lightningOrb' &&
                    o.kind !== 'prismCrystal' &&
                    o.kind !== 'waterAltar' &&
                    o.kind !== 'pairedRune' &&
                    o.kind !== 'sandAmphoraFill' &&
                    o.kind !== 'treasury' &&
                    o.kind !== 'parrot' &&
                    o.kind !== 'atlantisHeart' &&
                    ((o.kind !== 'seeds' && o.kind !== 'fruitVine') || o.value === 3) &&
                    key(o) === key(p) &&
                    useful(seekerGoalKind(o.kind)),
            )
            ? 150
            : 0;
    }
}

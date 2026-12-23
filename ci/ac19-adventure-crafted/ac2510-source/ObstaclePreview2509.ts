import {
    ObstacleField2508,
    fieldColorForChip,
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
};
const key = (p: FieldCell) => p.row + ':' + p.column;
const object = (
    kind: FieldObstacleKind,
    row: number,
    column: number,
    value: number,
    color?: FieldColor,
): FieldObstacle => ({
    kind,
    row,
    column,
    value,
    ...(color ? { color } : {}),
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
        mixed: [...crates, ...water, ...moss, ...altar],
        mixed2: [chest[0], crystal[1], amphora[0], amphora[2], ...sand],
    }[mode];
    const kinds = [...new Set(items.map((o) => o.kind))];
    const goals = kinds.map((kind) => ({
        name: v2Goal(kind),
        count: kind === 'magicWater' ? 15 : kind === 'ancientAltar' ? 3 : items.filter((o) => o.kind === kind).length,
    }));
    return { items, goals, moves: mode === 'mixed' || mode === 'mixed2' ? 35 : 28, title: obstaclePreviewLabels[mode] };
}
export function creditedGoal(change: FieldChange): string | undefined {
    return change.action === 'spread' ||
        change.action === 'artifact' ||
        change.action === 'collect' ||
        (change.action === 'damage' && change.after === 0)
        ? v2Goal(change.kind)
        : undefined;
}

/** Bridge between real grouped match commits and per-cell special impacts.
 * Water targets are armed by an actual bonus plan and consumed only on confirmed hits. */
export class ObstaclePreviewAdapter {
    public readonly field = new ObstacleField2508((p) => p.row >= 0 && p.row < 9 && p.column >= 0 && p.column < 7);
    private nextId = 0;
    private matchBatches = new WeakSet<Set<string>>();
    private hitBatches = new WeakMap<Set<string>, Set<string>>();
    private wetTargets = new Map<string, FieldCell>();
    public mode?: ObstaclePreviewMode;
    constructor(private readonly changes: (changes: FieldChange[]) => void) {}
    public reset(mode?: ObstaclePreviewMode) {
        this.mode = mode;
        this.nextId = 0;
        this.matchBatches = new WeakSet();
        this.hitBatches = new WeakMap();
        this.wetTargets.clear();
        this.field.reset(mode ? obstaclePreview(mode).items : []);
    }
    public match(cells: readonly FieldCell[], batch: Set<string>, chipName?: string) {
        if (!this.mode || this.matchBatches.has(batch)) return;
        this.matchBatches.add(batch);
        this.changes(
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
        this.changes(this.field.apply({ id: 'h' + ++this.nextId, type: 'bonus', cells: [p], origin }));
    }
    public converted(p: FieldCell) {
        const origin = this.wetTargets.get(key(p));
        if (!origin || this.field.isBlocked(p)) return;
        this.wetTargets.delete(key(p));
        // Converting an exposed chip into a bonus can cover bare ground; it must not
        // damage an existing ground obstacle unless a later real impact hits it.
        if (this.field.snapshot().some((o) => key(o) === key(p))) return;
        this.changes(this.field.apply({ id: 'c' + ++this.nextId, type: 'bonus', cells: [p], origin }));
    }
    public finish() {
        this.wetTargets.clear();
    }
    public priority(p: FieldCell, useful: (kind: FieldObstacleKind) => boolean) {
        return this.field
            .snapshot()
            .some((o) => o.kind !== 'magicWater' && o.kind !== 'magicCrystal' && key(o) === key(p) && useful(o.kind))
            ? 150
            : 0;
    }
}

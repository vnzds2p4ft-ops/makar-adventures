import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { obstacleRule } from '../match3/ObstacleRules2508';
import {
    creditedGoal,
    hazardDemoBonuses,
    hazardPreviewModes,
    windShiftPlan,
    ObstaclePreviewAdapter,
    type ObstaclePreviewMode,
    type IdolRay,
    type DeviceStrike,
} from '../match3/ObstaclePreview2509';
import {
    fieldChipForColor,
    heartRunes,
    seekerGoalKind,
    fieldStep,
    fieldDirections,
    type FieldDirection,
    type FieldChange,
    type FieldObstacle,
    type FieldCell,
    type FieldObstacleKind,
} from '../match3/ObstacleField2508';
import { rigidChipAlias } from './RigidChipArt';
import { surfaceTile44 } from './SurfaceLighting44';
import type { Match3Board } from '../match3/Match3Board';
import { v2Texture, v2RelicTexture, v2HazardTexture, v2RuneTexture, v2DiscTurnTexture, v2TreasuryTexture, v2TreasuryKeyTexture, v2SeekerFlightTexture, v2StrikeTexture, v2GuardianTexture, v2PairTexture, v2WormTrailTexture, v2RegeneratingTexture } from './ObstaclePreviewArt2509';
import { reducedEffects } from './PremiumEffects';

type Mark = { art: Container; badge?: Container; sprite?: Sprite };
type Crawl = { mark: Mark; elapsed: number; x: number; y: number; toX: number; toY: number };
type RayGlow = { art: Graphics; elapsed: number };
type SeekerFlight = { art: Sprite; marker: Graphics; elapsed: number; x: number; y: number; toX: number; toY: number; base: number; resolve: (arrived: boolean) => void };
type RelicFlight = { art: Sprite; elapsed: number; x: number; y: number; base: number };
type Motion = { mark: Mark; elapsed: number; fadeOut: boolean; water: boolean; duration: number; discTurn?: number };
type Particle = { art: Graphics; elapsed: number; dx: number; dy: number; life: number; x: number; y: number };
const markKey = (p: FieldCell, kind: FieldObstacleKind) => p.row + ':' + p.column + ':' + kind;
const colors: Record<FieldObstacleKind, number> = {
    crate: 0xb17742,
    iceV2: 0xa9e8f7,
    magicWater: 0x4adacc,
    moss: 0x74aa3e,
    ancientAltar: 0xe9c577,
    gemChest: 0xe3b75d,
    sealedAmphora: 0xe0a67d,
    magicCrystal: 0x5de0d5,
    sand: 0xeac080,
    rayIdol: 0x58d9af,
    dinoEgg: 0xe8c58e,
    turtle: 0x8ab348,
    coconut: 0xb87840,
    magicTrap: 0x60c2a2,
    frostTotem: 0x8bd8ff,
    sandVortex: 0xe8b458,
    pearlShell: 0xf3cbb0,
    parrot: 0xe59642,
    seeds: 0x82c44f,
    ancientStatue: 0x89949a,
    atlantisHeart: 0x59dacf,
    rotatingDisc: 0xe8ba60,
    glowingMushrooms: 0x81e5c7,
    dinoCage: 0x71b65a,
    windTotem: 0x9ce8e0,
    seekerBird: 0xe5b94a,
    stormCrystal: 0x83b8ff,
    shockTotem: 0xecc173,
    treasury: 0xe1b353,
    treasuryKey: 0xeccc6b,
    fruitVine: 0x83bd4e,
    sarcophagus: 0xc1ab7a,
    ancientGolem: 0x8cb09b,
    iceGuardian: 0xa1d9fa,
    pairedRune: 0x80ebdc,
    reinforcedChain: 0xc5aa82,
    sandWorm: 0xca8c41,
    lightningOrb: 0xb9a3ff,
    magma: 0xfc8b43,
    regeneratingCrystal: 0x79eed1,
    sandAmphora: 0xd7a160,
    sandAmphoraFill: 0xdab25e,
    magicBarrier: 0xa4c3ff,
    movingPlatform: 0xd9aa68,
    waterAltar: 0x66e2df,
    prismCrystal: 0xd1b3ff,
    movingGuardian: 0xccaa68,
    chameleon: 0x95c65e,
    magicVortex: 0x947bff,
};

/** Two render layers: ground art below live chips, solid/covers above. No new textures during hits. */
export class ObstaclePreviewLayer2509 extends Container {
    public readonly ground = new Container();
    public readonly adapter = new ObstaclePreviewAdapter((changes) => this.changes(changes));
    public onGoal?: (name: string, change: FieldChange) => void;
    public goalNeeded?: (kind: FieldObstacleKind) => boolean;
    private readonly marks = new Map<string, Mark>();
    private readonly motions: Motion[] = [];
    private readonly particles: Particle[] = [];
    private readonly relics: RelicFlight[] = [];
    private readonly rejections = new Map<Mark, number>();
    private readonly crawls: Crawl[] = [];
    private readonly rays: RayGlow[] = [];
    private readonly turns: Promise<unknown>[] = [];
    private readonly runeArt = new Map<string, Container>();
    private readonly strikeArt = new Map<string, Container>();
    private readonly seekerFlights: SeekerFlight[] = [];
    private readonly hazardArt = new Map<string, Container>();
    private heldCells = new Map<string, FieldCell>();
    private heldHitBatches = new WeakMap<Set<string>, Set<string>>();
    private hazardTick = 0;
    private warningElapsed = 0;
    constructor(private readonly board: Match3Board) {
        super();
        this.eventMode = this.ground.eventMode = 'none';
    }
    public get active() {
        return !!this.adapter.mode;
    }
    public reset(mode?: ObstaclePreviewMode) {
        this.clearArt();
        this.adapter.reset(mode);
    }
    private clearArt() {
        const all = new Set([...this.marks.values(), ...this.motions.map((m) => m.mark)]);
        for (const mark of all) mark.art.destroy({ children: true });
        for (const p of this.particles) p.art.destroy();
        for (const relic of this.relics) relic.art.destroy();
        for (const ray of this.rays) ray.art.destroy();
        this.crawls.length = this.rays.length = this.turns.length = 0;
        for (const art of this.hazardArt.values()) art.destroy({ children: true });
        this.hazardArt.clear();
        for (const art of this.runeArt.values()) art.destroy({ children: true });
        this.runeArt.clear();
        for (const art of this.strikeArt.values()) art.destroy({ children: true });
        this.strikeArt.clear();
        for (const flight of this.seekerFlights.splice(0)) {
            flight.art.destroy();
            flight.marker.destroy();
            flight.resolve(false);
        }
        this.heldCells.clear();
        this.heldHitBatches = new WeakMap();
        this.hazardTick = this.warningElapsed = 0;
        this.marks.clear();
        this.rejections.clear();
        this.motions.length = this.particles.length = this.relics.length = 0;
    }
    public refresh() {
        this.clearArt();
        for (const o of this.adapter.field.snapshot()) this.draw(o);
        for (const o of this.adapter.field.snapshot()) this.syncPiece(o);
        this.syncHazards(true);
        this.syncRunes();
        this.syncStrikeMarks();
    }
    private syncStrikeMarks() {
        const desired = new Set<string>();
        for (const mark of this.adapter.field.markedStrikes()) {
            const id = markKey(mark.cell, mark.kind) + ':' + mark.origin.row + ':' + mark.origin.column;
            desired.add(id);
            if (!this.strikeArt.has(id)) this.strikeArt.set(id, this.hazardMarker(mark.cell, v2StrikeTexture(mark.kind), colors[mark.kind], true, false));
        }
        for (const trail of this.adapter.field.wormTrails()) {
            const id = markKey(trail.cell, 'sandWorm') + ':' + trail.origin.row + ':' + trail.origin.column;
            desired.add(id);
            if (!this.strikeArt.has(id)) this.strikeArt.set(id, this.hazardMarker(trail.cell, v2WormTrailTexture(), colors.sandWorm, true, false));
        }
        for (const [id, art] of this.strikeArt) if (!desired.has(id)) { art.destroy({ children: true }); this.strikeArt.delete(id); }
    }
    private syncRunes() {
        const desired = new Set<string>();
        for (const heart of this.adapter.field.snapshot()) for (const r of heartRunes(heart)) {
            const id = markKey(heart, 'atlantisHeart') + ':' + r.bit + ':' + Number(r.charged);
            desired.add(id);
            if (!this.runeArt.has(id)) this.runeArt.set(id, this.hazardMarker(r.cell, v2RuneTexture(r.charged), r.charged ? 0x83ffe4 : 0xdcb45b, true, false));
        }
        for (const [id, art] of this.runeArt) if (!desired.has(id)) {
            art.destroy({ children: true });
            this.runeArt.delete(id);
        }
    }
    private get hasHazards() {
        const mode = this.adapter.mode;
        return !!mode && hazardPreviewModes.includes(mode);
    }
    private bonusAt(p: FieldCell): boolean {
        const type = this.board.getTypeByPosition(p);
        return type > 0 && !this.board.commonTypes.includes(type);
    }
    public isFrozen(p: FieldCell): boolean {
        return (
            this.adapter.field.isBlocked(p) ||
            (this.hasHazards && this.adapter.field.isHeld(p, true) && this.bonusAt(p))
        );
    }
    /** Once a bonus is released, duplicate cells in the same impact cannot also activate it. */
    public repeatHeldHit(p: FieldCell, batch?: Set<string>): boolean {
        if (!this.hasHazards || !batch) return false;
        const id = markKey(p, 'magicTrap');
        let hit = this.heldHitBatches.get(batch);
        if (hit?.has(id)) return true;
        if (this.adapter.field.hasChain(p) || this.adapter.field.hasAmphoraShell(p) || this.adapter.field.isHeld(p, this.bonusAt(p))) {
            if (!hit) {
                hit = new Set();
                this.heldHitBatches.set(batch, hit);
            }
            hit.add(id);
        }
        return false;
    }
    public seedHazardBonuses() {
        const mode = this.adapter.mode;
        if (!mode || !this.hasHazards) return;
        for (const { cell, name } of hazardDemoBonuses(mode)) {
            const type = Object.keys(this.board.typesMap)
                .map(Number)
                .find((t) => this.board.typesMap[t] === name);
            if (type !== undefined && this.board.commonTypes.includes(this.board.getTypeByPosition(cell)))
                this.board.grid[cell.row][cell.column] = type;
        }
    }
    private hazardMarker(p: FieldCell, texture: Texture | undefined, tint: number, ground: boolean, oneMove: boolean) {
        const art = new Container(),
            s = this.board.tileSize,
            pos = this.board.getViewPositionByGridPosition(p);
        art.eventMode = 'none';
        art.position.set(pos.x, pos.y);
        if (texture) {
            const sprite = new Sprite(texture);
            sprite.anchor.set(0.5);
            sprite.scale.set((s * 1.01) / Math.max(1, texture.width, texture.height));
            art.addChild(sprite);
        } else
            art.addChild(
                new Graphics()
                    .roundRect(-s * 0.45, -s * 0.45, s * 0.9, s * 0.9, 7)
                    .stroke({ color: tint, width: s * 0.055, alpha: 0.95 }),
            );
        if (oneMove)
            art.addChild(
                new Graphics()
                    .circle(0, s * 0.36, s * 0.09)
                    .fill({ color: 0xd8faff, alpha: 0.98 })
                    .stroke({ color: 0x3585b4, width: s * 0.022 }),
            );
        (ground ? this.ground : this).addChild(art);
        return art;
    }
    /** The cell is held logically immediately, even during gravity. Settle real
     * sprite locks only at checkpoints (do not interfere with active tweens). */
    public syncHazards(settled = false) {
        if (!this.hasHazards) return;
        const desired = new Set<string>(),
            held = new Map<string, FieldCell>();
        const add = (p: FieldCell, name: string, tex: Texture | undefined, color: number, ground = false) => {
            const id = p.row + ':' + p.column + ':' + name;
            desired.add(id);
            if (!this.hazardArt.has(id))
                this.hazardArt.set(id, this.hazardMarker(p, tex, color, ground, name === 'frozen'));
        };
        for (const w of this.adapter.field.warningCells())
            add(
                w.cell,
                w.kind + '-warning',
                w.kind === 'iceGuardian' ? v2GuardianTexture('warning') : v2HazardTexture(w.kind === 'frostTotem' ? 'frostWarning' : w.kind === 'magicVortex' ? 'vortexPullTarget' : 'vortexWarning'),
                w.kind === 'sandVortex' ? 0xe8b458 : w.kind === 'magicVortex' ? 0x947bff : 0x8bd8ff,
                true,
            );
        for (const o of this.adapter.field.snapshot())
            if (o.kind === 'magicTrap' && this.bonusAt(o)) {
                held.set(o.row + ':' + o.column, o);
                add(o, 'captured', v2Texture('magicTrap', 2), 0x60c2a2);
            }
        for (const f of this.adapter.field.frozenBonuses())
            if (this.bonusAt(f.cell)) {
                held.set(f.cell.row + ':' + f.cell.column, f.cell);
                add(f.cell, 'frozen', this.adapter.field.frozenKind(f.cell) === 'iceGuardian' ? v2GuardianTexture('freeze') : v2HazardTexture('freeze'), 0x8bd8ff);
            }
        for (const [id, art] of this.hazardArt)
            if (!desired.has(id)) {
                art.destroy({ children: true });
                this.hazardArt.delete(id);
            }
        if (settled) {
            for (const [id, p] of this.heldCells) if (!held.has(id)) this.syncPiece(p);
            for (const p of held.values()) this.syncPiece(p);
            this.heldCells = held;
        }
    }
    private syncPiece(p: FieldCell) {
        const piece = this.board.getPieceByPosition(p);
        if (!piece) return;
        const set = this.adapter.field.snapshot().filter((o) => o.row === p.row && o.column === p.column);
        const solid = set.some((o) => obstacleRule(o.kind).layer === 'solid');
        if (this.isFrozen(p)) {
            piece.visible = !solid;
            if (!piece.isLocked()) piece.lock();
        } else if (piece.isLocked()) {
            piece.visible = true;
            piece.unlock();
        }
    }
    private draw(o: FieldObstacle, register = true) {
        const art = new Container(),
            s = this.board.tileSize,
            p = this.board.getViewPositionByGridPosition(o);
        art.eventMode = 'none';
        art.position.set(p.x, p.y);
        const texture = o.kind === 'regeneratingCrystal' ? v2RegeneratingTexture(o.value, o.regenWait ?? 0) : o.kind === 'pairedRune' ? v2PairTexture(o.pairGlyph ?? 0, o.value) : o.kind === 'treasury' ? v2TreasuryTexture(o.keyMask ?? 0) : o.kind === 'treasuryKey' ? v2TreasuryKeyTexture(o.keyIndex ?? 0) : v2Texture(o.kind, o.value, o.color, o.direction, o.phase);
        const ground = obstacleRule(o.kind).layer === 'ground';
        let sprite: Sprite | undefined;
        if (texture) {
            sprite = new Sprite(texture);
            sprite.anchor.set(0.5);
            const scale = (s * 1.02) / Math.max(1, texture.width, texture.height);
            sprite.scale.set(scale);
            // Ground meshes were lit with the same fixed camera and fit inside the tile.
            sprite.y = ground ? 0 : -s * 0.035;
            art.addChild(sprite);
        } else {
            const g = new Graphics();
            const color = o.kind === 'pairedRune' ? [0xffc267, 0x80ebdc, 0xb4e77c, 0xed8fc9][o.pairGlyph ?? 0] : colors[o.kind];
            if (o.kind === 'pairedRune') {
                for (const side of [-1, 1]) {
                    g.circle(side * s * .33, side * s * .33, s * .125).fill({ color, alpha: o.value === 2 ? 1 : .62 }).stroke({ color: 0xeadcaa, width: s * .035 });
                    for (let i = 0; i <= (o.pairGlyph ?? 0); i++) g.circle(side * s * .33 + (i - (o.pairGlyph ?? 0) / 2) * s * .04, side * s * .33, s * .019).fill(0x243e46);
                }
            } else if (o.kind === 'iceV2' || o.kind === 'magicTrap' || o.kind === 'reinforcedChain')
                g.roundRect(-s * 0.44, -s * 0.44, s * 0.88, s * 0.88, 7).stroke({ color, width: s * 0.09, alpha: 0.9 });
            else
                g.roundRect(-s * 0.44, -s * 0.44, s * 0.88, s * 0.88, 7)
                    .fill({ color, alpha: ground ? 0.62 : 1 })
                    .stroke({ color: 0xffe1ac, width: s * 0.025, alpha: 0.75 });
            if (o.kind === 'ancientAltar' || o.kind === 'rayIdol' || o.kind === 'atlantisHeart' || o.kind === 'windTotem' || o.kind === 'seekerBird' || o.kind === 'stormCrystal' || o.kind === 'shockTotem' || o.kind === 'treasury' || o.kind === 'lightningOrb' || o.kind === 'waterAltar')
                for (let i = 0; i < 3; i++)
                    g.circle((i - 1) * s * 0.18, s * 0.12, s * 0.065).fill(i < o.value ? 0x41f3bd : 0x55462e);
            else if (o.kind !== 'magicWater' && o.kind !== 'pairedRune')
                for (let i = 0; i < o.value; i++)
                    g.circle((i - (o.value - 1) / 2) * s * 0.14, s * 0.33, s * 0.035).fill(0xffe1ad);
            if (o.kind === 'regeneratingCrystal' && o.value < 3) for (let i = 0; i < 2; i++) g.circle((i - .5) * s * .20, -s * .32, s * .066).fill(i < (o.regenWait ?? 0) ? 0x80ffcf : 0x435958);
            art.addChild(g);
        }
        // Stable owner mark: a key and its vault share the same distinct mark.
        if (o.treasuryId && register) {
            const owner = [...o.treasuryId].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 0);
            const x = o.kind === 'treasuryKey' ? s * .34 : -s * .32, y = o.kind === 'treasuryKey' ? s * .29 : -s * .30;
            const link = new Graphics().circle(x, y, s * .077)
                .fill([0x7aa8ff, 0xff8b9b, 0xaff9a0, 0xe8bbff][owner % 4])
                .stroke({ color: 0x473627, width: s * .028 });
            art.addChild(link);
        }
        let badge: Container | undefined;
        if (o.color && register) {
            badge = new Container();
            badge.y = o.kind === 'gemChest' ? -s * 0.28 : s * 0.38;
            const disc = new Graphics()
                .circle(0, 0, s * 0.17)
                .fill({ color: 0x302824, alpha: 0.94 })
                .stroke({ color: 0xf8d38c, width: s * 0.026 });
            badge.addChild(disc);
            const name = fieldChipForColor(o.color);
            const tex = Texture.from(rigidChipAlias(name) ?? surfaceTile44(name));
            const chip = new Sprite(tex);
            chip.anchor.set(0.5);
            chip.scale.set((s * 0.28) / Math.max(1, tex.width, tex.height));
            badge.addChild(chip);
            art.addChild(badge);
        }
        // Keep armor count legible even from the guardian's back and at small phone tile sizes.
        if ((o.kind === 'movingGuardian' || o.kind === 'chameleon' || o.kind === 'magicVortex') && register) {
            const armor = new Graphics();
            for (let i = 0; i < 3; i++) armor.circle((i - 1) * s * .15, s * .40, s * .048)
                .fill(i < o.value ? 0xffd07e : 0x454541).stroke({color:0x392c22,width:s*.018});
            art.addChild(armor);
        }
        if (o.direction && register && o.phase !== 'cooldown') {
            const color = o.kind === 'rayIdol' || o.kind === 'frostTotem' || o.kind === 'windTotem' ? 0x90fff0 : 0xffdf8a;
            art.addChild(this.directionArrow(o.direction, s, color));
            if (o.kind === 'frostTotem' || o.kind === 'magicVortex')
                art.addChild(
                    this.directionArrow(fieldDirections[(fieldDirections.indexOf(o.direction) + 2) % 4], s, color),
                );
        }
        (ground ? this.ground : this).addChild(art);
        const mark = { art, badge, sprite };
        if (register) this.marks.set(markKey(o, o.kind), mark);
        return mark;
    }
    /** Always point at the advertised next orthogonal cell, independent of camera angle. */
    private directionArrow(direction: FieldDirection, s: number, color: number) {
        const step = fieldStep({ row: 0, column: 0 }, direction);
        const g = new Graphics();
        g.moveTo(-s * 0.1, -s * 0.1)
            .lineTo(s * 0.02, -s * 0.1)
            .lineTo(s * 0.02, -s * 0.19)
            .lineTo(s * 0.2, 0)
            .lineTo(s * 0.02, s * 0.19)
            .lineTo(s * 0.02, s * 0.1)
            .lineTo(-s * 0.1, s * 0.1)
            .lineTo(-s * 0.1, -s * 0.1)
            .fill({ color, alpha: 0.96 })
            .stroke({ color: 0x2c4a33, width: s * 0.027 });
        g.rotation = Math.atan2(step.row, step.column);
        g.position.set(step.column * s * 0.3, step.row * s * 0.3);
        return g;
    }
    private canTurtleEnter(from: FieldCell, to: FieldCell, kind: FieldObstacleKind): boolean {
        const a = this.board.getPieceByPosition(from),
            b = this.board.getPieceByPosition(to);
        return (
            !!a &&
            !!b &&
            (kind === 'movingPlatform' ? !a.isLocked() && !this.board.isFrozen?.(from) && !this.board.isProtectedBonus?.(from) : a.isLocked()) &&
            !b.isLocked() &&
            !this.board.isFrozen?.(to) &&
            !this.board.isProtectedBonus?.(to) &&
            this.board.commonTypes.includes(this.board.getTypeByPosition(from)) &&
            this.board.commonTypes.includes(this.board.getTypeByPosition(to)) &&
            a.type === this.board.getTypeByPosition(from) &&
            b.type === this.board.getTypeByPosition(to)
        );
    }
    /** The model has already reserved the destination. Exchange the hidden
     * carrier and displaced common chip synchronously; on platforms both are visible. Do not eat or award either. */
    private moveTurtle(change: FieldChange) {
        const from = change.from!,
            to = change.cell;
        const a = this.board.getPieceByPosition(from)!,
            b = this.board.getPieceByPosition(to)!;
        const grid = this.board.grid;
        [grid[from.row][from.column], grid[to.row][to.column]] = [grid[to.row][to.column], grid[from.row][from.column]];
        a.row = to.row;
        a.column = to.column;
        b.row = from.row;
        b.column = from.column;
        const start = this.board.getViewPositionByGridPosition(from),
            end = this.board.getViewPositionByGridPosition(to);
        const epoch = this.board.getAnimationEpoch();
        if (change.kind === 'movingPlatform' && !reducedEffects()) this.turns.push(a.animateSwap(end.x,end.y).catch(() => {
            if (epoch === this.board.getAnimationEpoch()) a.position.set(end.x,end.y);
        }));
        else a.position.set(end.x, end.y);
        this.syncPiece(from);
        this.syncPiece(to);
        const old = this.marks.get(markKey(from, change.kind));
        if (old) {
            this.marks.delete(markKey(from, change.kind));
            this.retire(old, false);
        }
        const item = this.adapter.field.snapshot().find((o) => markKey(o, o.kind) === markKey(to, change.kind));
        if (item) {
            const mark = this.draw(item);
            if (!reducedEffects()) {
                mark.art.position.set(start.x, start.y);
                this.crawls.push({ mark, elapsed: 0, x: start.x, y: start.y, toX: end.x, toY: end.y });
            }
        }
        if (reducedEffects()) b.position.set(start.x, start.y);
        else this.turns.push(b.animateSwap(start.x, start.y).catch(() => {
            if (epoch === this.board.getAnimationEpoch()) b.position.set(start.x,start.y);
        }));
    }
    private canAffectBonus(p: FieldCell): boolean {
        const piece = this.board.getPieceByPosition(p);
        return (
            !!piece &&
            this.bonusAt(p) &&
            piece.type === this.board.getTypeByPosition(p) &&
            !piece.isLocked() &&
            !this.board.isFrozen?.(p) &&
            !this.board.isProtectedBonus?.(p)
        );
    }
    private canPullCommon(p: FieldCell): boolean {
        const piece=this.board.getPieceByPosition(p), type=this.board.getTypeByPosition(p);
        return !!piece && this.board.commonTypes.includes(type) && piece.type === type &&
            !piece.isLocked() && !this.board.isFrozen?.(p) && !this.board.isProtectedBonus?.(p) && this.adapter.field.bareForVortex(p);
    }
    private async consumeBonus(target: FieldCell, source: FieldCell, common = false) {
        if (common ? !this.canPullCommon(target) : !this.canAffectBonus(target)) return;
        const piece = this.board.getPieceByPosition(target)!;
        const epoch = this.board.getAnimationEpoch(),
            dest = this.board.getViewPositionByGridPosition(source);
        // No popPiece call — a vortex consumes the real carrier without activation, score or goal credit.
        this.board.grid[target.row][target.column] = 0;
        if (!reducedEffects()) {
            try {
                await piece.animateSwap(dest.x, dest.y);
                if (epoch !== this.board.getAnimationEpoch()) return;
                await piece.animatePop();
            } catch (error) {
                console.warn('[AC.25.12] Vortex animation fallback', error);
            }
        }
        if (epoch === this.board.getAnimationEpoch()) this.board.disposePiece(piece);
    }
    public async completeTurn(): Promise<boolean> {
        const epoch = this.board.getAnimationEpoch();
        this.turns.length = 0;
        const moved = this.adapter.completeTurn(
            (from, to, kind) => this.canTurtleEnter(from, to, kind),
            (p) => this.canAffectBonus(p),
            (p) => this.canPullCommon(p),
        );
        await Promise.all(this.turns);
        if (epoch !== this.board.getAnimationEpoch()) return false;
        // The chip tween is awaited by the checkpoint. Snap the crawler to the
        // same settled board before any movement-created match is processed.
        for (const crawl of this.crawls) {
            crawl.mark.art.position.set(crawl.toX, crawl.toY);
            crawl.mark.art.scale.set(1);
        }
        this.crawls.length = this.turns.length = 0;
        this.syncHazards(true);
        return moved;
    }
    private rayGlow(ray: IdolRay) {
        if (reducedEffects() || !ray.cells.length || this.rays.length >= 8) return;
        const from = this.board.getViewPositionByGridPosition(ray.origin);
        const end = this.board.getViewPositionByGridPosition(ray.cells[ray.cells.length - 1]);
        const s = this.board.tileSize;
        const art = new Graphics();
        art.moveTo(from.x, from.y)
            .lineTo(end.x, end.y)
            .stroke({ color: 0x42e5ba, width: s * 0.42, alpha: 0.24 });
        art.moveTo(from.x, from.y)
            .lineTo(end.x, end.y)
            .stroke({ color: 0x8affd9, width: s * 0.19, alpha: 0.92 });
        art.moveTo(from.x, from.y)
            .lineTo(end.x, end.y)
            .stroke({ color: 0xe5fff5, width: s * 0.055, alpha: 0.96 });
        this.addChild(art);
        this.rays.push({ art, elapsed: 0 });
    }
    private windGlow(pulse: IdolRay, corridor: readonly FieldCell[]) {
        if (reducedEffects() || !corridor.length || this.rays.length >= 8) return;
        const start = this.board.getViewPositionByGridPosition(pulse.origin);
        const end = this.board.getViewPositionByGridPosition(corridor[corridor.length - 1]);
        const s = this.board.tileSize, dx = end.x - start.x, dy = end.y - start.y;
        const length = Math.hypot(dx, dy) || 1, nx = -dy / length, ny = dx / length;
        const art = new Graphics();
        for (let j = -1; j <= 1; j++) {
            art.moveTo(start.x + nx * j * s * .13, start.y + ny * j * s * .13);
            for (let i = 1; i <= 18; i++) {
                const t = i / 18, offset = j * s * .13 + Math.sin(t * Math.PI * 3 + j) * s * .07;
                art.lineTo(start.x + dx * t + nx * offset, start.y + dy * t + ny * offset);
            }
            art.stroke({ color: j === 0 ? 0xe5fff3 : 0x83dfd6, width: s * (j === 0 ? .075 : .043), alpha: .85 });
        }
        this.addChild(art);
        this.rays.push({ art, elapsed: 0 });
    }
    /** Execute a true, simultaneous permutation before gravity. A blocked or unavailable
     * cell terminates the corridor, so no special, trapped carrier or wall ever moves. */
    private async shiftWind(pulse: IdolRay) {
        const epoch = this.board.getAnimationEpoch();
        const plan = windShiftPlan(pulse.cells, (cell) => {
            if (this.isFrozen(cell) || this.board.isFrozen?.(cell) || this.board.isProtectedBonus?.(cell)) return undefined;
            const type = this.board.getTypeByPosition(cell);
            const piece = this.board.getPieceByPosition(cell);
            if (type === 0 && !piece) return { type, piece: null };
            if (!piece || piece.isLocked() || piece.type !== type || !this.board.commonTypes.includes(type)) return undefined;
            return { type, piece };
        });
        if (!plan.length || !plan.some((m) => !!m.payload.piece)) return;
        this.windGlow(pulse, plan.map((m) => m.from));
        for (const { to, payload } of plan) this.board.grid[to.row][to.column] = payload.type;
        // Set all piece identities after the complete grid permutation, before any tween.
        for (const { to, payload } of plan) if (payload.piece) {
            payload.piece.row = to.row;
            payload.piece.column = to.column;
        }
        const immediate = reducedEffects();
        await Promise.all(plan.map(async ({ from, to, payload }, i) => {
            const piece = payload.piece;
            if (!piece) return;
            const dest = this.board.getViewPositionByGridPosition(to);
            if (immediate) { piece.position.set(dest.x, dest.y); return; }
            try {
                // The far-end chip cycles back via a small visible arc within the run.
                if (i === plan.length - 1) {
                    const start = this.board.getViewPositionByGridPosition(from);
                    const step = fieldStep({ row: 0, column: 0 }, pulse.direction);
                    const bend = this.board.tileSize * .34;
                    await piece.animateSwap((start.x + dest.x) / 2 - step.row * bend, (start.y + dest.y) / 2 + step.column * bend);
                    if (epoch !== this.board.getAnimationEpoch()) return;
                }
                await piece.animateSwap(dest.x, dest.y);
            } catch (error) {
                if (epoch === this.board.getAnimationEpoch()) {
                    piece.position.set(dest.x, dest.y);
                    console.warn('[AC.25.14] Wind animation fallback', error);
                }
            }
        }));
    }
    private strikeGlow(strike: DeviceStrike) {
        if (reducedEffects() || !strike.cells.length || this.rays.length >= 8) return;
        const origin = this.board.getViewPositionByGridPosition(strike.origin), s = this.board.tileSize;
        const art = new Graphics();
        if (strike.kind === 'stormCrystal' || strike.kind === 'lightningOrb') {
            for (const cell of strike.cells) {
                const end = this.board.getViewPositionByGridPosition(cell), dx = end.x - origin.x, dy = end.y - origin.y;
                const length = Math.hypot(dx, dy) || 1;
                const points = [origin, ...[1, 2, 3, 4].map((i) => ({ x: origin.x + dx * i / 5 - dy / length * s * (i % 2 ? .13 : -.13), y: origin.y + dy * i / 5 + dx / length * s * (i % 2 ? .13 : -.13) })), end];
                for (const [color, width, alpha] of (strike.kind === 'lightningOrb' ? [[0x9c74ff, .24, .4], [0xdcd0ff, .10, .95], [0xffffff, .035, 1]] : [[0x619cff, .24, .40], [0xbce7ff, .10, .95], [0xffffff, .035, 1]])) {
                    art.moveTo(points[0].x, points[0].y);
                    for (const p of points.slice(1)) art.lineTo(p.x, p.y);
                    art.stroke({ color, width: s * width, alpha });
                }
            }
        } else if (strike.kind === 'prismCrystal') {
            const spectrum = [0xff907b,0xa3eaff,0xaeef8e,0xffd580];
            for (const [i,cell] of strike.cells.entries()) {
                const end=this.board.getViewPositionByGridPosition(cell);
                art.moveTo(origin.x,origin.y).lineTo(end.x,end.y).stroke({color:spectrum[i%4],width:s*.23,alpha:.64});
                art.moveTo(origin.x,origin.y).lineTo(end.x,end.y).stroke({color:0xffffff,width:s*.055,alpha:.95});
            }
        } else {
            for (const radius of [.46, .92, 1.35]) art.circle(origin.x, origin.y, s * radius).stroke({ color: 0xffe0a0, width: s * .07, alpha: .8 });
        }
        this.addChild(art);
        this.rays.push({ art, elapsed: 0 });
    }
    private seekerEligible(o: FieldObstacle): boolean {
        if (this.board.isProtectedBonus?.(o) || (obstacleRule(o.kind).layer === 'ground' && this.adapter.field.isBlocked(o))) return false;
        const type = this.board.getTypeByPosition(o), piece = this.board.getPieceByPosition(o);
        return type === 0 ? !piece : !!piece && piece.type === type && this.board.commonTypes.includes(type);
    }
    private flySeeker(origin: FieldCell, target: FieldCell): Promise<boolean> {
        const texture = v2SeekerFlightTexture();
        if (!texture || reducedEffects()) return Promise.resolve(true);
        const start = this.board.getViewPositionByGridPosition(origin), end = this.board.getViewPositionByGridPosition(target), s = this.board.tileSize;
        const marker = new Graphics().circle(end.x, end.y, s * .46).stroke({ color: 0xffe3a0, width: s * .075, alpha: .95 });
        const art = new Sprite(texture);
        art.anchor.set(.5);
        const base = s * .92 / Math.max(1, texture.width, texture.height);
        art.scale.set(base);
        art.position.set(start.x, start.y);
        this.addChild(marker);
        this.addChild(art);
        return new Promise<boolean>((resolve) => this.seekerFlights.push({ art, marker, elapsed: 0, x: start.x, y: start.y, toX: end.x, toY: end.y, base, resolve }));
    }
    public async resolveRays() {
        const epoch = this.board.getAnimationEpoch();
        for (const ray of this.adapter.takeRays()) {
            if (epoch !== this.board.getAnimationEpoch()) return;
            this.rayGlow(ray);
            const targets = ray.cells.filter((p) => this.board.getTypeByPosition(p) > 0);
            await this.adapter.withDeviceImpact(() => this.board.popPieces(targets, true));
        }
        for (const pulse of this.adapter.takeGusts()) {
            if (epoch !== this.board.getAnimationEpoch()) return;
            await this.shiftWind(pulse);
            if (epoch !== this.board.getAnimationEpoch()) return;
        }
        for (const strike of this.adapter.takeStrikes()) {
            if (epoch !== this.board.getAnimationEpoch()) return;
            const targets = strike.cells.filter((cell) => this.board.getTypeByPosition(cell) > 0 && !this.board.isProtectedBonus?.(cell));
            this.strikeGlow(strike.kind === 'lightningOrb' || strike.kind === 'prismCrystal' ? { ...strike, cells: targets } : strike);
            await this.adapter.withDeviceImpact(() => this.board.popPieces(targets, true));
            if (epoch !== this.board.getAnimationEpoch()) return;
        }
        // Re-select after every collected object; two ready birds never claim the same goal.
        const useful = (kind: FieldObstacleKind) => this.goalNeeded?.(kind) ?? true;
        for (const bird of this.adapter.field.readySeekers()) {
            if (epoch !== this.board.getAnimationEpoch()) return;
            const target = this.adapter.field.seekerTarget(bird, useful, (o) => this.seekerEligible(o));
            if (!target) continue;
            if (!(await this.flySeeker(bird, target)) || epoch !== this.board.getAnimationEpoch()) return;
            if (useful(seekerGoalKind(target.kind)) && this.seekerEligible(target)) this.adapter.completeSeeker(bird, target);
        }
    }
    private retire(mark: Mark, animate: boolean) {
        this.rejections.delete(mark);
        const crawling = this.crawls.findIndex((m) => m.mark === mark);
        if (crawling >= 0) this.crawls.splice(crawling, 1);
        const old = this.motions.findIndex((m) => m.mark === mark);
        if (old >= 0) this.motions.splice(old, 1);
        if (!animate || this.motions.length >= 96) {
            mark.art.destroy({ children: true });
            return;
        }
        this.motions.push({ mark, elapsed: 0, fadeOut: true, water: false, duration: 150 });
    }
    private burst(change: FieldChange) {
        if (reducedEffects() || this.particles.length >= 72) return;
        const p = this.board.getViewPositionByGridPosition(change.cell),
            count = change.action === 'artifact' ? 9 : change.action === 'spread' ? 4 : change.after === 0 ? 7 : 4;
        for (let i = 0; i < count && this.particles.length < 72; i++) {
            const angle = (i / count) * Math.PI * 2 + change.cell.column * 0.7;
            const grain = new Graphics().roundRect(-2, -2, 4, 4, 1).fill(i % 3 === 0 ? 0xffefb5 : colors[change.kind]);
            grain.position.set(p.x, p.y);
            this.addChild(grain);
            this.particles.push({
                art: grain,
                elapsed: 0,
                dx: Math.cos(angle) * 30,
                dy: Math.sin(angle) * 23 - 8,
                life: 220 + i * 9,
                x: p.x,
                y: p.y,
            });
        }
    }
    private changes(changes: FieldChange[]) {
        for (const change of changes) {
            if (change.action === 'freeze' || change.action === 'thaw') {
                if (change.action === 'thaw') this.heldCells.delete(change.cell.row + ':' + change.cell.column);
                this.syncPiece(change.cell);
                this.burst(change);
                continue;
            }
            if (change.action === 'absorb') {
                if (change.source) this.turns.push(this.consumeBonus(change.cell, change.source, change.kind === 'magicVortex'));
                this.burst(change);
                continue;
            }
            if (change.action === 'move') {
                this.moveTurtle(change);
                continue;
            }
            const id = markKey(change.cell, change.kind),
                old = this.marks.get(id);
            const animate = !reducedEffects();
            if (change.action === 'reject') {
                if (animate && old?.badge) this.rejections.set(old, 0);
                continue;
            }
            if (change.action === 'turn' || change.action === 'phase') {
                if (old) {
                    this.marks.delete(id);
                    this.retire(old, change.kind === 'chameleon' && animate);
                }
                const item = this.adapter.field.snapshot().find((o) => markKey(o, o.kind) === id);
                if (item) {
                    const mark=this.draw(item);
                    if (change.kind === 'chameleon' && animate && this.motions.length < 96) {
                        mark.art.alpha=.60;
                        this.motions.push({mark,elapsed:0,fadeOut:false,water:false,duration:210});
                    }
                }
                continue;
            }
            if (old) {
                this.marks.delete(id);
                this.retire(old, animate && change.kind !== 'rotatingDisc');
            }
            const item = this.adapter.field.snapshot().find((o) => markKey(o, o.kind) === id);
            if (item) {
                const mark = this.draw(item);
                if (animate && this.motions.length < 96) {
                    mark.art.alpha = change.action === 'spread' ? 0.15 : 0.6;
                    mark.art.scale.set(change.action === 'spread' ? 0.72 : 0.94);
                    const discTurn = change.kind === 'rotatingDisc' ? change.after : undefined;
                    if (discTurn !== undefined) {
                        const texture = v2DiscTurnTexture(discTurn, 0);
                        if (mark.sprite && texture) mark.sprite.texture = texture;
                        mark.art.alpha = 1;
                        mark.art.scale.set(1);
                    }
                    this.motions.push({
                        mark,
                        elapsed: 0,
                        fadeOut: false,
                        water: change.action === 'spread',
                        duration: change.action === 'spread' ? 220 : discTurn !== undefined ? 240 : 180,
                        discTurn,
                    });
                }
            }
            if (change.kind === 'magicTrap' && change.after === 0)
                this.heldCells.delete(change.cell.row + ':' + change.cell.column);
            if (obstacleRule(change.kind).blocks || change.kind === 'magicTrap') this.syncPiece(change.cell);
            this.burst(change);
            if ((change.kind === 'atlantisHeart' || change.kind === 'treasury' || change.kind === 'pairedRune' || (change.kind === 'magicWater' && change.action === 'spread')) && change.source) {
                this.rayGlow({ origin: change.source, direction: 'right', cells: [change.cell] });
            }
            if (animate && (change.kind === 'parrot' || change.kind === 'dinoCage') && change.after === 0) {
                const texture = v2Texture(change.kind, 0);
                if (texture && this.relics.length < 12) {
                    const p = this.board.getViewPositionByGridPosition(change.cell);
                    const art = new Sprite(texture);
                    art.anchor.set(0.5);
                    const base = (this.board.tileSize * 1.05) / Math.max(1, texture.width, texture.height);
                    art.scale.set(base * 0.35);
                    art.position.set(p.x, p.y);
                    this.addChild(art);
                    this.relics.push({ art, elapsed: 0, x: p.x, y: p.y, base });
                }
            }
            const finalTexture = change.kind === 'regeneratingCrystal' ? v2RegeneratingTexture(change.after, change.regenWait ?? 0) : change.kind === 'pairedRune' ? v2PairTexture(change.pairGlyph ?? 0, change.after) : change.kind === 'treasury' ? v2TreasuryTexture(change.keyMask ?? 0) : v2Texture(change.kind, change.kind === 'seeds' ? 0 : change.after, change.color, change.direction);
            if (animate && ((change.kind === 'gemChest' && change.after === 0) || change.action === 'collect' || change.action === 'pair-release' || change.action === 'reveal') && finalTexture) {
                const full = this.draw(
                    { ...change.cell, kind: change.kind, value: change.kind === 'seeds' ? 0 : change.after, color: change.color, keyMask: change.keyMask, pairGlyph: change.pairGlyph, regenWait: change.regenWait, direction: change.direction },
                    false,
                );
                if (this.motions.length < 96) {
                    this.motions.push({ mark: full, elapsed: 0, fadeOut: true, water: false, duration: 360 });
                } else full.art.destroy({ children: true });
            }
            if (
                animate &&
                (change.action === 'beam' || change.action === 'gust' || change.action === 'storm' || change.action === 'shock' || change.action === 'lightning' || change.action === 'flood' || change.action === 'refract' ||
                    (change.action === 'damage' &&
                        change.after === 0 &&
                        ['dinoEgg', 'coconut', 'turtle', 'magicTrap', 'pearlShell', 'ancientStatue', 'rotatingDisc', 'glowingMushrooms', 'sarcophagus', 'ancientGolem', 'iceGuardian', 'reinforcedChain', 'sandWorm', 'magma', 'regeneratingCrystal', 'magicBarrier', 'movingPlatform', 'movingGuardian', 'chameleon', 'magicVortex'].includes(change.kind)))
            ) {
                const full = this.draw(
                    {
                        ...change.cell,
                        kind: change.kind,
                        value: ['beam', 'gust', 'storm', 'shock', 'lightning', 'flood'].includes(change.action) ? 3 : 0,
                        direction: change.direction,
                        color: change.color,
                        regenWait: change.regenWait,
                    },
                    false,
                );
                if (this.motions.length < 96) {
                    const discTurn = change.kind === 'rotatingDisc' ? 0 : undefined;
                    if (discTurn !== undefined && full.sprite) {
                        const texture = v2DiscTurnTexture(discTurn, 0);
                        if (texture) full.sprite.texture = texture;
                    }
                    this.motions.push({ mark: full, elapsed: 0, fadeOut: true, water: false, duration: 380, discTurn });
                } else full.art.destroy({ children: true });
            }
            if (change.action === 'artifact' && animate) {
                const full = this.draw({ ...change.cell, kind: change.kind, value: 3 }, false);
                this.retire(full, true);
                const texture = v2RelicTexture();
                if (texture && this.relics.length < 12) {
                    const p = this.board.getViewPositionByGridPosition(change.cell);
                    const art = new Sprite(texture);
                    art.anchor.set(0.5);
                    const base = (this.board.tileSize * 0.74) / Math.max(1, texture.width, texture.height);
                    art.scale.set(base * 0.35);
                    art.position.set(p.x, p.y);
                    this.addChild(art);
                    this.relics.push({ art, elapsed: 0, x: p.x, y: p.y, base });
                }
            }
            const goal = creditedGoal(change);
            if (goal) this.onGoal?.(goal, change);
        }
        if (changes.length) {
            this.syncHazards();
            if (changes.some((c) => c.kind === 'atlantisHeart')) this.syncRunes();
            if (changes.some((c) => c.kind === 'stormCrystal' || c.kind === 'shockTotem' || c.kind === 'lightningOrb' || c.kind === 'sandWorm' || c.kind === 'prismCrystal') || this.adapter.mode === 'worm' || this.adapter.mode === 'mixed9') this.syncStrikeMarks();
        }
    }
    public tick(dt: number) {
        if (!this.active) return;
        const delta = Math.min(50, Math.max(0, dt));
        if (this.hasHazards) {
            this.hazardTick += delta;
            this.warningElapsed = (this.warningElapsed + delta) % 1100;
            for (const [id, art] of this.hazardArt)
                if (id.endsWith('-warning'))
                    art.alpha = reducedEffects() ? 1 : 0.82 + 0.18 * Math.sin((Math.PI * this.warningElapsed) / 1100);
            if (this.hazardTick >= 80) {
                this.hazardTick = 0;
                this.syncHazards();
            }
        }
        for (let i = this.seekerFlights.length - 1; i >= 0; i--) {
            const f = this.seekerFlights[i];
            f.elapsed += delta;
            const t = Math.max(0, Math.min(1, (f.elapsed - 80) / 300));
            const smooth = t * t * (3 - 2 * t);
            f.marker.alpha = .6 + .4 * Math.sin(Math.PI * Math.min(1, f.elapsed / 130));
            f.art.position.set(f.x + (f.toX - f.x) * smooth, f.y + (f.toY - f.y) * smooth - Math.sin(Math.PI * t) * this.board.tileSize * .66);
            f.art.scale.set(f.base * (1 + .14 * Math.sin(t * Math.PI * 4)));
            if (t >= 1) {
                f.art.destroy(); f.marker.destroy(); this.seekerFlights.splice(i, 1); f.resolve(true);
            }
        }
        for (const crawl of this.crawls) {
            crawl.elapsed += delta;
            const t = Math.min(1, crawl.elapsed / 180),
                eased = t * t * (3 - 2 * t);
            crawl.mark.art.position.set(
                crawl.x + (crawl.toX - crawl.x) * eased,
                crawl.y + (crawl.toY - crawl.y) * eased - Math.sin(Math.PI * t) * this.board.tileSize * 0.07,
            );
            crawl.mark.art.scale.set(1 + Math.sin(Math.PI * t) * 0.035);
        }
        for (let i = this.rays.length - 1; i >= 0; i--) {
            const glow = this.rays[i];
            glow.elapsed += delta;
            glow.art.alpha = Math.max(0, 1 - glow.elapsed / 220);
            if (glow.elapsed >= 220) {
                glow.art.destroy();
                this.rays.splice(i, 1);
            }
        }
        for (const [mark, elapsed] of this.rejections) {
            const next = elapsed + delta;
            if (mark.badge) {
                const t = Math.min(1, next / 250);
                mark.badge.x = Math.sin(t * Math.PI * 4) * Math.sin(t * Math.PI) * this.board.tileSize * 0.055;
                mark.badge.scale.set(1 + Math.sin(t * Math.PI) * 0.17);
            }
            if (next >= 250) this.rejections.delete(mark);
            else this.rejections.set(mark, next);
        }
        for (let i = this.motions.length - 1; i >= 0; i--) {
            const m = this.motions[i];
            m.elapsed += delta;
            const t = Math.min(1, m.elapsed / m.duration),
                ease = 1 - (1 - t) ** 3;
            if (m.discTurn !== undefined) {
                const texture = v2DiscTurnTexture(m.discTurn, Math.min(1, m.elapsed / 240));
                if (texture && m.mark.sprite) m.mark.sprite.texture = texture;
                m.mark.art.alpha = m.fadeOut ? Math.max(0, 1 - Math.max(0, m.elapsed - 240) / (m.duration - 240)) : 1;
                m.mark.art.scale.set(1);
            } else {
                m.mark.art.alpha = m.fadeOut ? 1 - ease : (m.water ? 0.15 : 0.6) + (m.water ? 0.85 : 0.4) * ease;
                m.mark.art.scale.set(
                    m.fadeOut
                        ? 1 - 0.1 * ease
                        : m.water
                          ? 0.72 + 0.28 * ease
                          : 0.94 + 0.06 * ease + Math.sin(Math.PI * t) * 0.035,
                );
            }
            if (t >= 1) {
                this.motions.splice(i, 1);
                if (m.fadeOut) m.mark.art.destroy({ children: true });
                else {
                    m.mark.art.alpha = 1;
                    m.mark.art.scale.set(1);
                }
            }
        }
        for (let i = this.relics.length - 1; i >= 0; i--) {
            const r = this.relics[i];
            r.elapsed += delta;
            const t = Math.min(1, r.elapsed / 490),
                ease = t * t;
            r.art.position.set(
                r.x * (1 - ease),
                r.y +
                    (-this.board.getHeight() / 2 - 14 - r.y) * ease -
                    Math.sin(t * Math.PI) * this.board.tileSize * 0.45,
            );
            r.art.scale.set(r.base * (0.35 + 0.75 * Math.sin(Math.PI * Math.min(1, t * 1.5))));
            r.art.alpha = t < 0.75 ? 1 : (1 - t) / 0.25;
            if (t >= 1) {
                r.art.destroy();
                this.relics.splice(i, 1);
            }
        }
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.elapsed += delta;
            const t = Math.min(1, p.elapsed / p.life);
            p.art.position.set(p.x + p.dx * t, p.y + p.dy * t + 12 * t * t);
            p.art.alpha = 1 - t;
            p.art.rotation = t * 3;
            if (t >= 1) {
                p.art.destroy();
                this.particles.splice(i, 1);
            }
        }
    }
}

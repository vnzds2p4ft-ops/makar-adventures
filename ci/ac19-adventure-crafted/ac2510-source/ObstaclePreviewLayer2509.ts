import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { obstacleRule } from '../match3/ObstacleRules2508';
import { creditedGoal, ObstaclePreviewAdapter, type ObstaclePreviewMode } from '../match3/ObstaclePreview2509';
import {
    fieldChipForColor,
    type FieldChange,
    type FieldObstacle,
    type FieldCell,
    type FieldObstacleKind,
} from '../match3/ObstacleField2508';
import { rigidChipAlias } from './RigidChipArt';
import { surfaceTile44 } from './SurfaceLighting44';
import type { Match3Board } from '../match3/Match3Board';
import { v2Texture, v2RelicTexture } from './ObstaclePreviewArt2509';
import { reducedEffects } from './PremiumEffects';

type Mark = { art: Container; badge?: Container };
type RelicFlight = { art: Sprite; elapsed: number; x: number; y: number; base: number };
type Motion = { mark: Mark; elapsed: number; fadeOut: boolean; water: boolean; duration: number };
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
};

/** Two render layers: ground art below live chips, solid/covers above. No new textures during hits. */
export class ObstaclePreviewLayer2509 extends Container {
    public readonly ground = new Container();
    public readonly adapter = new ObstaclePreviewAdapter((changes) => this.changes(changes));
    public onGoal?: (name: string, change: FieldChange) => void;
    private readonly marks = new Map<string, Mark>();
    private readonly motions: Motion[] = [];
    private readonly particles: Particle[] = [];
    private readonly relics: RelicFlight[] = [];
    private readonly rejections = new Map<Mark, number>();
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
        this.marks.clear();
        this.rejections.clear();
        this.motions.length = this.particles.length = this.relics.length = 0;
    }
    public refresh() {
        this.clearArt();
        for (const o of this.adapter.field.snapshot()) this.draw(o);
        for (const o of this.adapter.field.snapshot()) this.syncPiece(o);
    }
    private syncPiece(p: FieldCell) {
        const piece = this.board.getPieceByPosition(p);
        if (!piece) return;
        const set = this.adapter.field.snapshot().filter((o) => o.row === p.row && o.column === p.column);
        const solid = set.some((o) => obstacleRule(o.kind).layer === 'solid');
        if (this.adapter.field.isBlocked(p)) {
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
        const texture = v2Texture(o.kind, o.value, o.color);
        const ground = obstacleRule(o.kind).layer === 'ground';
        if (texture) {
            const sprite = new Sprite(texture);
            sprite.anchor.set(0.5);
            const scale = (s * 1.02) / Math.max(1, texture.width, texture.height);
            sprite.scale.set(scale);
            // Ground meshes were lit with the same fixed camera and fit inside the tile.
            sprite.y = ground ? 0 : -s * 0.035;
            art.addChild(sprite);
        } else {
            const g = new Graphics();
            const color = colors[o.kind];
            if (o.kind === 'iceV2')
                g.roundRect(-s * 0.44, -s * 0.44, s * 0.88, s * 0.88, 7).stroke({ color, width: s * 0.09, alpha: 0.9 });
            else
                g.roundRect(-s * 0.44, -s * 0.44, s * 0.88, s * 0.88, 7)
                    .fill({ color, alpha: ground ? 0.62 : 1 })
                    .stroke({ color: 0xffe1ac, width: s * 0.025, alpha: 0.75 });
            if (o.kind === 'ancientAltar')
                for (let i = 0; i < 3; i++)
                    g.circle((i - 1) * s * 0.18, s * 0.12, s * 0.065).fill(i < o.value ? 0x41f3bd : 0x55462e);
            else if (o.kind !== 'magicWater')
                for (let i = 0; i < o.value; i++)
                    g.circle((i - (o.value - 1) / 2) * s * 0.14, s * 0.33, s * 0.035).fill(0xffe1ad);
            art.addChild(g);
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
        (ground ? this.ground : this).addChild(art);
        const mark = { art, badge };
        if (register) this.marks.set(markKey(o, o.kind), mark);
        return mark;
    }
    private retire(mark: Mark, animate: boolean) {
        this.rejections.delete(mark);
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
            const id = markKey(change.cell, change.kind),
                old = this.marks.get(id);
            const animate = !reducedEffects();
            if (change.action === 'reject') {
                if (animate && old?.badge) this.rejections.set(old, 0);
                continue;
            }
            if (old) {
                this.marks.delete(id);
                this.retire(old, animate);
            }
            const item = this.adapter.field.snapshot().find((o) => markKey(o, o.kind) === id);
            if (item) {
                const mark = this.draw(item);
                if (animate && this.motions.length < 96) {
                    mark.art.alpha = change.action === 'spread' ? 0.15 : 0.6;
                    mark.art.scale.set(change.action === 'spread' ? 0.72 : 0.94);
                    this.motions.push({
                        mark,
                        elapsed: 0,
                        fadeOut: false,
                        water: change.action === 'spread',
                        duration: change.action === 'spread' ? 220 : 180,
                    });
                }
            }
            if (obstacleRule(change.kind).blocks) this.syncPiece(change.cell);
            this.burst(change);
            if (animate && ((change.kind === 'gemChest' && change.after === 0) || change.action === 'collect')) {
                const full = this.draw(
                    { ...change.cell, kind: change.kind, value: change.after, color: change.color },
                    false,
                );
                if (this.motions.length < 96) {
                    this.motions.push({ mark: full, elapsed: 0, fadeOut: true, water: false, duration: 360 });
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
    }
    public tick(dt: number) {
        if (!this.active) return;
        const delta = Math.min(50, Math.max(0, dt));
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
            m.mark.art.alpha = m.fadeOut ? 1 - ease : (m.water ? 0.15 : 0.6) + (m.water ? 0.85 : 0.4) * ease;
            m.mark.art.scale.set(
                m.fadeOut
                    ? 1 - 0.1 * ease
                    : m.water
                      ? 0.72 + 0.28 * ease
                      : 0.94 + 0.06 * ease + Math.sin(Math.PI * t) * 0.035,
            );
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

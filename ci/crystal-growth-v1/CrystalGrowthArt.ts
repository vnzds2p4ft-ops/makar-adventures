import { Assets, Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js';
import type { FieldColor } from '../match3/ObstacleField2508';
import { CrystalGrowth, crystalExtent, crystalTint, crystalEnergyPose, crystalFlightPose, type CrystalStage, type CrystalPoint } from './CrystalGrowthMotion';

const textures: Texture[] = [];
let loading: Promise<void> | undefined;
export function loadCrystalGrowthArt() {
    return (loading ??= (async () => {
        try {
            const atlas = await Assets.load<Texture>({
                alias: 'crystal-growth-v1-atlas',
                src: new URL('adventure-crafted/crystal-growth-v1/atlas.webp', document.baseURI).href,
            });
            for (let i = 0; i < 6; i++)
                textures[i] = new Texture({ source: atlas.source, frame: new Rectangle((i % 3) * 256 + 2, Math.floor(i / 3) * 256 + 2, 252, 252) });
        } catch (error) {
            console.warn('[Crystal Growth 1.0] artwork fallback', error);
            loading = undefined;
        }
    })());
}
export const crystalArtReady = () => textures.length === 6 && textures.every(Boolean);
export const crystalGoalTexture = () => textures[5];
function fit(sprite: Sprite, span: number) {
    sprite.scale.set(span / Math.max(1, sprite.texture.width, sprite.texture.height));
}
export class CrystalGrowthVisual extends Container {
    public readonly growth: CrystalGrowth;
    private readonly gem: Sprite;
    private readonly pulse = new Graphics();
    public constructor(stage: CrystalStage, public readonly color: FieldColor, private readonly tile: number) {
        super();
        this.eventMode = 'none';
        this.growth = new CrystalGrowth(stage);
        const base = new Sprite(textures[0]);
        base.anchor.set(0.5);
        fit(base, tile * 0.99);
        this.gem = new Sprite(textures[stage + 1]);
        this.gem.tint = crystalTint[color];
        this.gem.anchor.set(0.5, 1);
        this.gem.position.set(0, tile * 0.19);
        this.addChild(base, this.pulse, this.gem);
        this.tick(0, false);
    }
    public impact(stage: CrystalStage, animate: boolean) {
        this.growth.impact(stage, animate);
        this.gem.texture = textures[stage + 1];
        this.tick(0, animate);
    }
    public tick(dt: number, animate: boolean) {
        if (!animate) this.growth.settle();
        const glow = this.growth.tick(dt);
        fit(this.gem, this.tile * this.growth.span);
        this.pulse.clear();
        if (animate && this.growth.active && glow > 0)
            this.pulse.circle(0, this.tile * 0.17, this.tile * (0.18 + this.growth.span * 0.21))
                .stroke({ color: crystalTint[this.color], width: this.tile * 0.045, alpha: 0.70 * glow });
    }
}
type Energy = { art: Graphics; start: CrystalPoint; end: CrystalPoint; color: number; age: number; tile: number; lane: number };
type Flight = { art: Sprite; start: CrystalPoint; target?: CrystalPoint; age: number; tile: number; from: number };
export class CrystalGrowthFx {
    private readonly energy: Energy[] = [];
    private readonly flights: Flight[] = [];
    public constructor(private readonly parent: Container) {}
    public get hasFlights() { return this.flights.length > 0; }
    public get count() { return this.energy.length + this.flights.length; }
    public charge(sources: readonly CrystalPoint[], center: CrystalPoint, tile: number, color: FieldColor) {
        sources.slice(0, 5).forEach((start, index) => {
            if (this.energy.length >= 32) return;
            const tint = crystalTint[color];
            const art = new Graphics().circle(0, 0, tile * 0.09).fill({ color: tint, alpha: 0.30 })
                .circle(0, 0, tile * 0.049).fill({ color: tint, alpha: 1 })
                .circle(0, 0, tile * 0.020).fill(0xffffff);
            art.eventMode = 'none';
            art.position.set(start.x, start.y);
            this.parent.addChild(art);
            this.energy.push({ art, start, end: center, color: tint, age: -index * 9, tile, lane: index % 2 ? 1 : -1 });
        });
    }
    public collect(center: CrystalPoint, target: CrystalPoint | undefined, tile: number, color: FieldColor, from: number) {
        if (!crystalArtReady() || this.flights.length >= 12) return;
        const art = new Sprite(textures[4]);
        art.eventMode = 'none';
        art.tint = crystalTint[color];
        art.anchor.set(0.5);
        const start = { x: center.x, y: center.y + tile * (0.19 - from / 2) };
        art.position.set(start.x, start.y);
        fit(art, tile * from);
        this.parent.addChild(art);
        this.flights.push({ art, start, target, age: 0, tile, from: Math.min(crystalExtent(3), from) });
    }
    public tick(dt: number) {
        const delta = Math.max(0, Math.min(50, dt));
        for (let i = this.energy.length - 1; i >= 0; i--) {
            const q = this.energy[i];
            q.age += delta;
            const pose = crystalEnergyPose(q.start, q.end, q.age, q.tile, q.lane);
            q.art.position.set(pose.x, pose.y);
            q.art.alpha = pose.alpha;
            q.art.scale.set(pose.scale);
            if (pose.done) { q.art.destroy(); this.energy.splice(i, 1); }
        }
        for (let i = this.flights.length - 1; i >= 0; i--) {
            const q = this.flights[i];
            q.age += delta;
            const pose = crystalFlightPose(q.start, q.target, q.age, q.tile, q.from);
            q.art.position.set(pose.x, pose.y);
            q.art.alpha = pose.alpha;
            fit(q.art, q.tile * pose.span);
            if (pose.done) { q.art.destroy(); this.flights.splice(i, 1); }
        }
    }
    public clear() {
        for (const q of [...this.energy, ...this.flights]) q.art.destroy();
        this.energy.length = this.flights.length = 0;
    }
}

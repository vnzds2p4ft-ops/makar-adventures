/** Cosmetic-only liquid state. Durations are in milliseconds, volume normalized to 0..1. */
export type AmphoraStage = 1 | 2 | 3;
export const amphoraLevel = (stage: AmphoraStage): number => stage === 3 ? 0.96 : stage === 2 ? 0.72 : 0.40;
export const amphoraLeakMs = (stage: AmphoraStage): number => stage === 1 ? 720 : stage === 2 ? 840 : 0;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export class AmphoraDrain {
    public level: number;
    private from: number;
    private elapsed = 0;
    private duration = 0;
    public constructor(public stage: AmphoraStage) {
        this.level = this.from = amphoraLevel(stage);
    }
    public get active() { return this.elapsed < this.duration; }
    public impact(stage: AmphoraStage, animate: boolean) {
        if (stage >= this.stage) return;
        this.from = Math.max(amphoraLevel(stage), this.level);
        this.stage = stage;
        this.elapsed = 0;
        this.duration = animate ? amphoraLeakMs(stage) : 0;
        if (!animate) this.settle();
    }
    public settle() {
        this.elapsed = this.duration;
        this.level = amphoraLevel(this.stage);
    }
    public tick(dt: number) {
        if (!this.active) return { level: this.level, flow: 0, droplets: 0 };
        const step = Math.min(50, Math.max(0, Number.isFinite(dt) ? dt : 0));
        const previous = this.elapsed;
        this.elapsed = Math.min(this.duration, this.elapsed + step);
        const t = clamp01(this.elapsed / this.duration);
        this.level = this.from + (amphoraLevel(this.stage) - this.from) * (1 - (1 - t) ** 2);
        if (t === 1) this.level = amphoraLevel(this.stage);
        const interval = this.stage === 2 ? 185 : 78;
        const droplets = Math.min(3, Math.floor(this.elapsed / interval) - Math.floor(previous / interval));
        return { level: this.level, flow: 1 - t, droplets };
    }
}
export type LiquidPoint = Readonly<{x: number; y: number}>;
/** Clip a cavity's authored silhouette against a horizontal water surface.
 * Screen Y increases downward; water only occupies the portion below its surface. */
export function clipAmphoraWater(cavity: readonly LiquidPoint[], level: number): {points: LiquidPoint[]; surface: number} {
    const top = Math.min(...cavity.map(p => p.y));
    const bottom = Math.max(...cavity.map(p => p.y));
    const surface = bottom - (bottom - top) * clamp01(level);
    if (level <= 0) return {points: [], surface};
    const points: LiquidPoint[] = [];
    for (let i = 0; i < cavity.length; i++) {
        const a = cavity[i], b = cavity[(i+1)%cavity.length];
        const inA = a.y >= surface, inB = b.y >= surface;
        if (inA) points.push(a);
        if (inA !== inB) {
            const t = (surface - a.y) / (b.y - a.y);
            points.push({x: a.x + (b.x - a.x)*t, y: surface});
        }
    }
    return {points,surface};
}

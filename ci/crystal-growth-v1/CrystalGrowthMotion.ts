import type { FieldColor } from '../match3/ObstacleField2508';

export type CrystalStage = 0 | 1 | 2 | 3;
export type CrystalPoint = { x: number; y: number };
export const crystalTint: Record<FieldColor, number> = {
    coral: 0xff625b, aqua: 0x49baff, leaf: 0x8ee945, gold: 0xffcc45,
};
export const crystalExtent = (stage: CrystalStage) => [0.30, 0.49, 0.67, 0.88][stage];
export const CRYSTAL_CHARGE_MS = 220;
export const CRYSTAL_FLIGHT_MS = 440;
const unit = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => x * x * (3 - 2 * x);
export class CrystalGrowth {
    public stage: CrystalStage;
    public span: number;
    private from: number;
    private age = CRYSTAL_CHARGE_MS;
    public constructor(stage: CrystalStage) {
        this.stage = stage;
        this.from = this.span = crystalExtent(stage);
    }
    public get active() { return this.age < CRYSTAL_CHARGE_MS; }
    public impact(stage: CrystalStage, animate: boolean) {
        this.stage = stage;
        this.from = this.span;
        this.age = 0;
        if (!animate) this.settle();
    }
    public settle() {
        this.age = CRYSTAL_CHARGE_MS;
        this.span = crystalExtent(this.stage);
    }
    public tick(dt: number) {
        this.age = Math.min(CRYSTAL_CHARGE_MS, this.age + Math.max(0, dt));
        const t = unit(this.age / CRYSTAL_CHARGE_MS);
        this.span = this.from + (crystalExtent(this.stage) - this.from) * smooth(t);
        return Math.sin(Math.PI * t);
    }
}
export function crystalEnergyPose(start: CrystalPoint, end: CrystalPoint, time: number, tile: number, lane: number) {
    const t = unit(time / 190), eased = smooth(t);
    return {
        x: start.x + (end.x - start.x) * eased + Math.sin(Math.PI * t) * tile * 0.12 * lane,
        y: start.y + (end.y - start.y) * eased - Math.sin(Math.PI * t) * tile * 0.14,
        alpha: t === 1 ? 0 : Math.min(1, t * 8) * (1 - 0.35 * t),
        scale: 0.65 + 0.35 * Math.sin(Math.PI * t),
        done: t === 1,
    };
}
export function crystalFlightPose(start: CrystalPoint, target: CrystalPoint | undefined, age: number, tile: number, from: number) {
    const charge = unit(age / CRYSTAL_CHARGE_MS);
    const t = unit((age - CRYSTAL_CHARGE_MS) / CRYSTAL_FLIGHT_MS);
    const e = smooth(t), end = target ?? { x: start.x, y: start.y - tile * 0.65 };
    return {
        x: start.x + (end.x - start.x) * e,
        y: start.y + (end.y - start.y) * e - tile * 0.52 * Math.sin(Math.PI * t),
        span: (from + (crystalExtent(3) - from) * smooth(charge)) * (1 - 0.66 * e),
        alpha: target ? 1 - 0.25 * e : 1 - e,
        done: t === 1,
    };
}

/** Original V4 chip destruction. Units are tile-relative; no gameplay RNG or timers. */
export type DestructionMode = 'match' | 'impact';
export type LocalCut = {
    index: number; life: number; size: number; vx: number; vy: number;
    gravity: number; spin: number; seed: number; fadeAt: number;
};
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, Number.isFinite(v) ? v : lo));
export const DESTRUCTION_CUT_CAP = 144;
const materials: Record<string, { colour: number; light: number; spread: number; mass: number; spin: number }> = {
    'piece-dragon': { colour: 0xff6552, light: 0xffd6b8, spread: 0.93, mass: 1.04, spin: 0.95 },
    'piece-frog': { colour: 0x5bc4ff, light: 0xd0efff, spread: 1.06, mass: 0.96, spin: 1.09 },
    'piece-newt': { colour: 0x84d951, light: 0xe7ffbb, spread: 0.86, mass: 1.02, spin: 1.13 },
    'piece-snake': { colour: 0xffcb45, light: 0xffedb4, spread: 0.97, mass: 0.99, spin: 0.88 },
};
const directions = [
    [-1.22, -0.83, -5.7, 0.375],
    [1.19, -0.95, 6.5, 0.39],
    [-0.85, -0.15, 5.1, 0.355],
    [0.97, -0.12, -6.1, 0.37],
    [0.08, -1.34, 4.7, 0.405],
] as const;
export function supportsDestructionV2(name: string) { return Object.prototype.hasOwnProperty.call(materials, name); }
/** Lightweight per-hit variation independent of random gameplay draws. */
export function destructionSeed(x: number, y: number, epoch: number, serial: number) {
    let n = (Math.imul(Math.round(x * 16), 73856093) ^ Math.imul(Math.round(y * 16), 19349663) ^
        Math.imul(epoch, 83492791) ^ Math.imul(serial, 2654435761)) >>> 0;
    n ^= n >>> 16; n = Math.imul(n, 0x7feb352d); n ^= n >>> 15;
    return (n >>> 0) / 4294967296;
}
export function destructionPlan(name: string, mode: DestructionMode, combo: number, active: number, softLoad: number, reduced: boolean, seed: number) {
    const material = materials[name] ?? materials['piece-snake'];
    const impact = mode === 'impact';
    const tier = clamp(Math.trunc(combo) - 1, 0, 4);
    const load = clamp(active, 0, DESTRUCTION_CUT_CAP);
    const congestion = Math.max(load / DESTRUCTION_CUT_CAP, clamp(softLoad / 64));
    const remaining = Math.max(0, DESTRUCTION_CUT_CAP - load);
    const requested = reduced ? 0 : impact ? (congestion < 0.45 ? 3 : 2) : congestion < 0.34 ? 5 : congestion < 0.7 ? 3 : 2;
    const order = requested === 5 ? [0, 1, 2, 3, 4] : requested === 3 ? [0, 1, 4] : [0, 1];
    const cuts: LocalCut[] = order.slice(0, Math.min(requested, remaining)).map(index => {
        const [vx, vy, spin, size] = directions[index];
        const r = (clamp(seed) + index * 0.38196601125) % 1;
        const spread = material.spread * (impact ? 0.78 : 1) * (0.92 + r * 0.16);
        return {
            index, life: Math.round((impact ? 218 : 286) + r * (impact ? 36 : 62) + tier * (impact ? 0 : 4)),
            size: size * material.mass * (impact ? 0.87 : 1),
            vx: vx * spread, vy: vy * spread,
            gravity: (impact ? 5.2 : 5.8) * material.mass,
            spin: spin * material.spin * (0.88 + r * 0.24), seed: r,
            fadeAt: impact ? 0.36 : 0.44,
        };
    });
    return {
        cuts, colour: material.colour, light: material.light,
        flashSize: impact ? 0.65 : 0.86, flashLife: reduced ? 88 : impact ? 88 : 112,
        flashOpacity: reduced ? 0.23 : impact ? 0.32 : 0.66,
        ring: !reduced && !impact && congestion < 0.58,
        ringRadius: 0.40, ringLife: 124, ringStrength: 0.43,
        glints: !reduced && !impact && congestion < 0.28 ? 2 : 0,
    };
}
/** Fast fracture kick, a downward ballistic arc, then shrink/fade under fresh tiles. */
export function localCutPose(cut: LocalCut, age: number, tile: number) {
    const t = clamp(age / cut.life), s = t * cut.life / 1000;
    const fade = clamp((1 - t) / (1 - cut.fadeAt));
    const visibility = fade * fade;
    return {
        x: tile * cut.vx * (1 - Math.exp(-3.2 * s)) / 3.2,
        y: tile * (cut.vy * s + cut.gravity * s * s * 0.5),
        rotation: cut.spin * s,
        alpha: visibility,
        scale: 1 - 0.28 * (1 - fade),
    };
}
/** Match celebration is an accent, not a second impact or a camera shake. */
export function destructionCascadeAccent(combo: number, reduced: boolean, load: number) {
    const tier = clamp(Math.trunc(combo), 0, 5);
    return {
        active: tier >= 3 && !reduced && load < 24,
        centres: tier >= 5 ? 2 : 1,
        life: 150 + tier * 6,
        radius: 0.48 + tier * 0.02,
        opacity: 0.31 + tier * 0.025,
    };
}

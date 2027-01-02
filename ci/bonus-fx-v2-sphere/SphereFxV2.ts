// Original Makar's Adventures presentation. These helpers do not select or damage cells.
import { sphereArcPose, sphereMixColour } from './SphereArcMotion';
import { sphereComboWavePose } from '../match3/SphereComboMotion';
export type SphereRayMode = 'absorb' | 'convert';
const unit = (n: number) => Math.max(0, Math.min(1, n));
export function sphereRayBudget(load: number) {
    return {
        layers: load >= 9 ? 2 : load >= 5 ? 3 : 5,
        branches: load >= 9 ? 0 : load >= 5 ? 1 : 3,
        packets: load >= 9 ? 1 : load >= 5 ? 2 : 3,
    };
}
export function sphereRayPalette(colour: number, mode: SphereRayMode): readonly (readonly [number, number, number])[] {
    const mixed = sphereMixColour(mode === 'convert' ? 0xa981f0 : 0x8159d8, colour, 0.3);
    return [
        [mixed, 0.37, 0.16],
        [sphereMixColour(mixed, colour, 0.35), 0.25, 0.3],
        [colour, 0.15, 0.83],
        [sphereMixColour(0xf6e5ff, colour, 0.24), 0.092, 0.96],
        [0xfff9ef, 0.052, 1],
    ];
}
export function sphereRayPose(age: number, travel: number, life: number, mode: SphereRayMode) {
    const hold = Math.min(17, Math.max(0, life - travel) * 0.17);
    const local =
        age <= travel
            ? age
            : age <= travel + hold
              ? travel
              : travel + ((age - travel - hold) * (life - travel)) / Math.max(1, life - travel - hold);
    const p = sphereArcPose(local, travel, life);
    return {
        ...p,
        alpha: p.alpha * (mode === 'convert' ? 0.86 : 1),
        tipLight: age >= life ? 0 : Math.min(1, age / Math.max(1, travel * 0.25)) * p.alpha,
        targetLight: age >= travel ? p.targetLight : 0,
    };
}
export function sphereRayNoise(i: number, age: number, envelope: number) {
    // Two coherent harmonics and alternating sharp corners. Never jitter endpoints.
    return (
        envelope *
        (Math.sin(i * 5.77 + age * 0.041) * 0.58 +
            Math.cos(i * 2.83 - age * 0.027) * 0.27 +
            Math.sin(i * 10.1 + age * 0.014) * 0.15)
    );
}
export function sphereChargeLighting(hits: number, flash: number, reduced: boolean) {
    const charge = unit(hits / 11),
        pulse = unit(flash);
    return {
        halo: Math.min(reduced ? 0.27 : 0.53, 0.24 + charge * 0.15 + pulse * 0.14),
        haloScale: 1.14 + charge * 0.08,
        plasma: Math.min(reduced ? 0.1 : 0.38, charge * 0.29 + pulse * 0.09),
        shadow: 0.48 + charge * 0.08,
    };
}
export function sphereReleaseLighting(coreAlpha: number, flash: number, reduced: boolean) {
    return {
        halo: Math.min(reduced ? 0.28 : 0.72, 0.36 * coreAlpha + flash * 0.47),
        flashSize: 1.26,
        plasma: Math.min(reduced ? 0.13 : 0.48, 0.31 * coreAlpha + 0.17 * flash),
    };
}
export function sphereComboFocusedPose(age: number, tile: number, extent: number, travel: number, reduced: boolean) {
    const original = sphereComboWavePose(age, tile, extent, travel, reduced);
    return {
        ...original,
        coreScale: Math.min(tile * 1.6, original.coreScale),
        glowSize: Math.min(tile * 1.7, original.glowSize),
        glowAlpha: original.glowAlpha * 0.77,
        waveAlpha: original.waveAlpha * 0.92,
        wakeAlpha: original.wakeAlpha * 0.68,
    };
}
export function sphereFootprint(
    origin: { x: number; y: number },
    targets: readonly { x: number; y: number }[],
    tile: number,
) {
    const seen = new Set<string>();
    return [origin, ...targets]
        .filter((p) => {
            if (!Number.isFinite(p.x + p.y) || tile <= 0) return false;
            const key = p.x + ':' + p.y;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        })
        .map((p) => ({ x: p.x - origin.x - tile / 2, y: p.y - origin.y - tile / 2, size: tile }));
}

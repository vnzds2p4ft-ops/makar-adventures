/** Original golden spear V4 presentation. The existing damage travel clock is untouched. */
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, Number.isFinite(v) ? v : lo));
export function spearPresentation(combo: boolean, reduced: boolean) {
    return {
        tailLife: reduced ? 64 : combo ? 112 : 154,
        steps: reduced ? 3 : combo ? 4 : 7,
        layers: reduced ? 2 : 3,
        trailScale: reduced ? [0.75, 0.24] : [1, 0.57, 0.19],
        trailColour: reduced ? [0xefb357, 0xffe9ad] : [0xffa63f, 0xffd16b, 0xfffae4],
        trailAlpha: reduced ? [0.32, 0.37] : [0.38, 0.8, 0.88],
        wakeHalfWidth: reduced ? 0.095 : combo ? 0.135 : 0.185,
        emberInterval: reduced ? Infinity : combo ? 44 : 28,
        emberCount: reduced ? 0 : combo ? 1 : 2,
        jetLength: reduced ? 0.38 : combo ? 0.45 : 0.58,
        jetWidth: reduced ? 0.27 : combo ? 0.42 : 0.58,
        coreLength: reduced ? 0.36 : combo ? 0.43 : 0.53,
        coreWidth: reduced ? 0.28 : combo ? 0.45 : 0.62,
        jetAlpha: reduced ? 0.26 : combo ? 0.71 : 0.9,
        coreAlpha: reduced ? 0.23 : 0.88,
        haloAlpha: reduced ? 0.16 : 0.37,
        exitBeyondBoard: 0.34,
        edgeLife: reduced ? 72 : 105,
        splitLife: reduced ? 72 : combo ? 90 : 112,
    };
}
/** Positions are tile-normalized, so V3 and edge-to-edge V4 use the same geometry. */
export function spearWakeHalfWidth(tile: number, distance: number, strength: number, elapsed: number,
    presentation: ReturnType<typeof spearPresentation>) {
    return tile * (0.026 + presentation.wakeHalfWidth * clamp(strength)) *
        (0.94 + 0.06 * Math.sin(distance / tile * 6 + elapsed / 48));
}
/** A brief warm contact streak oriented along travel. No opaque smoke or whole-cell flash. */
export function spearContactPose(t: number, combo: boolean, reduced: boolean, load: number) {
    t = clamp(t);
    const ease = 1 - (1 - t) ** 2;
    const strength = reduced ? 0.42 : combo ? 0.72 : 1;
    const crowded = clamp(load / 14);
    return {
        fireWidth: (0.44 + 0.56 * ease) * (combo ? 0.84 : 1),
        fireHeight: (0.35 + 0.42 * ease) * (combo ? 0.81 : 1),
        fireAlpha: 0.91 * strength * (1 - t) ** 1.9,
        sparkWidth: 0.34 + 0.59 * ease,
        sparkHeight: 0.27 + 0.40 * ease,
        sparkAlpha: reduced ? 0 : 0.79 * strength * (1 - t) ** 1.4 * (1 - 0.45 * crowded),
        sparkX: 0.14 + 0.15 * ease,
    };
}
/** Decorative flight may leave the lane by only a fraction of a cell.
 * The logical nose may continue offscreen: clipping never erases target damage. */
export function spearVisualLimits(screenLimit: number, offset: number, tile: number, targetDistances: number[], exitBeyondBoard: number) {
    const boardEdge = Math.max(tile * 0.5, ...targetDistances.map(d => d + tile * 0.5));
    const limit = Math.max(offset, Math.min(screenLimit, boardEdge + tile * exitBeyondBoard));
    return { boardEdge, limit, logicalLimit: Math.max(limit, ...targetDistances) };
}

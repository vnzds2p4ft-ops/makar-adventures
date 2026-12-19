/** Deterministic, one-shot victory presentation. No gameplay or reward mutations. */
export const RUN_FRAME_MS = 70;
export const RUN_END_MS = RUN_FRAME_MS * 12;
export const BRAKE_END_MS = 990;
export const JUMP_END_MS = 1190;
export const VICTORY_MOTION_END_MS = 1420;
export const VICTORY_MAKAR_FRAME_COUNT = 9;
export interface VictoryMakarPose {
    frame: number; x: number; y: number; scale: number; alpha: number; shadow: number;
}
const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));
const settled: VictoryMakarPose = { frame: 8, x: 0, y: 0, scale: 1, alpha: 1, shadow: 1 };
/** Elapsed time comes from the existing victory clock: resets and scene lifecycles
 * remain owned by GameScreen. Reduced motion immediately displays the final pose. */
export function victoryMakarPose(elapsed: number, reduced: boolean): VictoryMakarPose {
    if (reduced || elapsed >= VICTORY_MOTION_END_MS) return settled;
    const t = Number.isFinite(elapsed) ? Math.max(0, elapsed) : 0;
    if (t < RUN_END_MS) {
        const p = t / RUN_END_MS;
        const glide = 1 - (1 - p) ** 1.35;
        return {frame: Math.floor(t / RUN_FRAME_MS) % 6, x: -56 + 53 * glide,
            y: 8 * (1 - p), scale: .83 + .17 * p, alpha: clamp(.58 + t / 180, 0, 1),
            shadow: .77 + .23 * p};
    }
    if (t < BRAKE_END_MS) {
        const p = (t - RUN_END_MS) / (BRAKE_END_MS - RUN_END_MS);
        return { ...settled, frame: 6, x: -3 * (1 - p), scale: 1 - .018 * Math.sin(p * Math.PI) };
    }
    if (t < JUMP_END_MS) {
        const p = (t - BRAKE_END_MS) / (JUMP_END_MS - BRAKE_END_MS);
        const lift = Math.sin(p * Math.PI);
        return { ...settled, frame: 7, y: -7 * lift, scale: .96 + .025 * lift, shadow: 1 - .30 * lift };
    }
    const p = (t - JUMP_END_MS) / (VICTORY_MOTION_END_MS - JUMP_END_MS);
    return { ...settled, scale: 1 - .022 * Math.sin(p * Math.PI) };
}

/** One-shot camera-facing run in depth, airborne slow motion, freeze. */
export const RUN_END_MS = 1360;
export const BRAKE_END_MS = 1480;
export const JUMP_END_MS = 1730;
export const VICTORY_MOTION_END_MS = 2420;
export const VICTORY_MAKAR_FRAME_COUNT = 9;
export interface VictoryMakarPose {
    frame: number; x: number; y: number; scale: number; alpha: number;
    shadow: number; shadowY: number; shadowAlpha: number;
}
const mix = (a: number,b: number,p: number) => a + (b-a)*p;
const settled: VictoryMakarPose = { frame: 8, x: 0, y: -9, scale: .94,
    alpha: 1, shadow: .59, shadowY: 83, shadowAlpha: .65 };
/** Elapsed comes from victory clock. No local timers, landing or loop after apex. */
export function victoryMakarPose(elapsed: number, reduced: boolean): VictoryMakarPose {
    if (reduced || elapsed >= VICTORY_MOTION_END_MS) return settled;
    const t = Number.isFinite(elapsed) ? Math.max(0, elapsed) : 0;
    if (t < RUN_END_MS) {
        const p = t / RUN_END_MS;
        const depth = .27*p+.73*p*p;
        const scale = mix(.24,.83,depth);
        // The ground contact approaches with perspective; the sprite is centered
        // on camera axis while its footprint travels down toward the foreground.
        const shadowY = mix(-43,83,depth);
        const phase = 12*p+6*p*p;
        const bob = -2.5*scale*Math.abs(Math.sin(phase*Math.PI/3));
        return {frame: Math.floor(phase)%6, x: 0, y: shadowY+22-104*scale+bob,
            scale, alpha: 1, shadow: mix(.24,.9,depth), shadowY, shadowAlpha: 1};
    }
    if (t < BRAKE_END_MS) {
        const p = (t-RUN_END_MS)/(BRAKE_END_MS-RUN_END_MS);
        return {frame: 6,x:0,y:mix(18.68,21,p),scale:mix(.83,.82,p),alpha:1,
            shadow:mix(.9,1,p),shadowY:83,shadowAlpha:1};
    }
    if (t < JUMP_END_MS) {
        const p = (t-BRAKE_END_MS)/(JUMP_END_MS-BRAKE_END_MS);
        const lift = 1-(1-p)*(1-p);
        return {frame:7,x:0,y:mix(21,-5,lift),scale:mix(.82,.92,lift),alpha:1,
            shadow:mix(1,.65,lift),shadowY:83,shadowAlpha:mix(1,.7,lift)};
    }
    // Never descend. The joyful airborne pose eases toward a fully frozen
    // picture: a few pixels of remaining lift and subtle approach, then no motion.
    const p = (t-JUMP_END_MS)/(VICTORY_MOTION_END_MS-JUMP_END_MS);
    const ease = 1-(1-p)**3;
    return {...settled,y:mix(-5,settled.y,ease),scale:mix(.92,settled.scale,ease),
        shadow:mix(.65,settled.shadow,ease),shadowAlpha:mix(.7,settled.shadowAlpha,ease)};
}

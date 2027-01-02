import type { FormationMotion } from './BonusFormationMotion';

/** Original V4, one contact, one model, no second logical clock. */
export type CreationProfile = Readonly<{
    duration: number;
    peak: number;
    lift: number;
    apex: number;
    tilt: number;
    glow: number;
    colour: number;
    contact: readonly [number, number];
}>;
export const CREATION_GATHER_MS = 108;
export const CREATION_REDUCED_GATHER_MS = 60;
const profiles: Record<string, CreationProfile> = {
    'special-row': {
        duration: 248,
        peak: 1.12,
        lift: 0.095,
        apex: 0.3,
        tilt: -0.095,
        glow: 0.3,
        colour: 0xffdb9a,
        contact: [1.04, 0.33],
    },
    'special-column': {
        duration: 248,
        peak: 1.12,
        lift: 0.095,
        apex: 0.3,
        tilt: 0.095,
        glow: 0.3,
        colour: 0xffdb9a,
        contact: [0.42, 0.79],
    },
    'special-blast': {
        duration: 302,
        peak: 1.17,
        lift: 0.12,
        apex: 0.36,
        tilt: -0.07,
        glow: 0.36,
        colour: 0xffbc70,
        contact: [0.86, 0.61],
    },
    'special-tnt': {
        duration: 335,
        peak: 1.2,
        lift: 0.11,
        apex: 0.4,
        tilt: 0.055,
        glow: 0.39,
        colour: 0xffad69,
        contact: [1.02, 0.65],
    },
    'special-colour': {
        duration: 320,
        peak: 1.16,
        lift: 0.135,
        apex: 0.34,
        tilt: 0,
        glow: 0.37,
        colour: 0xc39bff,
        contact: [0.88, 0.79],
    },
    'special-snitch-gold': {
        duration: 278,
        peak: 1.15,
        lift: 0.13,
        apex: 0.31,
        tilt: -0.065,
        glow: 0.34,
        colour: 0x88e6ff,
        contact: [0.81, 0.47],
    },
    'special-snitch-green': {
        duration: 278,
        peak: 1.15,
        lift: 0.13,
        apex: 0.31,
        tilt: 0.065,
        glow: 0.34,
        colour: 0xffaa76,
        contact: [0.81, 0.47],
    },
};
export function creationProfile(name: string) {
    return profiles[name];
}
export function isCreationV4(rows: number, columns: number) {
    return rows === 11 && columns === 9;
}
const clamp = (n: number) => Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0));
const smooth = (n: number) => {
    const t = clamp(n);
    return t * t * (3 - 2 * t);
};
export function creationGatherPose(t: number, reduced: boolean) {
    const p = clamp(t),
        travel = smooth(p),
        fold = smooth(clamp((p - 0.18) / 0.82));
    return { travel, scale: 1 - (reduced ? 0.62 : 0.73) * fold, alpha: 1 - (reduced ? 0.46 : 0.75) * fold };
}
/** The shape is intentionally in the cell's visual footprint; its model does
 * one complete native yaw and resolves exactly to the authored front. */
export function creationPose(profile: CreationProfile, progress: number, reduced: boolean) {
    const t = clamp(progress);
    const rise = smooth(t / profile.apex);
    const arch = t < profile.apex ? rise : 1 - smooth((t - profile.apex) / (1 - profile.apex));
    const impulse = t < 0.48 ? Math.sin((Math.PI * t) / 0.48) : 0;
    return {
        turns: reduced ? 0 : smooth(t),
        size: reduced ? 0.82 + 0.18 * smooth(t) : 0.52 + 0.48 * rise + (profile.peak - 1) * arch,
        lift: reduced ? 0 : profile.lift * arch,
        tilt: reduced ? 0 : profile.tilt * arch,
        opacity: 1,
        glow: reduced ? 0 : profile.glow * arch,
        wind: 0,
        origin: reduced ? 0 : 0.48 * impulse,
        airTurns: 0,
        readyForFall: true,
        done: t >= 1,
    };
}
export function beginCreationFall(m: FormationMotion, duration: number, driven: boolean) {
    const profile = m.creationV2;
    if (!profile) return;
    const start = m.turns;
    m.pendingGravity = false;
    m.creationFallStart = Math.min(m.elapsed, profile.duration);
    m.fall = {
        elapsed: 0,
        duration: Math.max(1, duration),
        start,
        end: 1,
        control: start,
        driven,
        size: m.visualSize ?? 1,
        lift: m.visualLift ?? 0,
        glow: m.visualGlow ?? 0,
        tilt: m.visualTilt ?? 0,
        wind: 0,
        origin: m.visualOrigin ?? 0,
    };
}
/** Follow the translation playhead when there is an actual gravity move.
 * It can start on the first frame; there is no visual readiness barrier. */
export function advanceCreationV2(m: FormationMotion, delta: number, reduced: boolean) {
    const profile = m.creationV2!;
    const dt = Math.max(0, Math.min(100, Number.isFinite(delta) ? delta : 0));
    m.elapsed += dt;
    if (m.fall && !m.fall.driven) m.fall.elapsed += dt;
    const f = m.fall ? clamp(m.fall.elapsed / m.fall.duration) : 0;
    const start = m.creationFallStart ?? 0;
    const duration = reduced ? 90 : profile.duration;
    // A reduced-motion toggle during a fall may finish the visual, but it
    // never finishes or alters the translation tween itself.
    const time = m.fall ? start + (duration - start) * f : m.elapsed;
    const pose = creationPose(profile, time / duration, reduced);
    m.turns = pose.turns;
    m.visualSize = pose.size;
    m.visualLift = pose.lift;
    m.visualGlow = pose.glow;
    m.visualTilt = pose.tilt;
    m.visualWind = pose.wind;
    m.visualOrigin = pose.origin;
    return pose;
}

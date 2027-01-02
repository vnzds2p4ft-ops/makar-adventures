export type SpecialFrameKind = 'fire' | 'ion' | 'jet';
export type SpecialBurstStyle = 'impact' | 'formation' | 'merge' | 'launch' | 'land' | 'conversion' | 'spear';
export const specialFamilies = {
    fire: { first: 0, frames: 24, loop: false },
    ion: { first: 24, frames: 16, loop: false },
    jet: { first: 40, frames: 12, loop: true },
} as const;
const unit = (v: number) => Math.max(0, Math.min(1, v));
export function specialFrameIndex(kind: SpecialFrameKind, progress: number) {
    const family = specialFamilies[kind];
    const t = Number.isFinite(progress) ? progress : 0;
    const phase = family.loop ? t - Math.floor(t) : unit(t);
    return family.first + Math.min(family.frames - 1, Math.floor(phase * family.frames));
}
export function specialBurstPose(style: SpecialBurstStyle, time: number, power: number, reduced: boolean) {
    const t = unit(time), wave = 1 - (1 - t) ** 2.7, fade = (1 - t) ** 1.6;
    const pose = {
        wave, fade,
        glowSize: power * (0.82 + 0.94 * wave),
        glowAlpha: 0.96 * (1 - t) ** 3.5,
        ringSize: power * (0.45 + 2.1 * wave),
        ringAlpha: (reduced ? 0.22 : 0.57) * fade,
        airSize: power * (0.82 + 1.75 * wave),
        airAlpha: 0.36 * fade * Math.min(1, t * 8),
        sparkRadius: wave,
        sparkOffset: 0.18,
        sparkRotation: 0,
    };
    if (style === 'formation') {
        pose.glowSize = power * (1.55 - 0.68 * wave);
        pose.glowAlpha = (0.3 + 0.58 * Math.sin(Math.PI * t)) * (1 - t);
        pose.ringSize = power * (2.25 - 1.8 * wave);
        pose.ringAlpha *= 0.51;
        pose.sparkRadius = 1 - wave;
        pose.sparkOffset = 0.04;
        pose.sparkRotation = -0.9 * wave;
        pose.airAlpha *= 0.33;
    } else if (style === 'merge') {
        pose.glowSize *= 1.16;
        pose.ringSize *= 0.78;
        pose.ringAlpha *= 0.6;
        pose.airAlpha *= 0.35;
        pose.sparkRotation = 0.38 * wave;
    } else if (style === 'conversion') {
        pose.glowSize *= 0.82;
        pose.ringAlpha = 0;
        pose.airAlpha = 0;
        pose.sparkRadius *= 0.65;
    } else if (style === 'launch' || style === 'land') {
        pose.ringSize *= style === 'launch' ? 0.70 : 0.88;
        pose.ringAlpha *= 0.75;
        pose.airAlpha *= 0.35;
        pose.sparkRotation = 0.44 * wave;
    } else if (style === 'spear') {
        pose.ringSize *= 0.73;
        pose.ringAlpha *= 0.47;
        pose.airAlpha *= 0.5;
    }
    if (t === 1) pose.glowAlpha = 0;
    return pose;
}
/** The samples are behind the actual attack position, never before the attack or at/after contact. */
export function scarabTrailSample(time: number, attackAt: number, contactTime: number, i: number) {
    const past = time - (i + 1) * 0.033;
    const visible = past >= attackAt && time < contactTime;
    return { time: past, size: 0.36 - 0.055 * i, alpha: visible ? 0.57 * (1 - i / 4) : 0 };
}

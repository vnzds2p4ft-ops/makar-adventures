const clamp = (x: number) => Math.max(0, Math.min(1, x));
export const rewardStaggerMs = 46;
export const rewardLaunchMs = 138;
export const rewardTravelMs = 520;
export const rewardArrivalMs = (index: number) => rewardLaunchMs + rewardTravelMs + Math.max(0, index) * rewardStaggerMs;
export function rewardPose(elapsed: number, start: Point, end: Point, index: number) {
    const t = elapsed - index * rewardStaggerMs;
    const launch = clamp(t / rewardLaunchMs);
    const p = clamp((t - rewardLaunchMs) / rewardTravelMs);
    const e = p * p * (3 - 2 * p);
    const spread = (index % 2 === 0 ? -1 : 1) * (11 + index * 5);
    const lift = 10 + index * 2;
    if (p >= 1) return { x: end.x, y: end.y, alpha: 0, scale: .42, rotation: 0, arrived: true };
    const launchEase = 1 - (1 - launch) ** 2;
    const arc = Math.sin(Math.PI * p) * (24 + index * 5);
    return {
        x: start.x + (end.x - start.x) * e + spread * launchEase * (1 - e),
        y: start.y + (end.y - start.y) * e - arc - lift * launchEase * (1 - e),
        alpha: clamp(t / 64) * (1 - clamp((p - .84) / .16)),
        scale: Math.max(.42, (.70 + .34 * launchEase) * (1 - .60 * e)),
        rotation: (index % 2 ? -1 : 1) * .30 * launchEase * (1 - e),
        arrived: false,
    };
}
export function rewardImpactPose(elapsed: number, delay: number) {
    const p = clamp((elapsed - delay) / 230);
    return { alpha: elapsed < delay || p >= 1 ? 0 : .64 * (1 - p) ** 2, scale: .74 + p * .89 };
}

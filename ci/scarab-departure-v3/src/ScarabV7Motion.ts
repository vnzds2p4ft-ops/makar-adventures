import type { ScarabStation } from './ScarabVolleyMotion';
export type ScarabPoint = { x: number; y: number };
export const SEPARATE_END = 14 / 60;
export const DEPLOY = 22 / 60;
export const FACE_AT = 36 / 60;
export const FACE_END = 44 / 60;
export const SEARCH_AT = 64 / 60;
export const LOOK_RIGHT = 79 / 60;
export const LOOK_LEFT = 94 / 60;
export const ATTACK_AT = 102 / 60;
export const LOOP = 10 / 60;
export const STRIKE = 10 / 60;
export const SOLO_HOVER_SCALE = 1.42;
const SOLO_LOCK_SCALE = 1.46;
const HOVER_HEIGHT = 1.10, LOCK_HEIGHT = 1.24;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const smooth = (x: number) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOut = (x: number) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);

/** Signed offset = the original hit stagger minus the new visual
 * departure delay. A positive offset is held at lock; a negative offset
 * gently shortens the later scan, never the sideways split or front turn.
 * Thus visual order follows spatial lanes without changing target deadlines. */
export function scarabPlaybackTime(ageMs: number, baseDuration: number, contactTime: number, attackAt: number, staggerMs: number) {
    const lockMs = baseDuration * attackAt / contactTime;
    if (staggerMs >= 0) {
        const local = ageMs <= lockMs ? ageMs : Math.max(lockMs, ageMs - staggerMs);
        return clamp(local / baseDuration * contactTime, 0, contactTime);
    }
    const faceEndMs = baseDuration * FACE_END / contactTime;
    const advance = Math.min(-staggerMs, (lockMs - faceEndMs) * 0.55);
    const shortenedLock = lockMs - advance;
    const local = ageMs <= faceEndMs
        ? ageMs
        : ageMs <= shortenedLock
          ? faceEndMs + (ageMs - faceEndMs) * (lockMs - faceEndMs) / (shortenedLock - faceEndMs)
          : ageMs + advance;
    return clamp(local / baseDuration * contactTime, 0, contactTime);
}

export function createScarabFlight(
    start: ScarabPoint, target: ScarabPoint, cell: number,
    safeTop: number, safeBottom: number, safeLeft: number, safeRight: number,
    _direction = 1, reduced = false, station?: ScarabStation,
) {
    void _direction;
    const halfWidth = Math.max(0, (safeRight - safeLeft) / 2);
    const margin = Math.min(.52 * cell, .40 * halfWidth);
    const soloRadius = Math.max(0, Math.min(.88 * cell, halfWidth - margin));
    const soloCenter = clamp(start.x, safeLeft + margin + soloRadius, safeRight - margin - soloRadius);
    const top = safeTop + Math.min(.60 * cell, (safeBottom - safeTop) * .22);
    const bottom = safeBottom - Math.min(.30 * cell, (safeBottom - safeTop) * .15);
    const soloHoverY = clamp(start.y - 1.10 * cell, top, bottom);
    const soloLockX = soloCenter - soloRadius + .12 * soloRadius, soloLockY = Math.max(top, soloHoverY - .27 * cell);
    const radius = station ? Math.min(station.scanRadius, (safeRight - safeLeft) / 2) : soloRadius;
    const center = station ? clamp(station.x, safeLeft + radius, safeRight - radius) : soloCenter;
    const hoverY = station ? clamp(station.y, safeTop, safeBottom) : soloHoverY;
    const right = center + radius, left = center - radius;
    const lockX = left + .12 * radius, lockY = station ? Math.max(safeTop, hoverY - .12 * cell * station.scale) : soloLockY;
    const hoverScale = station ? Math.min(1.30, station.scale) : SOLO_HOVER_SCALE;
    const lockScale = station ? hoverScale * 1.025 : SOLO_LOCK_SCALE;
    // In a pair, leave on the horizontal axis first. A multi-row formation
    // opens diagonally into its own row, rather than overlapping along a lane.
    const splitY = station ? clamp(station.row === 0 ? start.y - .08 * cell : lerp(start.y, hoverY, .56), safeTop, safeBottom) : start.y;
    const side = Math.sign(center - start.x) || station?.side || 1;
    const flipX = !!station && side < 0 && !reduced;
    const splitHeading = station ? Math.atan2(center - start.x, -(splitY - start.y)) - side * .60 : 0;
    const splitScale = Math.min(1, hoverScale);
    const facing = Math.atan2(target.x - lockX, -(target.y - lockY));
    // Original contact clock is always derived from the original solo lock.
    const distance = Math.hypot(target.x - soloLockX, target.y - soloLockY) / cell;
    const cycles = clamp(Math.round((.10 + .042 * distance) / LOOP), 1, 2);
    const fly = cycles * LOOP, strikeAt = ATTACK_AT + fly, contactTime = reduced ? .30 : strikeAt + STRIKE;

    function sample(elapsed: number) {
        const t = clamp(elapsed, 0, contactTime);
        let x = start.x, y = start.y, height = 0, scale = 1, heading = 0, index = 0, progress = 0;
        if (reduced) {
            progress = smooth(t / contactTime); x = lerp(start.x, target.x, progress); y = lerp(start.y, target.y, progress);
            if (station) {
                const fan = Math.sin(Math.PI * progress);
                x += fan * station.side * .5 * cell;
                y += fan * station.row * .35 * cell;
                scale = lerp(Math.min(1, station.scale), 1, progress);
            }
        } else if (station && t <= SEPARATE_END) {
            // Real approach/unfolding frames turned into the direction of
            // travel; both scarabs start translating on the first active frame.
            const q = t / SEPARATE_END, move = easeOut(q);
            index = Math.min(22, Math.round(22 * q));
            x = lerp(start.x, center, move); y = lerp(start.y, splitY, smooth(q));
            heading = splitHeading * smooth(q * 3.2);
            height = .36 * smooth(q);
            scale = splitScale; // no camera growth during the initial split
        } else if (station && t <= FACE_AT) {
            // The scarab has reached its lane before it turns to the viewer.
            // Reuse actual V8 side→front frames 22–36, no artificial morphs.
            const q = (t - SEPARATE_END) / (FACE_AT - SEPARATE_END), v = smooth(q);
            index = Math.round(22 + (36 - 22) * q);
            x = center; y = lerp(splitY, hoverY, v);
            heading = splitHeading * (1 - v);
            height = lerp(.36, HOVER_HEIGHT, v);
            scale = lerp(splitScale, hoverScale, v);
        } else if (t <= ATTACK_AT) {
            const f = t * 60;
            index = Math.min(102, Math.round(f));
            if (t <= DEPLOY) {
                const rise = easeOut((f - 4) / 18), move = smooth((f - 4) / 18), crouch = f < 4 ? Math.sin(Math.PI * f / 4) : 0;
                x = lerp(start.x, center, move); y = lerp(start.y, hoverY, rise);
                height = HOVER_HEIGHT * rise; scale = 1 - .035 * crouch + (SOLO_HOVER_SCALE - 1) * rise;
            } else if (t <= SEARCH_AT) {
                const origin = station ? FACE_AT : DEPLOY;
                const wave = Math.sin(Math.PI * (t - origin) / (SEARCH_AT - origin));
                x = center; y = hoverY - .035 * cell * wave;
                height = HOVER_HEIGHT + .035 * wave; scale = hoverScale;
            } else if (t <= LOOK_RIGHT) {
                const v = smooth((t - SEARCH_AT) / (LOOK_RIGHT - SEARCH_AT));
                x = lerp(center, right, v); y = hoverY + .06 * cell * Math.sin(Math.PI * v);
                height = HOVER_HEIGHT; scale = hoverScale;
            } else if (t <= LOOK_LEFT) {
                const v = smooth((t - LOOK_RIGHT) / (LOOK_LEFT - LOOK_RIGHT));
                x = lerp(right, left, v); y = hoverY - .075 * cell * Math.sin(Math.PI * v);
                height = HOVER_HEIGHT; scale = hoverScale;
            } else {
                const v = smooth((t - LOOK_LEFT) / (ATTACK_AT - LOOK_LEFT));
                x = lerp(left, lockX, v); y = lerp(hoverY, lockY, v);
                height = lerp(HOVER_HEIGHT, LOCK_HEIGHT, v); scale = lerp(hoverScale, lockScale, v); heading = facing * v;
            }
        } else {
            const u = clamp((t - ATTACK_AT) / (fly + STRIKE), 0, 1);
            progress = Math.pow(u, 1.65);
            x = lerp(lockX, target.x, progress); y = lerp(lockY, target.y, progress);
            heading = facing; height = LOCK_HEIGHT * (1 - progress);
            scale = lerp(lockScale, Math.min(.68, lockScale), smooth(u));
            if (t < strikeAt) index = 103 + Math.min(10, Math.round(((t - ATTACK_AT) % LOOP) * 60));
            else index = 114 + Math.min(10, Math.round(clamp((t - strikeAt) / STRIKE, 0, 1) * 10));
        }
        x = clamp(x, safeLeft, safeRight); y = clamp(y, safeTop, safeBottom);
        let groundX = x, groundY = clamp(y + height * .70 * cell, safeTop, safeBottom);
        if (t >= contactTime - 1e-8) { x = groundX = target.x; y = groundY = target.y; progress = 1; height = 0; index = reduced ? 0 : 124; }
        return { x, y, groundX, groundY, height, scale, heading, index, progress, flipX, contact: t >= contactTime - 1e-8 };
    }
    return { sample, contactTime, cycles, strikeAt, searchAt: SEARCH_AT, attackAt: ATTACK_AT, sign: 1 };
}

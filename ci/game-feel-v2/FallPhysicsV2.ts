/** Render-only shared column travel. Logical cells are reserved by the
 * existing gravity/refill planner, not by animation progress. */
import { FALL_POWER, fallTravel } from './GameplayMotion';

export interface FallTrack {
    readonly fromY: number;
    readonly toY: number;
    readonly duration: number;
    readonly entryY?: number;
    readonly constrained: boolean;
    readonly ease: (progress: number) => number;
    readonly yAt: (seconds: number) => number;
}

const clamp = (v: number) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));

/** Inner islands and cells below a solid blocker should not show a new
 * chip drifting over the previous segment before it reaches its own inlet. */
export function fallEntryAlpha(y: number, entryY: number, size: number): number {
    const fade = Math.max(1, size * 0.35);
    const t = clamp((y - entryY + fade) / fade);
    return t * t * (3 - 2 * t);
}

/** A rear piece can follow a deliberately slow forming bonus without
 * catching it. No extra global wait: its timeline is extended only until
 * its own destination is reachable. Normal gravity stays on the same
 * spatial acceleration curve, independent of destination. */
export function planFallTrack(
    fromY: number,
    toY: number,
    tileSize: number,
    naturalDuration: number,
    leader?: FallTrack,
    entryY?: number,
): FallTrack {
    const distance = Math.max(0, toY - fromY);
    const duration0 = Math.max(0.001, naturalDuration);
    const spacing = Math.max(1, tileSize);
    const epsilon = 0.001;
    const candidate =
        leader && leader.fromY - fromY >= spacing - epsilon && leader.toY - toY >= spacing - epsilon
            ? leader
            : undefined;
    // Ordinary equal-acceleration travel cannot intersect. Skip recursive
    // leader sampling on the normal path; only slower forming stacks need it.
    const acceleration = (d: number, seconds: number) => d / seconds ** FALL_POWER;
    const front = candidate && (candidate.constrained ||
        acceleration(distance, duration0) >
        acceleration(candidate.toY - candidate.fromY, candidate.duration) * (1 + 1e-9))
        ? candidate : undefined;
    const yAt = (seconds: number) => {
        const travel = fromY + distance * fallTravel(seconds / duration0);
        return front ? Math.max(fromY, Math.min(travel, front.yAt(seconds) - spacing)) : travel;
    };
    let duration = duration0;
    if (front && yAt(duration) < toY - epsilon) {
        let lo = duration;
        let hi = Math.max(lo, front.duration);
        // The leader's last cell always leaves enough space for the rear
        // destination (checked above); solve earliest contact monotonically.
        for (let i = 0; i < 24; i++) {
            const mid = (lo + hi) / 2;
            if (yAt(mid) >= toY - epsilon) hi = mid;
            else lo = mid;
        }
        duration = hi;
    }
    const sample = (seconds: number) => seconds >= duration ? toY : yAt(Math.max(0, seconds));
    return {
        fromY,
        toY,
        duration,
        entryY,
        constrained: !!front,
        yAt: sample,
        ease: (progress) => !distance ? clamp(progress) : clamp((sample(clamp(progress) * duration) - fromY) / distance),
    };
}

/** Gravity lists existing chips bottom-to-top; refill returns new chips
 * bottom-to-top too. One context ties both phases together in each column. */
export class FallBatch {
    private readonly tracks = new Map<number, FallTrack[]>();
    constructor(private readonly tileSize: number) {}

    add(column: number, fromY: number, toY: number, seconds: number, entryY?: number): FallTrack {
        const tracks = this.tracks.get(column) ?? [];
        const leader = tracks
            .filter(track => track.fromY - fromY >= this.tileSize - 0.001 && track.toY - toY >= this.tileSize - 0.001)
            .reduce<FallTrack | undefined>((nearest, track) => !nearest || track.fromY < nearest.fromY ? track : nearest, undefined);
        const track = planFallTrack(fromY, toY, this.tileSize, seconds, leader, entryY);
        tracks.push(track);
        this.tracks.set(column, tracks);
        return track;
    }
}

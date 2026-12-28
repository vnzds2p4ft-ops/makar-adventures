/** Opt-in QA data only. No timestamps tied to user identity, network, or persistence. */
export const PROFILE_PHASES = ['menu', 'idle', 'action', 'cascade', 'result'] as const;
export type DeviceProfilePhase = (typeof PROFILE_PHASES)[number];
export type ProfilePhase = DeviceProfilePhase | 'paused';
export const PROFILE_TIMELINE_LIMIT = 300;
const HISTOGRAM_LIMIT = 250;
const activePhase = (phase: DeviceProfilePhase) => phase === 'action' || phase === 'cascade';
export interface DeviceProfileLoad {
    pieces: number;
    formationNodes: number;
    effectLayerNodes: number;
    vectorEffects: number;
    fragmentSprites: number;
    pooledSprites: number;
    goalFlights: number;
    cascadeRound: number;
}
export interface DeviceProfileSample {
    elapsedMs: number;
    phase: DeviceProfilePhase;
    level: number | null;
    epoch: number | null;
    heapUsedBytes: number | null;
    canvasWidth: number;
    canvasHeight: number;
    load: DeviceProfileLoad | null;
    recentFrames: { count: number; fps: number; p95: number; max: number; slow: number } | null;
}
export interface ProfileGame {
    profilePhase(): ProfilePhase;
    profileLevel(): number;
    profileEpoch(): number;
    profileLoad(): DeviceProfileLoad;
}
class FrameAggregate {
    private readonly bins = new Float64Array(HISTOGRAM_LIMIT + 1);
    count = 0;
    elapsedMs = 0;
    maxMs = 0;
    over16 = 0;
    over33 = 0;
    over50 = 0;
    over100 = 0;
    add(ms: number) {
        this.count++;
        this.elapsedMs += ms;
        this.maxMs = Math.max(ms, this.maxMs);
        this.bins[Math.min(HISTOGRAM_LIMIT, Math.max(0, Math.ceil(ms) - 1))]++;
        if (ms > 1000 / 60) this.over16++;
        if (ms > 1000 / 30) this.over33++;
        if (ms > 50) this.over50++;
        if (ms > 100) this.over100++;
    }
    snapshot() {
        let bin = 0, cumulative = 0;
        const threshold = Math.ceil(this.count * 0.95);
        if (threshold) {
            while (bin < HISTOGRAM_LIMIT && (cumulative += this.bins[bin]) < threshold) bin++;
        }
        return {
            frames: this.count,
            elapsedMs: this.elapsedMs,
            fps: this.count ? this.count * 1000 / this.elapsedMs : null,
            // Rounded-up 1ms histogram; overflow is explicitly marked, never clipped into a fake value.
            p95UpperMs: this.count && bin < HISTOGRAM_LIMIT ? bin + 1 : null,
            p95Above250Ms: this.count > 0 && bin === HISTOGRAM_LIMIT,
            maxFrameMs: this.count ? this.maxMs : null,
            framesOver16_67Ms: this.over16,
            framesOver33_33Ms: this.over33,
            framesOver50Ms: this.over50,
            framesOver100Ms: this.over100,
        };
    }
}
/** Performance.memory is nonstandard and commonly absent on Safari. Null is not zero. */
export function readHeapUsedBytes(perf: unknown): number | null {
    try {
        const bytes = (perf as { memory?: { usedJSHeapSize?: unknown } } | null)?.memory?.usedJSHeapSize;
        return typeof bytes === 'number' && Number.isFinite(bytes) && bytes > 0 ? bytes : null;
    } catch {
        return null;
    }
}
const LOAD_KEYS = ['pieces','formationNodes','effectLayerNodes','vectorEffects','fragmentSprites','pooledSprites','goalFlights','cascadeRound'] as const;
export class DeviceProfile {
    private readonly all = new FrameAggregate();
    private readonly phases = Object.fromEntries(PROFILE_PHASES.map(p => [p, new FrameAggregate()])) as Record<DeviceProfilePhase, FrameAggregate>;
    private readonly ring: DeviceProfileSample[] = [];
    private cursor = 0;
    private sampleCount = 0;
    private heapSamples = 0;
    private heapFirst: number | null = null;
    private heapLast: number | null = null;
    private heapMin: number | null = null;
    private heapMax: number | null = null;
    private peaks: DeviceProfileLoad | null = null;
    private activeMs: number | null = null;
    private completed = 0;
    private interrupted = 0;
    private operationTotalMs = 0;
    private operationMaxMs = 0;
    private boundaries = 0;
    private visits = 0;
    private skippedIntervals = 0;
    get elapsedMs() { return this.all.elapsedMs; }
    frame(ms: number, phase: DeviceProfilePhase) {
        if (!Number.isFinite(ms) || ms <= 0 || !this.phases[phase]) return;
        this.all.add(ms);
        this.phases[phase].add(ms);
        if (activePhase(phase)) {
            this.activeMs = (this.activeMs ?? 0) + ms;
        } else if (this.activeMs !== null) {
            this.completed++;
            this.operationTotalMs += this.activeMs;
            this.operationMaxMs = Math.max(this.operationMaxMs, this.activeMs);
            this.activeMs = null;
        }
    }
    /** Must be called at route/epoch changes, backgrounding, or pause, before accepting another frame. */
    visit() { this.visits++; }
    breakSegment() {
        this.boundaries++;
        if (this.activeMs !== null) this.interrupted++;
        this.activeMs = null;
    }
    skipInterval() { this.skippedIntervals++; }
    sample(input: Omit<DeviceProfileSample, 'elapsedMs'>) {
        const heap = typeof input.heapUsedBytes === 'number' && Number.isFinite(input.heapUsedBytes) && input.heapUsedBytes > 0
            ? input.heapUsedBytes : null;
        const load = input.load ? { ...input.load } : null;
        if (heap !== null) {
            this.heapSamples++;
            this.heapFirst ??= heap;
            this.heapLast = heap;
            this.heapMin = Math.min(this.heapMin ?? heap, heap);
            this.heapMax = Math.max(this.heapMax ?? heap, heap);
        }
        if (load) {
            if (!this.peaks) this.peaks = { ...load };
            else for (const key of LOAD_KEYS) this.peaks[key] = Math.max(this.peaks[key], load[key]);
        }
        this.ring[this.cursor] = { ...input, load, recentFrames: input.recentFrames ? { ...input.recentFrames } : null, heapUsedBytes: heap, elapsedMs: this.elapsedMs };
        this.cursor = (this.cursor + 1) % PROFILE_TIMELINE_LIMIT;
        this.sampleCount++;
    }
    report() {
        const timeline = this.ring.length < PROFILE_TIMELINE_LIMIT
            ? this.ring.slice()
            : [...this.ring.slice(this.cursor), ...this.ring.slice(0, this.cursor)];
        return {
            schema: 'makar-device-profile-v1',
            foreground: this.all.snapshot(),
            phases: Object.fromEntries(PROFILE_PHASES.map(p => [p, this.phases[p].snapshot()])),
            operations: {
                completed: this.completed,
                interrupted: this.interrupted,
                stillActive: this.activeMs !== null,
                currentObservedMs: this.activeMs,
                meanCompletedMs: this.completed ? this.operationTotalMs / this.completed : null,
                maxCompletedMs: this.completed ? this.operationMaxMs : null,
            },
            segments: { boundaries: this.boundaries, gameplayVisits: this.visits, skippedIntervals: this.skippedIntervals },
            heap: {
                source: this.heapSamples ? 'performance.memory.usedJSHeapSize' : 'unavailable',
                samples: this.heapSamples,
                firstBytes: this.heapFirst, lastBytes: this.heapLast, minBytes: this.heapMin, maxBytes: this.heapMax,
            },
            sampledLoadPeaks: this.peaks ? { ...this.peaks } : null,
            samplesCaptured: this.sampleCount,
            samplesRetained: timeline.length,
            timeline: timeline.map(s => ({ ...s, load: s.load ? { ...s.load } : null, recentFrames: s.recentFrames ? { ...s.recentFrames } : null })),
            notes: [
                'Foreground ticker elapsedMS; first interval after a route, epoch, pause or visibility transition is excluded.',
                'Phase is sampled at ticker boundaries. Operation durations are observed action/cascade spans, not CPU time.',
                'All-session p95 is a 1 ms upper-bound histogram; null with overflow means p95 exceeds 250 ms.',
                'Heap is optional, browser-reported JS heap only; load counts and canvas dimensions are proxies, not RAM or GPU memory.',
                'One-second timeline includes rolling 180-frame timing, newest 300 samples; lifetime frame/heap aggregates are retained.',
            ],
        };
    }
}

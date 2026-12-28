import type { Ticker } from 'pixi.js';
import { FrameTimingWindow, UiRefreshClock } from './performancePolicy';
import { DeviceProfile, readHeapUsedBytes, type DeviceProfilePhase, type ProfileGame } from './DeviceProfile';

/** QA-only local profiler. No game input hooks, storage, network requests or asset changes. */
export function installPerformanceProbe(
    ticker: Ticker,
    route: () => unknown,
    canRun: () => boolean,
    game: () => ProfileGame | undefined,
    canvasSize: () => { width: number; height: number },
) {
    const recent = new FrameTimingWindow();
    const clock = new UiRefreshClock(1000);
    const profile = new DeviceProfile();
    const panel = document.createElement('div');
    panel.id = 'makar-perf-probe';
    panel.setAttribute('aria-label', 'Диагностика производительности');
    panel.style.cssText =
        'position:fixed;left:8px;top:calc(env(safe-area-inset-top, 0px) + 2px);z-index:2147481000;background:#14362ef2;color:#fff4cf;border:1px solid #e1c17b;border-radius:7px;padding:4px 7px;pointer-events:none;max-width:calc(100vw - 16px);font:11px/1.3 monospace';
    const badge = document.createElement('output');
    badge.textContent = 'FPS · измерение…';
    badge.style.cssText = 'display:block;white-space:normal';
    const controls = document.createElement('div');
    controls.style.cssText = 'display:flex;gap:6px;margin-top:3px;pointer-events:none';
    const button = (label: string) => {
        const el = document.createElement('button');
        el.type = 'button';
        el.textContent = label;
        el.style.cssText = 'pointer-events:auto;border:1px solid #a7b49a;background:#284e45;color:white;border-radius:5px;padding:5px 8px;font:12px system-ui;min-height:30px';
        controls.appendChild(el);
        return el;
    };
    const toggle = button('Пауза записи');
    const download = button('Отчёт JSON');
    panel.append(badge, controls);
    document.body.appendChild(panel);
    let recording = true, segment = false, current: unknown, currentEpoch: number | null = null;
    let priorPhase: DeviceProfilePhase = 'menu';
    let previousVisitRoute: unknown, previousVisitEpoch: number | null = null, hadVisit = false;
    let exportUrl: string | undefined;
    const breakSegment = () => {
        if (segment) profile.breakSegment();
        segment = false;
        current = undefined;
        currentEpoch = null;
        recent.reset();
        clock.reset();
    };
    const reset = () => {
        breakSegment();
        if (recording) badge.textContent = 'FPS · ожидание…';
    };
    const setRecording = (next: boolean) => {
        recording = next;
        reset();
        toggle.textContent = recording ? 'Пауза записи' : 'Продолжить запись';
        badge.textContent = recording ? 'FPS · измерение…' : 'Запись приостановлена · отчёт доступен';
    };
    toggle.addEventListener('click', () => setRecording(!recording));
    download.addEventListener('click', () => {
        // Invoked directly by a user gesture. Export only local diagnostics, no user data.
        if (exportUrl) URL.revokeObjectURL(exportUrl);
        exportUrl = URL.createObjectURL(new Blob([JSON.stringify(profile.report(), null, 2)], { type: 'application/json' }));
        const a = document.createElement('a');
        a.href = exportUrl;
        a.download = 'makar-device-profile.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
    });
    const sampleTick = (time: Ticker) => {
        if (!recording || !canRun()) {
            if (segment) reset();
            return;
        }
        const next = route();
        const screen = game();
        const epoch = screen?.profileEpoch() ?? null;
        const phase = screen?.profilePhase() ?? 'menu';
        if (phase === 'paused') {
            if (segment) reset();
            return;
        }
        if (!segment || next !== current || epoch !== currentEpoch) {
            breakSegment();
            // Same epoch after foreground resume is not a new level visit.
            if (screen && (!hadVisit || next !== previousVisitRoute || epoch !== previousVisitEpoch)) {
                profile.visit();
                previousVisitRoute = next;
                previousVisitEpoch = epoch;
                hadVisit = true;
            }
            if (!screen) hadVisit = false;
            segment = true;
            current = next;
            currentEpoch = epoch;
            priorPhase = phase;
            profile.skipInterval();
            return;
        }
        // Raw, non-clamped elapsedMS; charge each interval to the previous observed phase.
        profile.frame(time.elapsedMS, priorPhase);
        priorPhase = phase;
        recent.add(time.elapsedMS);
        if (!clock.due(performance.now())) return;
        const data = recent.snapshot();
        const heap = readHeapUsedBytes(performance);
        const size = canvasSize();
        profile.sample({
            phase, level: screen?.profileLevel() ?? null, epoch,
            heapUsedBytes: heap, canvasWidth: size.width, canvasHeight: size.height,
            load: screen?.profileLoad() ?? null, recentFrames: data ?? null,
        });
        if (data) {
            const memoryLabel = heap === null ? 'JS heap н/д' : 'JS ' + (heap / 1048576).toFixed(1) + ' MiB';
            badge.textContent = Math.round(data.fps) + ' FPS · p95 ' + data.p95.toFixed(0) +
                ' ms · >33 ms ' + data.slow + '/' + data.count + ' · ' + memoryLabel + ' · ' + phase;
        }
    };
    const tick = (time: Ticker) => {
        try { sampleTick(time); }
        catch (error) {
            // A telemetry-only fault must never reject a player action or stop Pixi.
            setRecording(false);
            badge.textContent = 'Диагностика приостановлена · отчёт доступен';
            console.warn('[Performance] Sampling paused', error);
        }
    };
    ticker.add(tick);
    document.addEventListener('visibilitychange', reset);
    globalThis.addEventListener('pagehide', reset);
    globalThis.addEventListener('pageshow', reset);
    return () => {
        ticker.remove(tick);
        document.removeEventListener('visibilitychange', reset);
        globalThis.removeEventListener('pagehide', reset);
        globalThis.removeEventListener('pageshow', reset);
        if (exportUrl) URL.revokeObjectURL(exportUrl);
        panel.remove();
    };
}

// Optional browser-layer motion. Missing JS or reduced motion never blocks navigation.
type MotionKind = 'modal' | 'page' | 'category';
type MotionApi = {
    enter: (node: HTMLElement | null, kind: MotionKind, direction?: number) => void;
    leave: (node: HTMLElement | null, kind?: MotionKind, direction?: number) => Promise<void>;
    reset: (node: HTMLElement | null) => void;
    nudge: (node: HTMLElement | null, direction?: number) => void;
};
function api() {
    return typeof window === 'undefined'
        ? undefined
        : (window as Window & { makarNavigationMotion?: MotionApi }).makarNavigationMotion;
}
export function enterNavigationSurface(node: HTMLElement | null, kind: MotionKind, direction = 1) {
    try { api()?.enter(node, kind, direction); } catch { /* static fallback */ }
}
export async function leaveNavigationSurface(node: HTMLElement | null, kind: MotionKind, direction = 1) {
    try { await api()?.leave(node, kind, direction); } catch { /* always close */ }
}
export function resetNavigationSurface(node: HTMLElement | null) {
    try { api()?.reset(node); } catch { /* static fallback */ }
}
export function nudgeNavigationContent(node: HTMLElement | null, direction = 1) {
    try { api()?.nudge(node, direction); } catch { /* static fallback */ }
}

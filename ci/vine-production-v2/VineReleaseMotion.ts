/** The 13-frame sheets contain the actual shortening curve and leaf movement.
 * Start and end are exact authored stable stages; never interpolate opacity across two covers. */
export const VINE_RELEASE_FRAME_COUNT = 13;
export const VINE_RELEASE_DURATION = 420;
export const VINE_RELEASE_LIMIT = 24;
export function vineReleaseFrame(elapsed: number) {
    const t = Math.max(0, Math.min(1, (Number.isFinite(elapsed) ? elapsed : 0) / VINE_RELEASE_DURATION));
    return { frame: Math.min(VINE_RELEASE_FRAME_COUNT - 1, Math.floor(t * (VINE_RELEASE_FRAME_COUNT - 1))), done: t >= 1 };
}

import type { FieldCell } from './ObstacleField2508';

export const DISC_RELEASE_MS = 250;
export const DISC_FLIGHT_MS = 330;
export const DISC_CHARGES = 4;
export type RewardCandidate = FieldCell & { priority: number };
export function discSchedule(index: number) {
    const launch = index * DISC_RELEASE_MS;
    return { launch, impact: launch + DISC_FLIGHT_MS };
}
export function rewardCellKey(p: FieldCell) {
    return p.row + ':' + p.column;
}
export function planDiscCharges(input: RewardCandidate[], origin: FieldCell): FieldCell[][] {
    const distance = (a: FieldCell, b: FieldCell) => Math.abs(a.row-b.row)+Math.abs(a.column-b.column);
    const cells = [...input].filter(p => p.priority > -10000).sort((a,b)=>b.priority-a.priority || distance(b,origin)-distance(a,origin) || a.row-b.row || a.column-b.column);
    const reserved = new Set<string>();
    const result: FieldCell[][] = [];
    for (let i=0;i<DISC_CHARGES;i++) {
        const anchor = cells.find(p=>!reserved.has(rewardCellKey(p)));
        if (!anchor) break;
        reserved.add(rewardCellKey(anchor));
        const side = cells.find(p=>!reserved.has(rewardCellKey(p)) && distance(p,anchor)===1);
        if (side) reserved.add(rewardCellKey(side));
        result.push(side ? [anchor,side]:[anchor]);
    }
    return result;
}
export function statueWaveDelay(p: FieldCell, origin: FieldCell, maxDistance: number) {
    return Math.round(Math.hypot(p.row-origin.row,p.column-origin.column)/Math.max(1,maxDistance)*5)*70;
}

// Crate V2: deterministic, cell-relative motion. No scene/game-state mutation.
// Indices 0–5 are the six original Blender renders: brace, rail, plank A/B, splinter, chip.
export type CrateDebris = {
    frame: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    gravity: number;
    size: number;
    rotation: number;
    spin: number;
    life: number;
    delay: number;
};
const clamp = (n: number) => Math.min(1, Math.max(0, n));
export const CRATE_IMPACT_MS = 190;
export const CRATE_DEBRIS_LIMIT = 56;
export function crateImpactPose(elapsed: number) {
    const t = clamp(elapsed / CRATE_IMPACT_MS);
    const pulse = Math.sin(t * Math.PI * 3) * (1 - t) ** 2;
    return { x: 1 + 0.075 * pulse, y: 1 - 0.12 * pulse, rotation: 0.065 * Math.sin(t * Math.PI * 4) * (1 - t) };
}
export function crateBurstPlan(before: number, after: number, row: number, column: number): CrateDebris[] {
    if (before < 1 || before > 3 || after < 0 || after >= before) return [];
    const final = after === 0;
    const debris: CrateDebris[] = [];
    let seed = (Math.imul(row + 17, 73856093) ^ Math.imul(column + 23, 19349663) ^ before * 83492791) >>> 0;
    const rng = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
    // Distinct damaged brace geometry on each of the first two hits. The last hit
    // explodes real slats and rails. Origins and trajectories stay local to the cell.
    const large = final
        ? [[2,-.27,-.12,-.60,-.54,.48,-.36], [3,.23,-.13,.62,-.70,.48,.30],
           [1,0,-.31,.14,-.78,.53,1.24], [2,-.17,.10,-.40,-.30,.42,.10], [1,.19,.25,.57,-.18,.45,1.32]]
        : before === 3
          ? [[0,-.17,-.17,-.47,-.47,.40,-.84], [0,.15,.12,.48,-.31,.35,-.67]]
          : [[0,-.14,.13,-.46,-.42,.40,.73], [0,.19,-.17,.48,-.57,.38,.77], [1,.07,-.31,.20,-.64,.26,1.24]];
    for (const [frame,x,y,vx,vy,size,rotation] of large) {
        debris.push({ frame,x,y,vx,vy,gravity:.66,size,rotation,spin:(rng()>.5?1:-1)*(1.0+rng()*2.5), life:final?430+rng()*90:310+rng()*90,delay:0 });
    }
    const chips = final ? 5 : 3;
    for (let i=0;i<chips;i++) {
        const a = rng()*Math.PI*2;
        const speed = .27+rng()*.53;
        debris.push({frame:i%2===0?4:5,x:(rng()-.5)*.52,y:(rng()-.5)*.55,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed-.32,gravity:.53,
            size:.11+rng()*.075,rotation:rng()*Math.PI,spin:(rng()>.5?1:-1)*(3+rng()*3),life:290+rng()*170,delay:rng()*30});
    }
    // Last, soft dust; no full-cell flash. This is a short, low-alpha underlay.
    for(let i=0;i<(final?4:2);i++){
        const sign=i%2===0?-1:1;
        debris.push({frame:-1,x:sign*(.12+rng()*.20),y:.12+rng()*.15,vx:sign*(.25+rng()*.22),vy:-.10-rng()*.15,gravity:.02,
            size:.22+rng()*.16,rotation:0,spin:0,life:260+rng()*100,delay:15+rng()*22});
    }
    return debris;
}
export function crateDebrisPose(p: CrateDebris, elapsed: number) {
    const t = clamp((elapsed-p.delay)/p.life);
    const visible = elapsed >= p.delay && t < 1;
    const dust = p.frame < 0;
    const fade = clamp((t-.55)/.45);
    return {
        x:p.x+p.vx*t, y:p.y+p.vy*t+p.gravity*t*t,
        rotation:p.rotation+p.spin*t,
        size:p.size*(dust ? .54+1.12*t : 1-.25*fade),
        alpha:visible ? (dust ? .30*Math.sin(Math.PI*t) : 1-fade*fade) : 0,
        done: elapsed >= p.life+p.delay,
    };
}

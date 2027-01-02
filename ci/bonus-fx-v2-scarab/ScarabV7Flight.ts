// MAKAR_BONUS_FX_V2_SCARAB
import type { ScarabStation } from './ScarabVolleyMotion';
import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { scarabFlightBudget, scarabPalette, scarabPresentation, scarabWakeSamples } from './ScarabFxV2';
let activeFlights = 0;
import { getScarabV7 } from './ScarabV7Art';
import { approvedBonusAlias } from './BonusArt214';
import { createScarabFlight, scarabPlaybackTime, type ScarabPoint } from './ScarabV7Motion';
type Host = {
    parent: Container;
    tile: number;
    width: number;
    height: number;
    start: ScarabPoint;
    target: ScarabPoint;
    name: string;
    carry?: string;
    extra: number;
    stagger?: number;
    reduced: boolean;
    station?: ScarabStation;
    active: () => boolean;
    wait: () => Promise<boolean>;
    delta: () => number;
    launch: () => void;
    land: () => void;
};
// Original native atlas; bounded vector wake and a fixed cue on the actual target.
// Target, launch delay and hit stay in the host.
export async function playScarabV7(h: Host): Promise<boolean> {
    if (!h.active()) return false;
    const frames = getScarabV7(h.name),
        idle = approvedBonusAlias(h.name);
    if (!frames && !idle) return false;
    const tile = h.tile,
        path = createScarabFlight(
            h.start,
            h.target,
            tile,
            -h.height / 2 + tile * 0.42,
            h.height / 2 - tile * 0.42,
            -h.width / 2 + tile * 0.42,
            h.width / 2 - tile * 0.42,
            1,
            h.reduced,
            h.station,
        );
    const root = new Container();
    root.eventMode = 'none';
    const model = new Sprite(frames && !h.reduced ? frames[0] : Texture.from(idle ?? h.name));
    model.anchor.set(0.5);
    model.eventMode = 'none';
    const shadow = Sprite.from('makar-contact-shadow');
    shadow.anchor.set(0.5);
    shadow.eventMode = 'none';
    const budget = scarabFlightBudget(activeFlights, h.reduced);
    const palette = scarabPalette(h.name);
    const wake = budget.wake ? new Graphics() : undefined;
    const cue = budget.cue ? new Graphics() : undefined;
    if (cue) {
        cue.eventMode = 'none';
        cue.position.set(h.target.x, h.target.y);
        // Four quiet corner ticks, inside the target cell, never a cross-board marker.
        for (const sx of [-1, 1])
            for (const sy of [-1, 1]) {
                const k = tile * 0.39,
                    end = tile * 0.26;
                cue.moveTo(sx * end, sy * k)
                    .lineTo(sx * k, sy * k)
                    .lineTo(sx * k, sy * end)
                    .stroke({ color: palette.edge, width: tile * 0.055, alpha: 0.8, cap: 'round', join: 'round' });
                cue.moveTo(sx * end, sy * k)
                    .lineTo(sx * k, sy * k)
                    .lineTo(sx * k, sy * end)
                    .stroke({ color: palette.core, width: tile * 0.027, alpha: 1, cap: 'round', join: 'round' });
            }
        cue.alpha = 0;
        root.addChild(cue);
    }
    root.addChild(shadow);
    if (wake) {
        wake.eventMode = 'none';
        root.addChild(wake);
    }
    root.addChild(model);
    const cargo = h.carry ? new Sprite(Texture.from(approvedBonusAlias(h.carry) ?? h.carry)) : undefined;
    if (cargo) {
        cargo.anchor.set(0.5);
        cargo.eventMode = 'none';
        root.addChild(cargo);
    }
    const show = !!frames && !h.reduced;
    const baseDuration = path.contactTime * 1000 + Math.max(0, h.extra);
    const stagger = h.reduced ? 0 : Math.max(-380, h.stagger ?? 0);
    const duration = baseDuration + stagger;
    const bounds = {
        left: -h.width / 2 + tile * 0.42,
        right: h.width / 2 - tile * 0.42,
        top: -h.height / 2 + tile * 0.42,
        bottom: h.height / 2 - tile * 0.42,
    };
    const poseAt = (time: number, age: number) =>
        scarabPresentation(
            path.sample(time),
            time,
            age,
            path.attackAt,
            path.contactTime,
            tile,
            bounds,
            !!h.station,
            h.reduced,
            h.target,
        );
    function render(age: number) {
        const time = scarabPlaybackTime(age, baseDuration, path.contactTime, path.attackAt, stagger);
        const p = poseAt(time, age);
        if (cue) cue.alpha = p.cue;
        if (wake) {
            wake.clear();
            const samples = scarabWakeSamples(time, path.attackAt, path.contactTime, budget.wake);
            for (let i = samples.length - 1; i > 0; i--) {
                const a = samples[i],
                    b = samples[i - 1],
                    pa = poseAt(a.time, age),
                    pb = poseAt(b.time, age);
                const alpha = b.alpha * p.wake;
                if (alpha <= 0) continue;
                wake.moveTo(pa.x, pa.y)
                    .lineTo(pb.x, pb.y)
                    .stroke({ color: palette.colour, width: tile * b.width * 1.75, alpha: alpha * 0.47, cap: 'round' });
                wake.moveTo(pa.x, pa.y)
                    .lineTo(pb.x, pb.y)
                    .stroke({ color: palette.core, width: tile * b.width * 0.58, alpha: alpha * 0.91, cap: 'round' });
                if (budget.glints && i === 3)
                    wake.circle(pa.x, pa.y, tile * 0.023).fill({ color: palette.core, alpha: alpha * 0.8 });
            }
        }
        if (show && frames) model.texture = frames[p.index];
        model.position.set(p.x, p.y);
        model.rotation = h.reduced ? 0 : p.heading;
        // Preserve the native crop, while reducing the perspective enlargement.
        const visualScale = tile * p.scale;
        model.width = visualScale * (show ? 2.1 : 1.1);
        model.height = visualScale * (show ? (2.1 * 112) / 144 : 1.1);
        if (h.station && !h.reduced) model.scale.x = Math.abs(model.scale.x) * (p.flipX ? -1 : 1);
        shadow.position.set(p.groundX, p.groundY + tile * 0.25);
        shadow.width = tile * (0.58 + 0.24 * p.height);
        shadow.height = tile * (0.18 + 0.06 * p.height);
        shadow.alpha = p.height > 0.01 ? 0.28 / (1 + 1.5 * p.height) : 0;
        if (cargo) {
            // Carried bonus follows the lower body and converges on exactly the same target.
            cargo.position.set(
                p.x - Math.sin(p.heading) * tile * p.cargoOffset,
                p.y + Math.cos(p.heading) * tile * p.cargoOffset,
            );
            cargo.width = cargo.height = tile * (0.37 + 0.09 * Math.min(1, p.scale));
            cargo.alpha = 0.95;
        }
    }
    activeFlights++;
    try {
        h.parent.addChild(root);
        h.launch();
        for (let elapsed = 0; elapsed < duration && h.active(); ) {
            render(elapsed);
            if (!(await h.wait()) || !h.active()) return false;
            elapsed += Math.max(1, Math.min(40, h.delta()));
        }
        if (!h.active()) return false;
        render(duration);
        if (!(await h.wait()) || !h.active()) return false;
        h.land();
        return h.active();
    } finally {
        activeFlights--;
        if (!root.destroyed) root.destroy({ children: true });
    }
}

// SPECIAL_EFFECTS_V1

// SCARAB_FORMATION_V1

// SCARAB_CHOREOGRAPHY_V2

// SCARAB_DEPARTURE_V3

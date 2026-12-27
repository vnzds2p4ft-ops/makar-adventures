import { Assets, Rectangle, Texture } from 'pixi.js';
import type { FieldObstacleKind } from '../match3/ObstacleField2508';

let loading: Promise<void> | undefined;
const frames: Texture[] = [];
export function loadHazardObstacleArt() {
    return (loading ??= (async () => {
        try {
            const atlas = await Assets.load<Texture>({
                alias: 'hazards-2d-v1',
                src: new URL('adventure-crafted/hazards-2d-v1/atlas.webp', document.baseURI).href,
            });
            for (let i = 0; i < 12; i++)
                frames[i] = new Texture({
                    source: atlas.source,
                    frame: new Rectangle((i % 4) * 256 + 2, Math.floor(i / 4) * 256 + 2, 252, 252),
                });
        } catch (error) {
            loading = undefined;
            console.warn('[Hazards 2D] Art fallback', error);
        }
    })());
}
export function hazardObstacleTexture(kind: FieldObstacleKind, stage: number): Texture | undefined {
    if (kind === 'magicTrap') return frames[stage === 2 ? 1 : 0];
    if (kind === 'frostTotem') return frames[stage >= 2 ? 2 : 3];
    if (kind === 'sandVortex') return frames[stage >= 2 ? 4 : 5];
    if (kind === 'pearlShell') return frames[stage >= 2 ? 6 : stage === 1 ? 7 : 8];
    return undefined;
}
export function hazardOverlayTexture(name: 'freeze' | 'frostWarning' | 'vortexWarning' | 'vortexPullTarget') {
    return name === 'freeze' ? frames[9] : name === 'frostWarning' ? frames[10] : name === 'vortexWarning' ? frames[11] : undefined;
}
export function isProductionHazard(kind: FieldObstacleKind) {
    return kind === 'magicTrap' || kind === 'frostTotem' || kind === 'sandVortex' || kind === 'pearlShell';
}

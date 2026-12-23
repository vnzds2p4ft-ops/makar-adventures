import { Assets, Texture } from 'pixi.js';
import type { FieldObstacleKind } from '../match3/ObstacleField2508';

export const v2ArtStages = [
    'crate-1',
    'crate-2',
    'crate-3',
    'magicWater-1',
    'moss-1',
    'moss-2',
    'iceV2-1',
    'iceV2-2',
    'ancientAltar-0',
    'ancientAltar-1',
    'ancientAltar-2',
    'ancientAltar-3',
    'relic-1',
] as const;
const textures = new Map<string, Texture>();
let loading: Promise<void> | undefined;
export function loadV2ObstacleArt() {
    if (!loading) {
        loading = Promise.all(
            v2ArtStages.map(async (name) => {
                try {
                    const texture = await Assets.load<Texture>({
                        alias: 'ac2509-obstacle-' + name,
                        src: new URL('adventure-crafted/obstacles2509/' + name + '.webp', document.baseURI).href,
                    });
                    textures.set(name, texture);
                } catch (err) {
                    console.warn('[AC.25.09] Obstacle art fallback', name, err);
                }
            }),
        ).then(() => {});
    }
    return loading;
}
export function v2Texture(kind: FieldObstacleKind, stage: number) {
    return textures.get(kind + '-' + stage);
}
export function v2RelicTexture() {
    return textures.get('relic-1');
}
export function v2GoalTexture(kind: FieldObstacleKind) {
    if (kind === 'ancientAltar') return v2RelicTexture() ?? Texture.EMPTY;
    return v2Texture(kind, kind === 'crate' ? 3 : kind === 'magicWater' ? 1 : 2) ?? Texture.EMPTY;
}

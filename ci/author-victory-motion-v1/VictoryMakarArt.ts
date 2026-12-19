import { Assets, Rectangle, Texture } from 'pixi.js';
import { VICTORY_MAKAR_FRAME_COUNT } from './VictoryMakarMotion';

const ATLAS_PATH = 'author-victory-motion-v1/makar-victory-atlas.webp';
const FRAME_WIDTH = 300;
const FRAME_HEIGHT = 392;
let frames: Texture[] = [];
let pending: Promise<void> | undefined;
/** Optional single-atlas game-bundle preload. A network/format failure preserves
 * the existing static victory illustration and must not stop a level loading. */
export function loadVictoryMakarArt(): Promise<void> {
    if (pending) return pending;
    pending = (async () => {
        if (typeof document === 'undefined') return;
        try {
            const atlas = await Assets.load<Texture>(new URL(ATLAS_PATH, document.baseURI).href);
            if (atlas.width !== 3 * FRAME_WIDTH || atlas.height !== 3 * FRAME_HEIGHT) throw new Error('Unexpected victory atlas dimensions');
            atlas.source.scaleMode = 'linear';
            frames = Array.from({length: VICTORY_MAKAR_FRAME_COUNT}, (_, i) => new Texture({
                source: atlas.source,
                frame: new Rectangle((i % 3) * FRAME_WIDTH, Math.floor(i / 3) * FRAME_HEIGHT, FRAME_WIDTH, FRAME_HEIGHT),
            }));
        } catch (error) {
            frames = [];
            console.warn('[Makar Victory] Using static artwork:', error);
        }
    })();
    return pending;
}
export function victoryMakarTexture(index: number): Texture | undefined {
    return frames[index];
}

// AUTHOR_UI_POLISH_44
import { Cache, Rectangle, Texture } from 'pixi.js';

const tiles = ['piece-dragon', 'piece-frog', 'piece-newt', 'piece-snake'];
const tileKeys = new Set(tiles);
/** Compress only strong material reflections. Preserve alpha, dark details,
 * hue and the full luminosity of ice/debris and powered-up pieces. */
export function softenSurface44(data: Uint8ClampedArray, strength = 0.31) {
    for (let i = 0; i < data.length; i += 4) {
        if (!data[i + 3]) continue;
        const peak = Math.max(data[i], data[i + 1], data[i + 2]);
        if (peak <= 140) continue;
        const minimum = Math.min(data[i], data[i + 1], data[i + 2]);
        const reflection = 0.34 + 0.66 * (minimum / peak);
        const gain = 1 - strength * reflection * ((peak - 140) / 115) ** 1.5;
        for (let c = 0; c < 3; c++) data[i + c] = Math.round(data[i + c] * gain);
    }
}
function canvasFor(texture: Texture, frame = texture.frame) {
    const canvas = document.createElement('canvas');
    canvas.width = frame.width;
    canvas.height = frame.height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('Surface canvas unavailable');
    context.drawImage(texture.source.resource as CanvasImageSource, frame.x, frame.y, frame.width, frame.height, 0, 0, frame.width, frame.height);
    return { canvas, context };
}
export function registerSurfaceTiles44() {
    if (typeof document === 'undefined') return;
    for (const name of tiles) {
        const key = 'surface44:' + name;
        if (Cache.has(key) || !Cache.has(name)) continue;
        try {
            const original = Texture.from(name);
            const { canvas, context } = canvasFor(original);
            const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
            softenSurface44(pixels.data, 0.28);
            context.putImageData(pixels, 0, 0);
            const source = Texture.from(canvas).source;
            Cache.set(key, new Texture({ source, frame: new Rectangle(0, 0, canvas.width, canvas.height), orig: original.orig, trim: original.trim || undefined, rotate: original.rotate }));
        } catch (error) {
            console.warn('[Surface44] original tile retained', name, error);
        }
    }
}
export function surfaceTile44(name: string) {
    const key = 'surface44:' + name;
    return tileKeys.has(name) && Cache.has(key) ? key : name;
}
/** Keep the obstacle sheet in a single batch. Ice stays exactly as authored,
 * with its crisp cyan refraction; non-ice materials receive a softer finish. */
export function softenObstacleAtlas44(atlas: Texture, names: readonly string[], tile: number, columns: number): Texture {
    if (typeof document === 'undefined') return atlas;
    try {
        const { canvas, context } = canvasFor(atlas);
        for (const [i, name] of names.entries()) {
            if (name.startsWith('debris-') || name.startsWith('sapphire-ice-') || name.includes('-orb') || name.includes('-portal')) continue;
            const x = (i % columns) * tile, y = Math.floor(i / columns) * tile;
            const pixels = context.getImageData(x, y, tile, tile);
            softenSurface44(pixels.data, 0.15);
            context.putImageData(pixels, x, y);
        }
        return Texture.from(canvas);
    } catch (error) {
        console.warn('[Surface44] original obstacle atlas retained', error);
        return atlas;
    }
}

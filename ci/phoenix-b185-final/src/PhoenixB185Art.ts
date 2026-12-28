// The approved two compact atlases per colour; legacy B17 stays a download fallback.
import { Assets, Rectangle, Texture } from 'pixi.js';
import type { Color } from './PhoenixB185Textures';
import { flightManifest, impactManifest } from './PhoenixB185Manifest';

type Art = { flight: Texture[]; impact: Texture[] };
const ready = new Map<Color, Art>();
let pending: Promise<boolean> | undefined;
export function phoenixColourB185(name: string): Color | undefined {
    return name === 'special-snitch-green' ? 'coral' : name === 'special-snitch-gold' ? 'aqua' : undefined;
}
export function getPhoenixB185(name: string) {
    const colour = phoenixColourB185(name);
    return colour ? ready.get(colour) : undefined;
}
async function loadAtlas(alias: string, file: string, size: number, stride: number, cols: number, count: number) {
    await Assets.load({ alias, src: new URL('adventure-crafted/bonuses/' + file, document.baseURI).href });
    const source = Texture.from(alias).source;
    if (source.width !== cols * stride || source.height !== Math.ceil(count / cols) * stride)
        throw new Error('B18.5 atlas dimensions: ' + file);
    return Array.from({ length: count }, (_, i) => new Texture({
        source, frame: new Rectangle(i % cols * stride + 2, Math.floor(i / cols) * stride + 2, size, size),
    }));
}
async function loadColour(colour: Color) {
    const fa = 'ac-phoenix-b185-flight-' + colour;
    const ia = 'ac-phoenix-b185-impact-' + colour;
    const results = await Promise.allSettled([
        loadAtlas(fa, flightManifest.variants[colour].file, 192, 196, 4, 24),
        loadAtlas(ia, impactManifest.variants[colour].file, 128, 132, 4, 8),
    ]);
    if (results[0].status === 'fulfilled' && results[1].status === 'fulfilled') {
        ready.set(colour, { flight: results[0].value, impact: results[1].value });
        return true;
    }
    for (const [i, r] of results.entries()) {
        if (r.status === 'fulfilled') for (const t of r.value) t.destroy(false);
        try { await Assets.unload(i ? ia : fa); } catch { /* failed request has no resource */ }
    }
    return false;
}
export async function loadPreferredPhoenixB185(fallback: () => Promise<unknown>) {
    pending ??= Promise.all([loadColour('coral'), loadColour('aqua')]).then(results => results.every(Boolean));
    if (!(await pending)) await fallback();
}

/** Shade the actual union mask from the approved transparent amber material.
 * The orthogonal distance transform has linear cost; only outer edges are shaded.
 * No per-tile rim, no chip color baked into the texture. */
export const HONEY_RESOLUTION = 48;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const smooth = (a: number, b: number, v: number) => {
    const t = clamp((v - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
};
export function shadeHoneyMask(mask: Uint8ClampedArray, w: number, h: number, material: Uint8ClampedArray, srcSize: number) {
    const d = new Float32Array(w * h);
    for (let k = 0; k < d.length; k++) d[k] = mask[k] >= 128 ? 1e4 : 0;
    const at = (x: number, y: number) => x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const k = y*w+x;
        if (d[k]) d[k] = Math.min(d[k], at(x-1,y)+1, at(x,y-1)+1, at(x-1,y-1)+Math.SQRT2, at(x+1,y-1)+Math.SQRT2);
    }
    for (let y = h-1; y >= 0; y--) for (let x = w-1; x >= 0; x--) {
        const k = y*w+x;
        if (d[k]) d[k] = Math.min(d[k], at(x+1,y)+1, at(x,y+1)+1, at(x+1,y+1)+Math.SQRT2, at(x-1,y+1)+Math.SQRT2);
    }
    const out = new Uint8ClampedArray(w*h*4);
    const index = (x: number, y: number) => (Math.round(clamp(y,0,srcSize-1))*srcSize+Math.round(clamp(x,0,srcSize-1)))*4;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const k = y*w+x, dd=d[k];
        if (!dd) continue;
        const nx = at(x+1,y)-at(x-1,y), ny=at(x,y+1)-at(x,y-1);
        const weight = Math.abs(nx)/(Math.abs(nx)+Math.abs(ny)+.00001);
        const offset = (4+Math.min(dd*192/HONEY_RESOLUTION,37))*srcSize/192;
        const tx = (26+140*x/Math.max(1,w-1))*srcSize/192, ty=(26+140*y/Math.max(1,h-1))*srcSize/192;
        const px=index(nx>=0?offset:srcSize-1-offset,ty), py=index(tx,ny>=0?offset:srcSize-1-offset);
        const center=index((56+80*x/Math.max(1,w-1))*srcSize/192,(56+80*y/Math.max(1,h-1))*srcSize/192);
        const inside=smooth(16,36,dd*192/HONEY_RESOLUTION), cov=mask[k]/255*smooth(0,1.3,dd);
        for (let m=0;m<4;m++) {
            const edge=material[py+m]*(1-weight)+material[px+m]*weight;
            out[k*4+m]=(edge*(1-inside)+material[center+m]*inside)*(m===3?cov:1);
        }
    }
    return out;
}

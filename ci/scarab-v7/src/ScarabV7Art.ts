// Lightweight actual 3D-derived flight poses, one shared atlas per colour.
import { Assets, Rectangle, Texture } from 'pixi.js';
type Color = 'coral' | 'aqua';
const ready = new Map<Color, Texture[]>();
let pending: Promise<boolean> | undefined;
export function scarabColor(name: string): Color | undefined {
    return name === 'special-snitch-green' ? 'coral' : name === 'special-snitch-gold' ? 'aqua' : undefined;
}
export function getScarabV7(name: string) {
    const color=scarabColor(name);
    return color?ready.get(color):undefined;
}
async function load(color: Color) {
    const alias='ac-scarab-v11-flight-'+color;
    try {
        await Assets.load({alias,src:new URL('adventure-crafted/bonuses/scarab-v11-flight-'+color+'.webp',document.baseURI).href});
        const source=Texture.from(alias).source;
        if(source.width!==1776||source.height!==1276)throw Error('Scarab V11 flight atlas geometry');
        ready.set(color,Array.from({length:125},(_,i)=>new Texture({source,frame:new Rectangle(i%12*148+2,Math.floor(i/12)*116+2,144,112)})));
        return true;
    }catch{
        try{await Assets.unload(alias)}catch{/* asset not registered */}
        return false;
    }
}
export async function loadPreferredScarabV7(fallback:()=>Promise<unknown>){
    pending??=Promise.all([load('coral'),load('aqua')]).then(r=>r.every(Boolean));
    if(!(await pending))await fallback();
}


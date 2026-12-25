import { Texture } from 'pixi.js';
import { sapphireHudCanvas, sapphireToolCanvas, sapphireTrayCanvas } from './SapphireGameplayArt';
// Shared presentation textures, created lazily once. Never alter source assets.
const skins = new Map<string, Texture>();
function make(w:number,h:number){
    const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
function memo(key:string, fallback:Texture, build:()=>HTMLCanvasElement|undefined){
    const existing=skins.get(key);if(existing)return existing;
    if(typeof document==='undefined')return fallback;
    try{const canvas=build();if(!canvas)return fallback;const tex=Texture.from(canvas);skins.set(key,tex);return tex;}
    catch{return fallback;}
}
export function sapphireHudTexture(fallback:Texture){return memo('hud',fallback,()=>sapphireHudCanvas(make));}
export function sapphireTrayTexture(fallback:Texture){return memo('tray',fallback,()=>sapphireTrayCanvas(make));}
export function sapphireToolTexture(slot:number,fallback:Texture){
    return memo('tool-'+slot,fallback,()=>sapphireToolCanvas(make,fallback.source.resource as CanvasImageSource,fallback.width,fallback.height,false,slot));
}
export function sapphireGearTexture(fallback:Texture){
    return memo('gear',fallback,()=>sapphireToolCanvas(make,fallback.source.resource as CanvasImageSource,fallback.width,fallback.height,true));
}

import { Assets, Rectangle, Texture } from 'pixi.js';
import type { FieldObstacleKind } from '../match3/ObstacleField2508';
const frames:Texture[]=[];
let loading:Promise<void>|undefined;
export function loadDeviceObstacleArt(){
    return loading??=(async()=>{
        try{
            const atlas=await Assets.load<Texture>({alias:'devices-2d-v1',src:new URL('adventure-crafted/devices-2d-v1/atlas.webp',document.baseURI).href});
            for(let i=0;i<22;i++)frames[i]=new Texture({source:atlas.source,frame:new Rectangle((i%6)*196+2,Math.floor(i/6)*196+2,192,192)});
        }catch(error){loading=undefined;console.warn('[Devices 2D] art fallback',error);}
    })();
}
export function deviceObstacleTexture(kind:FieldObstacleKind,stage:number){
    const charge=Math.max(0,Math.min(3,stage));
    if(kind==='glowingMushrooms')return frames[stage>=2?0:1];
    if(kind==='dinoCage')return frames[5-charge];
    if(kind==='windTotem')return frames[6+charge];
    if(kind==='seekerBird')return frames[10+charge];
    if(kind==='stormCrystal')return frames[15+charge];
    return undefined;
}
export function deviceMushroomFront(stage:number){return stage>0?frames[stage>=2?19:20]:undefined;}
export function deviceSeekerFlight(){return frames[14];}
export function deviceSeekerPedestal(){return frames[21];}

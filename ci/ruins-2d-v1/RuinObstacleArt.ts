import { Assets, Rectangle, Texture } from 'pixi.js';
import type { FieldObstacleKind } from '../match3/ObstacleField2508';
const frames:Texture[]=[];
let loading:Promise<void>|undefined;
export function loadRuinObstacleArt(){
    return loading??=(async()=>{
        try{
            const atlas=await Assets.load<Texture>({alias:'ruins-2d-v1',src:new URL('adventure-crafted/ruins-2d-v1/atlas.webp',document.baseURI).href});
            for(let i=0;i<28;i++)frames[i]=new Texture({source:atlas.source,frame:new Rectangle((i%6)*196+2,Math.floor(i/6)*196+2,192,192)});
        }catch(error){loading=undefined;console.warn('[Ruins 2D] art fallback',error);}
    })();
}
export function ruinObstacleTexture(kind:FieldObstacleKind,stage:number){
    const charge=Math.max(0,Math.min(3,stage));
    if(kind==='shockTotem')return frames[charge];
    if(kind==='fruitVine')return frames[14+charge];
    if(kind==='sarcophagus')return frames[18+Math.max(0,charge-1)];
    if(kind==='ancientGolem')return frames[21+Math.max(0,Math.min(3,stage-1))];
    return undefined;
}
export function ruinTreasuryTexture(mask:number){return frames[4+(mask&7)];}
export function ruinKeyTexture(){return frames[12];}
export function ruinKeyFront(){return frames[13];}
export function ruinVineFront(stage:number){return stage>0?frames[25+Math.min(2,stage-1)]:undefined;}

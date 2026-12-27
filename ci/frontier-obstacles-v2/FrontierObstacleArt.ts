import {Assets,Rectangle,Texture} from 'pixi.js';
import type {FieldObstacleKind} from '../match3/ObstacleField2508';
let loading:Promise<void>|undefined;
const frames:Texture[]=[];
export function loadFrontierArt(){
    return loading??=(async()=>{
        try{
            const atlas=await Assets.load<Texture>({alias:'frontier-obstacles-v2',src:new URL('adventure-crafted/frontier-obstacles-v2/atlas.webp',document.baseURI).href});
            for(let i=0;i<10;i++)frames[i]=new Texture({source:atlas.source,frame:new Rectangle((i%5)*256+2,Math.floor(i/5)*256+2,252,252)});
        }catch(error){loading=undefined;console.warn('[Frontier] Art fallback',error);}
    })();
}
export function frontierTexture(kind:FieldObstacleKind,stage:number):Texture|undefined{
    if(kind==='rayIdol')return frames[stage===0?2:stage===1?1:0];
    if(kind==='dinoEgg')return frames[stage===0?5:stage===2?4:3];
    if(kind==='turtle')return frames[6];
    if(kind==='coconut')return frames[stage>=3?7:stage===2?8:9];
    return undefined;
}

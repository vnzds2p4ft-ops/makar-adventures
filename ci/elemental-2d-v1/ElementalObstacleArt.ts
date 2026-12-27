import { Assets, Rectangle, Texture } from 'pixi.js';
import type { FieldObstacleKind, FieldColor, FieldDirection } from '../match3/ObstacleField2508';
const frames: Texture[]=[];
let loading:Promise<void>|undefined;
export function loadElementalObstacleArt(){
    return loading??=(async()=>{
        try{
            const atlas=await Assets.load<Texture>({alias:'elemental-2d-v1',src:new URL('adventure-crafted/elemental-2d-v1/atlas.webp',document.baseURI).href});
            for(let i=0;i<34;i++)frames[i]=new Texture({source:atlas.source,frame:new Rectangle(i%6*196+2,Math.floor(i/6)*196+2,192,192)});
        }catch(error){loading=undefined;console.warn('[Elemental 2D] art fallback',error);}
    })();
}
export function elementalObstacleTexture(kind:FieldObstacleKind,stage:number,color?:FieldColor,direction?:FieldDirection){
    const hp=Math.max(1,Math.min(3,stage));
    if(kind==='magma')return frames[stage>0?3-hp:14];
    if(kind==='regeneratingCrystal')return frames[stage>0?6-hp:15];
    if(kind==='sandAmphora')return frames[stage>0?8-Math.min(2,hp):8];
    if(kind==='sandAmphoraFill')return frames[8];
    if(kind==='magicBarrier'){
        if(stage<=0)return frames[14];
        const c=['aqua','leaf','gold'].indexOf(color??'');
        return frames[c<0?12-hp:19+c*3+hp-1];
    }
    if(kind==='movingPlatform'){
        const n=['up','left','down'].indexOf(direction??'right');
        return frames[stage<=0?15:n<0?14-Math.min(2,hp):28+n*2+Math.min(2,hp)-1];
    }
    return undefined;
}
export function elementalGroundFront(kind:FieldObstacleKind,stage:number,direction?:FieldDirection){
    if(stage<=0)return undefined;
    if(kind==='magma')return frames[16+3-Math.max(1,Math.min(3,stage))];
    if(kind==='sandAmphoraFill')return frames[8];
    if(kind==='movingPlatform')return elementalObstacleTexture(kind,stage,undefined,direction);
    return undefined;
}
export function elementalFragment(kind:FieldObstacleKind){
    if(kind==='magma')return frames[14];
    if(kind==='regeneratingCrystal')return frames[15];
    return undefined;
}

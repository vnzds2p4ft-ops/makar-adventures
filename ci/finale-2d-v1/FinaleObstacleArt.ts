import { Assets, Rectangle, Texture } from 'pixi.js';
import type { FieldObstacleKind, FieldColor, FieldDirection, HazardPhase } from '../match3/ObstacleField2508';
const frames:Texture[]=[];
let loading:Promise<void>|undefined;
export function loadFinaleObstacleArt(){
    return loading??=(async()=>{
        try{
            const atlas=await Assets.load<Texture>({alias:'finale-2d-v1',src:new URL('adventure-crafted/finale-2d-v1/atlas.webp',document.baseURI).href});
            for(let i=0;i<50;i++)frames[i]=new Texture({source:atlas.source,frame:new Rectangle(i%8*196+2,Math.floor(i/8)*196+2,192,192)});
        }catch(error){loading=undefined;console.warn('[Finale 2D] art fallback',error);}
    })();
}
export function finaleObstacleTexture(kind:FieldObstacleKind,stage:number,color?:FieldColor,direction?:FieldDirection,phase?:HazardPhase){
    const n=Math.max(0,Math.min(3,stage)),hp=Math.max(1,n);
    const c=Math.max(0,['coral','aqua','leaf','gold'].indexOf(color??(kind==='chameleon'?'leaf':'coral')));
    const d=Math.max(0,['right','up','left','down'].indexOf(direction??'right'));
    if(kind==='waterAltar')return frames[n];
    if(kind==='prismCrystal')return frames[4+c*4+n];
    if(kind==='movingGuardian')return frames[20+d*3+hp-1];
    if(kind==='chameleon')return frames[32+c*3+hp-1];
    if(kind==='magicVortex')return frames[44+(phase==='cooldown'?3:0)+hp-1];
    return undefined;
}

import { Assets, Rectangle, Texture } from 'pixi.js';
import type { FieldObstacleKind, FieldDirection } from '../match3/ObstacleField2508';
const frames: Texture[] = [];
let loading: Promise<void>|undefined;
export function loadGuardianObstacleArt(){
    return loading??=(async()=>{
        try{
            const atlas=await Assets.load<Texture>({alias:'guardians-2d-v1',src:new URL('adventure-crafted/guardians-2d-v1/atlas.webp',document.baseURI).href});
            for(let i=0;i<31;i++)frames[i]=new Texture({source:atlas.source,frame:new Rectangle(i%6*196+2,Math.floor(i/6)*196+2,192,192)});
        }catch(error){loading=undefined;console.warn('[Guardians 2D] art fallback',error);}
    })();
}
export function guardianObstacleTexture(kind:FieldObstacleKind,stage:number,direction?:FieldDirection){
    const hp=Math.max(1,Math.min(3,stage));
    if(kind==='iceGuardian'&&stage>0)return frames[3-hp];
    if(kind==='reinforcedChain')return frames[stage>0?11-hp:11];
    if(kind==='sandWorm'&&stage>0)return frames[direction==='left'?28+hp-1:15-hp];
    if(kind==='lightningOrb')return frames[15];
    return undefined;
}
export function guardianIce(){return frames[3];}
export function guardianPair(glyph:number,stage:number){return stage>0&&glyph<2?frames[4+glyph*2+Number(stage===2)]:undefined;}
export function fittedReinforcedChain(stage:number,name?:string){
    const index=['piece-dragon','piece-frog','piece-newt','piece-snake'].indexOf(name??'');
    return index<0||stage<=0?undefined:frames[16+index*3+Math.min(3,stage)-1];
}
export function guardianChainFragments(){return frames[11];}

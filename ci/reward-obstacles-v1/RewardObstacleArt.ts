import { Assets, Rectangle, Texture } from 'pixi.js';
import type { FieldColor, FieldObstacleKind } from '../match3/ObstacleField2508';
const frames: Texture[] = [];
let loading: Promise<void> | undefined;
export function loadRewardObstacleArt() {
    return (loading ??= (async () => {
        try {
            const atlas=await Assets.load<Texture>({alias:'reward-obstacles-v1',src:new URL('adventure-crafted/reward-obstacles-v1/atlas.webp',document.baseURI).href});
            for(let i=0;i<48;i++) frames[i]=new Texture({source:atlas.source,frame:new Rectangle((i%8)*196+2,Math.floor(i/8)*196+2,192,192)});
        } catch(error) {
            loading=undefined;
            console.warn('[Reward Obstacles] art fallback',error);
        }
    })());
}
export function rewardObstacleTexture(kind:FieldObstacleKind,stage:number,color?:FieldColor) {
    if(kind==='parrot') return frames[Math.max(0,['coral','aqua','leaf','gold'].indexOf(color??'coral'))*2+(stage===0?1:0)];
    if(kind==='seeds') return frames[8+Math.max(0,Math.min(3,stage))];
    if(kind==='ancientStatue') return frames[12+Math.max(0,Math.min(2,stage-1))];
    if(kind==='atlantisHeart') return frames[15+Math.max(0,Math.min(3,stage))];
    if(kind==='rotatingDisc') return frames[19+6*(4-Math.max(0,Math.min(4,stage)))];
    return undefined;
}
export function rewardDiscTurn(after:number,fraction:number) {
    return frames[19+6*(3-after)+Math.max(0,Math.min(6,Math.floor(fraction*6)))];
}
export function rewardChargeTexture(index:number) {return frames[44+index%2];}
export function rewardSeedFront(stage:number) {return stage>=2?frames[46+Math.min(1,stage-2)]:undefined;}

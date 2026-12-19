// Author Game Feel 2.0: cosmetic poses in local art space, independent of board rules.
export type FeelKind='swap'|'fall'|'land';
type Axis='x'|'y';
const clamp=(v:number)=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0));
export const LANDING_MS=115;
export function pressProgress(previous:number,pressed:boolean,deltaMs:number,reduced=false){
    if(reduced)return 0;
    return clamp(previous+(Number(pressed)-previous)*clamp(deltaMs/(pressed?55:75)));
}
export function pieceFeelPose(kind:FeelKind|null,elapsed:number,duration:number,axis:Axis,press=0,reduced=false){
    if(reduced)return {x:1,y:1};
    if(!kind){const p=clamp(press);return {x:1-.045*p,y:1-.045*p};}
    const t=clamp(elapsed/Math.max(1,duration));
    if(t>=1)return {x:1,y:1};
    if(kind==='land'){
        const bump=Math.sin(Math.PI*t)*(1-t*.25);
        return {x:1+.075*bump,y:1-.115*bump};
    }
    const s=Math.sin(Math.PI*t);
    if(kind==='fall')return {x:1-.035*s,y:1+.067*s};
    return axis==='x'?{x:1+.046*s,y:1-.028*s}:{x:1-.028*s,y:1+.046*s};
}
export function feelCascade(combo:number,reduced=false){
    const tier=Math.max(0,Math.min(5,Number.isFinite(combo)?Math.trunc(combo):0));
    return {active:tier>=2,centres:Math.min(4,tier),colour:tier>=3?0xffcf6b:0x83eac7,accent:0xfff0b6,
        life:300+tier*38,sparks:Math.min(7,tier+2),radius:.82+tier*.035,
        strength:.46+tier*.055,softOpacity:reduced?.23:.36,
        accentRing:!reduced&&tier>=3,shake:reduced?0:tier>=4?Math.min(1.7,tier*.31):0,
        labelLife:Math.min(760,520+tier*34)};
}

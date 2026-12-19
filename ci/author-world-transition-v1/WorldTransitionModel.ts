/** Presentation-only trigger: never modifies campaign progress. */
export function isAtlantisCompletion(before:number,after:number,level:number){
    return before===29&&after===30&&level===30;
}
export const WORLD_TRANSITION_MS=1720;
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const ease=(v:number)=>1-(1-clamp(v))**3;
export function worldTransitionPose(elapsed:number,reduced:boolean){
    const t=Math.max(0,Number.isFinite(elapsed)?elapsed:0);
    if(reduced)return {oldAlpha:0,newAlpha:1,scale:1,shine:0};
    const dissolve=clamp((t-300)/680),p=dissolve*dissolve*(3-2*dissolve);
    return {oldAlpha:1-p,newAlpha:p,scale:.96+.04*ease(t/980),shine:Math.sin(Math.PI*clamp((t-180)/1120))};
}

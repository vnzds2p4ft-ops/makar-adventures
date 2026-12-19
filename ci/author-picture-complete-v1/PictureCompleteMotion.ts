export const PICTURE_COMPLETE_MS=2450;
export const PICTURE_REDUCED_MS=1650;
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const ease=(v:number)=>1-(1-clamp(v))**3;
export type CelebrationBounds={x:number;y:number;width:number;height:number};
export function pictureCompletePose(elapsed:number,reduced:boolean) {
    const end=reduced?PICTURE_REDUCED_MS:PICTURE_COMPLETE_MS;
    const t=Math.max(0,Number.isFinite(elapsed)?elapsed:0);
    if(reduced)return {alpha:t<end?1:0,scale:1,glow:0,done:t>=end};
    const entrance=ease(t/260),exit=1-ease((t-2080)/370);
    const glow=Math.sin(Math.PI*clamp(t/940))*.28;
    return {alpha:entrance*exit,scale:.83+.17*entrance,glow,done:t>=end};
}
export type CelebrationSpark={x:number;y:number;r:number;alpha:number;color:number;angle:number;kind:number};
const palette=[0xffd66a,0xffefb7,0xf0a326,0xfff8dc,0x80e8d9];
/** Deterministic small bursts around the artwork, no per-frame randomness or
 * animation over currency, controls and navigation. */
export function pictureCompleteSparks(elapsed:number,b:CelebrationBounds):CelebrationSpark[] {
    const t=Math.max(0,Number.isFinite(elapsed)?elapsed:0);
    if(t>=PICTURE_COMPLETE_MS)return [];
    const a:CelebrationSpark[]=[];
    for(let i=0;i<32;i++){
        const angle=i*Math.PI*2/32+.15*Math.sin(i*7.3);
        const delay=(i%4)*82;
        const p=clamp((t-delay)/1580);
        if(t<delay||p>=1)continue;
        const r0=.34,r1=.52;
        const radius=r0+(r1-r0)*ease(p);
        const x=b.x+b.width*.5+Math.cos(angle)*b.width*radius;
        const y=b.y+b.height*.46+Math.sin(angle)*b.height*radius*.82+Math.pow(p,2)*b.height*.085;
        const envelope=Math.sin(Math.PI*p)**.65;
        const r=(2.1+(i%5)*.62)*(.6+.4*envelope)*Math.min(1.3,b.width/270);
        a.push({x,y,r,alpha:envelope*.88,color:palette[i%palette.length],angle:angle+p*1.7,kind:i%3===0?0:1});
    }
    return a;
}

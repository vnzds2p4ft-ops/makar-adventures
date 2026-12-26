// Pure cell-relative motion of thin ice fragments; no gameplay timings or hit logic.
export const ICE_FRAGMENT_LIMIT = 48;
export type IceFragment = { frame:number; x:number; y:number; vx:number; vy:number; gravity:number; size:number; rotation:number; spin:number; life:number; delay:number };
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
export function iceFracturePlan(destroyed:boolean,row:number,column:number):IceFragment[]{
    let seed=(Math.imul(row+13,73856093)^Math.imul(column+21,19349663)^(destroyed?46291:18337))>>>0;
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const count=destroyed?10:5, result:IceFragment[]=[];
    for(let i=0;i<count;i++){
        const angle=(i/count)*Math.PI*2+random()*.45;
        const r=.28+random()*.10, speed=.30+random()*.35;
        result.push({frame:i%4,x:Math.cos(angle)*r,y:Math.sin(angle)*r,
            vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-.23,gravity:.27+random()*.13,
            size:destroyed?(i<4?.23:.105)+random()*.05:.09+random()*.06,
            rotation:angle+random()*.8,spin:(i%2===0?1:-1)*(2.4+random()*3.7),
            life:(destroyed?280:185)+random()*105,delay:random()*18});
    }
    return result;
}
export function iceFragmentPose(p:IceFragment,elapsed:number){
    const t=clamp((elapsed-p.delay)/p.life),fade=clamp((t-.50)/.5);
    return {x:p.x+p.vx*t,y:p.y+p.vy*t+p.gravity*t*t,rotation:p.rotation+p.spin*t,
        size:p.size*(1-.22*fade),alpha:elapsed>=p.delay&&t<1?1-fade*fade:0,done:elapsed>=p.delay+p.life};
}

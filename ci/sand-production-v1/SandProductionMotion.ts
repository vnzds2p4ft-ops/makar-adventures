export type SandStage=1|2;
export const SAND_SETTLE_MS=320;
export const SAND_DUST_LIMIT=96;
const unit=(t:number)=>Math.min(1,Math.max(0,t));
const rand=(n:number)=>{const f=Math.sin(n*78.233+17.17)*43758.5453;return f-Math.floor(f);};
export class SandSettle {
    public stage: SandStage;
    public age = SAND_SETTLE_MS;
    public constructor(stage: SandStage){this.stage=stage;}
    public get active(){return this.stage===1&&this.age<SAND_SETTLE_MS;}
    public get fullAlpha(){
        if(this.stage===2)return 1;
        const p=unit(this.age/SAND_SETTLE_MS);
        return (1-p)**3;
    }
    public impact(animate:boolean){
        if(this.stage===1)return;
        this.stage=1;this.age=animate?0:SAND_SETTLE_MS;
    }
    public tick(dt:number,animate:boolean){
        this.age=animate?Math.min(SAND_SETTLE_MS,this.age+Math.max(0,dt)):SAND_SETTLE_MS;
    }
}
export type SandGrain={
    x:number;y:number;vx:number;vy:number;gravity:number;r:number;delay:number;life:number;tint:number;
};
const tones=[0xffdc96,0xce9b4b,0xe1b663,0xb9893c];
/** Pixel positions are relative to the damaged cell, with positive Y downward.
 * Two hits differ in volume and origin; no upward blast, no liquid droplets. */
export function sandGrains(stage:SandStage,seed:number,tile:number):SandGrain[]{
    const n=stage===2?32:22;
    return Array.from({length:n},(_,i)=>{
        const s=seed*97+i*11;
        return {x:(rand(s+1)-.5)*tile*.87,y:tile*(stage===2?.17+.22*rand(s+2):.32+.12*rand(s+2)),
            vx:(rand(s+3)-.5)*tile*.72,vy:tile*(.16+.24*rand(s+4)),gravity:tile*(3.8+rand(s+5)*1.4),
            r:tile*(.009+.012*rand(s+6)),delay:rand(s+7)*.11,life:.48+.16*rand(s+8),tint:tones[i%tones.length]};
    });
}
export function sandDustPose(g:SandGrain,ageMs:number){
    const t=ageMs/1000-g.delay;
    if(t<0)return {x:g.x,y:g.y,alpha:0,r:g.r,done:false};
    const done=t>=g.life;
    return {x:g.x+g.vx*t,y:g.y+g.vy*t+g.gravity*t*t/2,alpha:done?0:Math.min(1,(g.life-t)/.19),
        r:g.r*(1-.25*unit(t/g.life)),done};
}

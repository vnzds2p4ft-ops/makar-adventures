export const TREASURY_KEY_FLIGHT_MS=420;
export const TREASURY_KEY_SPACING_MS=85;
export const TREASURY_OPEN_HOLD_MS=220;
export function treasuryKeyPose(elapsed:number,delay:number,final:boolean){
    const t=Math.max(0,Math.min(1,(elapsed-delay)/TREASURY_KEY_FLIGHT_MS));
    return {visible:elapsed>=delay,arrived:t>=1,finished:elapsed>=delay+TREASURY_KEY_FLIGHT_MS+(final?TREASURY_OPEN_HOLD_MS:0),progress:t*t*(3-2*t),arc:Math.sin(Math.PI*t)};
}
export function treasuryLockOffset(index:number){return (Math.max(0,Math.min(2,index))-1)*.239;}

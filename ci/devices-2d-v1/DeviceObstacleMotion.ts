export const SEEKER_OUTBOUND_MS=320;
export const SEEKER_RETURN_MS=280;
export const SEEKER_TOTAL_MS=SEEKER_OUTBOUND_MS+SEEKER_RETURN_MS;
export function seekerFlightPose(elapsed:number){
    const time=Math.max(0,elapsed),arrived=time>=SEEKER_OUTBOUND_MS;
    const t=arrived?Math.max(0,1-(time-SEEKER_OUTBOUND_MS)/SEEKER_RETURN_MS):time/SEEKER_OUTBOUND_MS;
    const clamped=Math.min(1,t), progress=clamped*clamped*(3-2*clamped);
    return {arrived,finished:time>=SEEKER_TOTAL_MS,progress,arc:Math.sin(Math.PI*clamped)};
}

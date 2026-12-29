// Approved V7 target flight: time in seconds; board supplies the selected target.
export type ScarabPoint = { x: number; y: number };
export const DEPLOY = 22 / 60;
export const LOOP = 10 / 60; // two complete 12 Hz wingbeats
export const STRIKE = 10 / 60;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const smooth = (x: number) => { x = clamp(x, 0, 1); return x*x*(3-2*x); };
const lerp = (a: number,b: number,t: number) => a+(b-a)*t;
export function createScarabFlight(start: ScarabPoint,target: ScarabPoint,cell:number,safeTop:number,safeBottom:number) {
    const dx=target.x-start.x,dy=target.y-start.y,d=Math.hypot(dx,dy);
    const distance=d/cell,nx=d>0?dx/d:0,ny=d>0?dy/d:-1,px=-ny,py=nx;
    const cycles=clamp(Math.round((.14+.052*distance)/LOOP),1,4);
    const fly=cycles*LOOP,strikeAt=DEPLOY+fly,contactTime=strikeAt+STRIKE;
    const arc=Math.min(.14*cell,.07*d)*(dx>=0?1:-1);
    function sample(elapsed:number) {
        const t=clamp(elapsed,0,contactTime);
        let index:number,progress:number,height:number,scale:number,pitch:number,bank=0;
        if(t<=DEPLOY){
            const v=smooth((t-.12)/(DEPLOY-.12)),crouch=t<.10?Math.sin(Math.PI*smooth(t/.10)):0;
            progress=.045*v;height=.43*smooth((t-.19)/(DEPLOY-.19));scale=1-.035*crouch+.12*v;
            pitch=-6*crouch+15*smooth((t-.17)/(DEPLOY-.17));index=Math.min(22,Math.round(t*60));
        }else{
            const u=(t-DEPLOY)/(fly+STRIKE);
            progress=.045+.955*Math.pow(clamp(u,0,1),1.42);
            if(t<strikeAt){
                const v=(t-DEPLOY)/fly;
                height=.43+.026*Math.sin(Math.PI*v);scale=lerp(1.12,1.075,smooth(v));
                pitch=lerp(15,4,smooth(v));bank=3*Math.sin(2*Math.PI*(t-DEPLOY)/fly);
                index=23+Math.min(10,Math.round(((t-DEPLOY)%LOOP)*60));
            }else{
                const v=clamp((t-strikeAt)/STRIKE,0,1);
                height=.43*(1-Math.pow(smooth(v),1.1));scale=lerp(1.075,.64,smooth(v));pitch=lerp(4,-29,smooth(v));
                index=34+Math.min(10,Math.round(v*10));
            }
        }
        const s=Math.sin(Math.PI*progress),bend=arc*s*s;
        const groundX=lerp(start.x,target.x,progress)+px*bend,groundY=lerp(start.y,target.y,progress)+py*bend;
        const derivative=arc*Math.PI*Math.sin(2*Math.PI*progress);
        const aim=d>0?Math.atan2(dx+px*derivative,-(dy+py*derivative)):0;
        const initial=d>0?Math.atan2(dx,-dy):0;
        let continuous=aim;
        while(continuous-initial>Math.PI)continuous-=2*Math.PI;
        while(continuous-initial<-Math.PI)continuous+=2*Math.PI;
        const turn=smooth((t-.105)/(DEPLOY-.105)),heading=turn*continuous;
        if(t<=DEPLOY)bank=8*Math.sign(initial)*Math.sin(Math.PI*turn);
        let x=groundX,y=clamp(groundY-height*.58*cell,safeTop,safeBottom);
        if(t>=contactTime-1e-8){x=target.x;y=target.y;progress=1;height=0;index=44;}
        return {x,y,groundX,groundY,height,scale,pitch,bank,heading,index,progress,contact:t>=contactTime-1e-8};
    }
    return {sample,contactTime,cycles};
}

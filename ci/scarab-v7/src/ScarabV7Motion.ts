// V8: actual 3D-facing poses, visual hesitation and a decisive attack.
// The board provides the already selected target; visual direction never selects a target.
export type ScarabPoint = {x:number;y:number};
export const DEPLOY=22/60;
export const FACE=10/60;
export const SEARCH=30/60;
export const LOOP=10/60;
export const STRIKE=10/60;
export const SEARCH_AT=DEPLOY+FACE;
export const ATTACK_AT=SEARCH_AT+SEARCH;
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
const smooth=(x:number)=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const shortest=(a:number,b:number)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a));
export function createScarabFlight(start:ScarabPoint,target:ScarabPoint,cell:number,safeTop:number,safeBottom:number,safeLeft:number,safeRight:number,direction=1,reduced=false){
    const sign=start.x<safeLeft+.72*cell?1:start.x>safeRight-.72*cell?-1:direction<0?-1:1;
    const radius=Math.max(0,Math.min(.72*cell,(safeRight-safeLeft)/2));
    const center=clamp(start.x,safeLeft+radius,safeRight-radius);
    const first=center+sign*radius,second=center-sign*radius,lockX=center-sign*radius*.16;
    const lockY=start.y;
    const altitude=.58;
    const facing=shortest(-sign*.98,Math.atan2(target.x-lockX,-(target.y-clamp(lockY-altitude*.58*cell,safeTop,safeBottom))));
    const distance=Math.hypot(target.x-lockX,target.y-lockY)/cell;
    const cycles=clamp(Math.round((.11+.045*distance)/LOOP),1,2);
    const fly=cycles*LOOP,strikeAt=ATTACK_AT+fly,contactTime=reduced?.30:strikeAt+STRIKE;
    function sample(elapsed:number){
        const t=clamp(elapsed,0,contactTime);
        let index=0,progress=0,height=0,scale=1,heading=0,groundX=start.x,groundY=start.y;
        if(reduced){
            progress=smooth(t/contactTime);groundX=lerp(start.x,target.x,progress);groundY=lerp(start.y,target.y,progress);
        }else if(t<=DEPLOY){
            const v=smooth((t-.12)/(DEPLOY-.12)),crouch=t<.10?Math.sin(Math.PI*smooth(t/.10)):0;
            height=altitude*smooth((t-.17)/(DEPLOY-.17));scale=1-.035*crouch+.12*v;
            index=Math.min(22,Math.round(t*60));
        }else if(t<=SEARCH_AT){
            height=altitude+.025*Math.sin(2*Math.PI*(t-DEPLOY)/FACE);scale=1.12;
            index=23+Math.min(10,Math.round((t-DEPLOY)*60));
        }else if(t<=ATTACK_AT){
            const k=clamp((t-SEARCH_AT)/SEARCH,0,1);
            height=altitude+.055*Math.sin(Math.PI*k)*Math.cos(4*Math.PI*k);
            scale=1.12;
            if(k<.35){
                const v=smooth(k/.35);groundX=lerp(start.x,first,v);heading=sign*.98*v;
            }else if(k<.72){
                const v=smooth((k-.35)/.37);groundX=lerp(first,second,v);heading=lerp(sign*.98,-sign*.98,v);
            }else{
                const v=smooth((k-.72)/.28);groundX=lerp(second,lockX,v);heading=lerp(-sign*.98,facing,v);
            }
            index=(sign<0?34:65)+Math.min(30,Math.round(k*30));
        }else{
            const u=clamp((t-ATTACK_AT)/(fly+STRIKE),0,1);
            progress=Math.pow(u,1.68);
            groundX=lerp(lockX,target.x,progress);groundY=lerp(lockY,target.y,progress);
            heading=facing;
            if(t<strikeAt){
                const v=(t-ATTACK_AT)/fly;height=altitude+.016*Math.sin(Math.PI*v);
                scale=lerp(1.12,1.075,smooth(v));
                index=96+Math.min(10,Math.round(((t-ATTACK_AT)%LOOP)*60));
            }else{
                const v=clamp((t-strikeAt)/STRIKE,0,1);
                height=altitude*(1-smooth(v));scale=lerp(1.075,.64,smooth(v));
                index=107+Math.min(10,Math.round(v*10));
            }
        }
        let x=clamp(groundX,safeLeft,safeRight),y=clamp(groundY-height*.58*cell,safeTop,safeBottom);
        if(t>=contactTime-1e-8){x=target.x;y=target.y;progress=1;height=0;index=reduced?0:117;}
        return {x,y,groundX,groundY,height,scale,heading,index,progress,contact:t>=contactTime-1e-8};
    }
    return {sample,contactTime,cycles,strikeAt,searchAt:SEARCH_AT,attackAt:ATTACK_AT,sign};
}

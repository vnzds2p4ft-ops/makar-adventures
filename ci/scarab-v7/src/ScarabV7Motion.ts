// V9: camera approach, a full genuine side/front/side/rear orbit, deliberate scan, strike.
// The actual target and hit are still selected by the host board, not by the visual scan.
export type ScarabPoint={x:number;y:number};
export const DEPLOY=22/60;
export const FACE_AT=36/60;
export const FACE_END=44/60;
export const SEARCH_AT=64/60;
export const LOOK_RIGHT=79/60;
export const LOOK_LEFT=94/60;
export const ATTACK_AT=102/60;
export const LOOP=10/60;
export const STRIKE=10/60;
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
const smooth=(x:number)=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const easeOut=(x:number)=>1-Math.pow(1-clamp(x,0,1),3);
export function createScarabFlight(start:ScarabPoint,target:ScarabPoint,cell:number,
    safeTop:number,safeBottom:number,safeLeft:number,safeRight:number,_direction=1,reduced=false){
    // V9 deliberately scans right then left; keep the legacy positional API.
    void _direction;
    // Let the model actually leave the cell, retaining space for its enlarged wings.
    // Narrow/edge starts move towards the board interior before the fixed right-left scan.
    const halfWidth=Math.max(0,(safeRight-safeLeft)/2);
    const margin=Math.min(.52*cell,.40*halfWidth);
    const radius=Math.max(0,Math.min(.88*cell,halfWidth-margin));
    const center=clamp(start.x,safeLeft+margin+radius,safeRight-margin-radius);
    const top=safeTop+Math.min(.60*cell,(safeBottom-safeTop)*.22);
    const bottom=safeBottom-Math.min(.30*cell,(safeBottom-safeTop)*.15);
    const hoverY=clamp(start.y-1.10*cell,top,bottom);
    const right=center+radius,left=center-radius;
    const lockX=left+.12*radius,lockY=Math.max(top,hoverY-.27*cell);
    const facing=Math.atan2(target.x-lockX,-(target.y-lockY));
    const distance=Math.hypot(target.x-lockX,target.y-lockY)/cell;
    const cycles=clamp(Math.round((.10+.042*distance)/LOOP),1,2);
    const fly=cycles*LOOP,strikeAt=ATTACK_AT+fly,contactTime=reduced?.30:strikeAt+STRIKE;
    function sample(elapsed:number){
        const t=clamp(elapsed,0,contactTime);
        let x=start.x,y=start.y,height=0,scale=1,heading=0,index=0,progress=0;
        if(reduced){
            progress=smooth(t/contactTime);x=lerp(start.x,target.x,progress);y=lerp(start.y,target.y,progress);
        }else if(t<=ATTACK_AT){
            const f=t*60;
            index=Math.min(102,Math.round(f));
            if(t<=DEPLOY){
                const rise=easeOut((f-4)/18),move=smooth((f-4)/18),crouch=f<4?Math.sin(Math.PI*f/4):0;
                x=lerp(start.x,center,move);y=lerp(start.y,hoverY,rise);
                height=1.52*rise;scale=1-.035*crouch+.78*rise;
            }else if(t<=SEARCH_AT){
                x=center;y=hoverY-.035*cell*Math.sin(Math.PI*(t-DEPLOY)/(SEARCH_AT-DEPLOY));
                height=1.52+.045*Math.sin(Math.PI*(t-DEPLOY)/(SEARCH_AT-DEPLOY));scale=1.78;
            }else if(t<=LOOK_RIGHT){
                const v=smooth((t-SEARCH_AT)/(LOOK_RIGHT-SEARCH_AT));
                x=lerp(center,right,v);y=hoverY+.06*cell*Math.sin(Math.PI*v);
                height=1.52;scale=1.78;
            }else if(t<=LOOK_LEFT){
                const v=smooth((t-LOOK_RIGHT)/(LOOK_LEFT-LOOK_RIGHT));
                x=lerp(right,left,v);y=hoverY-.075*cell*Math.sin(Math.PI*v);
                height=1.52;scale=1.78;
            }else{
                const v=smooth((t-LOOK_LEFT)/(ATTACK_AT-LOOK_LEFT));
                x=lerp(left,lockX,v);y=lerp(hoverY,lockY,v);
                height=lerp(1.52,1.73,v);scale=lerp(1.78,1.83,v);heading=facing*v;
            }
        }else{
            const u=clamp((t-ATTACK_AT)/(fly+STRIKE),0,1);
            progress=Math.pow(u,1.65);
            x=lerp(lockX,target.x,progress);y=lerp(lockY,target.y,progress);
            heading=facing;height=1.73*(1-progress);
            scale=lerp(1.83,.68,smooth(u));
            if(t<strikeAt)index=103+Math.min(10,Math.round(((t-ATTACK_AT)%LOOP)*60));
            else index=114+Math.min(10,Math.round(clamp((t-strikeAt)/STRIKE,0,1)*10));
        }
        x=clamp(x,safeLeft,safeRight);y=clamp(y,safeTop,safeBottom);
        // Shadow projects independently onto the board: much less visible as camera depth grows.
        let groundX=x,groundY=clamp(y+height*.70*cell,safeTop,safeBottom);
        if(t>=contactTime-1e-8){x=groundX=target.x;y=groundY=target.y;progress=1;height=0;index=reduced?0:124;}
        return {x,y,groundX,groundY,height,scale,heading,index,progress,contact:t>=contactTime-1e-8};
    }
    return {sample,contactTime,cycles,strikeAt,searchAt:SEARCH_AT,attackAt:ATTACK_AT,sign:1};
}

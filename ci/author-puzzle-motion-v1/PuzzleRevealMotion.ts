export const PUZZLE_REVEAL_MS=1700;
export const PUZZLE_PLACE_MS=1450;
export type PieceTarget={x:number;y:number;width:number;height:number};
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const cubic=(t:number)=>1-(1-t)**3;
/** Start large, hold for recognition, then ease into the exact existing mask. */
export function puzzleRevealPose(elapsed:number,target:PieceTarget,w:number,h:number) {
    const t=Math.max(0,Number.isFinite(elapsed)?elapsed:0);
    const centerX=w/2,centerY=h*.46;
    const large=Math.max(1,Math.min(w*.55/target.width,h*.28/target.height));
    if(t<200)return {x:centerX,y:centerY,scale:large*(.76+.24*cubic(t/200)),angle:-.10*(1-cubic(t/200)),alpha:cubic(clamp(t/175)),placed:false,done:false};
    if(t<630)return {x:centerX,y:centerY,scale:large,angle:0,alpha:1,placed:false,done:false};
    if(t<PUZZLE_PLACE_MS) {
        const p=clamp((t-630)/(PUZZLE_PLACE_MS-630)),e=p*p*(3-2*p);
        return {x:lerp(centerX,target.x,e),y:lerp(centerY,target.y,e)-Math.sin(p*Math.PI)*Math.min(w*.075,28),scale:lerp(large,1,e),angle:.07*Math.sin(Math.PI*p),alpha:1,placed:false,done:false};
    }
    const p=clamp((t-PUZZLE_PLACE_MS)/(PUZZLE_REVEAL_MS-PUZZLE_PLACE_MS));
    return {x:target.x,y:target.y,scale:1,angle:0,alpha:1-p,placed:true,done:t>=PUZZLE_REVEAL_MS};
}

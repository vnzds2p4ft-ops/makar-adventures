import type { ObstacleSpec } from './Campaign';
import type { Match3Position, Match3Type } from './Match3Utility';
import { reservePhoenixTargets } from './PhoenixTargeting';

export type EatenPhoenix = 'special-snitch-green' | 'special-snitch-gold';
type Cell = Match3Position;
type Flight = { origin: Cell; name: EatenPhoenix };
const key = (p:Cell) => `${p.row}:${p.column}`;
const distance = (a:Cell,b:Cell) => Math.abs(a.row-b.row)+Math.abs(a.column-b.column);
export const isEatenPhoenix = (name:string|undefined): name is EatenPhoenix =>
    name==='special-snitch-green'||name==='special-snitch-gold';
/** Preserve the archived authored campaign and editor identifiers. Convert only the live board. */
export function livePhoenixEaters(items:readonly ObstacleSpec[]):ObstacleSpec[]{
    return items.map(o=>o.kind==='generator'?{...o,kind:'phoenixEater',hp:3}:{...o});
}
/** Private per-cell inventory. No marker/HUD gets access to the count. */
export class PhoenixEaterVault {
    private readonly birds=new Map<string,EatenPhoenix[]>();
    private readonly pending:Flight[]=[];
    clear(){this.birds.clear();this.pending.length=0;}
    capture(cells:readonly ObstacleSpec[],from:Cell,name:string|undefined):Cell|undefined{
        if(!isEatenPhoenix(name))return;
        const target=cells.filter(o=>o.kind==='phoenixEater'&&o.hp>0)
            .sort((a,b)=>distance(a,from)-distance(b,from)||a.row-b.row||a.column-b.column)[0];
        if(!target)return;
        const k=key(target),stored=this.birds.get(k)??[];
        stored.push(name);this.birds.set(k,stored);
        return {row:target.row,column:target.column};
    }
    destroy(origin:Cell){
        const k=key(origin),birds=this.birds.get(k);
        if(!birds)return;
        this.birds.delete(k);
        for(const name of birds)this.pending.push({origin:{row:origin.row,column:origin.column},name});
    }
    hasPending(){return this.pending.length>0;}
    peek(limit:number):Flight[]{
        const first=this.pending[0];if(!first)return [];
        // One origin per native spatial volley, at most five simultaneous birds.
        const group:Flight[]=[];for(const flight of this.pending){if(group.length>=limit||key(flight.origin)!==key(first.origin))break;group.push(flight);}return group;
    }
    take(count:number){return this.pending.splice(0,count);}
    retry(flight:Flight){this.pending.push(flight);}
}
type Target={position:Cell;type:Match3Type};
type ReleaseBoard={
    grid:number[][]; commonTypes:Match3Type[];
    getAnimationEpoch:()=>number;
    getTypeByPosition:(p:Cell)=>Match3Type;
    isProtectedBonus?:(p:Cell)=>boolean;
    targetPriority?:(type:Match3Type,p:Cell)=>number;
    flySnitch:(name:string,from:Cell,to:Cell,epoch:number)=>Promise<boolean>;
    popPiece:(p:Cell,special:boolean)=>Promise<unknown>;
};
function available(board:ReleaseBoard,allowed:(p:Cell)=>boolean):Target[]{
    const targets:Target[]=[];
    for(let row=0;row<board.grid.length;row++)for(let column=0;column<board.grid[row].length;column++){
        const position={row,column},type=board.grid[row][column];
        if(type>0&&!board.isProtectedBonus?.(position)&&allowed(position))targets.push({position,type});
    }
    // Common carriers, including damageable covers/solids, cannot trigger overlapping bonus chains.
    const common=targets.filter(t=>board.commonTypes.includes(t.type));
    return common.length?common:targets;
}
export function canReleaseEatenPhoenixes(board:ReleaseBoard,vault:PhoenixEaterVault,allowed:(p:Cell)=>boolean){
    return vault.hasPending()&&available(board,allowed).length>0;
}
/** Native reserved targeting + actual native hunter flight + actual board impact.
 * Released birds are effects, never new grid bonuses, so another eater cannot recapture them. */
export async function releaseEatenPhoenixes(board:ReleaseBoard,vault:PhoenixEaterVault,allowed:(p:Cell)=>boolean){
    const epoch=board.getAnimationEpoch();
    while(vault.hasPending()&&epoch===board.getAnimationEpoch()){
        const birds=vault.peek(5),candidates=available(board,allowed);
        if(!birds.length||!candidates.length)return;
        const origin=birds[0].origin;
        const reservation=reservePhoenixTargets(board,epoch,candidates,birds.length,undefined,origin,
            t=>(board.targetPriority?.(t.type,t.position)??0)-(key(t.position)===key(origin)?1:0),
            t=>board.commonTypes.includes(t.type));
        const targets=reservation.targets;
        if(!targets.length){reservation.release();return;}
        const launched=vault.take(targets.length);
        let delivered=0;
        try{
            await Promise.all(launched.map(async(flight,i)=>{
                const target=targets[i].position;
                let landed=false;try{landed=await board.flySnitch(flight.name,flight.origin,target,epoch);}catch(error){console.warn('[Phoenix Eater] flight presentation fallback',error);landed=epoch===board.getAnimationEpoch();}
                if(epoch!==board.getAnimationEpoch())return;
                if(!landed||!board.getTypeByPosition(target)){vault.retry(flight);return;}
                await board.popPiece(target,true);
                delivered++;
            }));
        }finally{reservation.release();}
        if(!delivered)return; // wait for a valid future checkpoint rather than spin
    }
}

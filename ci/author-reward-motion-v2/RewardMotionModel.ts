// Presentation only: actual positive deltas, never a balance or a grant.
export const rewardKinds=['coins','crystals','stars','lives'] as const;
export type RewardKind=typeof rewardKinds[number];
export type RewardScope='home'|'shop';
export type RewardDelta=Partial<Record<RewardKind,number>>;
export type Point={x:number;y:number};
type Wallet={coins:number;crystals:number;lives:number;bestStars:Record<string,number>};
type Snapshot=Record<RewardKind,number>;
export function rewardSnapshot(wallet:Wallet):Snapshot{
    return {coins:wallet.coins,crystals:wallet.crystals,lives:wallet.lives,stars:Object.values(wallet.bestStars).reduce((a,b)=>a+b,0)};
}
export function rewardDelta(before:Snapshot,after:Snapshot,method:string):RewardDelta{
    const out:RewardDelta={};
    for(const kind of rewardKinds){
        // Winning refunds the reserved attempt life; it is not a new prize.
        if(method==='finish'&&kind==='lives')continue;
        const n=after[kind]-before[kind];
        if(Number.isSafeInteger(n)&&n>0)out[kind]=n;
    }
    return out;
}
export class RewardQueue{
    private pending:Record<RewardScope,RewardDelta>={home:{},shop:{}};
    public add(scope:RewardScope,delta:RewardDelta){
        for(const k of rewardKinds){const n=delta[k]??0;if(Number.isSafeInteger(n)&&n>0)this.pending[scope][k]=Math.min(1_000_000_000,(this.pending[scope][k]??0)+n);}
    }
    public has(scope:RewardScope){return rewardKinds.some(k=>(this.pending[scope][k]??0)>0);}
    public take(scope:RewardScope){const result=this.pending[scope];this.pending[scope]={};return result;}
    public clear(scope:RewardScope){this.pending[scope]={};}
}
export const rewardQueue=new RewardQueue();
const observed=new WeakSet<object>();
// Wrap only existing synchronous, authoritative settlement methods on the UI singleton.
// Their return value, exception, receiver and invocation count remain unchanged.
const methods=['finish','claimDaily','claimQuest','claimMilestone','claimEvent','claimPainting','buy','applyTestGift'] as const;
export function observeRewardMethods<T extends {snapshot:()=>Wallet}>(wallet:T,scope:()=>RewardScope){
    if(observed.has(wallet))return;
    observed.add(wallet);
    const mutable=wallet as unknown as Record<string,unknown>;
    let depth=0;
    for(const method of methods){
        const original=mutable[method];if(typeof original!=='function')continue;
        mutable[method]=function(this:T,...args:unknown[]){
            if(this!==wallet||depth)return Reflect.apply(original,this,args);
            let before:Snapshot|undefined;try{before=rewardSnapshot(wallet.snapshot());}catch{/* visual only */}
            let result:unknown;depth++;try{result=Reflect.apply(original,this,args);}finally{depth--;}
            if(before&&(method==='finish'?!!result:result===true)){
                try{rewardQueue.add(scope(),rewardDelta(before,rewardSnapshot(wallet.snapshot()),method));}catch{/* never mask settlement */}
            }
            return result;
        };
    }
}
export const rewardIconCount=(kind:RewardKind,n:number)=>Math.min(kind==='coins'?6:kind==='crystals'?4:kind==='stars'?3:5,Math.max(1,Math.ceil(kind==='coins'?n/25:n)));
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
export function rewardPose(elapsed:number,start:Point,end:Point,index:number){
    const delay=index*55,t=elapsed-delay,spread=(index%2===0?-1:1)*(15+index*7);
    const p=clamp((t-170)/590),e=p*p*(3-2*p),launch=clamp(t/170);
    if(p>=1)return {x:end.x,y:end.y,alpha:0,scale:.42,rotation:0,arrived:true};
    const arc=Math.sin(Math.PI*p)*(30+index*6);
    return {x:start.x+(end.x-start.x)*e+spread*launch*(1-p),y:start.y+(end.y-start.y)*e-arc-12*launch*(1-p),
        alpha:t<0?0:t<100?clamp(t/100):p>=1?0:1,scale:p>=1?.42:Math.max(.35,(.68+.38*Math.sin(Math.PI*launch))*(1-.58*p)),rotation:(index%2?-1:1)*(1-p)*.24,arrived:p>=1};
}

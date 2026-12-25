// Original Atlantis gate puzzles. No campaign state, coins or lives are written here.
export type Token = 'gold' | 'water';
export type Point = readonly [number, number];
export type Gate = { id:string; from:string; to:string; path:Point[]; handle:Point; label:string };
export type Chamber = { id:string; p:Point; kind:'gold'|'water'|'junction'|'drain'|'chest'; count:number };
export type Treasure = { level:number; reward:number; chambers:Chamber[]; gates:Gate[] };
export type Transfer = { gate:Gate; kind:Token; count:number };
export type PuzzleState = { open:string[]; gold:Record<string,number>; water:Record<string,number>; status:'playing'|'won'|'lost' };
export const TREASURE_LEVELS = Array.from({length:40},(_,i)=>(i+1)*5);
export const TREASURE_RECEIPTS = TREASURE_LEVELS.map(n=>'atlantis-cache-'+n);
export function treasureReward(level:number):number {
    return Number.isSafeInteger(level)&&level>=5&&level<=200&&level%5===0 ? (level%15===0?15:10) : 0;
}
export function treasureReceipt(level:number):string { return 'atlantis-cache-'+level; }
export function realTreasureCompletion(level:number,store?:Pick<Storage,'getItem'>):boolean {
    if(!treasureReward(level))return false;
    try {
        const actual=store??globalThis.localStorage;
        const all=JSON.parse(actual.getItem('makar.campaign.completed.v2')||'[]');
        const legacy=JSON.parse(actual.getItem('makar.chapter1.completed')||'[]');
        return (Array.isArray(all)&&all.includes(level))||(Array.isArray(legacy)&&legacy.includes(level));
    }catch{return false;}
}
export function treasurePuzzle(level:number):Treasure|undefined {
    const reward=treasureReward(level);if(!reward)return;
    const hard=reward===15,mirror=(Math.floor(level/5)%2===0),variant=Math.floor(level/10)%2===1;
    const at=(x:number,y:number):Point=>[mirror?320-x:x,y];
    const n=(id:string,x:number,y:number,kind:Chamber['kind'],count=0):Chamber=>({id,p:at(x,y),kind,count});
    const g=(id:string,from:string,to:string,pts:number[][],x:number,y:number,label:string):Gate=>({id,from,to,path:pts.map(p=>at(p[0],p[1])),handle:at(x,y),label});
    const chambers=[n('water',63,74,'water',3),n('gold',hard?190:225,74,'gold',hard?8:10),n('junction',161,252,'junction'),n('drain',48,365,'drain'),n('chest',161,392,'chest')];
    // Edges are ordered: an open drain takes water away before the crossover.
    const gates=[
        g('drain','water','drain',[[63,74],[63,180],[48,255],[48,365]],63,179,'Открыть слив'),
        g('spill','water','junction',[[63,74],[108,137],[136,205],[161,252]],110,139,'Открыть боковой шлюз'),
        g('gold','gold','junction',[[hard?190:225,74],[hard?190:225,149],[161,252]],hard?190:225,149,'Освободить монеты'),
        g('chest','junction','chest',[[161,252],[161,319],[161,392]],161,319,'Открыть сокровищницу')
    ];
    if(hard){
        chambers.push(n('gold2',266,180,'gold',7));
        gates.push(g('gold2','gold2','junction',[[266,180],[241,210],[161,252]],240,210,'Освободить второй тайник'));
    }
    // In alternate rooms, the side sluice is a coin trap, not an inlet.
    // The player must leave that pin shut until the middle basin is empty.
    if(variant&&!hard) {
        gates[1]=g('spill','junction','drain',[[161,252],[106,279],[48,365]],109,282,'Открыть боковой сток');
    }
    return {level,reward,chambers,gates};
}
export function startTreasure(puzzle:Treasure):PuzzleState {
    const gold:Record<string,number>={},water:Record<string,number>={};
    for(const c of puzzle.chambers){gold[c.id]=c.kind==='gold'?c.count:0;water[c.id]=c.kind==='water'?c.count:0;}
    return {open:[],gold,water,status:'playing'};
}
export function pullTreasure(puzzle:Treasure, state:PuzzleState, id:string):{state:PuzzleState;transfers:Transfer[]} {
    if(state.status!=='playing'||!puzzle.gates.some(g=>g.id===id)||state.open.includes(id))return {state,transfers:[]};
    const next:PuzzleState={open:[...state.open,id],gold:{...state.gold},water:{...state.water},status:'playing'};
    const transfers:Transfer[]=[];
    // The graph is acyclic. Process open channels in explicit priority order.
    for(let i=0;i<puzzle.chambers.length+1;i++){
        let moved=false;
        for(const gate of puzzle.gates){
            if(!next.open.includes(gate.id))continue;
            for(const kind of ['water','gold'] as const){
                const count=next[kind][gate.from]||0;if(!count)continue;
                next[kind][gate.from]=0;next[kind][gate.to]+=count;
                transfers.push({gate,kind,count});moved=true;
            }
        }
        if(!moved)break;
    }
    // Blue water cannot enter the coin basin; gold cannot enter the drain.
    if(next.water.junction>0||next.water.chest>0||next.gold.drain>0||transfers.some(t=>t.kind==='water'&&t.gate.to==='junction'))next.status='lost';
    else if(next.gold.chest===puzzle.reward&&next.water.drain===3)next.status='won';
    return {state:next,transfers};
}
// Settlement replays the entire sequence; only a solved authentic room pays.
export function validateTreasure(level:number, steps:readonly string[]):boolean {
    const puzzle=treasurePuzzle(level);
    if(!puzzle||!Array.isArray(steps)||steps.length<1||steps.length>puzzle.gates.length||new Set(steps).size!==steps.length)return false;
    let state=startTreasure(puzzle);
    for(const id of steps){
        if(state.status!=='playing'||!puzzle.gates.some(g=>g.id===id))return false;
        state=pullTreasure(puzzle,state,id).state;
    }
    return state.status==='won';
}

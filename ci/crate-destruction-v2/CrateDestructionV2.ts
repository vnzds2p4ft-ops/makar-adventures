import { Assets, type Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js';
import { CRATE_DEBRIS_LIMIT, crateBurstPlan, crateDebrisPose, type CrateDebris } from './CrateDestructionMotion';

const fragments: Texture[] = [];
let loading: Promise<void> | undefined;
/** A single small atlas. Preloaded at level entry; never loaded from a hit callback. */
export function loadCrateDestructionArt(): Promise<void> {
    if (!loading) {
        loading = (async () => {
            try {
                const atlas = await Assets.load<Texture>({
                    alias: 'crate-destruction-v2-atlas',
                    src: new URL('adventure-crafted/obstacles2509/crate-fragments.webp', document.baseURI).href,
                });
                const frames = Array.from({ length: 6 }, (_, i) => new Texture({
                    source: atlas.source,
                    frame: new Rectangle((i % 3) * 128, Math.floor(i / 3) * 128, 128, 128),
                }));
                fragments.splice(0, fragments.length, ...frames);
            } catch (err) {
                // A missing cosmetic asset must never block a level; the next entry can retry.
                console.warn('[Crate Destruction V2] fragments unavailable; using wooden debris fallback', err);
                loading = undefined;
            }
        })();
    }
    return loading;
}
type Entry = { art: Sprite | Graphics; plan: CrateDebris; elapsed: number; x: number; y: number; tile: number; base: number };
/** Visual-only particles: bounded, no per-hit texture allocations and no gameplay timers. */
export class CrateDestructionV2 {
    private readonly entries: Entry[] = [];
    private readonly parent: Container;
    constructor(parent: Container) { this.parent=parent; }
    public get activeCount() { return this.entries.length; }
    public burst(x: number,y: number,tile: number,before: number,after: number,row: number,column: number) {
        const plans=crateBurstPlan(before,after,row,column);
        // Draw soft dust behind the fragments, but prioritize wood under simultaneous-hit pressure.
        const available=CRATE_DEBRIS_LIMIT-this.entries.length;
        const selected=plans.slice(0,Math.max(0,available));
        selected.sort((a,b)=>Number(b.frame<0)-Number(a.frame<0));
        for(const plan of selected){
            const texture=plan.frame>=0?fragments[plan.frame]:undefined;
            let art: Sprite|Graphics;
            let base=128;
            if(texture){
                const sprite=new Sprite(texture);
                sprite.anchor.set(.5);
                art=sprite;
                base=Math.max(1,texture.width,texture.height);
            }else if(plan.frame<0){
                // Soft layered ochre dust, no glow or hard white flash.
                art=new Graphics().circle(0,0,41).fill({color:0xd6b17c,alpha:.26})
                    .circle(-13,4,30).fill({color:0xe4cb9f,alpha:.44})
                    .circle(8,-8,24).fill({color:0xc39862,alpha:.34});
            }else{
                // Asset failure only: warm, elongated wood chip, not a blocking condition.
                art=new Graphics().roundRect(-19,-56,38,112,5).fill({color:0xb8793b})
                    .roundRect(-13,-49,12,89,3).fill({color:0xd99b55});
            }
            art.eventMode='none';
            const entry={art,plan,elapsed:0,x,y,tile,base};
            this.parent.addChild(art);
            this.entries.push(entry);
            this.update(entry);
        }
    }
    private update(entry: Entry){
        const {art,plan,elapsed,x,y,tile,base}=entry;
        const pose=crateDebrisPose(plan,elapsed);
        art.position.set(x+tile*pose.x,y+tile*pose.y);
        art.scale.set(tile*pose.size/base);
        art.rotation=pose.rotation;
        art.alpha=pose.alpha;
        return pose.done;
    }
    public tick(dt: number){
        for(let i=this.entries.length-1;i>=0;i--){
            const e=this.entries[i];
            e.elapsed+=Math.min(50,Math.max(0,dt));
            if(this.update(e)){
                e.art.destroy();
                this.entries.splice(i,1);
            }
        }
    }
    public clear(){
        for(const e of this.entries)if(!e.art.destroyed)e.art.destroy();
        this.entries.length=0;
    }
}

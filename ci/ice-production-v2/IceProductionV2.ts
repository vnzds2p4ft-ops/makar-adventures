import { Assets, Graphics, Rectangle, Sprite, Texture, type Container } from 'pixi.js';
import { ICE_FRAGMENT_LIMIT, iceFragmentPose, iceFracturePlan, type IceFragment } from './IceFractureMotion';

const overlays=new Map<number,Texture>(), pending=new Map<number,Promise<Texture>>();
const shards:Texture[]=[];
let loadingShards:Promise<void>|undefined;
export function iceOverlayTexture(hp:number){return overlays.get(hp);}
export function loadIceOverlayStage(hp:1|2):Promise<Texture>{
    const cached=overlays.get(hp);
    if(cached)return Promise.resolve(cached);
    const prior=pending.get(hp);
    if(prior)return prior;
    const request=Assets.load<Texture>({
        alias:'ac2509-obstacle-iceV2-'+hp,
        src:new URL('adventure-crafted/obstacles2509/iceV2-'+hp+'.webp?v=ice-production-v2',document.baseURI).href,
    }).then(tex=>{overlays.set(hp,tex);pending.delete(hp);return tex;})
      .catch(err=>{pending.delete(hp);throw err;});
    pending.set(hp,request);return request;
}
function loadShards():Promise<void>{
    if(!loadingShards){
        loadingShards=(async()=>{
            try{
                const atlas=await Assets.load<Texture>({alias:'ice-production-v2-shards',
                    src:new URL('adventure-crafted/obstacles2509/ice-shards.webp',document.baseURI).href});
                const frames=Array.from({length:4},(_,i)=>new Texture({source:atlas.source,frame:new Rectangle((i%2)*96,Math.floor(i/2)*96,96,96)}));
                shards.splice(0,shards.length,...frames);
            }catch(err){loadingShards=undefined;console.warn('[Ice Production V2] fragment atlas fallback',err);}
        })();
    }
    return loadingShards;
}
/** Called during level entry by both legacy and V2 ice. Failure is cosmetic only. */
export async function loadIceProductionArt(){
    const results=await Promise.allSettled([loadIceOverlayStage(1),loadIceOverlayStage(2),loadShards()]);
    for(const result of results)if(result.status==='rejected')console.warn('[Ice Production V2] overlay fallback',result.reason);
}
type Entry={art:Sprite|Graphics;plan:IceFragment;elapsed:number;x:number;y:number;tile:number;base:number};
export class IceFractureV2{
    private readonly parent:Container;
    private readonly entries:Entry[]=[];
    constructor(parent:Container){this.parent=parent;}
    public get activeCount(){return this.entries.length;}
    public burst(x:number,y:number,tile:number,destroyed:boolean,row:number,column:number){
        const available=Math.max(0,ICE_FRAGMENT_LIMIT-this.entries.length);
        for(const plan of iceFracturePlan(destroyed,row,column).slice(0,available)){
            const texture=shards[plan.frame];
            let art:Sprite|Graphics;
            let base=96;
            if(texture){
                const sprite=new Sprite(texture);sprite.anchor.set(.5);art=sprite;
                base=Math.max(1,texture.width,texture.height);
            }else{
                art=new Graphics().moveTo(-25,-40).lineTo(33,-14).lineTo(17,37).lineTo(-27,16)
                    .lineTo(-25,-40).fill({color:0xbbeaff,alpha:.82});
            }
            art.eventMode='none';const entry={art,plan,elapsed:0,x,y,tile,base};
            this.parent.addChild(art);this.entries.push(entry);this.update(entry);
        }
    }
    private update(e:Entry){
        const pose=iceFragmentPose(e.plan,e.elapsed);
        e.art.position.set(e.x+e.tile*pose.x,e.y+e.tile*pose.y);
        e.art.rotation=pose.rotation;e.art.scale.set(e.tile*pose.size/e.base);e.art.alpha=pose.alpha;return pose.done;
    }
    public tick(dt:number){
        for(let i=this.entries.length-1;i>=0;i--){
            const entry=this.entries[i];entry.elapsed+=Math.min(50,Math.max(0,dt));
            if(this.update(entry)){entry.art.destroy();this.entries.splice(i,1);}
        }
    }
    public clear(){for(const e of this.entries)if(!e.art.destroyed)e.art.destroy();this.entries.length=0;}
}

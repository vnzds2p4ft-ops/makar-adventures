import { Assets, Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js';
import { SandSettle, sandGrains, sandDustPose, SAND_DUST_LIMIT, type SandGrain, type SandStage } from './SandProductionMotion';

const textures: Texture[] = [];
let loading: Promise<void> | undefined;
export function loadSandProductionArt(){
    return (loading??=(async()=>{
        try {
            const atlas=await Assets.load<Texture>({alias:'sand-production-v1-atlas',src:new URL('adventure-crafted/sand-production-v1/atlas.webp',document.baseURI).href});
            for(let i=0;i<4;i++)textures[i]=new Texture({source:atlas.source,frame:new Rectangle((i%3)*256+2,Math.floor(i/3)*256+2,252,252)});
        } catch(error){
            console.warn('[Sand Production 1.0] artwork fallback',error);loading=undefined;
        }
    })());
}
export const sandArtReady=()=>textures.length===4&&textures.every(Boolean);
export const sandGoalTexture=()=>textures[3];
function sprite(tex:Texture,tile:number){
    const s=new Sprite(tex);s.anchor.set(.5);s.scale.set(tile/Math.max(1,tex.width,tex.height));s.eventMode='none';return s;
}
/** Both halves stay registered to a cell, never a moving chip. Only the lip is
 * above the piece layer. The tile remains fully playable at either stage. */
export class SandVisual{
    public readonly ground=new Container();
    public readonly front=new Container();
    public readonly settle:SandSettle;
    private readonly substrate:Sprite;
    private readonly fullBank:Sprite;
    private readonly lowBank:Sprite;
    public constructor(stage:SandStage,tile:number,x:number,y:number){
        this.settle=new SandSettle(stage);
        this.ground.eventMode=this.front.eventMode='none';
        this.ground.position.set(x,y);this.front.position.set(x,y);
        this.substrate=sprite(textures[0],tile);this.fullBank=sprite(textures[1],tile);
        this.lowBank=sprite(textures[2],tile);
        this.ground.addChild(this.substrate);this.front.addChild(this.lowBank,this.fullBank);
        this.render();
    }
    public impact(animate:boolean){this.settle.impact(animate);this.render();}
    public tick(dt:number,animate:boolean){if(!this.settle.active)return;this.settle.tick(dt,animate);this.render();}
    private render(){
        const a=this.settle.fullAlpha;
        this.substrate.alpha=this.fullBank.alpha=a;
        this.substrate.visible=this.fullBank.visible=a>0;
        this.lowBank.visible=this.settle.stage===1;
    }
}
type GrainAt={grain:SandGrain; x:number;y:number;age:number};
/** One bounded graphics batch for all sand particles rather than a sprite per
 * grain. No texture allocations, no grid mutation, and no overlay after cleanup. */
export class SandDustFx{
    private readonly grains:GrainAt[]=[];
    private art?:Graphics;
    public constructor(private readonly parent:Container){}
    public get count(){return this.grains.length;}
    public hit(x:number,y:number,tile:number,stage:SandStage,seed:number){
        for(const grain of sandGrains(stage,seed,tile)){
            if(this.grains.length>=SAND_DUST_LIMIT)break;
            this.grains.push({grain,x,y,age:0});
        }
        if(this.grains.length&&!this.art){this.art=new Graphics();this.art.eventMode='none';this.parent.addChild(this.art);}
        this.tick(0);
    }
    public tick(dt:number){
        if(!this.art)return;
        this.art.clear();
        const delta=Math.min(50,Math.max(0,dt));
        for(let i=this.grains.length-1;i>=0;i--){
            const q=this.grains[i];q.age+=delta;
            const p=sandDustPose(q.grain,q.age);
            if(p.done){this.grains.splice(i,1);continue;}
            if(p.alpha>0)this.art.circle(q.x+p.x,q.y+p.y,p.r).fill({color:q.grain.tint,alpha:p.alpha});
        }
        if(!this.grains.length)this.clear();
    }
    public clear(){this.grains.length=0;this.art?.destroy();this.art=undefined;}
}

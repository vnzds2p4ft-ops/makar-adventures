import { Assets, Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js';
import { AmphoraDrain, clipAmphoraWater, type AmphoraStage, type LiquidPoint } from './AmphoraWaterMotion';

const textures: Texture[] = [];
let loading: Promise<void> | undefined;
export function loadAmphoraWaterArt() {
    return loading ??= (async () => {
        try {
            const atlas = await Assets.load<Texture>({alias:'amphora-water-v21-atlas', src:new URL('adventure-crafted/amphora-water-v21/atlas.webp',document.baseURI).href});
            for (let i=0;i<9;i++) textures[i]=new Texture({source:atlas.source,frame:new Rectangle((i%3)*256+2,Math.floor(i/3)*256+2,252,252)});
        } catch(err) { console.warn('[Amphora Water 2.1] artwork fallback',err); loading=undefined; }
    })();
}
export function amphoraWaterTexture(stage:number) {
    return stage>=1&&stage<=3?textures[3-stage]:undefined;
}
const mouth:LiquidPoint[]=Array.from({length:24},(_,i)=>{
    const a=Math.PI*2*i/24;
    return {x:0.001+0.221*Math.cos(a),y:-0.313+0.058*Math.sin(a)};
});
// Artist-registered inner silhouette of the broken shoulder, in tile units.
const brokenMouth:LiquidPoint[]=[
    {x:-.217,y:-.311},{x:-.195,y:-.346},{x:-.126,y:-.370},{x:-.015,y:-.375},
    {x:.034,y:-.358},{x:.047,y:-.302},{x:.108,y:-.258},{x:.179,y:-.216},
    {x:.254,y:-.183},{x:.299,y:-.167},{x:.319,y:-.124},{x:.301,y:-.075},
    {x:.246,y:-.039},{x:.190,y:-.037},{x:.136,y:-.053},{x:.076,y:-.069},
    {x:.015,y:-.097},{x:-.042,y:-.128},{x:-.082,y:-.166},{x:-.11,y:-.219},
    {x:-.128,y:-.267},{x:-.167,y:-.272},{x:-.204,y:-.287},
];
const leakOrigin = (stage:AmphoraStage)=>stage===2?{x:.28,y:.08}:{x:.29,y:-.052};
type AmphoraParticle={art:Container;age:number;life:number;x:number;y:number;vx:number;vy:number;gravity:number;turn:number;scale:number};
/** Only short-lived rendered particles: never writes to the match-3 grid. */
export class AmphoraWaterFx {
    private readonly particles: AmphoraParticle[]=[];
    public constructor(private readonly parent:Container){}
    public get count(){return this.particles.length;}
    private launch(art:Container,x:number,y:number,vx:number,vy:number,gravity:number,life:number,turn:number,scale=1){
        if(this.particles.length>=96){art.destroy();return;}
        art.eventMode='none';art.position.set(x,y);art.scale.set(scale);
        this.parent.addChild(art);
        this.particles.push({art,age:0,life,x,y,vx,vy,gravity,turn,scale});
    }
    public droplet(x:number,y:number,tile:number,index=0,large=false){
        if(this.particles.length>=96)return;
        const r=tile*(large?.055:.023)*(1+.16*(index%3));
        const art=new Graphics().moveTo(0,-r*1.65)
            .bezierCurveTo(r*.30,-r*.85,r*1.10,r*.05,r,r*.55)
            .bezierCurveTo(r*.86,r*1.55,-r*.87,r*1.55,-r,r*.55)
            .bezierCurveTo(-r*1.10,r*.05,-r*.30,-r*.85,0,-r*1.65)
            .fill({color:0x1696b9,alpha:.94})
            .circle(-r*.28,-r*.08,r*.36).fill({color:0x96e9ed,alpha:.86});
        this.launch(art,x,y,tile*(.16+((index%5)-2)*.17),tile*(.12+index%3*.12),tile*6,large?470:360,0);
    }
    public hit(x:number,y:number,tile:number,after:number,remaining:number){
        const count=after===0?6:after===1?3:1;
        for(let i=0;i<count;i++){
            if(this.particles.length>=96)break;
            const tex=textures[3+i];
            if(!tex)continue;
            const shard=new Sprite(tex);shard.anchor.set(.5);
            const scale=tile*(after===0?.23:.15)/Math.max(1,tex.width,tex.height);
            const side=i%2===0?-1:1;
            this.launch(shard,x+tile*(after===0?side*.09:.2),y-tile*.13,tile*(side*(.32+.11*i)),tile*(.04+.12*(i%3)),tile*5.7,470+i*23,side*(3.6+i*.36),scale);
        }
        if(after!==0)return;
        // Remaining liquid is discharged once in a broader short falling sheet and droplets.
        const volume=Math.min(1,Math.max(0,remaining));
        if(volume<=0)return;
        for(let i=0;i<Math.max(5,Math.ceil(15*volume));i++)
            this.droplet(x+tile*((i%5)-2)*.09,y-tile*.09+(i%2)*tile*.08,tile,i,true);
        const w=tile*(.36+.36*volume),h=tile*(.12+.13*volume);
        const sheet=new Graphics().moveTo(-w*.48,-h*.2)
            .bezierCurveTo(-w*.30,-h*.58,-w*.1,-h*.35,w*.12,-h*.46)
            .bezierCurveTo(w*.29,-h*.6,w*.53,-h*.28,w*.49,h*.03)
            .bezierCurveTo(w*.39,h*.59,w*.15,h*.28,w*.05,h*.57)
            .bezierCurveTo(-w*.14,h*.62,-w*.24,h*.20,-w*.36,h*.35)
            .bezierCurveTo(-w*.49,h*.31,-w*.53,h*.02,-w*.48,-h*.2)
            .fill({color:0x139bbb,alpha:.77})
            .moveTo(-w*.34,-h*.24).quadraticCurveTo(0,-h*.38,w*.27,-h*.22).stroke({color:0x8ee6e9,width:h*.12,alpha:.65});
        this.launch(sheet,x,y,tile*.09,tile*.2,tile*5.8,340,0);
    }
    public tick(dt:number){
        const ms=Math.min(50,Math.max(0,Number.isFinite(dt)?dt:0));
        for(let i=this.particles.length-1;i>=0;i--){
            const p=this.particles[i];p.age+=ms;const t=p.age/1000;
            if(p.age>=p.life){p.art.destroy();this.particles.splice(i,1);continue;}
            p.art.position.set(p.x+p.vx*t,p.y+p.vy*t+p.gravity*t*t*.5);
            p.art.rotation=t*p.turn;
            p.art.alpha=Math.min(1,(p.life-p.age)/130);
            p.art.scale.set(p.scale*(1-.24*(p.age/p.life)));
        }
    }
    public clear(){for(const p of this.particles.splice(0))p.art.destroy();}
}

/** Registered authored vessel plus an animated, horizontal water surface inside its cavity.
 * The state belongs to the visual mark, independent of obstacle goals and rules. */
export class WaterAmphoraVisual extends Container {
    public readonly drain:AmphoraDrain;
    private readonly vessel:Sprite;
    private readonly liquid=new Graphics();
    private readonly stream=new Graphics();
    private readonly bodySize:number;
    public constructor(stage:AmphoraStage,private readonly tile:number,texture:Texture){
        super();this.eventMode='none';this.drain=new AmphoraDrain(stage);
        this.bodySize=tile*1.04;
        this.vessel=new Sprite(texture);this.vessel.anchor.set(.5);this.fit(texture);
        this.addChild(this.vessel,this.liquid,this.stream);
        this.paintWater();
    }
    private fit(texture:Texture){
        this.vessel.texture=texture;this.vessel.scale.set(this.bodySize/Math.max(1,texture.width,texture.height));
    }
    public impact(after:AmphoraStage,animate:boolean){
        const texture=amphoraWaterTexture(after);
        if(texture)this.fit(texture);
        this.drain.impact(after,animate);
        this.stream.clear();this.paintWater();
    }
    private paintWater(){
        const s=this.bodySize;
        const cavity=this.drain.stage===1?brokenMouth:mouth;
        const {points,surface}=clipAmphoraWater(cavity,this.drain.level);
        const g=this.liquid;g.clear();
        if(points.length<3)return;
        g.moveTo(points[0].x*s,points[0].y*s);
        for(const p of points.slice(1))g.lineTo(p.x*s,p.y*s);
        g.lineTo(points[0].x*s,points[0].y*s).fill({color:0x157fa3,alpha:1});
        const edge=points.filter(p=>Math.abs(p.y-surface)<.0001);
        if(edge.length>=2){
            // Shallow matte turquoise surface and one diffuse bright line, constrained within the opening.
            const lo=Math.min(...edge.map(p=>p.x))*s,hi=Math.max(...edge.map(p=>p.x))*s;
            const inset=Math.min(s*.016,(hi-lo)*.16);
            if(hi-lo>2*inset)g.moveTo(lo+inset,surface*s+s*.009).lineTo(hi-inset,surface*s+s*.009)
                .stroke({color:0x54cdd2,width:s*.025,alpha:.9});
        }
    }
    public tick(dt:number,fx:AmphoraWaterFx,animate:boolean){
        if(!this.drain.active)return;
        if(!animate){this.drain.settle();this.stream.clear();this.paintWater();return;}
        const {flow,droplets}=this.drain.tick(dt);
        this.paintWater();
        const s=this.tile,pos=leakOrigin(this.drain.stage);
        this.stream.clear();
        if(this.drain.stage===1&&flow>.02){
            const width=s*(.018+.055*flow),endY=(pos.y+.20+flow*.40)*s;
            this.stream.moveTo(pos.x*s,pos.y*s).quadraticCurveTo((pos.x+.07)*s,(pos.y+.10)*s,(pos.x+.065)*s,endY).stroke({color:0x1ba7c2,width,alpha:.92})
                .moveTo((pos.x-.009)*s,pos.y*s).quadraticCurveTo((pos.x+.054)*s,(pos.y+.10)*s,(pos.x+.05)*s,endY).stroke({color:0x90e5e7,width:width*.30,alpha:.8});
        }
        for(let i=0;i<droplets;i++)fx.droplet(this.x+pos.x*s,this.y+pos.y*s,s,i,this.drain.stage===1);
    }
}

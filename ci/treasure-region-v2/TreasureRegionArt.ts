import { Assets, Container, Graphics, Sprite, Text, Texture } from 'pixi.js';
import { fieldColors, type FieldColor, type FieldCell } from '../match3/ObstacleField2508';
import type { TreasureRegion } from '../match3/TreasureRegionV2';
const textures=new Map<string,Texture>();
let loading:Promise<void>|undefined;
export function loadTreasureRegionArt(){
    return loading??=Promise.all(fieldColors.flatMap(color=>['closed','open'].map(async state=>{
        const name='chest-'+color+'-'+state;
        try { textures.set(name,await Assets.load<Texture>({alias:'treasure-region-v2-'+name,src:new URL('adventure-crafted/treasure-region-v2/'+name+'.webp',document.baseURI).href})); }
        catch(err){console.warn('[Treasure region V2] texture fallback',name,err);}
    }))).then(()=>undefined);
}
export function treasureRegionTexture(color:FieldColor,open=false){
    return textures.get('chest-'+color+'-'+(open?'open':'closed'));
}

/** Same static board size, independently positioned chest and dark unavailable region. */
export class TreasureRegionVisual extends Container{
    private readonly chest:Sprite;
    private readonly count:Text;
    private readonly shade:Graphics;
    private readonly faceScale:number;
    private readonly color:FieldColor;
    private readonly fallback:Texture|undefined;
    public constructor(o:TreasureRegion,s:number,fallback?:Texture){
        super();this.eventMode='none';this.color=o.color;this.fallback=fallback;
        const w=o.zoneWidth*s,h=o.zoneHeight*s;
        this.shade=new Graphics().roundRect(-w/2+s*.035,-h/2+s*.035,w-s*.07,h-s*.07,s*.19)
            .fill({color:0x112f40,alpha:1}).stroke({color:0x31576a,width:s*.05});
        for(let r=0;r<o.zoneHeight;r++)for(let c=0;c<o.zoneWidth;c++)
            this.shade.roundRect(-w/2+c*s+s*.04,-h/2+r*s+s*.04,s*.92,s*.92,s*.075)
                .fill({color:0x183d50,alpha:.64});
        this.addChild(this.shade);
        const texture=treasureRegionTexture(o.color)??fallback??Texture.EMPTY;
        this.chest=new Sprite(texture);this.chest.anchor.set(.5);
        this.faceScale=s*2.18;
        this.fitFace(texture);
        this.addChild(this.chest);
        this.count=new Text({text:String(o.value),style:{fontFamily:'Arial',fontSize:s*.44,fontWeight:'900',fill:0xfff4d6,stroke:{color:0x4d341b,width:s*.025}}});
        this.count.anchor.set(.5);this.count.position.set(0,s*.71);
        this.addChild(this.count);
    }
    private fitFace(texture:Texture){
        this.chest.texture=texture;this.chest.scale.set(this.faceScale/Math.max(1,texture.width,texture.height));
    }
    public setRemaining(value:number){this.count.text=String(value);}
    public open(){
        this.setRemaining(0);
        this.fitFace(treasureRegionTexture(this.color,true)??this.fallback??this.chest.texture);
        this.count.visible=false;
        this.shade.alpha=.8;
    }
}

/** Bounded visual tokens use the actual collected piece art; no new game pieces or random calls. */
export class TreasureCollectionFx{
    private readonly flights:{sprite:Sprite;age:number;fromX:number;fromY:number;toX:number;toY:number;scale:number}[]=[];
    public constructor(private readonly layer:Container){}
    public collect(texture:Texture,from:readonly FieldCell[],position:(p:FieldCell)=>{x:number;y:number},to:{x:number;y:number},tile:number){
        for(const p of from){
            if(this.flights.length>=32)break;
            const fromView=position(p),sprite=new Sprite(texture),scale=tile*.32/Math.max(1,texture.width,texture.height);
            sprite.anchor.set(.5);sprite.position.set(fromView.x,fromView.y);sprite.scale.set(scale);
            this.layer.addChild(sprite);this.flights.push({sprite,age:0,fromX:fromView.x,fromY:fromView.y,toX:to.x,toY:to.y,scale});
        }
    }
    public tick(dt:number){
        for(let i=this.flights.length-1;i>=0;i--){
            const f=this.flights[i];f.age+=Math.min(50,Math.max(0,dt));
            const t=Math.min(1,f.age/230),q=t*t*(3-2*t);
            f.sprite.position.set(f.fromX+(f.toX-f.fromX)*q,f.fromY+(f.toY-f.fromY)*q-20*Math.sin(Math.PI*t));
            f.sprite.scale.set(f.scale*(1-.5*t));f.sprite.alpha=1-.35*t;
            if(t===1){f.sprite.destroy();this.flights.splice(i,1);}
        }
    }
    public clear(){for(const f of this.flights.splice(0))f.sprite.destroy();}
}

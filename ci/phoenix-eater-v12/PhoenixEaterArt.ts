import { Assets, Container, Graphics, Sprite, type Texture } from 'pixi.js';
import { approvedBonusAlias, rigidOrbitAlias } from './BonusArt214';
import type { EatenPhoenix } from '../match3/PhoenixEaterState';
type Point={x:number;y:number};
const textures=new Map<string,Texture>();
let loading:Promise<void>|undefined;
export function loadPhoenixEaterArt(){
    return loading??=Promise.all(['closed','open','damaged','critical'].map(async name=>{
        try{
            textures.set(name,await Assets.load<Texture>({alias:'phoenix-eater-v12-'+name,
                src:new URL('adventure-crafted/phoenix-eater-v12/'+name+'.webp?v=12',document.baseURI).href}));
        }catch(error){console.warn('[Phoenix Eater] fallback art',name,error);}
    })).then(()=>undefined);
}
export const eaterTexture=(hp:number,open=false)=>textures.get(hp>=3?(open?'open':'closed'):hp===2?'damaged':'critical');
export function eaterIcon(texture:Texture,tile:number){
    const sprite=new Sprite(texture);sprite.anchor.set(.5);sprite.eventMode='none';
    sprite.scale.set(tile*1.13/Math.max(1,texture.orig.width,texture.orig.height));
    return sprite;
}
type Capture={sprite:Sprite;from:Point;to:Point;tile:number;elapsed:number;marker?:Container;icon?:Sprite};
type Shard={sprite:Graphics;x:number;y:number;vx:number;vy:number;elapsed:number;life:number;spin:number};
export class PhoenixEaterFx {
    private readonly flights:Capture[]=[];
    private readonly shards:Shard[]=[];
    constructor(private readonly host:Container){}
    capture(name:EatenPhoenix,from:Point,to:Point,tile:number,marker?:Container,icon?:Sprite){
        if(this.flights.length>=16)return;
        const alias=rigidOrbitAlias(name,0)??approvedBonusAlias(name)??name;
        try {
            const sprite=Sprite.from(alias);sprite.anchor.set(.5);sprite.eventMode='none';
            sprite.position.set(from.x,from.y);
            const scale=tile*.98/Math.max(1,sprite.texture.orig.width,sprite.texture.orig.height);sprite.scale.set(scale);
            this.host.addChild(sprite);this.flights.push({sprite,from,to,tile,elapsed:0,marker,icon});
            const tex=eaterTexture(3,true);
            if(icon&&tex&&icon.texture===eaterTexture(3))icon.texture=tex;
        }catch(error){console.warn('[Phoenix Eater] capture art fallback',error);}
    }
    impact(at:Point,tile:number,destroyed:boolean){
        const count=destroyed?12:5;
        for(let i=0;i<count&&this.shards.length<48;i++){
            const g=new Graphics(),size=tile*(.045+(i%4)*.018);
            g.poly([-size,-size*.6,size*.45,-size,size,size*.15,size*.15,size*.9,-size*.8,size*.35])
                .fill(i%3===0?0xe4a326:i%3===1?0x3f8c95:0x24626c);
            const x=at.x+(i%5-2)*tile*.14,y=at.y-tile*.28+(i%3)*tile*.23;
            g.position.set(x,y);g.eventMode='none';this.host.addChild(g);
            this.shards.push({sprite:g,x,y,vx:(i%5-2)*tile*.17,vy:-tile*.10,elapsed:0,
                life:destroyed?700:420,spin:(i%2?-1:1)*(.8+i*.25)});
        }
    }
    cancel(marker:Container){
        for(let i=this.flights.length-1;i>=0;i--)if(this.flights[i].marker===marker)this.finish(i);
    }
    private finish(i:number){
        const f=this.flights[i];
        if(f.icon&&!f.icon.destroyed&&f.icon.texture===eaterTexture(3,true)&&!this.flights.some((other,j)=>j!==i&&other.icon===f.icon)){
            const tex=eaterTexture(3);if(tex)f.icon.texture=tex;
        }
        if(!f.sprite.destroyed)f.sprite.destroy();this.flights.splice(i,1);
    }
    tick(dt:number){
        const step=Math.max(0,Math.min(50,Number.isFinite(dt)?dt:0));
        for(let i=this.flights.length-1;i>=0;i--){
            const f=this.flights[i];if(f.sprite.destroyed||f.marker?.destroyed){this.finish(i);continue;}
            f.elapsed+=step;const p=Math.min(1,f.elapsed/550),q=p*p*(3-2*p);
            f.sprite.position.set(f.from.x+(f.to.x-f.from.x)*q,
                f.from.y+(f.to.y-f.from.y+f.tile*.07)*q-Math.sin(q*Math.PI)*f.tile*.32);
            const extent=f.tile*(.98-.90*Math.pow(p,1.65));
            f.sprite.scale.set(extent/Math.max(1,f.sprite.texture.orig.width,f.sprite.texture.orig.height));
            f.sprite.rotation=Math.sin(p*Math.PI)*.45;
            if(p===1)this.finish(i);
        }
        for(let i=this.shards.length-1;i>=0;i--){
            const s=this.shards[i];s.elapsed+=step;const p=Math.min(1,s.elapsed/s.life);
            s.sprite.position.set(s.x+s.vx*p,s.y+s.vy*p+Math.abs(s.vx+36)*.5*p+110*p*p);
            s.sprite.rotation=s.spin*p;s.sprite.alpha=1-p*p;
            if(p>=1){s.sprite.destroy();this.shards.splice(i,1);}
        }
    }
    clear(){
        while(this.flights.length)this.finish(this.flights.length-1);
        for(const s of this.shards)if(!s.sprite.destroyed)s.sprite.destroy();this.shards.length=0;
    }
}

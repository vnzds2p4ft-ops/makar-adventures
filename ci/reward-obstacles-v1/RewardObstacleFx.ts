import { Container, Graphics, Sprite } from 'pixi.js';
import { rewardChargeTexture } from './RewardObstacleArt';
import { DISC_FLIGHT_MS } from '../match3/RewardObstacleRules';
type Point={x:number;y:number};
type Flight={art:Container;glow:Graphics;petal?:Sprite;from:Point;to:Point;time:number;size:number;color:number};
type Pulse={art:Graphics;points:Point[];duration:number;time:number;size:number;wave:boolean};
export class RewardObstacleFx {
    private flights:Flight[]=[];
    private pulses:Pulse[]=[];
    constructor(private root:Container){}
    public clear(){
        for(const f of this.flights) f.art.destroy({children:true});
        for(const p of this.pulses) p.art.destroy();
        this.flights=[];this.pulses=[];
    }
    public launch(from:Point,to:Point,index:number,size:number) {
        const art=new Container(),glow=new Graphics(),texture=rewardChargeTexture(index),petal=texture?new Sprite(texture):undefined;
        art.addChild(glow);
        if(petal){petal.anchor.set(.5);petal.scale.set(size*.58/Math.max(1,texture!.width));art.addChild(petal);}
        this.root.addChild(art);art.position.set(from.x,from.y);
        this.flights.push({art,glow,petal,from,to,time:0,size,color:index%2?0x68ebd3:0xffc462});
    }
    public burst(points:Point[],size:number){ const art=new Graphics();this.root.addChild(art);this.pulses.push({art,points,duration:330,time:0,size,wave:false});}
    public wave(from:Point,radius:number){ const art=new Graphics();this.root.addChild(art);this.pulses.push({art,points:[from],duration:420,time:0,size:radius,wave:true});}
    public tick(dt:number){
        for(let i=this.flights.length-1;i>=0;i--){
            const f=this.flights[i];f.time+=dt;const t=Math.min(1,f.time/DISC_FLIGHT_MS),x=f.from.x+(f.to.x-f.from.x)*t,y=f.from.y+(f.to.y-f.from.y)*t-Math.sin(Math.PI*t)*f.size*.7;
            f.art.position.set(x,y);f.art.rotation=Math.atan2(f.to.y-f.from.y,f.to.x-f.from.x)+Math.PI*.5;
            f.glow.clear().circle(0,0,f.size*.28).fill({color:f.color,alpha:.28}).circle(0,f.size*.2,f.size*.12).fill({color:f.color,alpha:.55}).circle(0,f.size*.4,f.size*.065).fill({color:f.color,alpha:.35});
            if(t>=1){f.art.destroy({children:true});this.flights.splice(i,1);}
        }
        for(let i=this.pulses.length-1;i>=0;i--){
            const p=this.pulses[i];p.time+=dt;const t=Math.min(1,p.time/p.duration);p.art.clear();
            for(const v of p.points){
                const radius=p.wave?Math.max(1,t*p.size):p.size*(.13+.42*t);
                p.art.circle(v.x,v.y,radius).stroke({color:p.wave?0x83fff1:0xffc163,width:p.wave?6:4,alpha:(1-t)*.8});
                p.art.circle(v.x,v.y,Math.max(1,radius*.76)).stroke({color:0xfff3c7,width:2,alpha:(1-t)*.9});
                if(!p.wave)p.art.circle(v.x,v.y,Math.max(1,radius*.7)).fill({color:0xffa94e,alpha:(1-t)*.55});
            }
            if(t>=1){p.art.destroy();this.pulses.splice(i,1);}
        }
    }
}

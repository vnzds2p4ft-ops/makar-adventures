// Independent, paint-once decorative sprites. No additional ticker, input or full-canvas upload.
import { Container, Sprite, Texture } from 'pixi.js';

type Box = [number, number, number, number];
type Kind = 'waterfall' | 'ripple' | 'dust' | 'snow';
type Zone = { kind: Kind; box: Box; count: number };
export type HomeLifeSpec = {
    world: string;
    viewport: [number, number];
    landscape: Box;
    play: Box;
    event: [number, number, number];
};
// The original chapter scenery is portrait art. These areas avoid the foreground hero,
// dog, rock and all interactive controls; verify again whenever the backgrounds change.
const zones: Record<string, Zone[]> = {
    atlantis: [
        {kind:'waterfall',box:[.62,.31,.08,.14],count:3},
        {kind:'waterfall',box:[.90,.46,.07,.10],count:2},
        {kind:'ripple',box:[.77,.59,.19,.07],count:2},
    ],
    jungle: [
        {kind:'waterfall',box:[.72,.31,.07,.11],count:3},
        {kind:'dust',box:[.48,.25,.11,.07],count:2},
        {kind:'dust',box:[.84,.23,.08,.06],count:2},
    ],
    safari: [{kind:'ripple',box:[.79,.50,.17,.09],count:4}],
    dinosaurs: [
        {kind:'waterfall',box:[.85,.40,.10,.10],count:3},
        {kind:'ripple',box:[.81,.58,.14,.07],count:3},
    ],
    egypt: [{kind:'ripple',box:[.80,.50,.17,.10],count:4}],
    ice: [
        {kind:'snow',box:[.45,.23,.16,.08],count:4},
        {kind:'snow',box:[.75,.22,.17,.10],count:4},
    ],
};
export const HOME_LIFE_LIMIT = 8;
type Track = {kind:Kind; box:Box; phase:number; period:number; lane:number; w:number; h:number};
type Pose = {x:number;y:number;alpha:number};
export function homeLifeTracks(spec:HomeLifeSpec):Track[] {
    const [vw,vh]=spec.viewport;
    if(vw<=0||vh<=0||vw/vh>.70)return [];
    const [x,y,w,h]=spec.landscape;
    const result:Track[]=[];
    for(const zone of zones[spec.world]??[]){
        const [zx,zy,zw,zh]=zone.box;
        const box:Box=[x+zx*w,y+zy*h,zw*w,zh*h];
        const size=Math.min(vw/390,1.5);
        for(let i=0;i<zone.count;i++){
            const kind=zone.kind;
            const tw=kind==='waterfall'?3.4*size:kind==='ripple'?21*size:kind==='snow'?3.7*size:4*size;
            const th=kind==='waterfall'?15*size:kind==='ripple'?3.2*size:tw;
            result.push({kind,box,phase:(i+.37)/zone.count,period:(kind==='waterfall'?1700:kind==='ripple'?3400:kind==='snow'?5400:4700)+i*210,lane:(i+.5)/zone.count,w:Math.min(tw,box[2]*.45),h:Math.min(th,box[3]*.45)});
        }
    }
    return result.slice(0,HOME_LIFE_LIMIT);
}
export function sampleHomeLife(track:Track,now:number,out:Pose):void{
    const {kind,box,phase,period,lane,w,h}=track;
    const p=((now/period+phase)%1+1)%1,fade=Math.sin(Math.PI*p)**2;
    const [x,y,bw,bh]=box;
    const dx=bw-w,dy=bh-h;
    if(kind==='waterfall'||kind==='snow'){
        out.x=x+w/2+dx*(kind==='snow'?lane+(Math.sin(p*Math.PI*2)*.16*Math.min(lane,1-lane)):lane);
        out.y=y+h/2+dy*p; // gravity only: never reverse at the loop boundary
    }else{
        out.x=x+w/2+dx*p;
        out.y=y+h/2+dy*lane;
    }
    out.alpha=fade*(kind==='waterfall'?.29:kind==='ripple'?.20:kind==='snow'?.58:.24);
}
type TextureKind=Kind|'play'|'event';
function accent(kind:TextureKind):Texture{
    const canvas=document.createElement('canvas');
    const [w,h]=kind==='waterfall'?[12,48]:kind==='ripple'||kind==='play'?[64,20]:[32,32];
    canvas.width=w;canvas.height=h;
    const c=canvas.getContext('2d');
    if(!c)throw Error('Home Life accent unavailable');
    if(kind==='event'){
        const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
        g.addColorStop(0,'rgba(255,212,112,0)');
        g.addColorStop(.66,'rgba(255,212,112,0)');
        g.addColorStop(.78,'rgba(255,226,151,.95)');
        g.addColorStop(1,'rgba(255,212,112,0)');
        c.fillStyle=g;c.fillRect(0,0,w,h);
    }else{
        c.save();c.translate(w/2,h/2);c.scale(w/2,h/2);
        const g=c.createRadialGradient(0,0,0,0,0,1);
        const color=kind==='dust'?'255,230,170':kind==='play'?'218,239,255':'219,249,255';
        g.addColorStop(0,'rgba('+color+',1)');
        g.addColorStop(.35,'rgba('+color+',.65)');
        g.addColorStop(1,'rgba('+color+',0)');
        c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
    }
    return Texture.from(canvas);
}
type MovingSprite={sprite:Sprite;track:Track;pose:Pose};
export class HomeLifeMotion{
    private readonly root=new Container();
    private readonly textures=new Map<TextureKind,Texture>();
    private readonly moving:MovingSprite[]=[];
    private spec?:HomeLifeSpec;
    private play?:Sprite;
    private event?:Sprite;
    private disposed=false;
    constructor(host:Container,base:Sprite){
        this.root.eventMode='none';this.root.interactiveChildren=false;this.root.visible=false;
        host.addChildAt(this.root,host.getChildIndex(base)+1);
    }
    private sprite(kind:TextureKind):Sprite{
        let t=this.textures.get(kind);
        if(!t){t=accent(kind);this.textures.set(kind,t);}
        const sprite=new Sprite(t);sprite.anchor.set(.5);sprite.eventMode='none';
        this.root.addChild(sprite);
        return sprite;
    }
    private configure(spec:HomeLifeSpec){
        this.spec=spec;
        for(const item of this.moving)item.sprite.destroy();
        this.moving.length=0;
        for(const track of homeLifeTracks(spec)){
            const sprite=this.sprite(track.kind);
            sprite.width=track.w;sprite.height=track.h;
            this.moving.push({sprite,track,pose:{x:0,y:0,alpha:0}});
        }
        this.play??=this.sprite('play');this.event??=this.sprite('event');
        const [x,y,w,h]=spec.play;
        // Light on the upper-left bevel of the already approved stone button.
        this.play.position.set(x+w*.40,y+h*.27);
        this.play.width=w*.30;this.play.height=h*.08;this.play.rotation=.34;
        const [ex,ey,r]=spec.event;
        this.event.position.set(ex,ey);
        this.event.width=r*2.9;this.event.height=r*2.9;
    }
    update(now:number,spec:HomeLifeSpec|undefined,active:boolean,ready:boolean){
        if(this.disposed)return;
        if(!active||!spec||!Number.isFinite(now)){this.hide();return;}
        if(this.spec!==spec)this.configure(spec);
        this.root.visible=true;
        for(const {sprite,track,pose} of this.moving){
            sampleHomeLife(track,now,pose);sprite.position.set(pose.x,pose.y);sprite.alpha=pose.alpha;
        }
        if(this.play)this.play.alpha=.055+.075*(.5+.5*Math.sin(now*Math.PI*2/3200));
        if(this.event){
            this.event.visible=ready;
            if(ready)this.event.alpha=.12+.17*(.5+.5*Math.sin(now*Math.PI*2/2200));
        }
    }
    hide(){this.root.visible=false;}
    destroy(){
        if(this.disposed)return;
        this.disposed=true;
        this.root.destroy({children:true});
        this.moving.length=0;
        for(const t of this.textures.values())t.destroy(true);
        this.textures.clear();
        this.play=undefined;this.event=undefined;this.spec=undefined;
    }
}

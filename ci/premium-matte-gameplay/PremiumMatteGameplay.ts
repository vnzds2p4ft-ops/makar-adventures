import { Cache, Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js';
import { matteBorderRatio, matteContours, matteDirections } from './PremiumMatteGeometry';

export const matteKey = (id: number) => 'gp-'+String(id).padStart(2,'0');
export const matteGameplayEnabled = () => typeof Cache !== 'undefined' && typeof Cache.has === 'function' && Cache.has(matteKey(26));
export const matteGameplayAssets = () => Array.from({length:26},(_,i)=>{
    const alias=matteKey(i+1);
    return {alias,src:new URL('premium-matte-gameplay/'+alias+'.webp',document.baseURI).href};
});
export const matteSprite = (id: number) => Sprite.from(matteKey(id));
export function matteFit(sprite: Sprite, width: number, height: number) {
    const k=Math.min(width/Math.max(1,sprite.texture.width),height/Math.max(1,sprite.texture.height));
    sprite.scale.set(k);
}
function stamp(parent: Container,id: number,x: number,y: number,w: number,h: number,rotation=0) {
    const art=matteSprite(id);
    art.anchor.set(.5); art.width=w; art.height=h; art.rotation=rotation;
    art.position.set(x,y); art.eventMode='none'; parent.addChild(art); return art;
}
export function setupMatteShelf(base: Container, opts: {rows: number;columns: number;tileSize: number;mask?: readonly string[]}) {
    const {rows,columns,tileSize:s,mask}=opts;
    const x=-columns*s/2,y=-rows*s/2,B=s*matteBorderRatio,R=2*B;
    const {active,paths}=matteContours(rows,columns,mask);
    const backing=new Graphics();
    for(let r=0;r<rows;r++) for(let c=0;c<columns;c++) if(active(r,c)) backing.rect(x+c*s,y+r*s,s,s).fill(0x183633);
    base.addChild(backing);
    for(let r=0;r<rows;r++) for(let c=0;c<columns;c++) if(active(r,c)) stamp(base,(r+c)%2?11:10,x+(c+.5)*s,y+(r+.5)*s,s,s);
    // Trim straight edges by precisely the same corner ports verified in Stage 3.
    for(const path of paths) for(let i=0;i<path.length;i++) {
        const a=path[i],b=path[(i+1)%path.length],d=matteDirections[a.d];
        const aTrim=a.turn===1?B:R,bTrim=b.turn===1?B:R;
        const sx=x+a.x*s+d[0]*aTrim,sy=y+a.y*s+d[1]*aTrim;
        const ex=x+b.x*s-d[0]*bTrim,ey=y+b.y*s-d[1]*bTrim;
        const len=Math.abs(ex-sx)+Math.abs(ey-sy),count=Math.max(1,Math.round(len/s));
        if(len>0) for(let j=0;j<count;j++) {
            const L=len/count,offset=(j+.5)*L;
            const cx=sx+d[0]*offset+d[1]*B/2,cy=sy+d[1]*offset-d[0]*B/2;
            if(a.d%2===0) stamp(base,12,cx,cy,L+.04,B,a.d*Math.PI/2);
            else stamp(base,13,cx,cy,B,L+.04,(3-a.d)*Math.PI/2);
        }
        const convex=a.turn===1,k=convex?(a.incoming+1)%4:a.incoming;
        const offset=convex?[-B,-B]:[[-R,-R],[0,-R],[0,0],[-R,0]][k];
        stamp(base,convex?14:15,x+a.x*s+offset[0]+R/2,y+a.y*s+offset[1]+R/2,R,R,k*Math.PI/2);
    }
    return {horizontal:2*B,vertical:2*B};
}
export class MatteToolArt extends Container {
    private readonly tile=matteSprite(17);
    private readonly lock=matteSprite(22);
    private readonly selected=matteSprite(21);
    private readonly icon: Sprite;
    public constructor(slot: number) {
        super(); this.eventMode='none';
        this.icon=matteSprite(23+slot);
        for(const s of [this.tile,this.lock,this.selected]) {s.anchor.set(.5);s.width=68;s.height=64.5;}
        this.icon.anchor.set(.5);matteFit(this.icon,54,54);this.icon.y=-5.5;
        const badge=matteSprite(20);badge.anchor.set(.5);matteFit(badge,25,25);
        badge.position.set(slot===3?22.44:22.88,22);
        this.addChild(this.tile,this.selected,this.lock,this.icon,badge);
        this.sync(false,false);
    }
    public sync(locked: boolean, selected: boolean) {
        this.lock.visible=locked;this.tile.visible=!locked;this.icon.visible=!locked;this.selected.visible=selected&&!locked;
    }
}
/** Individual registered foliage islands retain their original aspect ratios.
 *  The shared source was optimized independently of the background. */
export const matteFoliageIslands = [
    { x:0, y:0, w:253, h:103, right:false, bottom:false, fy:0 },
    { x:402, y:0, w:244, h:123, right:true, bottom:false, fy:0 },
    { x:0, y:1098, w:138, h:121, right:false, bottom:false, fy:.785 },
    { x:559, y:1100, w:87, h:124, right:true, bottom:false, fy:.786 },
    { x:565, y:1351, w:81, h:49, right:true, bottom:true, fy:1 },
] as const;
export class MatteSceneLayers extends Container {
    private readonly water=matteSprite(9);
    private readonly rocks=matteSprite(8);
    private readonly foliage=matteFoliageIslands.map((island)=>{
        const original=Texture.from(matteKey(7));
        return new Sprite(new Texture({source:original.source,frame:new Rectangle(island.x,island.y,island.w,island.h)}));
    });
    public constructor() {
        super();this.eventMode='none';
        for(const s of [this.water,this.rocks])s.anchor.set(.5);
        this.water.alpha=.17;
        for(const s of this.foliage)s.eventMode='none';
        this.addChild(this.water,this.rocks,...this.foliage);
    }
    public layout(width:number,height:number,sceneWidth:number) {
        this.water.width=sceneWidth;this.water.scale.y=this.water.scale.x;this.water.position.set(width/2,height*.81);
        this.rocks.width=sceneWidth*.38;this.rocks.scale.y=this.rocks.scale.x;this.rocks.position.set(width/2+sceneWidth*.32,height*.835);
        const left=(width-sceneWidth)/2,right=left+sceneWidth,k=sceneWidth/646;
        this.foliage.forEach((s,i)=>{
            const island=matteFoliageIslands[i];s.scale.set(k);
            s.position.set(island.right?right-island.w*k:left,island.bottom?height-island.h*k:height*island.fy);
        });
    }
}
export class MattePortrait extends Container {
    public constructor() {
        super();this.eventMode='none';
        const backdrop=new Graphics();
        const outline=[0,-58,45,-32,45,25,0,55,-45,25,-45,-32];
        backdrop.poly(outline).fill(0x075a64);
        const art=matteSprite(4);art.anchor.set(.5);matteFit(art,97,114);art.position.set(0,-1);
        const mask=new Graphics();mask.poly(outline).fill(0xffffff);art.mask=mask;
        const frame=matteSprite(3);frame.anchor.set(.5);matteFit(frame,116,131);
        this.addChild(backdrop,art,mask,frame);
    }
}

import { Cache, Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js';
import { matteBorderRatio, matteContours, matteDirections } from './PremiumMatteGeometry';

export const matteKey = (id: number) => 'gp-'+String(id).padStart(2,'0');
export const matteGameplayEnabled = () => typeof Cache !== 'undefined' && typeof Cache.has === 'function' && Cache.has(matteKey(26));
// AUTHOR_GAME_FIELD_V2 — load independent approved artwork after the game bundle.
const authorPaths = ["ui/moves-plaque.webp", "ui/goals-plaque.webp", "ui/goals-title.webp", "portrait/compass-ring.webp", "portrait/teal-inset.webp", "board/tile-cell.webp", "board/stone-trim-straight.webp", "board/stone-trim-corner.webp", "ui/counter-badge.webp", "boosters/pickaxe.webp", "boosters/telescope.webp", "boosters/obelisk.webp", "boosters/portals.webp", "portrait/makar-observe.webp", "ui/toolbar-base.webp", "ui/booster-slot.webp", "ui/settings-button.webp", "ui/trident-crest.webp", "ui/goal-complete.webp", "scene/atlantis-game-background.webp"] as const;
type AuthorPath = typeof authorPaths[number];
const authorMap: Partial<Record<number,AuthorPath>> = {"1": "ui/moves-plaque.webp", "2": "ui/goals-plaque.webp", "5": "ui/goals-title.webp", "6": "scene/atlantis-game-background.webp", "10": "board/tile-cell.webp", "11": "board/tile-cell.webp", "12": "board/stone-trim-straight.webp", "16": "ui/toolbar-base.webp", "17": "ui/booster-slot.webp", "18": "ui/settings-button.webp", "20": "ui/counter-badge.webp", "23": "boosters/pickaxe.webp", "24": "boosters/telescope.webp", "25": "boosters/obelisk.webp", "26": "boosters/portals.webp"};
export const authorFieldKey = (file:AuthorPath) => 'author-field:'+file;
export const authorFieldSprite = (file:AuthorPath) => Sprite.from(authorFieldKey(file));
export const matteGameplayAssets = () => [
    ...Array.from({length:26},(_,i)=>{const alias=matteKey(i+1);return {alias,src:new URL('premium-matte-gameplay/'+alias+'.webp',document.baseURI).href};}),
    ...authorPaths.map(file=>({alias:authorFieldKey(file),src:new URL('author-game-field-v2/'+file,document.baseURI).href})),
];
/** Non-destructive, one-time material grading. Exact alpha and dimensions,
 *  no per-frame filters, new network requests or changes to master textures. */
const polishedMaterial = (id:number) => id===2 || (id>=12&&id<=15) || (id>=23&&id<=26);
export function gradeMattePixels(id:number,pixels:Uint8ClampedArray,width=0,height=0) {
    if(!polishedMaterial(id)) return pixels;
    const clamp=(x:number)=>Math.max(0,Math.min(255,Math.round(x*255)));
    const stone=id>=12&&id<=15,goal=id===2;
    const source=stone&&width*height*4===pixels.length?pixels.slice():null;
    const luminance=(p:Uint8ClampedArray,k:number)=>(.2126*p[k]+.7152*p[k+1]+.0722*p[k+2])/255;
    // Protect the original brightest pixels instead of clipping enhanced highlights.
    const highlight=(previous:number,value:number)=>value<=previous?value:Math.min(Math.max(previous,.992),previous+(value-previous)*Math.min(1,(1-previous)/.14));
    for(let i=0;i<pixels.length;i+=4) {
        if(pixels[i+3]===0) continue;
        const r=pixels[i]/255,g=pixels[i+1]/255,b=pixels[i+2]/255;
        const y=.2126*r+.7152*g+.0722*b,mid=4*y*(1-y);
        // Sandstone: warmer neutral sand, preserve original bevel and surface detail.
        // Identical pointwise curve for every orbital port makes modular joins seamless.
        const sat=goal?.76:stone?.94:1.06;
        const delta=goal?.048*mid:stone?.23*(y-.58)*mid:.13*(y-.43)*mid+.021*mid;
        let relief=0;
        if(source&&pixels[i+3]>245) {
            const x=(i/4)%width,v=Math.floor(i/4/width);
            // Protect all edge ports. Only enhance existing texture inside opaque stone,
            // never draw new cracks or modify alpha. Avoid amplification at cutouts.
            if(x>=6&&x<width-6&&v>=6&&v<height-6) {
                const neighbors=[i-12,i+12,i-12*width,i+12*width];
                if(neighbors.every(k=>source[k+3]>245)) {
                    const mean=neighbors.reduce((n,k)=>n+luminance(source,k),0)/4;
                    relief=Math.max(-.022,Math.min(.022,(y-mean)*.28));
                }
            }
        }
        const base=y+delta+relief;
        pixels[i]=clamp(highlight(r,base+(r-y)*sat));
        pixels[i+1]=clamp(highlight(g,base+(g-y)*sat+(goal?.012*mid:0)));
        pixels[i+2]=clamp(highlight(b,base+(b-y)*sat+(goal?.021*mid:stone?.003*mid:0)));
    }
    return pixels;
}
const gradedTextures=new Map<number,Texture>();
export function matteTexture(id:number) {
    const approved=authorMap[id];
    if(approved && Cache.has(authorFieldKey(approved))) return Texture.from(authorFieldKey(approved));
    const original=Texture.from(matteKey(id));
    if(!polishedMaterial(id)||typeof document==='undefined') return original;
    const cached=gradedTextures.get(id);
    if(cached) return cached;
    // Game art is served from our same-origin WebP directory. If Canvas2D is
    // unavailable, gracefully retain approved source art, including on old Safari.
    try {
        const canvas=document.createElement('canvas');
        canvas.width=original.width;canvas.height=original.height;
        const ctx=canvas.getContext('2d',{willReadFrequently:true});
        if(!ctx || !canvas.width || !canvas.height) return original;
        ctx.drawImage(original.source.resource as CanvasImageSource,0,0,canvas.width,canvas.height);
        const image=ctx.getImageData(0,0,canvas.width,canvas.height);
        gradeMattePixels(id,image.data,canvas.width,canvas.height);
        ctx.putImageData(image,0,0);
        const result=Texture.from(canvas);
        gradedTextures.set(id,result);
        return result;
    } catch {
        gradedTextures.set(id,original);
        return original;
    }
}
export const matteSprite = (id: number) => {
    return new Sprite(matteTexture(id));
};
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
    // Mask-aware sandstone rim. Convex corners use a registered 100x100
    // subtexture of the approved L-shaped rail. Inward corners overlap two
    // continuous straight rails, without adding any inactive board cells.
    const cornerSource=Texture.from(authorFieldKey('board/stone-trim-corner.webp'));
    const cornerTexture=new Texture({source:cornerSource.source,frame:new Rectangle(0,0,100,100)});
    const cornerSide=2.5*B;
    for(const path of paths) for(let i=0;i<path.length;i++) {
        const a=path[i],b=path[(i+1)%path.length],d=matteDirections[a.d];
        const aTrim=a.turn===1?1.5*B:-B,bTrim=b.turn===1?1.5*B:-B;
        const sx=x+a.x*s+d[0]*aTrim,sy=y+a.y*s+d[1]*aTrim;
        const ex=x+b.x*s-d[0]*bTrim,ey=y+b.y*s-d[1]*bTrim;
        const len=(ex-sx)*d[0]+(ey-sy)*d[1],count=Math.max(1,Math.round(len/(s*1.5)));
        if(len>0) for(let j=0;j<count;j++) {
            const L=len/count,offset=(j+.5)*L;
            const cx=sx+d[0]*offset+d[1]*B/2,cy=sy+d[1]*offset-d[0]*B/2;
            stamp(base,12,cx,cy,L+.35,B,a.d*Math.PI/2);
        }
        if(a.turn===1) {
            const k=(a.incoming+1)%4,rotation=k*Math.PI/2;
            const center=.25*B;
            const art=new Sprite(cornerTexture);
            art.anchor.set(.5);art.width=cornerSide;art.height=cornerSide;art.rotation=rotation;
            art.position.set(x+a.x*s+center*(Math.cos(rotation)-Math.sin(rotation)),y+a.y*s+center*(Math.sin(rotation)+Math.cos(rotation)));
            art.eventMode='none';base.addChild(art);
        }
    }
    return {horizontal:2*B,vertical:2*B};
}
export class MatteToolArt extends Container {
    private readonly tile=matteSprite(17);
    private readonly lock=matteSprite(22);
    private readonly selected=matteSprite(21);
    private readonly icon: Sprite;
    private readonly contact: Sprite;
    public constructor(slot: number) {
        super(); this.eventMode='none';
        this.icon=matteSprite(23+slot);
        for(const s of [this.tile,this.lock,this.selected]) {s.anchor.set(.5);s.width=68;s.height=64.5;}
        this.icon.anchor.set(.5);matteFit(this.icon,54,54);this.icon.y=-5.5;
        // Subtle registered contact shadow contained inside the brown tool plinth.
        this.contact=matteSprite(23+slot);this.contact.anchor.set(.5);
        this.contact.scale.set(this.icon.scale.x);this.contact.position.set(.9,-3.3);
        this.contact.tint=0x311708;this.contact.alpha=.21;this.contact.eventMode='none';
        const badge=matteSprite(20);badge.anchor.set(.5);matteFit(badge,25,25);
        badge.position.set(slot===3?22.44:22.88,22);
        this.addChild(this.tile,this.selected,this.lock,this.contact,this.icon,badge);
        this.sync(false,false);
    }
    public sync(locked: boolean, selected: boolean) {
        this.lock.visible=locked;this.tile.visible=!locked;this.icon.visible=!locked;this.contact.visible=!locked;this.selected.visible=selected&&!locked;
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
    // Separate pieces preserve the ability to swap expressions and animate
    // eye/head position later without changing the frame.
    public readonly character=authorFieldSprite('portrait/makar-observe.webp');
    public constructor() {
        super();this.eventMode='none';
        const inset=authorFieldSprite('portrait/teal-inset.webp');inset.anchor.set(.5);matteFit(inset,86,86);inset.y=4;
        const ring=authorFieldSprite('portrait/compass-ring.webp');ring.anchor.set(.5);matteFit(ring,106,106);ring.y=4;
        const art=this.character;art.anchor.set(.5);matteFit(art,104,123);art.position.set(0,-4);
        // Only the lower torso is constrained to the circular opening.
        // The whole head, not just the hair, may exceed the frame top.
        const characterMask=new Graphics().rect(-59,-80,118,99).fill(0xffffff).circle(0,12,38).fill(0xffffff);
        art.mask=characterMask;
        const front=authorFieldSprite('portrait/compass-ring.webp');front.anchor.set(.5);matteFit(front,106,106);front.y=4;
        const rimMask=new Graphics().rect(-59,13,118,48).fill(0xffffff);front.mask=rimMask;
        this.addChild(inset,ring,art,characterMask,front,rimMask);
    }
}

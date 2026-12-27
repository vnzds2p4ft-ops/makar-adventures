import { Assets, Rectangle, Sprite, Texture, type Container } from 'pixi.js';
import type { HoneyLoop } from './HoneySurface';
import { shellHoneyLayouts } from './ShellHoneyLayouts';
import { HONEY_RESOLUTION, shadeHoneyMask } from './HoneyMaterialV1';

type Name = keyof typeof shellHoneyLayouts;
const base = 'adventure-crafted/shell-honey-production-v1/';
const sheets = new Map<Name, Texture[]>();
const pending = new Map<Name, Promise<void>>();
let material: Uint8ClampedArray | undefined;
let materialLoad: Promise<void> | undefined;
const url = (name: string) => new URL(base+name+'?v=1',document.baseURI).href;
export const SHELL_HONEY_DURATION = 500;
export const SHELL_HONEY_FRAME_COUNT = 30;
export const shellHoneyFrame = (elapsed: number) => Math.min(29, Math.max(0, Math.floor((Number.isFinite(elapsed)?elapsed:0)*60/1000)));
async function loadSheet(name: Name) {
    if (sheets.has(name)) return;
    const prior = pending.get(name);
    if (prior) return prior;
    const load = (async () => {
        try {
            const meta=shellHoneyLayouts[name];
            const atlas=await Assets.load<Texture>({alias:'shell-honey-v1-'+name,src:url(name)});
            if (atlas.width!==meta.width || atlas.height!==meta.height) throw Error('Invalid atlas dimensions');
            sheets.set(name,meta.layout.map(([x,y,w,h,dx,dy])=>new Texture({
                source:atlas.source,frame:new Rectangle(x,y,w,h),orig:new Rectangle(0,0,meta.logicalWidth,meta.logicalHeight),
                trim:new Rectangle(dx,dy,w,h),
            })));
        } catch (e) { console.warn('[Shell Honey V1] fallback',name,e); }
    })().finally(()=>pending.delete(name));
    pending.set(name,load);
    return load;
}
async function loadMaterial() {
    if (material || typeof Image==='undefined') return;
    if (materialLoad) return materialLoad;
    materialLoad=(async()=>{
        try {
            const img=new Image(); img.src=url('honey-surface.png'); await img.decode();
            const canvas=document.createElement('canvas');canvas.width=canvas.height=192;
            const ctx=canvas.getContext('2d');if(!ctx)return;
            ctx.drawImage(img,0,0,192,192);material=ctx.getImageData(0,0,192,192).data;
        } catch(e){console.warn('[Honey V1] material fallback',e);}
    })().finally(()=>{materialLoad=undefined;});
    return materialLoad;
}
export async function loadShellHoneyArt(shell: boolean,honey: boolean) {
    const jobs: Promise<void>[]=[];
    if(shell)jobs.push(loadSheet('shell-1.webp'));
    if(honey)jobs.push(loadSheet('honey-single.webp'),loadSheet('honey-retreat.webp'),loadSheet('honey-grow.webp'),loadMaterial());
    await Promise.all(jobs);
}
export const shellTexture=()=>sheets.get('shell-1.webp')?.[0];
export const honeyTexture=()=>sheets.get('honey-single.webp')?.[0];
export const hasHoneyMaterial=()=>!!material;
export function honeyPairFrame(elapsed:number,retreat:boolean){return sheets.get(retreat?'honey-retreat.webp':'honey-grow.webp')?.[shellHoneyFrame(elapsed)];}
type Fx={sprite:Sprite;frames:Texture[];elapsed:number;frame:number};
export class ShellHoneyFx {
    private readonly active=new Map<string,Fx>();
    constructor(private readonly parent:Container){}
    public get activeCount(){return this.active.size;}
    public finish(key:string){
        const fx=this.active.get(key);if(!fx)return;
        fx.sprite.destroy();this.active.delete(key);
    }
    public start(key:string,kind:'shell'|'honey',x:number,y:number,size:number){
        this.finish(key);
        const frames=sheets.get(kind==='shell'?'shell-1.webp':'honey-single.webp');
        if(!frames||this.active.size>=24)return false;
        const sprite=new Sprite(frames[0]);sprite.anchor.set(.5);sprite.position.set(x,y);sprite.scale.set(size/160);sprite.eventMode='none';
        this.parent.addChild(sprite);this.active.set(key,{sprite,frames,elapsed:0,frame:0});return true;
    }
    public tick(dt:number){
        for(const [key,fx] of this.active){
            fx.elapsed+=Math.max(0,Math.min(50,Number.isFinite(dt)?dt:0));
            if(fx.elapsed>=SHELL_HONEY_DURATION){this.finish(key);continue;}
            const frame=shellHoneyFrame(fx.elapsed);if(frame!==fx.frame){fx.frame=frame;fx.sprite.texture=fx.frames[frame];}
        }
    }
    public clear(){for(const key of this.active.keys())this.finish(key);}
}
/** Owns only generated UI textures; original shared atlas sources are never destroyed. */
export class HoneyMaterialLayer {
    private sprites: Sprite[]=[];
    private generated?:Texture;
    constructor(private readonly parent:Container){}
    public clear(){
        for(const s of this.sprites)s.destroy();
        this.sprites=[];
        this.generated?.destroy(true);this.generated=undefined;
    }
    public place(texture:Texture,x:number,y:number,width:number,height:number){
        const sprite=new Sprite(texture);sprite.anchor.set(.5);sprite.position.set(x,y);sprite.width=width;sprite.height=height;sprite.eventMode='none';
        this.parent.addChild(sprite);this.sprites.push(sprite);
    }
    public contour(loops:HoneyLoop[],anchor:{x:number;y:number},tile:number){
        if(!material||!loops.length||typeof document==='undefined')return false;
        const pts=loops.flatMap(l=>l.points);
        const l=Math.min(...pts.map(p=>p.x)),r=Math.max(...pts.map(p=>p.x)),t=Math.min(...pts.map(p=>p.y)),b=Math.max(...pts.map(p=>p.y));
        const res=HONEY_RESOLUTION,w=Math.ceil((r-l)*res),h=Math.ceil((b-t)*res);
        if(!w||!h||w*h>300000)return false;
        try {
            const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
            const ctx=canvas.getContext('2d');if(!ctx)return false;
            ctx.beginPath();
            for(const loop of loops){
                const corners=loop.points.map((p,i)=>{
                    const a=loop.points[(i+loop.points.length-1)%loop.points.length],b=loop.points[(i+1)%loop.points.length];
                    const al=Math.hypot(a.x-p.x,a.y-p.y),bl=Math.hypot(b.x-p.x,b.y-p.y),rad=Math.min(.13,al*.42,bl*.42);
                    return {x:(p.x-l)*res,y:(p.y-t)*res,ax:(p.x-l+(a.x-p.x)*rad/al)*res,ay:(p.y-t+(a.y-p.y)*rad/al)*res,
                        bx:(p.x-l+(b.x-p.x)*rad/bl)*res,by:(p.y-t+(b.y-p.y)*rad/bl)*res};
                });
                ctx.moveTo(corners[0].ax,corners[0].ay);
                for(const c of corners){ctx.lineTo(c.ax,c.ay);ctx.quadraticCurveTo(c.x,c.y,c.bx,c.by);}
                ctx.closePath();
            }
            ctx.fillStyle='#fff';ctx.fill('evenodd');
            const data=ctx.getImageData(0,0,w,h),mask=new Uint8ClampedArray(w*h);
            for(let i=0;i<mask.length;i++)mask[i]=data.data[i*4+3];
            data.data.set(shadeHoneyMask(mask,w,h,material,192));ctx.putImageData(data,0,0);
            const texture=Texture.from(canvas);this.generated=texture;
            this.place(texture,anchor.x+(l-.5+w/res*.5)*tile,anchor.y+(t-.5+h/res*.5)*tile,w/res*tile,h/res*tile);
            return true;
        } catch(e){ console.warn('[Honey V1] contour fallback',e);this.clear();return false; }
    }
}

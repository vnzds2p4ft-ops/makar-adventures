import { Assets, Container, Rectangle, Sprite, Texture } from 'pixi.js';
const FRAME = 192, STRIDE = 196, COUNT = 16, COLS = 4;
export const PHOENIX_IMPACT_MS = 330;
type Colour = 'coral'|'aqua';
const frames = new Map<Colour, Texture[]>();
let loading: Promise<void> | undefined;
export function loadPhoenixImpactB17(): Promise<void> {
    if (loading) return loading;
    loading = Promise.all((['coral','aqua'] as const).map(async colour => {
        if (frames.has(colour)) return;
        const alias = 'phoenix-impact-b17-'+colour;
        try {
            await Assets.load({alias, src:new URL('adventure-crafted/bonuses/phoenix-impact-'+colour+'-b17.webp',document.baseURI).href});
            const source=Texture.from(alias).source;
            frames.set(colour,Array.from({length:COUNT},(_,i)=>new Texture({
                source,frame:new Rectangle((i%COLS)*STRIDE+2,Math.floor(i/COLS)*STRIDE+2,FRAME,FRAME),
            })));
        } catch { /* Existing land visual is still called by the board. */ }
    })).then(()=>{}).finally(()=>{loading=undefined});
    return loading;
}
export function createPhoenixImpactB17(name:string,tile:number) {
    const fs=frames.get(name==='special-snitch-gold'?'aqua':'coral');
    if(!fs) return;
    const root=new Sprite(fs[0]);
    root.anchor.set(.5); root.width=root.height=tile*2.16; root.eventMode='none';
    let index=0;
    const update=(age:number)=>{
        index=Math.max(0,Math.min(COUNT-1,Math.floor(age/PHOENIX_IMPACT_MS*COUNT)));
        root.texture=fs[index]; root.width=root.height=tile*2.16;
        root.visible=age>=0&&age<PHOENIX_IMPACT_MS;
        return root.visible;
    };
    const destroy=()=>{ if(!root.destroyed){root.parent?.removeChild(root);root.destroy({texture:false,textureSource:false});} };
    return {root,update,destroy,get frame(){return index}};
}
type Clock = {wait:()=>Promise<boolean>,delta:()=>number,active:()=>boolean};
/** Visual-only async tail: does not gate gameplay damage or alter target cells. */
export async function playPhoenixImpactB17(parent:Container,name:string,tile:number,x:number,y:number,clock:Clock) {
    if(parent.destroyed||!clock.active())return;
    const impact=createPhoenixImpactB17(name,tile);
    if(!impact)return;
    try {
        impact.root.position.set(x,y);
        parent.addChild(impact.root);
        let elapsed=0;
        impact.update(0);
        while(elapsed<PHOENIX_IMPACT_MS&&clock.active()&&!parent.destroyed) {
            if(!(await clock.wait())||!clock.active()||parent.destroyed)break;
            elapsed+=Math.min(40,Math.max(0,clock.delta()));
            if(!impact.update(elapsed))break;
        }
    } finally { impact.destroy(); }
}

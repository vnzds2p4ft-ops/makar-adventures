import { Container, Sprite, Texture } from 'pixi.js';
import { getPhoenixB185, phoenixColourB185 } from './PhoenixB185Art';
import { approvedBonusAlias } from './BonusArt214';
import { flightManifest, impactManifest } from './PhoenixB185Manifest';
import { TIMES, sampleFlight, sampleVisiblePhoenix, phoenixVisibleLane, travelProgress, wingTraceWindow, arrivalWakeEnvelope, buildWindField, sampleWind, impactRecoilEnvelope, type Point } from './PhoenixB185Motion';
import { makeFlame, makeGlow, makeWake, makeShadow, makeSmoke, type Color } from './PhoenixB185Textures';
type Piece = Container & { row: number; column: number; name: string };
type Host = {
    parent: Container; pieces: Piece[]; tile: number; width: number; height: number;
    start: Point; target: Point; name: string; carry?: string; extra: number; count: number;
    station?: { x: number; y: number; scale: number };
    active: () => boolean; wait: () => Promise<boolean>; delta: () => number;
    launch: () => void; land: () => void;
};
type Pose = ReturnType<typeof sampleFlight>;
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (x: number) => { const p = clamp(x); return p*p*(3-2*p); };
const out = (x: number) => 1 - (1-clamp(x))**2.6;
type Fx = { flame:Texture; glow:Texture; wake:Texture; shadow:Texture; smoke:Texture };
const cached = new Map<Color,Fx>();
let shadowTexture: Texture | undefined, smokeTexture: Texture | undefined;
function effects(colour: Color) {
    let fx = cached.get(colour);
    if (!fx) {
        shadowTexture ??= Texture.from(makeShadow());
        smokeTexture ??= Texture.from(makeSmoke());
        fx = { flame: Texture.from(makeFlame(colour)), glow: Texture.from(makeGlow(colour)), wake: Texture.from(makeWake(colour)), shadow: shadowTexture, smoke: smokeTexture };
        cached.set(colour,fx);
    }
    return fx;
}
function sprite(root: Container, texture: Texture, add = false, ax = .5, ay = .5) {
    const s = new Sprite(texture);
    s.anchor.set(ax,ay); s.eventMode = 'none'; s.alpha = 0;
    if (add) s.blendMode = 'add';
    root.addChild(s); return s;
}
function put(s: Sprite, x:number,y:number,w:number,h:number,alpha:number,angle=0) {
    s.visible = alpha > .001;
    if (!s.visible) return;
    s.position.set(x,y); s.width=w; s.height=h; s.alpha=alpha; s.rotation=angle;
}
const clean = (root: Container) => { if (!root.destroyed) root.destroy({children:true}); };
// Every contributor adds visual-only offsets on the art sprite, never the piece,
// hit box or logical row/column. Skew expresses the small rotation without
// competing with the game engine's own image.rotation animation.
type Offset = { x:number; y:number; angle:number };
type Accum = { parts:Map<object,Offset>; x:number;y:number;angle:number };
const accum = new WeakMap<Sprite,Accum>();
function setWind(image:Sprite, token:object, value:Offset|undefined, tile:number) {
    if (image.destroyed) return;
    let a=accum.get(image);
    if(!a) { if (!value) return; a={parts:new Map(),x:0,y:0,angle:0};accum.set(image,a); }
    if(value) a.parts.set(token,value); else a.parts.delete(token);
    let x=0,y=0,angle=0;
    for(const p of a.parts.values()) { x+=p.x;y+=p.y;angle+=p.angle; }
    const mag=Math.hypot(x,y),limit=.128*tile;
    if(mag>limit){x*=limit/mag;y*=limit/mag;}
    angle=clamp(angle,-.176,.176);
    image.x+=x-a.x;image.y+=y-a.y;image.skew.x-=angle-a.angle;image.skew.y+=angle-a.angle;
    a.x=x;a.y=y;a.angle=angle;
    if(!a.parts.size)accum.delete(image);
}
function createWind(h:Host, toDemo:(p:Point)=>Point, ceiling:number,apexX:number) {
    const pieces=h.pieces.flatMap(piece=>{
        const art=(piece as unknown as {image?:Sprite}).image;
        if(!art || art.destroyed || !piece.visible || !piece.parent) return [];
        const row=piece.row,column=piece.column,name=piece.name;
        const point=toDemo({x:(column+.5)*h.tile-h.width*.5,y:(row+.5)*h.tile-h.height*.5});
        return [{piece,art,row,column,name,point,temp:{x:0,y:0,angle:0}}];
    });
    const token={};
    const descriptors=buildWindField([{start:toDemo(h.start),target:toDemo(h.target),ceiling,apexX}],pieces.map(p=>p.point),
        {cell:50,boardY:475-h.height/2*50/h.tile,boardBottom:475+h.height/2*50/h.tile});
    const target=toDemo(h.target);
    return {
        update(t:number) {
            for(let i=0;i<pieces.length;i++){
                const p=pieces[i];
                if(!p.piece.visible||p.piece.row!==p.row||p.piece.column!==p.column||p.piece.name!==p.name){setWind(p.art,token,undefined,h.tile);continue;}
                const v=sampleWind(descriptors[i],t,h.tile,p.temp);
                if(t>=TIMES.impact){
                    const dx=p.point.x-target.x,dy=p.point.y-target.y,d=Math.hypot(dx,dy);
                    const k=impactRecoilEnvelope(t-TIMES.impact)*Math.max(0,1-d/105);
                    if(d>1){v.x+=dx/d*h.tile*.10*k;v.y+=dy/d*h.tile*.10*k;v.angle+=dx/d*.12*k;}
                }
                setWind(p.art,token,Math.abs(v.x)+Math.abs(v.y)+Math.abs(v.angle)>.0001?v:undefined,h.tile);
            }
        },
        clear(){for(const p of pieces)setWind(p.art,token,undefined,h.tile);}
    };
}
// One sprite clock, all local coordinates normalized to the approved B18.5
// artwork; no canvases or texture creation in the per-frame path.
export async function playPhoenixB185(h:Host):Promise<boolean> {
    const art=getPhoenixB185(h.name),colour=phoenixColourB185(h.name);
    if(!art||!colour||!h.active())return false;
    const tile=h.tile, factor=tile/50, fx=effects(colour);
    const toDemo=(p:Point)=>({x:195+p.x/factor,y:475+p.y/factor});
    const start=toDemo(h.start),target=toDemo(h.target);
    const xMargin=Math.min(h.width*.5,tile*1.25);
    const apexX=195+clamp(h.station?.x??(h.start.x+.14*(h.target.x-h.start.x)),-h.width*.5+xMargin,h.width*.5-xMargin)/factor;
    const boardTop=475-h.height*.5/factor,boardBottom=475+h.height*.5/factor;
    // Keep the entire hunting pose in the visible upper playing area.
    const {ceiling,span}=phoenixVisibleLane(boardTop,boardBottom,h.count,h.station?(h.station.y+h.height*.5)/factor:0);
    const pose=(t:number)=>sampleVisiblePhoenix(t,start,target,boardTop,ceiling,apexX,span);
    const world=(p:Point)=>({x:(p.x-195)*factor,y:(p.y-475)*factor});
    const anchor=(p:Pose,k:keyof (typeof flightManifest.variants.coral.anchors)[number])=>{
        const [u,v]=flightManifest.variants[colour].anchors[p.frame][k];
        const lx=(u-.5)*p.size*(-p.facing),ly=(v-.5)*p.size;
        return world({x:p.x+lx*Math.cos(p.pitch)-ly*Math.sin(p.pitch),y:p.y+lx*Math.sin(p.pitch)+ly*Math.cos(p.pitch)});
    };
    const root=new Container();root.eventMode='none';
    const shadow=sprite(root,fx.shadow),light=sprite(root,fx.glow,true),halo=sprite(root,fx.glow,true),charge=sprite(root,fx.glow,true);
    const wakes=[sprite(root,fx.wake,true,1,.5),sprite(root,fx.wake,true,1,.5)];
    const traces=[sprite(root,fx.wake,true,1,.5),sprite(root,fx.wake,true,1,.5)];
    const tail=[sprite(root,fx.flame,true,.5,.86),sprite(root,fx.flame,true,.5,.86)];
    const bird=sprite(root,art.flight[0]),folded=sprite(root,Texture.from(approvedBonusAlias(h.name)??h.name));
    const front=[0,1,2].map(()=>sprite(root,fx.flame,true,.5,.86));
    const head=sprite(root,fx.glow,true);
    const cargo=h.carry?sprite(root,Texture.from(approvedBonusAlias(h.carry)??h.carry)):undefined;
    const wind=createWind(h,toDemo,ceiling,apexX);
    let handedOff=false;
    const render=(t:number)=>{
        const p=pose(t),q=world(p),k=p.height,lambda=clamp((t-TIMES.opened)/70),driving=p.stage==='power'||p.stage==='dive';
        const fade=smooth((t-36)/42);
        bird.texture=art.flight[p.frame];put(bird,q.x,q.y,p.size*factor,p.size*factor,fade,p.pitch);
        bird.scale.x=Math.abs(bird.scale.x)*(-p.facing);
        put(folded,q.x,q.y,tile*(1-.15*smooth(t/36)),tile*(1-.15*smooth(t/36)),1-fade,p.pitch);
        const ground=clamp(p.y+Math.max(0,start.y-ceiling)*k*.83,475-h.height*.5/factor,475+h.height*.5/factor);
        const g=world({x:p.x,y:ground}),sw=tile*(.98+k*1.9);
        put(shadow,g.x,g.y,sw,sw*.37,k>.005?.66-.26*k:0);
        const l=tile*(p.stage==='launch'?2.1:2.55);
        put(light,q.x,q.y,l,l,(p.stage==='launch'?(.22+.15*p.thrust):driving?.42:0)*lambda);
        const glow=tile*(1.25+k*.65);
        put(halo,q.x,q.y,glow,glow,(.46+.16*p.thrust)*lambda);
        const a=anchor(p,'body'),ch=t>670&&t<747?Math.sin(Math.PI*(t-670)/77):0;
        put(charge,a.x,a.y,tile*.85,tile*.85,ch*.57);
        const dx=target.x-p.ax,dy=target.y-p.ay,dist=Math.hypot(dx,dy)*factor,angle=Math.atan2(dy,dx);
        const len=Math.max(tile*.26,(1-k-travelProgress(clamp((t-84-TIMES.power)/(TIMES.impact-TIMES.power))))*dist+tile*.18);
        put(wakes[0],q.x,q.y,len,tile*.58,driving?.90:0,angle);
        put(wakes[1],q.x,q.y,len*1.27,tile*.92,driving?.34:0,angle);
        const tr=wingTraceWindow(t);
        for(let i=0;i<2;i++){
            const key=i?'wingR':'wingL';
            if(tr&&tr.strength>0){
                const a=anchor(pose(tr.sampleTime),key),b=anchor(pose(Math.max(tr.begin,tr.sampleTime-29)),key);
                const dx=a.x-b.x,dy=a.y-b.y,d=Math.hypot(dx,dy);
                put(traces[i],a.x,a.y,Math.min(d,tile*.72),tile*.096,d>2*factor?tr.strength*.71:0,Math.atan2(dy,dx));
            }else traces[i].visible=false;
            const a=anchor(p,'tail'),z=(t*.007+i*.32)%1,w=tile*(.54+z*.55)*(driving?1.18:1);
            put(tail[i],a.x-p.facing*z*tile*.5,a.y+(driving?-z*tile*.48:z*tile*.12),w*.5,w,driving&&i?0:lambda*(1-z)*.22,driving?-p.facing*.67:.36*Math.sin(z*5+i));
        }
        for(let i=0;i<3;i++){
            const a=anchor(p,(['wingL','wingR','body'] as const)[i]),wave=.5+.5*Math.sin(t*.021+i*2.4),w=tile*(.37+wave*.2)*(driving?1.24:1);
            put(front[i],a.x,a.y,w*.5,w,lambda*(.11+wave*.06+.10*p.thrust),(i-1)*.35+(driving?-p.facing*.75:.18*Math.sin(t*.02+i)));
        }
        const hp=anchor(p,'head');put(head,hp.x,hp.y,tile*.4,tile*.4,.10*lambda);
        if(cargo){const a=anchor(p,'talon');put(cargo,a.x,a.y+tile*.12,tile*.52,tile*.52,lambda);}
        wind.update(t);
    };
    const impact=async()=>{
        const layer=new Container();layer.eventMode='none';
        try{
            if(!h.active())return;
            const wake=sprite(layer,fx.wake,true,1,.5),sm=[0,1,2,3].map(()=>sprite(layer,fx.smoke));
            const halo=sprite(layer,fx.glow,true),a=sprite(layer,art.impact[0]),b=sprite(layer,art.impact[1]),flash=sprite(layer,fx.glow,true);
            const p=pose(TIMES.impact),dx=target.x-p.ax,dy=target.y-p.ay,len=Math.max(tile*.2,(1-travelProgress((TIMES.impact-73-TIMES.power)/(TIMES.impact-TIMES.power)))*Math.hypot(dx,dy)*factor),angle=Math.atan2(dy,dx);
            h.parent.addChild(layer);
            for(let t=0;t<TIMES.tail&&h.active();t+=Math.max(1,Math.min(40,h.delta()))){
                const u=t/TIMES.tail,z=1-u,rad=tile*(.24+1.45*out(u)),x=h.target.x,y=h.target.y;
                put(wake,x,y,len,tile*.5,.70*arrivalWakeEnvelope(t),angle);
                for(let i=0;i<4;i++){const th=i*2.42+.83,w=tile*(.45+u*.55),r=rad*(.32+i*.13);put(sm[i],x+Math.cos(th)*r,y+Math.sin(th)*r,w,w,u>.13?z*.32:0);}
                const w=tile*(1.35+2.15*out(u));put(halo,x,y,w,w,z*.80);
                const ts=impactManifest.times;let i=0;while(i<ts.length-2&&u>ts[i+1])i++;
                const f=clamp((u-ts[i])/(ts[i+1]-ts[i])),fade=1-smooth((u-.78)/.22),bs=tile*3.82;
                a.texture=art.impact[i];b.texture=art.impact[i+1];
                put(a,x,y-bs*.04,bs,bs,fade*(1-f));put(b,x,y-bs*.04,bs,bs,fade*f);
                put(flash,x,y,tile*2.16,tile*2.16,t<38?(1-t/38)*.75:0);
                wind.update(TIMES.impact+t);
                if(!(await h.wait()))break;
            }
        } finally {wind.clear();clean(layer);}
    };
    try{
        h.parent.addChild(root);h.launch();
        // Combo stagger stays in the host; only explicit extra travel is preserved.
        const duration=TIMES.impact+Math.max(0,h.extra);
        for(let age=0;age<duration&&h.active();age+=Math.max(1,Math.min(40,h.delta()))){
            render(age*TIMES.impact/duration);
            if(!(await h.wait()))return false;
        }
        if(!h.active())return false;
        render(TIMES.impact);
        if(!(await h.wait())||!h.active())return false;
        h.land();handedOff=true;
        void impact().catch(error=>console.warn('[Phoenix B18.5] Optional contact tail',error));
        return h.active();
    } finally {clean(root);if(!handedOff)wind.clear();}
}

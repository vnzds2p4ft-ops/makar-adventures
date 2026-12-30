import { Container, Sprite, Texture } from 'pixi.js';
import { getScarabV7 } from './ScarabV7Art';
import { approvedBonusAlias } from './BonusArt214';
import { createScarabFlight, type ScarabPoint } from './ScarabV7Motion';
type Host={
    parent:Container; tile:number; width:number; height:number;
    start:ScarabPoint; target:ScarabPoint; name:string; carry?:string; extra:number; reduced:boolean;
    active:()=>boolean; wait:()=>Promise<boolean>; delta:()=>number;
    launch:()=>void; land:()=>void;
};
// Only two/three lightweight sprites per flight. No per-frame image allocation,
// particle system or real-time 3D. Target, launch delay and hit stay in the host.
export async function playScarabV7(h:Host):Promise<boolean>{
    if(!h.active())return false;
    const frames=getScarabV7(h.name),idle=approvedBonusAlias(h.name);
    if(!frames&&!idle)return false;
    const tile=h.tile,path=createScarabFlight(h.start,h.target,tile,-h.height/2+tile*.42,h.height/2-tile*.42,-h.width/2+tile*.42,h.width/2-tile*.42,1,h.reduced);
    const root=new Container();root.eventMode='none';
    const model=new Sprite(frames&&!h.reduced?frames[0]:Texture.from(idle??h.name));
    model.anchor.set(.5);model.eventMode='none';
    const shadow=Sprite.from('makar-contact-shadow');shadow.anchor.set(.5);shadow.eventMode='none';
    root.addChild(shadow,model);
    const cargo=h.carry?new Sprite(Texture.from(approvedBonusAlias(h.carry)??h.carry)):undefined;
    if(cargo){cargo.anchor.set(.5);cargo.eventMode='none';root.addChild(cargo);}
    const show=!!frames&&!h.reduced;
    const duration=path.contactTime*1000+Math.max(0,h.extra);
    function render(age:number){
        const p=path.sample(age/duration*path.contactTime);
        if(show&&frames)model.texture=frames[p.index];
        model.position.set(p.x,p.y);model.rotation=h.reduced?0:p.heading;
        // Centered 144x112 crop of the 192px render; preserve the original physical registration.
        const visualScale=tile*(h.reduced?1:p.scale);
        model.width=visualScale*(show?2.10:1.10);
        model.height=visualScale*(show?2.10*112/144:1.10);
        shadow.position.set(p.groundX,p.groundY+tile*.25);
        shadow.width=tile*(.72+.30*p.height);shadow.height=tile*(.20+.08*p.height);shadow.alpha=p.height>.01?.31/(1+1.50*p.height):0;
        if(cargo){cargo.position.set(p.x,p.y+tile*.35);cargo.width=cargo.height=tile*.48;cargo.alpha=.95;}
    }
    try{
        h.parent.addChild(root);h.launch();
        for(let elapsed=0;elapsed<duration&&h.active();){
            render(elapsed);
            if(!(await h.wait())||!h.active())return false;
            elapsed+=Math.max(1,Math.min(40,h.delta()));
        }
        if(!h.active())return false;
        render(duration);
        if(!(await h.wait())||!h.active())return false;
        h.land();
        return h.active();
    }finally{if(!root.destroyed)root.destroy({children:true});}
}


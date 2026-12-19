import { Assets, Graphics, Sprite, Texture } from 'pixi.js';
import { Label } from './Label';
import { MakarWindow, makarButton, windowText, fitWindowText } from './MakarWindow';
import { authorPopupTexture } from './AuthorPopupArt';
import { reducedEffects } from './PremiumEffects';
import { worldTransitionPose } from './WorldTransitionModel';

/** Independent original-world transition panel; game's existing navigation owns leaving. */
export class WorldTransitionView extends MakarWindow {
    private readonly frame=new Graphics();
    private readonly clipArt=new Graphics();
    private readonly oldArt=new Sprite(Texture.EMPTY);
    private readonly newArt=new Sprite(Texture.EMPTY);
    private readonly glints=new Graphics();
    private readonly fallback=new Sprite(Texture.EMPTY);
    private readonly completed=new Label('Атлантида в коллекции',windowText(18,true));
    private readonly nextWorld=new Label('Таинственные джунгли',windowText(23,true));
    private readonly nextLevel=new Label('Уровень 31',windowText(17));
    private readonly reward=new Label('',windowText(17,true));
    private readonly proceed=makarButton('Продолжить',()=>this.continueOnce());
    private elapsed=0;
    private generation=0;
    private finished=true;
    private onContinue?:()=>void;
    constructor(){
        super('Новый мир!',500);
        this.frame.roundRect(-143,-152,286,224,16).fill({color:0x89521f}).stroke({width:3,color:0xd8a447});
        this.clipArt.roundRect(-138,-147,276,214,12).fill(0xffffff);
        for(const s of [this.oldArt,this.newArt]){
            s.anchor.set(.5);s.position.set(0,-40);s.mask=this.clipArt;s.eventMode='none';
        }
        this.fallback.texture=authorPopupTexture('reward-star','premium64-star-filled');
        this.fallback.anchor.set(.5);this.fallback.position.set(0,-40);this.fallback.width=this.fallback.height=100;
        this.completed.position.set(0,-168);this.nextWorld.position.set(0,90);this.nextLevel.position.set(0,120);
        this.reward.position.set(0,150);
        this.proceed.position.set(0,194);this.proceed.setSize(234,52);
        this.panel.addChild(this.frame,this.clipArt,this.fallback,this.oldArt,this.newArt,this.glints,this.completed,this.nextWorld,this.nextLevel,this.reward,this.proceed);
        for(const node of [this.frame,this.clipArt,this.fallback,this.glints,this.completed,this.nextWorld,this.nextLevel,this.reward])node.eventMode='none';
        this.visible=false;this.interactiveChildren=false;
    }
    private continueOnce(){
        if(this.finished)return;
        this.finished=true;this.interactiveChildren=false;
        const cb=this.onContinue;this.onContinue=undefined;cb?.();
    }
    private cover(sprite:Sprite,texture:Texture){
        sprite.texture=texture;sprite.scale.set(Math.max(276/Math.max(1,texture.width),214/Math.max(1,texture.height)));
    }
    private paintingURL(name:string){return new URL('premium-home/'+name+'.png',document.baseURI).href;}
    public preloadPaintings(){
        for(const name of ['atlantis','jungle'])void Assets.load<Texture>(this.paintingURL(name)).catch(()=>undefined);
    }
    private async loadPainting(name:string,which:Sprite,generation:number){
        try{
            const tex=await Assets.load<Texture>(this.paintingURL(name));
            if(generation!==this.generation||!this.visible)return;
            if(tex.width>1&&tex.height>1){this.cover(which,tex);this.drawPose();}
        }catch(error){console.warn('[World Transition] painting unavailable:',name,error);}
    }
    public open(w:number,h:number,reward:string,done:()=>void){
        this.generation++;const generation=this.generation;
        this.elapsed=0;this.finished=false;this.onContinue=done;
        this.oldArt.texture=Texture.EMPTY;this.newArt.texture=Texture.EMPTY;
        this.reward.text=reward;fitWindowText(this.reward,270,24);
        fitWindowText(this.completed,280,24);fitWindowText(this.nextWorld,280,29);fitWindowText(this.nextLevel,270,24);
        this.resize(w,h);this.visible=true;this.alpha=1;this.panel.pivot.y=0;this.interactiveChildren=true;
        this.drawPose();
        void this.loadPainting('atlantis',this.oldArt,generation);
        void this.loadPainting('jungle',this.newArt,generation);
    }
    private drawPose(){
        const p=worldTransitionPose(this.elapsed,reducedEffects());
        const hasOld=this.oldArt.texture!==Texture.EMPTY,hasNew=this.newArt.texture!==Texture.EMPTY;
        this.oldArt.alpha=hasOld?p.oldAlpha:0;
        this.newArt.alpha=hasNew?p.newAlpha:0;
        this.fallback.alpha=(hasOld?0:p.oldAlpha)+(hasNew?0:p.newAlpha);
        this.fallback.visible=this.fallback.alpha>0;
        // Gentle golden transition sparks around the image, not a fullscreen flash.
        this.glints.clear();
        if(p.shine>0)for(let i=0;i<12;i++){
            const angle=i*Math.PI/6;
            const x=Math.cos(angle)*132,y=-40+Math.sin(angle)*105;
            const r=(2.5+(i%3))*p.shine;
            this.glints.moveTo(x,y-r*2).lineTo(x+r*.5,y-r*.5).lineTo(x+r*2,y).lineTo(x+r*.5,y+r*.5).lineTo(x,y+r*2).lineTo(x-r*.5,y+r*.5).lineTo(x-r*2,y).lineTo(x-r*.5,y-r*.5).closePath().fill({color:0xffdf80,alpha:p.shine});
        }
    }
    public tick(dt:number){if(this.visible&&!this.finished&&this.elapsed<1720){this.elapsed=Math.min(1720,this.elapsed+Math.max(0,dt));this.drawPose();}}
    public closePresentation(){
        this.generation++;this.visible=false;this.interactiveChildren=false;this.finished=true;this.onContinue=undefined;
        this.glints.clear();this.oldArt.texture=Texture.EMPTY;this.newArt.texture=Texture.EMPTY;
    }
}

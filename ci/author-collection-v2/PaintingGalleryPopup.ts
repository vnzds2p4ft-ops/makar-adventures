// Author Collection 2.0 — six original worlds, existing authority only.
import { Assets, Container, Graphics, Sprite, Texture, Ticker } from 'pixi.js';
import { MakarWindow, makarButton, windowText, fitWindowText } from '../ui/MakarWindow';
import { Label } from '../ui/Label';
import { navigation } from '../utils/navigation';
import { completedCount, campaignSize } from '../match3/Campaign';
import { economy } from '../utils/economy';
import { authorPopupSprite } from '../ui/AuthorPopupArt';
import { reducedEffects } from '../ui/PremiumEffects';
import { collectionCards } from '../ui/CollectionModel';

export class PaintingGalleryPopup extends Container {
    public static assetBundles=['common'];
    private readonly window=new MakarWindow('Коллекция картин',600);
    private readonly summary=new Label('',windowText(16,true));
    private readonly caption=new Label('',windowText(22,true));
    private readonly artFrame=new Graphics();
    private readonly picture=new Sprite(Texture.EMPTY);
    private readonly emblem=authorPopupSprite('progress_chest_gold',104,88);
    private readonly artHint=new Label('',{...windowText(15,true),fill:0xffecd0});
    private readonly status=new Label('',windowText(16,true));
    private readonly meter=new Graphics();
    private readonly page=new Label('',windowText(17,true));
    private readonly prev=makarButton('‹',()=>this.move(-1),true);
    private readonly next=makarButton('›',()=>this.move(1),true);
    private readonly viewButton=makarButton('Смотреть картину',()=>this.openFull());
    private readonly reward=makarButton('Получить награду',()=>this.claim(),false);
    private readonly full=new Container();
    private readonly fullShade=new Graphics();
    private readonly fullPicture=new Sprite(Texture.EMPTY);
    private readonly fullTitle=new Label('',{...windowText(24,true),fill:0xffe9bd});
    private readonly fullBack=makarButton('Назад',()=>this.closeFull(),true);
    private index=0;private request=0;private elapsed=0;private direction=1;
    private w=390;private h=844;
    private closing=false;private loaded=false;private gestureX:number|null=null;
    constructor(){
        super();this.addChild(this.window,this.full);
        this.summary.y=-215;this.caption.y=-181;
        this.artFrame.roundRect(-144,-158,288,224,17).fill({color:0x6d3918}).stroke({color:0xd39b41,width:3});
        this.artFrame.roundRect(-138,-152,276,212,12).fill({color:0x9a662c}).stroke({color:0xf8dc92,width:1});
        this.picture.anchor.set(.5);this.picture.y=-46;this.picture.eventMode='static';this.picture.cursor='pointer';this.picture.on('pointertap',()=>this.openFull());
        this.emblem.position.set(0,-65);this.artHint.position.set(0,20);
        this.status.y=84;
        this.prev.setSize(58,40);this.prev.position.set(-115,144);this.next.setSize(58,40);this.next.position.set(115,144);
        this.page.y=144;this.viewButton.setSize(248,43);this.viewButton.y=192;
        this.reward.setSize(248,43);this.reward.y=243;this.reward.setTone('gold');
        this.window.panel.addChild(this.summary,this.caption,this.artFrame,this.emblem,this.artHint,this.picture,this.status,this.meter,this.prev,this.page,this.next,this.viewButton,this.reward);
        this.window.addClose(()=>{void navigation.dismissPopup();});
        this.artFrame.eventMode='static';this.artFrame.on('pointerdown',e=>{this.gestureX=e.global.x;});
        this.artFrame.on('pointerup',e=>{if(this.gestureX!==null&&Math.abs(e.global.x-this.gestureX)>35)this.move(e.global.x<this.gestureX?1:-1);this.gestureX=null;});
        this.artFrame.on('pointerupoutside',()=>{this.gestureX=null;});
        this.fullShade.eventMode='static';this.fullPicture.anchor.set(.5);this.fullPicture.eventMode='none';
        this.fullTitle.eventMode='none';this.fullBack.setSize(130,44);
        this.full.addChild(this.fullShade,this.fullPicture,this.fullTitle,this.fullBack);this.full.visible=false;
        for(const item of [this.summary,this.caption,this.artHint,this.page,this.status,this.meter])item.eventMode='none';
    }
    private cards(){return collectionCards(completedCount(),campaignSize,economy.snapshot().rewards.claimed);}
    private move(delta:number){
        const target=Math.max(0,Math.min(5,this.index+delta));if(target===this.index)return;
        this.index=target;this.direction=delta<0?-1:1;this.closeFull();void this.refresh();
    }
    private claim(){
        const card=this.cards()[this.index];if(!card.rewardable||card.claimed)return;
        economy.claimPainting(card.chapter);void this.refresh();
    }
    private meterFor(levels:number){
        this.meter.clear().roundRect(-126,105,252,13,6).fill({color:0x643819}).stroke({width:1.5,color:0xc9953d});
        const n=248*levels/30;if(n>0)this.meter.roundRect(-124,107,n,9,4).fill(0x79c631);
    }
    private async refresh(){
        const request=++this.request,cards=this.cards(),card=cards[this.index];this.loaded=false;
        this.summary.text=cards.filter(c=>c.complete).length+' из 6 картин в коллекции';fitWindowText(this.summary,280,24);
        this.caption.text=card.name;fitWindowText(this.caption,280,35);
        this.status.text=card.levels+'/30 уровней · '+card.status;fitWindowText(this.status,280,24);
        this.meterFor(card.levels);this.page.text=(this.index+1)+' / 6';
        this.prev.setEnabled(this.index>0);this.next.setEnabled(this.index<5);
        this.reward.setText(card.claimed?'Награда получена':card.rewardable?'Получить награду':'Награда после завершения');
        this.reward.setEnabled(card.rewardable&&!card.claimed);
        this.viewButton.setEnabled(false);
        this.picture.visible=false;this.picture.texture=Texture.EMPTY;this.emblem.visible=true;
        this.artHint.text=card.complete?'Загрузка картины…':card.available?card.pieces+'/'+card.pieceTotal+' фрагментов':card.playable?'Пройди предыдущий мир':'Скоро';
        fitWindowText(this.artHint,252,26);
        if(!card.complete||!card.asset){if(card.complete)this.artHint.text='Изображение готовится';return;}
        try{
            const texture=await Assets.load<Texture>(new URL('premium-home/'+card.asset+'.png',document.baseURI).href);
            if(this.closing||request!==this.request||texture.width<=1||texture.height<=1)return;
            this.picture.texture=texture;this.picture.scale.set(Math.min(270/texture.width,204/texture.height));
            this.picture.visible=true;this.emblem.visible=false;this.artHint.text='';this.loaded=true;
            this.elapsed=reducedEffects()?240:0;this.picture.alpha=this.elapsed?1:0;this.picture.x=this.elapsed?0:18*this.direction;
            this.viewButton.setEnabled(true);
        }catch{if(request===this.request&&!this.closing){this.artHint.text='Картина пока недоступна';fitWindowText(this.artHint,252,26);}}
    }
    private openFull(){
        if(!this.loaded||!this.cards()[this.index].complete)return;
        this.fullPicture.texture=this.picture.texture;this.fullTitle.text=this.cards()[this.index].name;
        this.full.visible=true;this.window.interactiveChildren=false;
        this.layoutFull();
    }
    private closeFull(){this.full.visible=false;this.fullPicture.texture=Texture.EMPTY;this.window.interactiveChildren=true;}
    private layoutFull(){
        this.fullShade.clear().rect(0,0,this.w,this.h).fill({color:0x102f26,alpha:.98});
        this.fullTitle.position.set(this.w/2,54);fitWindowText(this.fullTitle,this.w-32,42);
        this.fullBack.position.set(this.w/2,this.h-43);
        this.fullPicture.position.set(this.w/2,this.h/2);
        const tex=this.fullPicture.texture;
        this.fullPicture.scale.set(Math.max(.01,Math.min((this.w-24)/Math.max(1,tex.width),(this.h-160)/Math.max(1,tex.height))));
    }
    public prepare(){
        this.closing=false;const cards=this.cards(),done=cards.filter(c=>c.complete).length;
        this.index=Math.max(0,Math.min(5,done?done-1:0));this.closeFull();void this.refresh();
    }
    public resize(w:number,h:number){this.w=w;this.h=h;this.window.resize(w,h);this.layoutFull();}
    public update(ticker:Ticker){
        if(!this.picture.visible||this.elapsed>=240)return;
        this.elapsed=Math.min(240,this.elapsed+Math.max(0,ticker.deltaMS));
        const p=reducedEffects()?1:1-(1-this.elapsed/240)**3;
        this.picture.alpha=p;this.picture.x=18*this.direction*(1-p);
    }
    public async show(){await this.window.show();}
    public async hide(){this.closing=true;this.request++;this.closeFull();await this.window.hide();}
}

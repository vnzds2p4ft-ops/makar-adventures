// BETA 9.2 — Puzzle Adventure, three existing chapter illustrations and organic prototype masks.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
function edit(file,a,b){const p=root+file,s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Painting patch mismatch: '+file+' / '+a);fs.writeFileSync(p,s.replace(a,b));}
const frozen=['src/screens/GameScreen.ts','src/ui/PremiumHud.ts','src/ui/Shelf.ts','src/ui/PremiumGameplayLayout.ts','src/ui/PremiumHudComposition.ts','src/match3/Match3Piece.ts'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex');
const before=frozen.map(hash);
fs.copyFileSync(new URL('./beta92-painting.ts.txt',import.meta.url),root+'src/match3/PaintingAdventure.ts');
fs.copyFileSync(new URL('./beta92-gallery.ts.txt',import.meta.url),root+'src/popups/PaintingGalleryPopup.ts');
const e='src/match3/Economy.ts';
edit(e,'const claimed=Array.isArray(r.claimed)?Object.keys(MILESTONES).filter(k=>r.claimed!.includes(k)):[];','const claimed=Array.isArray(r.claimed)?[...Object.keys(MILESTONES),"painting1","painting2","painting3"].filter(k=>r.claimed!.includes(k)):[];');
edit(e,'    private shopStatus(id:ShopItem,s:EconomyState,now:number):ShopStatus {',[
'    /** Painting reward receipt and currency are persisted together in the existing wallet. */',
'    claimPainting(chapter:number){',
'        if(!Number.isInteger(chapter)||chapter<1||chapter>3||this.attempt)return false;',
'        const s=this.snapshot(),id="painting"+chapter;',
'        if(s.rewards.claimed.includes(id))return false;',
'        for(let i=1;i<=chapter*30;i++)if(!Object.hasOwn(s.bestStars,String(i))||s.bestStars[i]<1)return false;',
'        s.rewards.claimed.push(id);s.coins=Math.min(cap,s.coins+300);',
'        return this.commitWallet(s);',
'    }',
'    private shopStatus(id:ShopItem,s:EconomyState,now:number):ShopStatus {'].join('\n'));
const home='src/screens/HomeScreen.ts';
edit(home,"import { Assets, Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js';","import { Assets, ColorMatrixFilter, Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js';\nimport { paintingArt, paintingState, paintingPolygons } from '../match3/PaintingAdventure';\nimport { PaintingGalleryPopup } from '../popups/PaintingGalleryPopup';");
edit(home,'private readonly background=sprite();',[
'private readonly background=sprite();',
'    private readonly paintingColor=sprite();',
'    private readonly paintingMask=new Graphics();',
'    private readonly paintingReveal=sprite();',
'    private readonly revealMask=new Graphics();',
'    private readonly monochrome=new ColorMatrixFilter();',
'    private paintCount=-1;',
'    private revealStart=-1;',
'    private lastRegion=-1;',
'    private paintingAvailable=false;',
'    private polygons=paintingPolygons(1);'].join('\n'));
edit(home,'this.banner.mask=this.bannerMask;',[
'this.banner.mask=this.bannerMask;',
'        this.monochrome.desaturate();',
'        this.paintingColor.mask=this.paintingMask;this.paintingReveal.mask=this.revealMask;',
'        for(const item of [this.paintingColor,this.paintingMask,this.paintingReveal,this.revealMask])item.eventMode="none";',
'        click(this.chapterPlate,()=>void navigation.presentPopup(PaintingGalleryPopup));'].join('\n'));
edit(home,'this.addChild(this.background,this.header,','this.addChild(this.background,this.paintingColor,this.paintingMask,this.paintingReveal,this.revealMask,this.header,');
edit(home,'this.subTitle.text=tabs[this.selected];','this.applyPaintingVisibility();\n        this.subTitle.text=tabs[this.selected];');
edit(home,'const name=world===','const painting=paintingState(completedCount());\n        const name=painting.available ? paintingArt[painting.chapter].asset : world===');
edit(home,'this.background.texture=background;','this.background.texture=background;this.paintingColor.texture=background;this.paintingReveal.texture=background;');
edit(home,'this.refreshChapterProgress();\n        this.eventCount.text=this.eventReady?','this.refreshChapterProgress();this.syncPainting();\n        this.eventCount.text=this.eventReady?');
edit(home,'this.chapterLabel.text="Глава "+progress.chapter+" · "+progress.completed+"/30 уровней";','this.chapterLabel.text=paintingState(completedCount()).available?"Картина "+progress.chapter+" · "+progress.completed+"/30":"Коллекция · 3 картины";');
edit(home,'for(const item of [this.chapterPlate,this.chapterProgress,this.chapterLabel])item.eventMode="none";','for(const item of [this.chapterProgress,this.chapterLabel])item.eventMode="none";');
edit(home,'    public resize(w:number,h:number)',[
'    private applyPaintingVisibility(){',
'        const active=this.selected===2&&this.paintingAvailable;',
'        this.background.filters=active?[this.monochrome]:[];',
'        this.paintingColor.visible=active;',
'        this.paintingReveal.visible=active&&this.lastRegion>=0;',
'    }',
'    private syncPainting(){',
'        const count=completedCount();if(count===this.paintCount)return;',
'        const p=paintingState(count);this.paintingAvailable=p.available;',
'        const prior=this.paintCount;this.paintCount=count;',
'        this.polygons=paintingPolygons(p.chapter+1);',
'        let seen=prior;',
'        try{const raw=localStorage.getItem("makar.painting.seen.v1");if(raw!==null)seen=Math.max(seen,Number(raw)||0);localStorage.setItem("makar.painting.seen.v1",String(count));}catch{/* visual receipt only */}',
'        this.lastRegion=p.available&&p.revealed>0&&count>seen&&seen>=0?p.regions[p.regions.length-1]:-1;',
'        this.revealStart=this.lastRegion>=0&&this.motion?performance.now():-1;',
'        if(this.revealStart<0)this.lastRegion=-1;',
'        this.applyPaintingVisibility();this.layoutPainting();',
'    }',
'    private layoutPainting(){',
'        const p=paintingState(this.paintCount);',
'        this.paintingMask.clear();this.revealMask.clear();',
'        const scale=this.background.scale.x,width=this.background.texture.width*scale,height=this.background.texture.height*scale;',
'        const x=this.w/2-width/2,y=this.h/2-height/2;',
'        for(const sprite of [this.paintingColor,this.paintingReveal]){sprite.scale.set(scale);sprite.position.set(this.w/2,this.h/2);}',
'        const draw=(g:Graphics,index:number)=>{const points=this.polygons[index];if(!points?.length)return;g.moveTo(x+points[0].x*width,y+points[0].y*height);for(const v of points.slice(1))g.lineTo(x+v.x*width,y+v.y*height);g.closePath().fill(0xffffff);};',
'        for(const region of p.regions)if(region!==this.lastRegion)draw(this.paintingMask,region);',
'        if(this.lastRegion>=0){draw(this.revealMask,this.lastRegion);this.paintingReveal.alpha=0;}',
'    }',
'    public resize(w:number,h:number)'].join('\n'));
edit(home,'this.background.position.set(w/2,h/2);','this.background.position.set(w/2,h/2);this.layoutPainting();');
edit(home,'if(!this.ready)return;const now=performance.now(),dt=','if(!this.ready)return;const now=performance.now();\n        if(this.lastRegion>=0){this.paintingReveal.alpha=this.motion?Math.min(1,Math.max(0,(now-this.revealStart)/520)):1;if(this.paintingReveal.alpha>=1){this.lastRegion=-1;this.applyPaintingVisibility();this.layoutPainting();}}\n        const dt=');
edit(home,'await this.loadArt();this.ready=true;','this.paintCount=-1;await this.loadArt();this.ready=true;');
const test='scripts/premium646-regression.cjs';
edit(test,'const pixi={Container,Graphics,Sprite,Rectangle,','const pixi={Container,Graphics,Sprite,Rectangle,ColorMatrixFilter:class {desaturate(){this.gray=true;}},');
edit(test,"'../popups/SettingsPopup':{SettingsPopup:class SettingsPopup{}},","'../popups/SettingsPopup':{SettingsPopup:class SettingsPopup{}},'../popups/PaintingGalleryPopup':{PaintingGalleryPopup:class PaintingGalleryPopup{}},");
edit(test,"check(home.chapterLabel.text==='Глава 1 · 0/30 уровней','real chapter progress');","check(home.chapterLabel.text==='Картина 1 · 0/30','real chapter progress');check(home.background.filters.length===1&&home.paintingColor.visible,'grayscale starting painting');home.chapterPlate.emit('pointertap');check(nav.popup==='PaintingGalleryPopup','open real gallery');");
edit(test,"check(home.chapterPlate.visible===(i===2),'progress only home');","check(home.chapterPlate.visible===(i===2),'progress only home');check(home.paintingColor.visible===(i===2),'painting only home');");
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i],'approved gameplay changed: '+frozen[i]);
fs.writeFileSync(root+'scripts/painting92-regression.cjs',[
"const assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module');",
"const ts=require(process.env.TYPESCRIPT_PATH||'typescript');",
"Module._extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);",
"const {paintingOrder,paintingState,paintingPolygons,completedPaintings}=require('../src/match3/PaintingAdventure.ts');",
"const {Economy,ECONOMY_KEY}=require('../src/match3/Economy.ts');",
"let n=0;const check=(ok,msg)=>{assert.ok(ok,msg);n++;};",
"for(let c=1;c<=100;c++){const order=paintingOrder(c),polys=paintingPolygons(c);check(new Set(order).size===30&&order.every(i=>i>=0&&i<30),'no repeats');check(JSON.stringify(order)===JSON.stringify(paintingOrder(c)),'stable reload');let area=0;for(const poly of polys){check(poly.length>=3,'nonempty region');check(poly.every(p=>p.x>=-1e-8&&p.x<=1+1e-8&&p.y>=-1e-8&&p.y<=1+1e-8),'bounded polygon');area+=Math.abs(poly.reduce((s,p,i)=>s+p.x*poly[(i+1)%poly.length].y-p.y*poly[(i+1)%poly.length].x,0))/2;}check(Math.abs(area-1)<1e-8,'full image coverage');}",
"for(let i=0;i<=100;i++){const p=paintingState(i);check(p.revealed===i%30&&p.chapter===Math.floor(i/30),'first-win arithmetic');check(new Set(p.regions).size===p.revealed,'unique unlocks');check(completedPaintings(i).length===Math.min(3,Math.floor(i/30)),'real gallery');}",
"let value=JSON.stringify({coins:0,bestStars:Object.fromEntries(Array.from({length:90},(_,i)=>[i+1,1]))});const storage={getItem:()=>value,setItem:(k,v)=>{assert.equal(k,ECONOMY_KEY);value=v;}};",
"let e=new Economy(storage);check(!e.claimPainting(0)&&!e.claimPainting(4),'invalid chapter');for(let i=1;i<=3;i++){check(e.claimPainting(i),'earned reward');check(!e.claimPainting(i),'no duplicate');}check(e.snapshot().coins===900,'exact total');e=new Economy(storage);check(!e.claimPainting(1)&&e.snapshot().coins===900,'persisted receipt');",
"value=JSON.stringify({coins:0,bestStars:{1:3,30:3}});e=new Economy(storage);check(!e.claimPainting(1),'missing wins block reward');",
"const broken={getItem:()=>JSON.stringify({coins:0,bestStars:Object.fromEntries(Array.from({length:30},(_,i)=>[i+1,1]))}),setItem(){throw Error('disk');}};e=new Economy(broken);check(!e.claimPainting(1)&&e.snapshot().coins===0,'atomic storage failure');",
"console.log(n+' painting geometry, progress and reward checks passed (pure model; not GPU rendering).');"
].join('\n'));
console.log('BETA 9.2 painting and gallery installed; no changes to approved gameplay');

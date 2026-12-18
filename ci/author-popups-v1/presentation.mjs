import assert from 'node:assert/strict';
const mark='Author Popups 1.0';
const once=(s,a,b,label=a.slice(0,100))=>{assert.equal(s.split(a).length,2,'Popup anchor: '+label);return s.replace(a,()=>b)};
const marker = '// '+mark+' — presentation only.';
const addImport=(s,line)=>marker+'\n'+line+'\n'+s;
export function patchAssets(s) {
 if(s.includes(marker))return s;
 s=once(s,'await Assets.loadBundle(name);','await Assets.loadBundle(name);\n            if (name === "common") await loadAuthorPopupArt();','common bundle loading');
 return addImport(s,"import { loadAuthorPopupArt } from '../ui/AuthorPopupArt';");
}
export function patchWindow(s) {
 if(s.includes(marker))return s;
 s=once(s,"import { sapphire } from './SapphireTheme';",'');
 s=once(s,'export const windowInk = sapphire.ink;','export const windowInk = 0x56321b;');
 s=once(s,'return emphasis ? premiumText("heading", size, 0xffffff) : premiumText("body", size, windowInk);','return { ...premiumText("body", size, windowInk), fontFamily: authorPopupFont, fontWeight: emphasis ? "900" : "700" };');
 s=once(s,'const sprite = Sprite.from(`premium645-${name}`);',`const map:Record<string,string> = {header_leaf:'header-leaf',round_close:'round-close',switch_off:'switch-off-track',button_green:'button-green',button_purple:'button-wood',button_gold:'button-gold',button_disabled:'button-disabled'};
    const sprite = new Sprite(authorPopupTexture(map[name]??name,\`premium645-\${name}\`));`);
 s=once(s,"const frame = new NineSliceSprite({ texture: Texture.from('premium645-dialog_frame'), leftWidth: 91, rightWidth: 91, topHeight: 102, bottomHeight: 91 });\n        frame.width = 350;\n        frame.height = panelHeight;",`const authored = hasAuthorPopupArt('dialog-frame');
        const frame = new NineSliceSprite({ texture: authorPopupTexture('dialog-frame','premium645-dialog_frame'), leftWidth: authored?206:91, rightWidth: authored?206:91, topHeight: authored?202:102, bottomHeight: authored?214:91 });
        // The approved frame is rendered at half source density, preserving leaf/corner proportions.
        frame.width = authored?700:350;
        frame.height = authored?panelHeight*2:panelHeight;
        if (authored) frame.scale.set(.5);`);
 s=once(s,"const header = windowArt('header_leaf', 236, 66);","const header = windowArt('header_leaf', 296, 66);");
 s=once(s,'premiumText("heading", 24)','{ ...premiumText("heading", 24, 0xfff2d5, 0x61391c), fontFamily: authorPopupFont }');
 // Keep the old fitting width for long localized headings and close button clearance.
 s=once(s,'fitWindowText(this.heading, 194, 37);','fitWindowText(this.heading, 230, 37);');
 s=once(s,'color: sapphire.deep, alpha: 0.72','color: 0x102f36, alpha: 0.48');
 s=once(s,'premiumText("button", 19)','{ ...premiumText("button", 19, 0xfff6df, 0x58341a), fontFamily: authorPopupFont }');
 s=once(s,'this.plate.texture = Texture.from(`premium645-button_${this.enabled ? this.tone : \'disabled\'}`);',`const state = this.enabled ? this.tone : 'disabled';
        this.plate.texture = authorPopupTexture(state==='purple'?'button-wood':'button-'+state,\`premium645-button_\${state}\`);`);
 s=once(s,"private readonly status = new Label('', windowText(13));",`private readonly status = new Label('', windowText(13));
    private readonly useAuthorSwitch = hasAuthorPopupArt('switch-on-track') && hasAuthorPopupArt('switch-off-track') && hasAuthorPopupArt('switch-knob');
    private readonly thumb = authorPopupSprite('switch-knob',29,29);`);
 s=once(s,'this.addChild(caption, this.track, this.status);','this.thumb.visible = this.useAuthorSwitch;\n        this.addChild(caption, this.track, this.thumb, this.status);');
 s=once(s,"this.track.texture = Texture.from(`premium645-switch_${value ? 'on' : 'off'}`);",`this.track.texture = this.useAuthorSwitch ? authorPopupTexture(value?'switch-on-track':'switch-off-track','premium645-switch_off') : Texture.from(\`premium645-switch_\${value ? 'on' : 'off'}\`);
        this.thumb.x = value ? 21 : -21;`);
 // Give the dynamic body visual priority while maintaining old action targets.
 return addImport(s,"import { authorPopupTexture, authorPopupSprite, hasAuthorPopupArt } from './AuthorPopupArt';\nconst authorPopupFont='Makar Adventure Ultra Puffy, Makar Sapphire Soft, M PLUS Rounded 1c, system-ui, sans-serif';");
}
export function patchSlider(s){
 if(s.includes(marker))return s;
 let start=s.indexOf('        const bg = new Graphics()'),end=s.indexOf('        super({',start);
 assert.ok(start>=0&&end>start,'slider artwork anchors');
 // Preserve previous Graphics as a safe fallback, Slider API and all value callbacks.
 const old=s.slice(start,end), fallback=old.replace('const bg =','const oldBg =').replace('const fill =','const oldFill =').replace('const slider =','const oldSlider =');
 s=s.slice(0,start)+fallback+`        const authored = hasAuthorPopupArt('slider-track') && hasAuthorPopupArt('slider-fill') && hasAuthorPopupArt('slider-knob');
        const bg = authored ? authorPopupSprite('slider-track',width,height) : oldBg;
        const fill = authored ? authorPopupSprite('slider-fill',width,height) : oldFill;
        const slider = authored ? authorPopupSprite('slider-knob',36,36) : oldSlider;
        if (authored) {
            // Pixi UI expects top-left track/fill and a centered thumb.
            (bg as Sprite).anchor.set(0); (fill as Sprite).anchor.set(0);
            oldBg.destroy(); oldFill.destroy(); oldSlider.destroy();
        }

`+s.slice(end);
 s=once(s,'...gameTypography(17, 0xffffff, 0x42234f),','...windowText(17, true),');
 s=once(s,"import { gameTypography } from './GameTypography';",'');
 return addImport(s,"import { Sprite } from 'pixi.js';\nimport { windowText } from './MakarWindow';\nimport { authorPopupSprite, hasAuthorPopupArt } from './AuthorPopupArt';");
}
export function patchPause(s){
 if(s.includes(marker))return s;
 s=once(s,"new MakarWindow('Выйти из уровня?', 310)","new MakarWindow('Выйти из уровня?', 380)");
 s=once(s,'this.note.y = -44;',`const exitArt = authorPopupSprite('exit-map',120,69);
        exitArt.y=-85;
        this.note.y = -20;`);
 s=once(s,'this.proceed.y = 22;','this.proceed.y = 48;');
 s=once(s,'this.exit.y = 87;','this.exit.y = 110;');
 s=once(s,'this.window.panel.addChild(this.note, this.proceed, this.exit);','this.window.panel.addChild(exitArt,this.note, this.proceed, this.exit);');
 return addImport(s,"import { authorPopupSprite } from '../ui/AuthorPopupArt';");
}
export function patchGame(s){
 if(s.includes(marker))return s;
 const before=s;
 s=once(s,"new MakarWindow('Победа!', 410)","new MakarWindow('Победа!', 500)");
 s=once(s,"    private readonly victoryFrame = Sprite.from('vh17-result-frame');\n",'');
 s=once(s,"Sprite.from('vh17-result-coin')","authorPopupSprite('coin',25,25,'vh17-result-coin')");
 s=once(s,"    private readonly victoryReward = new Label('', windowText(19));","    private readonly victoryReward = new Label('', windowText(19));\n    private readonly victoryRewardPill = authorPopupSprite('reward-pill',144,34);");
 s=once(s,"new MakarWindow('Ходы закончились!', 310)","new MakarWindow('Ходы закончились!', 390)");
 s=once(s,"new MakarWindow('', 394)","new MakarWindow('', 430)");
 s=once(s,"new Label('+5 ходов', gameTypography(35, 0xffdf83, 0x42234f))","new Label('+5 ходов', windowText(32,true))");
 s=once(s,'this.continueTitle.y = -38;',`const movesArt = authorPopupSprite('extra-moves',116,66);
        movesArt.y = -95;
        this.continueTitle.y = -34;`);
 s=once(s,'this.continueHint.y = 0;','this.continueHint.y = 4;');
 s=once(s,'this.continueBuy.y = 48;','this.continueBuy.y = 62;');
 s=once(s,'this.continueDecline.y = 110;','this.continueDecline.y = 125;');
 s=once(s,'this.continueOffer.panel.addChild(this.continueTitle,this.continueHint,this.continueBuy,this.continueDecline);','this.continueOffer.panel.addChild(movesArt,this.continueTitle,this.continueHint,this.continueBuy,this.continueDecline);');
 // Retain original scene, existing confirmation/grade and independent character/stars.
 let a=s.indexOf('        // Use the approved original art only in this victory window.'),b=s.indexOf('        this.victoryCoin.anchor.set(.5);',a);
 assert.ok(a>=0&&b>a,'victory frame override');
 s=s.slice(0,a)+'        // Shared Author frame and header; independent foreground animation layers.\n'+s.slice(b);
 s=once(s,'this.victoryScene.getChildAt(0).alpha = .48;','this.victoryScene.getChildAt(0).alpha = 1;');
 s=once(s,'this.victoryDetails.position.set(0, 101);','this.victoryDetails.position.set(0, 100);');
 s=once(s,'this.victoryCoin.y = 126;','this.victoryCoin.y = 139;');
 s=once(s,'this.victoryReward.y = 126;','this.victoryReward.y = 139;\n        this.victoryRewardPill.y = 139;');
 s=once(s,'this.victoryContinue.y = 164;','this.victoryContinue.y = 194;');
 s=once(s,'this.victoryContinue.setSize(218,52);','this.victoryContinue.setSize(234,52);');
 a=s.indexOf('        const buttonPlate = this.victoryContinue.getChildAt(0) as Sprite;');b=s.indexOf('        this.victoryScene.panel.addChild',a);
 assert.ok(a>=0&&b>a,'victory button override');s=s.slice(0,a)+s.slice(b);
 s=once(s,'this.victoryScene.panel.addChild(this.victorySparks, this.victoryFace, this.victoryDetails, this.victoryCoin, this.victoryReward, this.victoryContinue);','this.victoryScene.panel.addChild(this.victorySparks, this.victoryFace, this.victoryDetails, this.victoryRewardPill, this.victoryCoin, this.victoryReward, this.victoryContinue);');
 s=once(s,'this.victoryCoin.visible = this.victoryReward.visible = coins !== undefined;','this.victoryCoin.visible = this.victoryReward.visible = coins !== undefined;\n        this.victoryRewardPill.visible = coins !== undefined && this.victoryRewardPill.texture !== Texture.EMPTY;');
 s=once(s,'star.position.set((i-1)*43,-118);','star.position.set((i-1)*49,-152);');
 s=once(s,'star.width=star.height=35;','star.width=star.height=42;');
 s=once(s,'star.width=star.height=35*(.75+.25*progress);','star.width=star.height=42*(.75+.25*progress);');
 s=once(s,'fitWindowText(this.victoryReward,190,24);','fitWindowText(this.victoryReward,92,24);\n        this.victoryRewardPill.width = Math.max(106, this.victoryReward.width+52);');
 s=once(s,'Math.min(170/texture.width,200/texture.height)','Math.min(188/texture.width,218/texture.height)');
 s=once(s,'this.victoryFace.position.set(0,-9);','this.victoryFace.position.set(0,-22);');
 s=once(s,"star.texture=Texture.from(i<this.victoryGrade?'premium64-star-filled':'premium64-star-empty')","star.texture=i<this.victoryGrade?authorPopupTexture('reward-star','premium64-star-filled'):Texture.from('premium64-star-empty')");
 // Existing reward amount visibility and actions remain unchanged. Check entire economy/offer methods.
 for (const name of ['private refreshContinueOffer','private async buyExtraMoves','private declineExtraMoves','private returnFromVictory','private leaveResult']) {
    const method=(t)=>{const st=t.indexOf(name);assert.ok(st>=0,name);const rest=t.slice(st);const end=rest.search(/\n    (?:private|public|async)\s+(?!readonly)[\w ]+\(/);return end<0?rest:rest.slice(0,end)};
    assert.equal(method(s),method(before),name+' must remain unchanged');
 }
 return addImport(s,"import { authorPopupSprite, authorPopupTexture } from '../ui/AuthorPopupArt';");
}

export function patchRewards(s){
 if(s.includes(marker))return s;
 // Only life caption and three decorative presentation elements. The purchase
 // confirmation, prices and all wallet calls remain exactly as before.
 s=once(s,'\`${s.lives}/5\`','String(s.lives)','life counter');
 s=once(s,"refill: '5/5'","refill: '5'","refill counter");
 s=once(s,"const art = windowArt('resource_lives_unlimited', 92, 33);","const art = authorPopupSprite('reward-pill',92,33,'premium645-resource_lives_unlimited');\n            const heart = authorPopupSprite('heart',26,26);\n            heart.position.set(x-27,y+19);");
 s=once(s,'new Label(tokens[id], windowText(12,true))','new Label(tokens[id], hasAuthorPopupArt(\'reward-pill\') ? windowText(12,true) : { ...windowText(12,true), fill: 0xfff0d2, stroke: { color: 0x56321b, width: 2 } })');
 s=once(s,'this.body.addChild(plate,art,amount,name,price,button);','this.body.addChild(plate,art,heart,amount,name,price,button);');
 return addImport(s,"import { authorPopupSprite, hasAuthorPopupArt } from '../ui/AuthorPopupArt';");
}

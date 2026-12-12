// BETA 9.6 — local profile cards, achievements and safe navigation.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/screens/GameScreen.ts','src/ui/PremiumHud.ts','src/ui/Shelf.ts','src/match3/Campaign.ts','src/match3/Economy.ts','src/utils/socialAccount.ts'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex');
const before=frozen.map(hash);
const file=root+'src/popups/EventsPopup.ts';
let s=fs.readFileSync(file,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Profile patch mismatch: '+a);s=s.replace(a,b);}
fs.copyFileSync(new URL('./beta96-profile-model.ts.txt',import.meta.url),root+'src/match3/PremiumProfile.ts');
edit("import { Container } from 'pixi.js';","import { Assets, Container, Graphics, Sprite, Texture } from 'pixi.js';\nimport { playerName, savePlayerName, normalizePlayerName, profileSummary } from '../match3/PremiumProfile';\nimport { PaintingGalleryPopup } from './PaintingGalleryPopup';\nimport { SettingsPopup } from './SettingsPopup';\nimport { ChestsPopup } from './RewardsPopup';");
edit("close.y=221;","close.y=230;close.setSize(220,34);");
edit("    private page=0;","    private page=0;\n    private profilePage=0;\n    private profileEpoch=0;\n    private switching=false;");
edit("this.tab='profile';this.feedback='';this.refresh();","this.tab='profile';this.profilePage=0;this.feedback='';this.refresh();");
edit("    private refresh(){","    private refresh(){\n        this.profileEpoch++;\n        this.window.heading.text=this.tab==='profile'?'Профиль':'Приключения';\n        fitWindowText(this.window.heading,194,37);");
const start=s.indexOf("        if(this.tab==='profile'){\n            this.addBodyLabel('Личный профиль'");
const end=s.indexOf("        this.addBodyLabel(\x60До ",start);
assert.ok(start>=0&&end>start,'Original profile block');
s=s.slice(0,start)+"        if(this.tab==='profile'){\n            this.notice.y=202;this.notice.text=this.feedback||(!socialAccountAvailable()?'Локальный профиль · имя на устройстве':'Имя на устройстве · аккаунт отдельно');fitWindowText(this.notice,280,14);\n            this.profileView();return;\n        }\n        this.notice.y=185;\n"+s.slice(end);
edit("    public update(){",fs.readFileSync(new URL('./beta96-profile-view.ts.txt',import.meta.url),'utf8')+"    public update(){");
edit("public prepare(){this.tab=this.initialTab;this.page=0;","public prepare(){this.tab=this.initialTab;this.page=0;this.profilePage=0;this.switching=false;");
edit("public async hide(){await this.window.hide();}","public async hide(){this.profileEpoch++;await this.window.hide();}");
fs.writeFileSync(file,s);
fs.copyFileSync(new URL('./beta96-regression.cjs.txt',import.meta.url),root+'scripts/profile96-regression.cjs');
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i],'Frozen source changed: '+frozen[i]);
console.log('BETA 9.6: Sapphire profile, real statistics, achievements and existing navigation installed');

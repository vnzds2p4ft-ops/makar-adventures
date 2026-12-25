// Installed after all legacy overlays. Native dialog follows the existing popup lifecycle.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../../puzzling-potions');
const file=path.join(root,'src/popups/SettingsPopup.ts'),src=fs.readFileSync(file,'utf8');
const anchor=`    public async show() {
        await this.window.show();
    }
    public async hide() {
        await this.window.hide();
    }`;
const replacement=`    private sapphireDialog: HTMLDialogElement | null = null;
    public async show() {
        const close = () => {
            if (this.closing) return;
            this.closing = true;
            void navigation.dismissPopup();
        };
        this.sapphireDialog = openSapphireSettings({
            volumes: [
                {label:'Общая громкость',get:()=>userSettings.getMasterVolume(),set:v=>userSettings.setMasterVolume(v)},
                {label:'Музыка',get:()=>userSettings.getBgmVolume(),set:v=>userSettings.setBgmVolume(v)},
                {label:'Звуки',get:()=>userSettings.getSfxVolume(),set:v=>userSettings.setSfxVolume(v)},
            ],
            toggles: [
                {label:'Вибрация',get:hapticsEnabled,toggle:()=>{setHaptics(!hapticsEnabled());this.refreshHaptic();},available:hapticsAvailable},
                {label:'Эффекты',get:extraCuesEnabled,toggle:()=>{setExtraCues(!extraCuesEnabled());this.refreshHaptic();},available:()=>true},
            ],
            close,
            test: playtestAvailable() ? {label:playtestLevel() ? 'Тест · уровень '+playtestLevel() : 'Тестовый режим',open:()=>{void showPlaytestPicker(unlockedLevel(), campaignSize);}} : undefined,
        });
        if (this.sapphireDialog) { this.window.visible = false; return; }
        await this.window.show();
    }
    public async hide() {
        if (this.sapphireDialog) {
            const dialog = this.sapphireDialog;
            this.sapphireDialog = null;
            if (dialog.open) dialog.close();
            dialog.remove();
            this.window.visible = true;
            return;
        }
        await this.window.hide();
    }`;
if(!src.includes('openSapphireSettings')) {
 if(src.split(anchor).length!==2 || !src.includes('userSettings.setMasterVolume') || !src.includes('showPlaytestPicker(unlockedLevel(), campaignSize)'))throw Error('Sapphire settings integration anchor missing');
 fs.writeFileSync(file,"import { openSapphireSettings } from './SapphireSettingsPanel';\n"+src.replace(anchor,replacement));
}
for(const [name,dest] of [['SapphireSettingsPanel.ts','src/popups/SapphireSettingsPanel.ts'],['sapphire-modals.css','public/adventure-crafted/sapphire-modals.css'],['sapphire-modals-regression.mjs','scripts/sapphire-modals-regression.mjs']])fs.copyFileSync(path.join(here,'source',name),path.join(root,dest));
const htmlFile=path.join(root,'index.html'),html=fs.readFileSync(htmlFile,'utf8'),tag='<link rel="stylesheet" href="./adventure-crafted/sapphire-modals.css?v=8">';
if(!html.includes(tag)){if(!html.includes('</head>'))throw Error('Sapphire modal stylesheet anchor missing');fs.writeFileSync(htmlFile,html.replace('</head>',tag+'</head>'));}
const pkgFile=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgFile,'utf8'));
if(!pkg.scripts.prebuild.includes('node scripts/sapphire-modals-regression.mjs')){pkg.scripts.prebuild='node scripts/sapphire-modals-regression.mjs && '+pkg.scripts.prebuild;fs.writeFileSync(pkgFile,JSON.stringify(pkg,null,2)+'\n');}
console.log('Sapphire modals: tasks, events and settings with real controls and dimmed scene.');

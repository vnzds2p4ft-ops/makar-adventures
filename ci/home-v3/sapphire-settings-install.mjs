// Last-pass compact Sapphire settings, after all gameplay overlays.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,'../../puzzling-potions');
const premium=path.join(root,'src/ui/PremiumHud.ts');
function one(s,pattern,change,label){
    const matches=[...s.matchAll(new RegExp(pattern.source,pattern.flags.includes('g')?pattern.flags:pattern.flags+'g'))];
    if(matches.length!==1)throw Error('Sapphire settings: expected one '+label+', got '+matches.length);
    return s.replace(pattern,change);
}
export function patchSettings(s) {
    s=one(s,/import \{ sapphireTrayTexture, sapphireGearTexture \} from '\.\/SapphireGameplaySkin';/,
        "import { sapphireTrayTexture, sapphireGearTexture, sapphireSettingsTexture, sapphireSettingsRailTexture } from './SapphireGameplaySkin';",'skin import');
    s=one(s,/import \{ sapphireGameplay \} from '\.\/SapphireGameplayArt';/,
        "import { sapphireGameplay, sapphireSettingKind } from './SapphireGameplayArt';",'art import');
    s=one(s,/this\.gear\.addChild\(this\.craftedCancel\);/, `this.gear.addChild(this.craftedCancel);
            this.craftedCancel.texture = sapphireSettingsTexture('cancel', true, this.craftedCancel.texture);
            this.craftedCancel.width = this.craftedCancel.height = sapphireGameplay.gearDiameter;
            const railTexture = sapphireSettingsRailTexture();
            if (railTexture) {
                const rail = new Container();
                rail.eventMode = 'none';
                const plate = new Sprite(railTexture);
                plate.anchor.set(0.5);
                plate.width = sapphireGameplay.settingsRailWidth;
                plate.height = sapphireGameplay.settingsRailHeight;
                plate.y = -2.5 * this.settingStep;
                plate.eventMode = 'none';
                rail.addChild(plate);
                this.sapphireSettingsRail = rail;
                // A separate sibling, not a child of settings: openColumn
                // continues to animate exactly the four real controls.
                this.addChildAt(rail, this.getChildIndex(this.settings));
                this.syncSapphireSettingsRail();
            }`,'cancel art and rail');
    s=one(s,/(const\s+(\w+)\s*=\s*[\w.]+\(\s*[^;\n]+?,\s*)53\s*,\s*53\s*\);(\s*\w+\.addChildAt\(\2,\s*2\);\s*this\.craftedSettingArt\.push\(\2\);)/,
        (_,prefix,art,suffix)=>prefix+'sapphireGameplay.settingsDiameter, sapphireGameplay.settingsDiameter);\n                '+art+'.texture = sapphireSettingsTexture(sapphireSettingKind(this.craftedSettingArt.length), true, '+art+'.texture);\n                '+art+'.width = '+art+'.height = sapphireGameplay.settingsDiameter;'+suffix,'four settings sprites');
    s=one(s,/this\.craftedSettingArt\[([^\]]+)\]\.tint\s*=\s*([\w.]+)\s*\?\s*(?:0x[fF]{6}|16777215)\s*:\s*(?:0x[\da-fA-F]+|\d+)/,
        (_,index,enabled)=>'this.refreshSapphireSettingArt('+index+', '+enabled+')','enabled texture');
    s=one(s,/(\n[ \t]*)((?:private\s+|public\s+)?syncMenuVisuals\(\)\s*(?::\s*void\s*)?\{)/,
        (_,indent,method)=>`
    private sapphireSettingsRail?: Container;
    private syncSapphireSettingsRail() {
        const rail = this.sapphireSettingsRail;
        if (!rail) return;
        rail.position.copyFrom(this.settings.position);
        rail.scale.copyFrom(this.settings.scale);
        rail.visible = this.menuOpen;
    }
    private refreshSapphireSettingArt(index: number, enabled: boolean) {
        const art = this.craftedSettingArt[index];
        if (!art) return;
        art.texture = sapphireSettingsTexture(sapphireSettingKind(index), enabled, art.texture);
        art.tint = 0xffffff;
        art.width = art.height = sapphireGameplay.settingsDiameter;
    }`+indent+method+'\n        this.syncSapphireSettingsRail();','menu visibility');
    const hint=/^(\s*)this\.hint\.position\.set\(/gm;
    const count=[...s.matchAll(hint)].length;
    if(count!==2)throw Error('Sapphire settings: expected two footer layouts, got '+count);
    s=s.replace(hint,'$1this.syncSapphireSettingsRail();\n$1this.hint.position.set(');
    return s;
}
if(fs.existsSync(premium)){
    fs.writeFileSync(premium,patchSettings(fs.readFileSync(premium,'utf8')));
    fs.copyFileSync(path.join(here,'source/sapphire-settings-regression.cjs'),path.join(root,'scripts/sapphire-settings-regression.cjs'));
    const pkgFile=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgFile,'utf8'));
    const hook='node scripts/sapphire-settings-regression.cjs';
    if(!pkg.scripts.prebuild.includes(hook))pkg.scripts.prebuild=hook+' && '+pkg.scripts.prebuild;
    fs.writeFileSync(pkgFile,JSON.stringify(pkg,null,2)+'\n');
    console.log('Sapphire settings: 40px gear, four inset 46px buttons, shared sapphire rail and unchanged 54px hit targets.');
}

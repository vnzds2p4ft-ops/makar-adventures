import fs from 'node:fs';
const root='ci/bonus-combinations-v2',base='puzzling-potions/src',marker='// MAKAR_BONUS_COMBINATIONS_V2';
for(const name of ['ComboFxV2.ts','ComboPairVfx.ts'])fs.copyFileSync(root+'/'+name,base+'/ui/'+name);
function edit(file,edits){
    const p=base+'/'+file;let s=fs.readFileSync(p,'utf8');if(s.includes(marker))return;
    for(const [from,to,count=1] of edits){
        const re=new RegExp(from.source,'g'),hits=[...s.matchAll(re)];
        if(hits.length!==count)throw Error('Bonus combinations V2 patch mismatch '+file+' '+from+' ('+hits.length+')');
        s=s.replace(re,to);
    }
    fs.writeFileSync(p,marker+'\n'+s);
}
edit('match3/Match3Board.ts',[
    [/public onSpecialVisual\?:/, 'public onComboPresentation?: (names: readonly [string,string], origin: Match3Position, epoch: number) => boolean;\n    public onSpecialVisual?:'],
    [/const sphere = moving.name === 'special-colour' \|\| receiver.name === 'special-colour';/, "const pairNames=[moving.name,receiver.name] as const;\n        $&"],
    [/receiver.animateMergedBonus\(mergedArt, doubleSphere, orbitalMerge\)/, 'receiver.animateMergedBonus(mergedArt,doubleSphere,orbitalMerge,pairNames)'],
]);
edit('match3/Match3Combo.ts',[
    [/const names = \[board.typesMap\[a\], board.typesMap\[b\]\];/, 'const names=[board.typesMap[a],board.typesMap[b]] as const;'],
    [/feedback\(comboSoundCue\(visualName\)\);/, "$&\n        let presented=false;\n        try { presented=board.onComboPresentation?.(names,origin,epoch)===true; } catch(error) { console.warn('[Match3] Combo presentation fallback',error); }"],
    // The previous mixed central radial blast did not use the spear contact clock.
    // Use only the local ignition if the pair renderer handled it; retain legacy fallback otherwise.
    [/if \(!names.every\(rocket\)\) \{\s*const burst = positions.filter/, 'if (!names.every(rocket) && !presented) {\n                const burst = positions.filter'],
]);
edit('match3/Match3Piece.ts',[
    [/import \{ energySprite \} from ['"]\.\.\/ui\/BonusEnergyVfx['"];/, "$&\nimport {comboFxProfile,comboMergeScale,comboMergeLight,type ComboFxProfile} from '../ui/ComboFxV2';"],
    [/private focalLightName\?: string;/, '$&\n    private comboMergeFx?: ComboFxProfile;'],
    [/this.focalLightName = undefined;/, '$&\n        this.comboMergeFx=undefined;'],
    [/public async animateMergedBonus\(name: string, doubleSphere = false, orbitalMerge = false\)/, 'public async animateMergedBonus(name: string, doubleSphere = false, orbitalMerge = false, pair?: readonly [string,string])'],
    [/this.focalLightName = name;/, '$&\n        this.comboMergeFx=pair?comboFxProfile(pair[0],pair[1]):undefined;'],
    [/const size = doubleSphere\s*\?/, 'const size = this.comboMergeFx && !doubleSphere ? comboMergeScale(this.comboMergeFx,reducedEffects()) : doubleSphere ?'],
    [/const light = bonusBackdrop\(this.focalLightName \?\? this.name\);/, 'const pairLight=this.comboMergeFx?comboMergeLight(this.comboMergeFx,reducedEffects()):undefined;\n            const light = pairLight??bonusBackdrop(this.focalLightName ?? this.name);'],
    [/this.highlightHalo.alpha = 0.62;/, 'this.highlightHalo.alpha = pairLight?.alpha??0.62;'],
]);
edit('ui/GameEffects.ts',[
    [/import \{ bonusCreationCue, bonusComboCue \} from ['"]\.\/PremiumBonusArt['"];/, "$&\nimport {comboFxProfile} from './ComboFxV2';\nimport {ComboPairVfx} from './ComboPairVfx';"],
    [/private readonly bonusEnergy = new BonusEnergyVfx\(this.phoenixLayer\);/, '$&\n    private readonly comboPairVfx=new ComboPairVfx(this.phoenixLayer);'],
    [/this.game.match3.board.onSpecialVisual =/, "this.game.match3.board.onComboPresentation=(names,origin,epoch)=>{\n            const board=this.game.match3.board,profile=comboFxProfile(names[0],names[1]);\n            if(this.destroyed||epoch!==board.getAnimationEpoch()||!profile)return false;\n            return this.comboPairVfx.launch(board.getViewPositionByGridPosition(origin),board.tileSize,profile,epoch,reducedEffects());\n        };\n        this.game.match3.board.onSpecialVisual ="],
    [/this.bonusEnergy.clear\(\);/, '$&\n        this.comboPairVfx?.clear();'],
    [/this.bonusEnergy.destroy\(\);/, '$&\n        this.comboPairVfx?.destroy();'],
    [/this\.bonusEnergy\??\.tick\(dt,\s*epoch,\s*sceneLoad\);/, '$&\n        this.comboPairVfx?.tick(dt,epoch);'],
    [/\/\/ The paired object and its own flight\/conversion\/lanes already/, "if (board.onComboPresentation) {\n                if (!enhancedFeedbackAvailable()) throttle('makar-special-vfx',95,()=>sfx.play('common/sfx-special.wav',{volume:.55}));\n                return;\n            }\n            // The paired object and its own flight/conversion/lanes already"],
]);
fs.copyFileSync(root+'/regression.cjs','puzzling-potions/scripts/bonus-combinations-v2-regression.cjs');
const packagePath='puzzling-potions/package.json',pkg=JSON.parse(fs.readFileSync(packagePath,'utf8'));
const regression='node scripts/bonus-combinations-v2-regression.cjs';
if(!pkg.scripts.prebuild.includes(regression)){pkg.scripts.prebuild=regression+' && '+pkg.scripts.prebuild;pkg.scripts['test:bonus-combinations-v2']=regression;fs.writeFileSync(packagePath,JSON.stringify(pkg,null,2)+'\n');}
console.log('Bonus Combinations 2.0: 21 genuine pair profiles, one compact opening, native impacts, local merge emphasis.');

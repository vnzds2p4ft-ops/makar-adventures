import fs from 'node:fs';
const root='ci/bonus-fx-v2-scarab',base='puzzling-potions/src/ui',marker='// MAKAR_BONUS_FX_V2_SCARAB';
for(const name of ['ScarabFxV2.ts','ScarabV7Flight.ts'])fs.copyFileSync(root+'/'+name,base+'/'+name);
function edit(file,edits){
    const p=base+'/'+file;let s=fs.readFileSync(p,'utf8');
    if(s.includes(marker))return;
    for(const [from,to] of edits){
        const re=new RegExp(from.source,'g'),hits=[...s.matchAll(re)];
        if(hits.length!==1)throw Error('Scarab FX 2.0 patch mismatch '+file+' '+from+' ('+hits.length+')');
        s=s.replace(re,to);
    }
    fs.writeFileSync(p,marker+'\n'+s);
}
edit('SpecialEffectsV1Motion.ts',[
    [/export type SpecialFrameKind/, "import { scarabContactPose, type ScarabBurstStyle } from './ScarabFxV2';\nexport type SpecialFrameKind"],
    [/export type SpecialBurstStyle = [^;]+;/, "$&\nexport type ExtendedSpecialBurstStyle = SpecialBurstStyle | ScarabBurstStyle;"],
    [/specialBurstPose\(style: SpecialBurstStyle, time: number, power: number, reduced: boolean\) \{/,
        "specialBurstPose(style: ExtendedSpecialBurstStyle, time: number, power: number, reduced: boolean) {\n    if (style === 'scarab-land' || style === 'scarab-launch' || style === 'scarab-clear') return scarabContactPose(style,time,power,reduced);"]
]);
edit('BonusEnergyVfx.ts',[
    [/\btype SpecialBurstStyle\b/, 'type ExtendedSpecialBurstStyle'],
    [/style: SpecialBurstStyle;/,'style: ExtendedSpecialBurstStyle;'],
    [/style: SpecialBurstStyle = 'impact'/,"style: ExtendedSpecialBurstStyle = 'impact'"],
    [/const style = this.hasArt \? b.style : 'impact';/, "const scarab = b.style.startsWith('scarab-');\n        const style = this.hasArt || scarab ? b.style : 'impact';"],
    [/for \(const direction of sparkDirections\) \{/, "const directions = scarab ? sparkDirections.slice(0,this.items.length>=8?3:6) : sparkDirections;\n        for (const direction of directions) {"],
    [/const size = tile \* \(0.012 \+ 0.026 \* k\) \* \(1 - 0.6 \* t\);/, "const size = tile * (scarab ? 0.009 + 0.016*k : 0.012 + 0.026*k) * (1 - 0.6 * t);"]
]);
edit('GameEffects.ts',[
    [/import \{ blastNeighbourResponse \} from ['"]\.\.\/match3\/BlastFxV2['"];/, "$&\nimport { scarabPalette, scarabContactSpec } from './ScarabFxV2';"],
    [/if \(phoenix && !spawning && name.endsWith\('-land'\)\) \{[\s\S]*?\n        if \(spawning\) \{/, fs.readFileSync(root+'/contact-bridge.txt','utf8').trimEnd()]
]);
for(const name of ['scarab-v7-regression.cjs','scarab-formation-v1-regression.cjs']){
    const file='puzzling-potions/scripts/'+name;let s=fs.readFileSync(file,'utf8');
    if(!s.includes('class Graphics extends Container')){
        s=s.replace('class Sprite extends Container', "class Graphics extends Container{}\nfor(const k of ['clear','moveTo','lineTo','stroke','circle','fill'])Graphics.prototype[k]=function(){return this};\nclass Sprite extends Container");
        s=s.replace('return {Container,Sprite,Texture', 'return {Container,Graphics,Sprite,Texture');
        fs.writeFileSync(file,s);
    }
}
fs.copyFileSync(root+'/regression.cjs','puzzling-potions/scripts/bonus-fx-v2-scarab-regression.cjs');
const packagePath='puzzling-potions/package.json',pkg=JSON.parse(fs.readFileSync(packagePath,'utf8'));
const regression='node scripts/bonus-fx-v2-scarab-regression.cjs';
if(!pkg.scripts.prebuild.includes(regression)){pkg.scripts.prebuild=regression+' && '+pkg.scripts.prebuild;pkg.scripts['test:bonus-fx-v2-scarab']=regression;fs.writeFileSync(packagePath,JSON.stringify(pkg,null,2)+'\n');}
console.log('Bonus FX 2.0 / scarab: original V8 atlases, compact flight, animated lock, true-target cue and localized launch/contact.');

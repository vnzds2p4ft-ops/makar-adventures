import fs from 'node:fs';
const root='ci/bonus-creation-fx-v2',base='puzzling-potions/src',marker='// MAKAR_BONUS_CREATION_FX_V2';
fs.copyFileSync(root+'/BonusCreationV2.ts',base+'/ui/BonusCreationV2.ts');
function edit(file,edits){
    const path=base+'/'+file;let s=fs.readFileSync(path,'utf8');if(s.includes(marker))return;
    for(const [from,to,count=1] of edits){
        const re=new RegExp(from.source,'g'),hits=[...s.matchAll(re)];
        if(hits.length!==count)throw Error('Bonus Creation V2 patch mismatch '+file+' '+from+' ('+hits.length+')');
        s=s.replace(re,to);
    }
    fs.writeFileSync(path,marker+'\n'+s);
}
edit('ui/BonusFormationMotion.ts',[
    [/import \{ advanceBombFormation, beginBombFall \} from '.\/BombFormationMotion';/,"$&\nimport { advanceCreationV2, beginCreationFall, type CreationProfile } from './BonusCreationV2';"],
    [/export type FormationMotion = \{/,'$&\n    creationV2?: CreationProfile;\n    creationFallStart?: number;'],
    [/export function beginFormationFall\(m: FormationMotion, ms: number, driven = false, stationary = false\) \{/,'$&\n    if(m.creationV2){beginCreationFall(m,ms,driven);return;}'],
    [/export function advanceFormation\(m: FormationMotion, delta: number, reduced: boolean\) \{/,'$&\n    if(m.creationV2)return advanceCreationV2(m,delta,reduced);'],
]);
edit('match3/Match3Board.ts',[
    [/piece\.animateBonusBirth\(expectsFall,\s*this\.formationLayer,\s*true\)/,'piece.animateBonusBirth(expectsFall,this.formationLayer,true,this.rows===11&&this.columns===9)'],
    [/piece\.animateMatchGather\(target\.x, target\.y\)/,'piece.animateMatchGather(target.x,target.y,this.rows===11&&this.columns===9)'],
]);
edit('match3/Match3Piece.ts',[
    [/import \{ BOMB_LIFT_MS, bombFallDuration, bombOrbitWick \} from '..\/ui\/BombFormationMotion';/,"$&\nimport { creationProfile, creationGatherPose, CREATION_GATHER_MS, CREATION_REDUCED_GATHER_MS } from '../ui/BonusCreationV2';"],
    [/if \(!this\.birthMotion \|\| reducedEffects\(\)\) return;/,'if (!this.birthMotion || this.birthMotion.creationV2 || reducedEffects()) return;'],
    [/if \(!motion \|\| !motion\.pendingGravity \|\| motion\.fall\) return;/,'$&\n        if(motion.creationV2){motion.pendingGravity=motion.expectsFall=false;return;}'],
    [/if \(!motion \|\| reduced \|\| Math\.abs\(distance\) <= 0\.5\) return normal;/,'if (!motion || motion.creationV2 || reduced || Math.abs(distance) <= 0.5) return normal;'],
    [/(track\?\.duration\s*\?\?\s*\(\s*)\(motion\?\.bomb3d \|\| motion\?\.rigid3d\) && !reduced/,'$1motion?.creationV2 ? normalDuration : (motion?.bomb3d || motion?.rigid3d) && !reduced'],
    [/public async animateMatchGather\(x: number, y: number\)/,'public async animateMatchGather(x: number, y: number, compact=false)'],
    [/const duration = reducedEffects\(\) \? 0\.06 : 0\.13;\s*const version = this\.animationVersion;\s*this\.matchGlow = true;\s*try \{/,'const duration = reducedEffects() ? 0.06 : 0.13;\n        const version = this.animationVersion;\n        this.matchGlow = true;\n        try {\n            if(compact){\n                const reduced=reducedEffects(),from={x:this.x,y:this.y};\n                const apply=(t:number)=>{\n                    if(version!==this.animationVersion)return;\n                    const pose=creationGatherPose(t,reduced);\n                    this.position.set(from.x+(x-from.x)*pose.travel,from.y+(y-from.y)*pose.travel);\n                    this.scale.set(pose.scale);this.alpha=pose.alpha;\n                };\n                await gsap.to(this,{x,y,duration:(reduced?CREATION_REDUCED_GATHER_MS:CREATION_GATHER_MS)/1000,ease:\'none\',onUpdate:function(this:gsap.core.Tween){apply(this.progress());}});\n                apply(1);\n                return;\n            }'],
    [/public async animateBonusBirth\(expectsFall = false, foreground\?: Container, pendingGravity = false\)/,'public async animateBonusBirth(expectsFall = false, foreground?: Container, pendingGravity = false, compact=false)'],
    [/this\.birthMotion = \{ elapsed: 0, turns: 0, expectsFall, pendingGravity, bomb3d, rigid3d \};/,'const creationV2=compact?creationProfile(this.name):undefined;\n        this.birthMotion = { elapsed: 0, turns: 0, expectsFall, pendingGravity, bomb3d, rigid3d, creationV2 };'],
    [/this\.birthWind = new BonusFormationWind\(this\.birthArt\);/,'if(!creationV2)this.birthWind = new BonusFormationWind(this.birthArt);'],
    [/this\.birthGlow = energySprite\('glow', light\.colour\);/,"this.birthGlow = energySprite('glow', creationV2?.colour??light.colour);"],
    [/this\.birthOrigin = energySprite\('ring', light\.colour\);/,"this.birthOrigin = energySprite('ring', creationV2?.colour??light.colour);"],
    [/if \(foreground\) \{\s*\/\/ Only the presentation/,'if (foreground&&!creationV2) {\n                // Only the presentation'],
    [/this\.birthOrigin\.width = this\.shadowSize \* \(0\.38 \+ 0\.59 \* wave\);\s*this\.birthOrigin\.height = this\.shadowSize \* \(0\.18 \+ 0\.34 \* wave\);\s*this\.birthOrigin\.y = this\.shadowSize \* 0\.25;/,'const contact=motion.creationV2?.contact;\n                this.birthOrigin.width = this.shadowSize*(contact?contact[0]*(0.48+0.52*wave):0.38+0.59*wave);\n                this.birthOrigin.height = this.shadowSize*(contact?contact[1]*(0.48+0.52*wave):0.18+0.34*wave);\n                this.birthOrigin.y = this.shadowSize*(contact?0.08:0.25);'],
    [/this\.birthOrigin\.alpha = pose\.origin \* 0\.72;/,'this.birthOrigin.alpha = pose.origin * (motion.creationV2?0.62:0.72);'],
    [/this\.birthGlow\.width = light\.width;\s*this\.birthGlow\.height = light\.height;/,'const compact=motion.creationV2?0.82:1;\n                this.birthGlow.width = light.width*compact;\n                this.birthGlow.height = light.height*compact;'],
    [/this\.birthCore\.width = light\.coreWidth;\s*this\.birthCore\.height = light\.coreHeight;/,'this.birthCore.width = light.coreWidth*compact;\n                this.birthCore.height = light.coreHeight*compact;'],
]);
edit('ui/GameEffects.ts',[
    [/if \(spawning\) \{\s*const cue = bonusCreationCue\(name\);/,'if (spawning) {\n            // V4 physical matched chips gather once. The real spawned bonus\n            // owns its local light so rejected/frozen source cells cannot leave\n            // a duplicate stationary flash or a second vortex.\n            if(board.rows===11&&board.columns===9)return;\n            const cue = bonusCreationCue(name);'],
]);
fs.copyFileSync(root+'/regression.cjs','puzzling-potions/scripts/bonus-creation-fx-v2-regression.cjs');
const p='puzzling-potions/package.json',pkg=JSON.parse(fs.readFileSync(p,'utf8')),cmd='node scripts/bonus-creation-fx-v2-regression.cjs';
if(!pkg.scripts.prebuild.includes(cmd)){pkg.scripts.prebuild=cmd+' && '+pkg.scripts.prebuild;pkg.scripts['test:bonus-creation-fx-v2']=cmd;fs.writeFileSync(p,JSON.stringify(pkg,null,2)+'\n');}
console.log('Bonus Creation FX 2.0: compact original V4 model reveal, exact gravity handoff, no readiness gate or duplicate gathering rays.');

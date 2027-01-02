import fs from 'node:fs';
const root='ci/gameplay-visual-polish-v2',base='puzzling-potions/src',marker='// MAKAR_GAMEPLAY_VISUAL_POLISH_V2';
for(const file of ['VisualFocusV2.ts','FieldFocusUnderlay.ts'])fs.copyFileSync(root+'/'+file,base+'/ui/'+file);
function edit(file,edits){
    const path=base+'/'+file;let s=fs.readFileSync(path,'utf8');if(s.includes(marker))return;
    for(const [from,to,count=1] of edits){
        const re=new RegExp(from.source,'g'),hits=[...s.matchAll(re)];
        if(hits.length!==count)throw Error('Visual Polish V2 patch mismatch '+file+' '+from+' ('+hits.length+')');
        s=s.replace(re,to);
    }
    fs.writeFileSync(path,marker+'\n'+s);
}
edit('ui/GameEffects.ts',[
    [/import \{ atmosphereAlpha, atmosphereLoad \} from ['"]\.\/EffectHarmony248['"];/,"$&\nimport { VisualFocusV2 } from './VisualFocusV2';\nimport { FieldFocusUnderlay } from './FieldFocusUnderlay';"],
    [/type Pulse = \{/,'$&\n    secondary?: boolean;\n    focusGain?: number;'],
    [/type SoftParticle = \{/,'$&\n    secondary?: boolean;\n    focusGain?: number;'],
    [/rigidName\?: string;\s*local\?:/,'rigidName?: string;\n        focusGain?: number;\n        local?:'],
    [/private readonly fragmentLayer = new Container\(\);/,'$&\n    private readonly airLayer = new Container();\n    private readonly focus = new VisualFocusV2();\n    private readonly focusUnderlay: FieldFocusUnderlay;'],
    [/this\.fragmentLayer\.eventMode = 'none';/,"$&\n        this.airLayer.eventMode = 'none';\n        this.focusUnderlay = new FieldFocusUnderlay(this.game.match3,this.game.match3.board.piecesContainer,this.airLayer,this.fragmentLayer);"],
    [/this\.boardFx,\s*this\.fragmentLayer,\s*this\.rocketLayer,/,'this.boardFx,\n            this.rocketLayer,'],
    [/this\.fragmentLayer\.children\.length \+\s*this\.softLayer\.children\.length/, 'this.fragmentLayer.children.length + (this.airLayer?.children.length??0) +\n                this.softLayer.children.length'],
    [/public clearVisuals\(\) \{/,'$&\n        this.focus?.clear();\n        this.focusUnderlay?.clear();'],
    [/this\.comboPairVfx\?\.destroy\(\);/,'$&\n        this.focusUnderlay?.destroy();'],
    [/this\.colourMarkFx,\s*this\.fragmentLayer,\s*this\.softLayer,/,'this.colourMarkFx,\n            this.softLayer,'],
    [/art\?: string,\s*\) \{\s*\/\/ A new real contact/,'art?: string,\n        secondary = false,\n    ) {\n        // A new real contact'],
    [/if \(smoke\) return;\s*const index = this\.softParticles\.findIndex\(\(particle\) => particle\.smoke\);/,'const index=this.focus ? this.focus.eviction(this.softParticles,smoke||secondary) : smoke ? -1 : this.softParticles.findIndex((particle)=>particle.smoke);'],
    [/this\.softLayer\.addChild\(sprite\);\s*this\.softParticles\.push\(\{/,'(smoke ? this.airLayer??this.softLayer : this.softLayer).addChild(sprite);\n        this.softParticles.push({\n            secondary:secondary||smoke,'],
    [/plan\.ringLife\);/,'plan.ringLife,0,true);'],
    [/energyKey\('spark'\),?\s*\);\s*\}\s*for \(const cut of plan\.cuts\)/,"energyKey('spark'),\n                true,\n            );\n        }\n        for (const cut of plan.cuts)"],
    [/this\.tickLocalCut\(f\);/,'$&\n                f.sprite.alpha *= this.focus?.retain(f,\'fragment\',sceneLoad)??1;'],
    [/\} else p\.sprite\.alpha = opacity;/,"} else p.sprite.alpha = opacity*(p.secondary?(this.focus?.retain(p,'glint',sceneLoad)??1):1);"],
    [/private pulse\(point: XY, colour: number, radius: number, strength = 1, life = 320, delay = 0\)/,'private pulse(point: XY, colour: number, radius: number, strength = 1, life = 320, delay = 0, secondary = false)'],
    [/const old = this\.pulses\.shift\(\);/,'const index=this.focus?this.focus.eviction(this.pulses,secondary,true):0;\n            if(index<0)return;\n            const [old]=this.pulses.splice(index,1);'],
    [/this\.pulses\.push\(\{\s*\.\.\.point,/,'this.pulses.push({\n            secondary,\n            ...point,'],
    [/public tick\(delta: number\) \{/,'public get obstacleDetailGain() {return this.focus.gain(\'obstacle\');}\n    $&'],
    [/const epoch = this\.game\.match3\.board\.getAnimationEpoch\(\);\s*\/\/ One scene estimate/,'const board=this.game.match3.board;\n        const epoch=board.getAnimationEpoch();\n        this.focusUnderlay?.sync(epoch,board.rows,board.columns,board.tileSize,this.game.match3.config?.mask);\n        // One scene estimate'],
    [/const sceneLoad =\s*\(this\.softParticles\.length/,'const baseSceneLoad =\n            (this.softParticles.length'],
    [/\(this\.bonusEnergy\?\.atmosphereWeight \?\? 0\);\s*this\.spheres\.tick/,'(this.bonusEnergy?.atmosphereWeight ?? 0);\n        const sceneLoad=this.focus?.update(baseSceneLoad,this.fragments.length,this.comboPairVfx?.atmosphereWeight??0,this.sphereCombo?.atmosphereWeight??0,this.game.gameplayObstacleVisualWeight?.()??0)??baseSceneLoad;\n        this.spheres.tick'],
    [/const fade = \(1 - t\) \*\* 1\.5;/,"const fade = (1-t)**1.5*(p.secondary&&!p.radial?(this.focus?.retain(p,'ring',sceneLoad)??1):1);"],
    [/const power = reducedEffects\(\) \? 0 : \(this\.shakePower \* this\.shakeAge\) \/ 240;/,'const rawPower=(this.shakePower*this.shakeAge)/240;\n        const power=this.focus?.shake(rawPower,this.game.match3.isPlaying?.()===true,reducedEffects())??(reducedEffects()?0:rawPower);'],
    [/this\.pulses\.length \+ this\.softParticles\.length,?\s*\);\s*if \(accent\.active\)/,'Math.max(this.pulses.length+this.softParticles.length,(this.focus?.load??0)*1.3),\n        );\n        if (accent.active)'],
    [/accent\.opacity, accent\.life\);/,'accent.opacity, accent.life,0,true);'],
]);
edit('ui/SphereComboVfx.ts',[
    [/private readonly active: Wave\[\] = \[\];/,'$&\n    get atmosphereWeight(){return this.active.length*3;}'],
]);
edit('ui/ObstacleFxV2.ts',[
    [/type Impact = \{/,'$&\n    detailGain:number;'],
    [/const impact = \{/,'$&\n            detailGain:1,'],
    [/constructor\(private readonly parent: Container\) \{\}/,'$&\n    get atmosphereWeight(){return this.active.length*.35+this.active.filter(a=>a.detail).length*.4;}'],
    [/alpha = q\.alpha \* strength;/,'alpha = q.alpha * strength * a.detailGain;'],
    [/tick\(dt: number, reduced: boolean\)/,'tick(dt: number, reduced: boolean, detailGain=1)'],
    [/a\.reduced = a\.reduced \|\| reduced;/,'$&\n            a.detailGain=Math.min(a.detailGain,clamp(detailGain));'],
]);
edit('ui/ObstacleLayer.ts',[
    [/private readonly materialFx = new ObstacleMaterialFx\(this\.materialFxHost\);/,'$&\n    public get visualWeight(){return this.materialFx.atmosphereWeight+this.obstacleEffects.children.length/5;}'],
    [/tick\(dt: number\) \{\s*this\.materialFx\?\.tick\(dt,\s*reducedEffects\(\)\);/,'tick(dt: number, detailGain=1) {\n        this.materialFx?.tick(dt,reducedEffects(),detailGain);'],
]);
edit('ui/ObstaclePreviewLayer2509.ts',[
    [/private readonly materialFx = new ObstacleMaterialFx\(this\);/,'$&\n    public get visualWeight(){return this.materialFx.atmosphereWeight+this.particles.length/5+this.motions.length*.3;}'],
    [/public tick\(dt: number\) \{\s*const reduced = reducedEffects\(\);/,'public tick(dt: number, detailGain=1) {\n        const reduced = reducedEffects();'],
    [/this\.materialFx\?\.tick\(delta,\s*reduced\);/,'this.materialFx?.tick(delta,reduced,detailGain);'],
]);
edit('screens/GameScreen.ts',[
    [/public profileLoad\(\) \{/,'public gameplayObstacleVisualWeight(){return this.obstacles.visualWeight+this.obstaclesV2.visualWeight;}\n    $&'],
    [/this\.obstacles\.tick\(dt\);/,'this.obstacles.tick(dt,this.vfx.obstacleDetailGain);'],
    [/this\.obstaclesV2\.tick\(dt\);/,'this.obstaclesV2.tick(dt,this.vfx.obstacleDetailGain);'],
]);
// Extend the historical renderer test double with actual Pixi primitives used
// by Obstacle FX 2.0. Do not weaken its behavioural assertions.
edit('../scripts/ac2509-obstacle-preview-regression.cjs',[
    [/\['roundRect','stroke','fill','circle','moveTo','lineTo','clear','bezierCurveTo','quadraticCurveTo'\]/,"['roundRect','stroke','fill','circle','moveTo','lineTo','clear','bezierCurveTo','quadraticCurveTo','poly','ellipse']"],
]);
// Preserve the legacy phoenix renderer assertions, but verify the current
// scarab contact path rather than requiring retired launch fire in GameEffects.
edit('../scripts/ac2503-phoenix-hunter-regression.cjs',[
    [/check\(fxsrc\.includes\('this\.phoenixVfx\.launch\(source, points, tile, board\.getAnimationEpoch\(\)\)'\),'actual affected cells receive launch fire'\);/,"check(/for \\(const \\[key,\\s*point\\] of unique\\)[\\s\\S]*?board\\.grid\\?\\.\\[row\\]\\?\\.\\[column\\] === -1[\\s\\S]*?this\\.bonusEnergy\\.burst\\([\\s\\S]*?'scarab-clear'[\\s\\S]*?'scarab-launch'/.test(fxsrc),'actual live cells receive current scarab contact and launch effects');"],
]);
fs.copyFileSync(root+'/regression.cjs','puzzling-potions/scripts/gameplay-visual-polish-v2-regression.cjs');
const pkgPath='puzzling-potions/package.json',pkg=JSON.parse(fs.readFileSync(pkgPath,'utf8')),cmd='node scripts/gameplay-visual-polish-v2-regression.cjs';
if(!pkg.scripts.prebuild.includes(cmd)){pkg.scripts.prebuild=cmd+' && '+pkg.scripts.prebuild;pkg.scripts['test:gameplay-visual-polish-v2']=cmd;fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');}
console.log('Gameplay Visual Polish 2.0: depth-clipped debris and air, shared secondary-only load budget, stable live-board anchor.');

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const folder=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(folder,'../../puzzling-potions');
const marker='// MAKAR_GAMEPLAY_DEVICE_PROFILING_V1';
function patch(name,from,to){
 const file=path.join(root,name),source=fs.readFileSync(file,'utf8');
 if(source.includes(marker))return;
 assert.equal(source.split(from).length-1,1,name+': anchor must be unique');
 fs.writeFileSync(file,marker+'\n'+source.replace(from,to));
}
for(const f of ['DeviceProfile.ts','PerformanceProbe.ts'])fs.copyFileSync(path.join(folder,f),path.join(root,'src/utils',f));
patch('src/main.ts',
 '() => !document.hidden && !pageHidden && !navigation.isScreenTransitioning,',
 ` () => !document.hidden && !pageHidden && !navigation.isScreenTransitioning,
                    () => navigation.currentScreen instanceof GameScreen ? navigation.currentScreen : undefined,
                    () => ({ width: app.canvas.width, height: app.canvas.height }),`);
patch('src/screens/GameScreen.ts','    public update(ticker: Ticker) {',`    /** Called only by the explicitly enabled QA sampler. No gameplay writes. */
    public profilePhase(): 'idle' | 'action' | 'cascade' | 'result' | 'paused' {
        if (this.portraitPaused) return 'paused';
        if (this.finished || this.awaitingContinue) return 'result';
        if (this.match3.process.isProcessing()) return 'cascade';
        if (!this.match3.isPlaying()) return 'paused';
        if (this.toolBusy || !this.match3.actions.canUseTool()) return 'action';
        return 'idle';
    }
    public profileLevel() { return this.level.spec.id; }
    public profileEpoch() { return this.match3.board.getAnimationEpoch(); }
    public profileLoad() {
        return {
            pieces: this.match3.board.pieces.length,
            formationNodes: this.match3.board.formationLayer.children.length,
            cascadeRound: this.match3.process.getProcessRound(),
            ...this.vfx.profileLoad(),
        };
    }

    public update(ticker: Ticker) {`);
patch('src/ui/GameEffects.ts','    public clearVisuals() {',`    /** One-second QA sampler. Counts direct attached layer nodes, not bytes or draw calls. */
    public profileLoad() {
        return {
            effectLayerNodes: this.fragmentLayer.children.length + this.softLayer.children.length +
                this.rocketLayer.children.length + this.sphereLayer.children.length + this.phoenixLayer.children.length,
            vectorEffects: this.pulses.length + this.shards.length + this.beams.length + this.colourMarks.size,
            fragmentSprites: this.fragments.length,
            pooledSprites: this.spritePool.length,
            goalFlights: this.goalFlights.size,
        };
    }

    public clearVisuals() {`);
const pkgFile=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgFile,'utf8'));
for(const name of ['prebuild','test:build-output'])if(!pkg.scripts[name].includes('gameplay-device-profiling-v1/regression'))pkg.scripts[name]='node ../ci/gameplay-device-profiling-v1/regression.cjs && '+pkg.scripts[name];
// Keep the existing strict check; generated RewardObstacleFx needs the same
// normalization pass as AtlantisLiveHome, as observed in the two Beta CI runs.
const from='prettier --write src/ui/AtlantisLiveHome.ts && run-s clean format:check lint assets types';
const to='prettier --write src/ui/AtlantisLiveHome.ts src/ui/RewardObstacleFx.ts && run-s clean format:check lint assets types';
if(!pkg.scripts.prebuild.includes(to)){
 assert.equal(pkg.scripts.prebuild.split(from).length-1,1,'prebuild formatter anchor');
 pkg.scripts.prebuild=pkg.scripts.prebuild.replace(from,to);
}
fs.writeFileSync(pkgFile,JSON.stringify(pkg,null,2)+'\n');
console.log('Gameplay Device Profiling 1.0 installed: opt-in, local bounded report with phase/epoch segmentation.');

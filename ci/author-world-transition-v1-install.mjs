import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';import {createHash} from 'node:crypto';
const root=path.resolve(process.argv[2]||'puzzling-potions'),runtime=process.env.WORLD_TRANSITION_RUNTIME||fileURLToPath(new URL('./author-world-transition-v1/',import.meta.url)),marker='AUTHOR_WORLD_TRANSITION_V1';
const once=(s,a,b,label)=>{assert.equal(s.split(a).length,2,'World transition anchor '+label);return s.replace(a,b);};
function patch(s){
 if(s.includes(marker))return s;
 assert.ok(s.includes('AUTHOR_PUZZLE_REVEAL_V1')&&s.includes('AUTHOR_VICTORY_MOTION_V1'));
 s='// '+marker+'\nimport { WorldTransitionView } from "../ui/WorldTransitionView";\nimport { isAtlantisCompletion } from "../ui/WorldTransitionModel";\n'+s;
 s=once(s,"    private readonly victoryScene = new MakarWindow('Победа!', 500);","    private readonly victoryScene = new MakarWindow('Победа!', 500);\n    private readonly worldTransition=new WorldTransitionView();\n    private opensJungle=false;",'owned view');
 s=once(s,'        this.addChild(this.victoryScene);','        this.addChild(this.victoryScene,this.worldTransition);','view above victory');
 s=once(s,'    private clearVictory() {','    private clearVictory() {\n        this.opensJungle=false;this.worldTransition.closePresentation();','reset/hide');
 s=once(s,'        this.victoryScene.resize(width,height);','        this.victoryScene.resize(width,height);\n        this.worldTransition.resize(width,height);','resize');
 s=once(s,'        this.victoryScene.interactiveChildren = false;\n        void navigation.showScreen(HomeScreen);',`        this.victoryScene.interactiveChildren = false;
        if(this.opensJungle){
            this.opensJungle=false;
            this.victoryScene.visible=false;
            let reward='Награда доступна в коллекции';
            try{
                const before=economy.snapshot().coins;
                if(economy.claimPainting(1)){
                    const added=economy.snapshot().coins-before;
                    reward=added>0?'+'+added+' монет':'Награда получена';
                }else if(economy.snapshot().rewards.claimed.includes('painting1'))reward='Награда получена';
            }catch(error){console.warn('[World Transition] existing reward claim deferred',error);}
            this.worldTransition.open(navigation.width,navigation.height,reward,()=>void navigation.showScreen(HomeScreen));
            return;
        }
        void navigation.showScreen(HomeScreen);`,'chapter continuation uses existing claim');
 s=once(s,'        const dt = Math.min(50, ticker.deltaMS);','        const dt = Math.min(50, ticker.deltaMS);\n        this.worldTransition.tick(dt);','existing ticker');
 s=once(s,'            notePuzzleWin(puzzleCountBefore,puzzleCompletedCount(),spec.id);','            notePuzzleWin(puzzleCountBefore,puzzleCompletedCount(),spec.id);\n            this.opensJungle=isAtlantisCompletion(puzzleCountBefore,puzzleCompletedCount(),spec.id);\n            if(this.opensJungle)this.worldTransition.preloadPaintings();','only actual new chapter completion');
 return s;
}
const f=path.join(root,'src/screens/GameScreen.ts'),s=patch(fs.readFileSync(f,'utf8'));assert.equal(patch(s),s);
const frozen=['src/match3/Campaign.ts','src/match3/CampaignProgress.ts','src/match3/Economy.ts','src/ui/PuzzleRevealTicket.ts'].filter(n=>fs.existsSync(path.join(root,n)));
const hash=n=>createHash('sha256').update(fs.readFileSync(path.join(root,n))).digest('hex'),before=frozen.map(hash);
fs.writeFileSync(f,s);
for(const name of ['WorldTransitionModel.ts','WorldTransitionView.ts'])fs.copyFileSync(path.join(runtime,name),path.join(root,'src/ui',name));
const p=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(p,'utf8'));
assert.ok(pkg.scripts['test:build-output'].includes('author-picture-complete-live-output.mjs'));
if(!pkg.scripts['test:build-output'].includes('author-world-transition-live-output.mjs')){pkg.scripts['test:build-output']+=' && node scripts/author-world-transition-live-output.mjs';fs.writeFileSync(p,JSON.stringify(pkg,null,2)+'\n');}
fs.copyFileSync(path.join(runtime,'live-output.mjs'),path.join(root,'scripts/author-world-transition-live-output.mjs'));
assert.deepEqual(frozen.map(hash),before);
console.log('World Transition 1.0: actual first completion, existing atomic collection reward, optional painting art.');

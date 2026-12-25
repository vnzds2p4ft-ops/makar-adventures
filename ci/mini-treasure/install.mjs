// Original optional mini-puzzles; patch the existing atomic local wallet and victory continuation.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,'../../puzzling-potions'),marker='MAKAR_MINI_TREASURE_V1';
const source=n=>fs.readFileSync(path.join(here,'source',n),'utf8');
function one(s,re,replace,label){
 const matches=[...s.matchAll(new RegExp(re.source,re.flags.includes('g')?re.flags:re.flags+'g'))];
 if(matches.length!==1)throw Error('Mini treasure integration: '+label+' ('+matches.length+')');
 return s.replace(re,replace);
}
export function patchEconomy(s){
 if(s.includes(marker))return s;
 s='// '+marker+'\nimport { TREASURE_RECEIPTS, treasureReward, treasureReceipt, realTreasureCompletion, validateTreasure } from "./TreasureModel";\n'+s;
 // Existing claimed IDs are reconstructed through a strict whitelist on reload.
 // Extend only that whitelist, not the wallet's schema or storage key.
 s=one(s,/\[\s*\.\.\.Object\.keys\([^)]*\)\s*,\s*\.\.\.[\s\S]{0,500}?painting[\s\S]{0,220}?\]\s*\.filter\s*\(/,
 m=>m.replace(/,?\s*\]\s*\.filter\s*\($/,', ...TREASURE_RECEIPTS].filter('),'persist only scheduled treasure receipts');
 s=one(s,/(\n[ \t]*)((?:public\s+)?claimPainting\s*\()/,(_,indent,method)=>indent+`/** Optional room reward. Coins and receipt are persisted in one existing wallet commit. */
    claimMiniTreasure(level:number,steps:readonly string[]):number|undefined {
        const max=treasureReward(level);
        if(this.attempt||!max||!realTreasureCompletion(level,this.storage)||!validateTreasure(level,steps))return;
        const state=this.snapshot(),receipt=treasureReceipt(level);
        if(!state.bestStars[level]||state.rewards.claimed.includes(receipt))return;
        const credited=Math.min(max,1_000_000_000-state.coins);
        state.coins+=credited;
        state.rewards.claimed.push(receipt);
        return this.commitWallet(state)?credited:undefined;
    }`+indent+method,'atomic wallet settlement');
 return s;
}
export function patchGame(s){
 if(s.includes(marker))return s;
 s='// '+marker+'\nimport { treasureReward, realTreasureCompletion } from "../match3/TreasureModel";\nimport { openTreasureDialog, type TreasureDialog } from "../ui/TreasureView";\n'+s;
 s=one(s,/(\n[ \t]*)(private clearVictory\(\)\s*\{)/,(_,indent,method)=>indent+`private treasureOffer=0;
    private treasureDialog?:TreasureDialog;`+indent+method+`
        this.treasureOffer=0;
        this.treasureDialog?.cancel();
        this.treasureDialog=undefined;`,'screen cleanup');
 s=one(s,/(\n[ \t]*)(const reward\s*=\s*this\.attempt\s*\?\s*economy\.finish\(this\.attempt,\s*won,)/,
 (_,indent,settle)=>indent+`const newTreasure = won && !!this.attempt && !this.attempt.practice && treasureReward(spec.id)>0 &&
            !realTreasureCompletion(spec.id) && !economy.snapshot().bestStars[spec.id];`+indent+settle,'fresh paid campaign win only');
 s=one(s,/(notePuzzleWin\(puzzleCountBefore,\s*puzzleCompletedCount\(\),\s*spec\.id\);)/,
 '$1\n            this.treasureOffer = newTreasure && reward && realTreasureCompletion(spec.id) ? spec.id : 0;','offer only after actual saved win');
 s=one(s,/(private returnFromVictory\(\)\s*\{\s*if\s*\(!this\.victoryScene\.visible\s*\|\|\s*!this\.victoryScene\.interactiveChildren\s*\|\|\s*this\.victoryReturning\)\s*return;)/,
 `$1
        if(this.treasureOffer){
            const level=this.treasureOffer;
            this.treasureOffer=0;
            this.victoryScene.interactiveChildren=false;
            this.victoryReturning=true;
            try{
                this.treasureDialog=openTreasureDialog({
                    level,
                    claim:steps=>economy.claimMiniTreasure(level,steps),
                    complete:()=>{
                        this.treasureDialog=undefined;
                        if(!this.victoryScene.visible)return;
                        this.victoryScene.interactiveChildren=true;
                        this.victoryReturning=false;
                        this.returnFromVictory();
                    }
                });
                return;
            }catch(error){
                console.warn('[Mini treasure] Optional chamber unavailable',error);
                this.victoryScene.interactiveChildren=true;
                this.victoryReturning=false;
            }
        }`,'optional inter-level continuation');
 return s;
}
export function patchMotion(s){
 if(s.includes("'claimMiniTreasure'"))return s;
 // The existing reward observer will animate the actual positive coin delta.
 s=one(s,/('claimPainting',\s*)/, '$1\'claimMiniTreasure\',','existing reward observer');
 return one(s,/method==='finish'\?!!result:result===true/, "method==='finish'?!!result:method==='claimMiniTreasure'?typeof result==='number':result===true",'actual numeric credit');
}
if(process.argv.includes('--self-test'))console.log('Mini treasure installer import ready');
else{
 const economy=path.join(root,'src/match3/Economy.ts'),screen=path.join(root,'src/screens/GameScreen.ts'),motion=path.join(root,'src/ui/RewardMotionModel.ts');
 const e=patchEconomy(fs.readFileSync(economy,'utf8')),g=patchGame(fs.readFileSync(screen,'utf8')),m=patchMotion(fs.readFileSync(motion,'utf8'));
 assert.equal(patchEconomy(e),e);assert.equal(patchGame(g),g);assert.equal(patchMotion(m),m);
 fs.writeFileSync(economy,e);fs.writeFileSync(screen,g);fs.writeFileSync(motion,m);
 fs.writeFileSync(path.join(root,'src/match3/TreasureModel.ts'),source('TreasureModel.ts'));
 fs.writeFileSync(path.join(root,'src/ui/TreasureView.ts'),source('TreasureView.ts').replace("from './TreasureModel'","from '../match3/TreasureModel'"));
 const css=path.join(root,'public/golden-home-polish.css');if(!fs.readFileSync(css,'utf8').includes('makar-mini-treasure'))fs.appendFileSync(css,'\n'+source('treasure.css'));
 fs.writeFileSync(path.join(root,'scripts/mini-treasure-regression.mjs'),source('mini-treasure-regression.mjs'));
 const p=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(p,'utf8')),cmd='node scripts/mini-treasure-regression.mjs';
 if(!pkg.scripts.prebuild.includes(cmd)){pkg.scripts.prebuild=cmd+' && '+pkg.scripts.prebuild;fs.writeFileSync(p,JSON.stringify(pkg,null,2)+'\n');}
 console.log('Mini Treasure V1: optional first-win chambers, 10–15 coins, fully replayed solution and atomic wallet receipt.');
}

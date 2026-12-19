// Puzzle Reveal 1.0: visual-only first-win ticket and exact registered mask.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';import {createHash} from 'node:crypto';
const root=path.resolve(process.argv[2]||'puzzling-potions');
const runtime=process.env.PUZZLE_MOTION_RUNTIME||fileURLToPath(new URL('./author-puzzle-motion-v1/',import.meta.url));
const marker='AUTHOR_PUZZLE_REVEAL_V1';
const read=f=>fs.readFileSync(path.join(runtime,f),'utf8');
const once=(s,a,b,label)=>{assert.equal(s.split(a).length,2,'Puzzle reveal anchor: '+label);return s.replace(a,b);};
export function patchRenderer(s){
 if(s.includes(marker))return s;
 s='// '+marker+'\n'+s;
 s=once(s,' let puzzleKey=null;',read('capture.mjs')+'\n let puzzleKey=null;','capture helper');
 s=once(s,' ctx.drawImage(warped.canvas,0,py);',' if(requestedPiece)captureRegisteredPiece(geo);\n ctx.drawImage(warped.canvas,0,py);','capture under painting');
 s=once(s,'return {resize,setState,action,hitBoxes,getState:','return {resize,setState,action,hitBoxes,capturePuzzlePiece,getState:','public renderer API');
 return s;
}
export function patchAdapter(s){
 if(s.includes(marker))return s;
 s='// '+marker+'\nimport { consumePuzzleWin } from "./PuzzleRevealTicket";\nimport { puzzleRevealPose, PUZZLE_PLACE_MS, type PieceTarget } from "./PuzzleRevealMotion";\n'+s;
 s=once(s,`import { Container, Rectangle, Sprite, Texture } from 'pixi.js';`,`import { Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js';`,'sparkle layer');
 s=once(s,'hitBoxes:()=>Hit[];destroy:()=>void','hitBoxes:()=>Hit[];capturePuzzlePiece:(id:number)=>({canvas:HTMLCanvasElement}&PieceTarget)|null;destroy:()=>void','runtime API type');
 s=once(s,'    private lastSize=\'\';','    private lastSize=\'\';\n'+read('adapter-methods.txt'),'flight lifecycle');
 s=once(s,'        this.lastSize=key;','        this.lastSize=key;\n        this.finishPuzzleFlight();this.puzzleViewW=w;this.puzzleViewH=h;','cancel on viewport change');
 const old='        this.previous=key;\n        this.game.setState(next);\n        this.texture.source.update();';
 const next=`        this.previous=key;
        this.latestPuzzleState=next;
        const receipt=consumePuzzleWin(completedCount());
        if(this.puzzleFlight&&!next.revealed.includes(this.puzzleFlight.id))this.finishPuzzleFlight(false);
        if(this.puzzleFlight&&!this.puzzleFlight.placed){
            this.showPuzzleState({...next,revealed:next.revealed.filter(id=>id!==this.puzzleFlight?.id)});
            return;
        }
        const oldCount=receipt?(this.unlock.version===2?Math.min(25,receipt.before):Math.min(24,Math.ceil(receipt.before*25/30))):-1;
        if(receipt&&progress===receipt.after&&count===oldCount+1){
            const id=next.revealed[count-1];
            if(id){
                this.finishPuzzleFlight(false);
                this.showPuzzleState({...next,revealed:next.revealed.filter(piece=>piece!==id)});
                if(this.startPuzzleFlight(id))return;
            }
        }
        this.showPuzzleState(next);`;
 s=once(s,old,next,'first-win exact piece and state updates');
 s=once(s,'        this.game.destroy();','        this.finishPuzzleFlight(false);\n        this.game.destroy();','dispose flight');
 return s;
}
export function patchGame(s){
 if(s.includes(marker))return s;
 assert.ok(s.includes('AUTHOR_VICTORY_MOTION_V1'),'prior victory motion required');
 s='// '+marker+'\nimport { notePuzzleWin } from "../ui/PuzzleRevealTicket";\nimport { completedCount as puzzleCompletedCount } from "../match3/Campaign";\n'+s;
 s=once(s,'        const reward = this.attempt ? economy.finish(this.attempt, won,','        const puzzleCountBefore = puzzleCompletedCount();\n        const reward = this.attempt ? economy.finish(this.attempt, won,','count before existing settlement');
 s=once(s,'        if (won) unlockAfter(spec.id);','        if (won) {\n            unlockAfter(spec.id);\n            notePuzzleWin(puzzleCountBefore,puzzleCompletedCount(),spec.id);\n        }','presentation ticket after existing unlock');
 return s;
}
const target=[
 ['public/atlantis-j-review/atlantis-home.mjs',patchRenderer],
 ['src/ui/AtlantisLiveHome.ts',patchAdapter],
 ['src/screens/GameScreen.ts',patchGame],
];
const result=target.map(([name,patch])=>{const p=path.join(root,name),s=patch(fs.readFileSync(p,'utf8'));assert.equal(patch(s),s);return [p,s]});
const fingerprint=f=>createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex');
const frozen=['src/match3/Campaign.ts','src/match3/CampaignProgress.ts','src/match3/Economy.ts','public/atlantis-j-review/layout.json'].filter(f=>fs.existsSync(path.join(root,f)));
const hashes=frozen.map(fingerprint);
for(const [p,s] of result)fs.writeFileSync(p,s);
for(const f of ['PuzzleRevealTicket.ts','PuzzleRevealMotion.ts'])fs.writeFileSync(path.join(root,'src/ui',f),read(f));
const pkgPath=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath,'utf8'));
if(!pkg.scripts['test:build-output'].includes('author-puzzle-reveal-live-output.mjs')){
 pkg.scripts['test:build-output']+=' && node scripts/author-puzzle-reveal-live-output.mjs';
 fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');
}
fs.writeFileSync(path.join(root,'scripts/author-puzzle-reveal-live-output.mjs'),read('live-output.mjs'));
assert.deepEqual(frozen.map(fingerprint),hashes,'authoritative gameplay and original masks unchanged');
console.log('Author Puzzle Reveal: registered art, one-shot first-win ticket, isolated sprite flight.');

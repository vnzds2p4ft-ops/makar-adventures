// Picture Complete 1.0: after the actual final puzzle locks in place.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';import {createHash} from 'node:crypto';
const root=path.resolve(process.argv[2]||'puzzling-potions');
const runtime=process.env.PICTURE_COMPLETE_RUNTIME||fileURLToPath(new URL('./author-picture-complete-v1/',import.meta.url));
const marker='AUTHOR_PICTURE_COMPLETE_V1';
const read=f=>fs.readFileSync(path.join(runtime,f),'utf8');
const once=(s,a,b,label)=>{assert.equal(s.split(a).length,2,'Picture complete anchor: '+label);return s.replace(a,b);};
export function patchRenderer(s){
 if(s.includes(marker))return s;
 assert.ok(s.includes('AUTHOR_PUZZLE_REVEAL_V1'));
 s='// '+marker+'\n'+s;
 s=once(s,' function capturePuzzlePiece(id){',read('badge.txt')+'\n function capturePuzzlePiece(id){','badge from approved scene art');
 s=once(s,'hitBoxes,capturePuzzlePiece,getState:','hitBoxes,capturePuzzlePiece,completionPictureArt,getState:','runtime badge API');
 return s;
}
export function patchAdapter(s){
 if(s.includes(marker))return s;
 assert.ok(s.includes('AUTHOR_PUZZLE_REVEAL_V1'));
 s='// '+marker+'\nimport { pictureCompletePose, pictureCompleteSparks } from "./PictureCompleteMotion";\n'+s;
 s=once(s,'capturePuzzlePiece:(id:number)=>({canvas:HTMLCanvasElement}&PieceTarget)|null;destroy:()=>void','capturePuzzlePiece:(id:number)=>({canvas:HTMLCanvasElement}&PieceTarget)|null;completionPictureArt:(lang:string)=>{badge:HTMLCanvasElement;glow:HTMLCanvasElement;bounds:{x:number;y:number;width:number;height:number}}|null;destroy:()=>void','completion API');
 s=once(s,'    private puzzleViewH=844;','    private puzzleViewH=844;\n'+read('completion-methods.txt'),'completion lifecycle');
 s=once(s,'private puzzleFlight?:{id:number;', 'private puzzleFlight?:{id:number;completesPicture:boolean;','completion receipt');
 s=once(s,'private startPuzzleFlight(id:number){','private startPuzzleFlight(id:number,completesPicture=false){','final piece flag');
 s=once(s,'const f={id,sprite,sparkles,texture,target,','const f={id,completesPicture,sprite,sparkles,texture,target,','final piece instance');
 s=once(s,'if(p.done){this.finishPuzzleFlight(false);return;}','if(p.done){this.finishPuzzleFlight(false);if(f.completesPicture)this.startPictureCompletion();return;}','play after exact slot placement');
 s=once(s,'this.finishPuzzleFlight();this.puzzleViewW=w;','this.finishPuzzleFlight();this.stopPictureCompletion();this.puzzleViewW=w;','resize cleanup');
 s=once(s,'        this.latestPuzzleState=next;','        this.latestPuzzleState=next;\n        if(count!==25)this.stopPictureCompletion();','reset cleanup');
 s=once(s,'                if(this.startPuzzleFlight(id))return;','                if(this.startPuzzleFlight(id,count===25))return;\n                if(count===25){this.showPuzzleState(next);this.startPictureCompletion();return;}','static/reduced final reveal still celebrates once');
 s=once(s,'        this.finishPuzzleFlight(false);\n        this.game.destroy();','        this.finishPuzzleFlight(false);\n        this.stopPictureCompletion();\n        this.game.destroy();','destroy cleanup');
 return s;
}
const targets=[['public/atlantis-j-review/atlantis-home.mjs',patchRenderer],['src/ui/AtlantisLiveHome.ts',patchAdapter]];
const values=targets.map(([name,patch])=>{const p=path.join(root,name),s=patch(fs.readFileSync(p,'utf8'));assert.equal(patch(s),s);return [p,s];});
const frozen=['src/match3/Campaign.ts','src/match3/CampaignProgress.ts','src/match3/Economy.ts','src/screens/GameScreen.ts','src/ui/PuzzleRevealTicket.ts','public/atlantis-j-review/layout.json'].filter(f=>fs.existsSync(path.join(root,f)));
const fingerprint=f=>createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex'),before=frozen.map(fingerprint);
for(const [p,s] of values)fs.writeFileSync(p,s);
fs.writeFileSync(path.join(root,'src/ui/PictureCompleteMotion.ts'),read('PictureCompleteMotion.ts'));
const pkgPath=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath,'utf8'));
assert.ok(pkg.scripts['test:build-output'].includes('author-puzzle-reveal-live-output.mjs'));
if(!pkg.scripts['test:build-output'].includes('author-picture-complete-live-output.mjs')){
 pkg.scripts['test:build-output']+=' && node scripts/author-picture-complete-live-output.mjs';
 fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');
}
fs.writeFileSync(path.join(root,'scripts/author-picture-complete-live-output.mjs'),read('live-output.mjs'));
assert.deepEqual(frozen.map(fingerprint),before,'gameplay, prior receipt and original masks unchanged');
console.log('Picture Complete 1.0: one-shot final registered piece celebration; unchanged progression.');

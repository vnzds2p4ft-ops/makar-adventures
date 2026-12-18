import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=process.argv[2]||'puzzling-potions';
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const write=(p,s)=>fs.writeFileSync(path.join(root,p),s);
function patch(file,marker,edits){
 let s=read(file);
 if(s.includes(marker))return;
 for(const [oldPart,newPart] of edits){
  assert.equal(s.split(oldPart).length,2,file+' anchor: '+oldPart.slice(0,120));
  s=s.replace(oldPart,()=>newPart);
 }
 write(file,s);
}
// A reset invalidates the active worker even if its old awaited tween returns
// after the next level has already started a new queue.
patch('src/utils/asyncUtils.ts','private generation = 0;',[
 ['private processing = false;','private processing = false;\n    private generation = 0;'],
 [`        this.processing = true;
        while (this.queue.length) {
            if (this.paused) {
                await waitFor(0.1);
            } else {
                const fn = this.queue.shift();
                if (fn) await fn();
            }
        }
        this.processing = false;`,`        const generation = this.generation;
        this.processing = true;
        try {
            while (generation === this.generation && this.queue.length) {
                if (this.paused) {
                    await waitFor(0.1);
                } else {
                    const fn = this.queue.shift();
                    if (fn) await fn();
                }
            }
        } finally {
            if (generation === this.generation) this.processing = false;
        }`],
 ['public clear() {\n        this.queue.length = 0;','public clear() {\n        this.generation += 1;\n        this.queue.length = 0;']
]);
// The active gravity callback itself may be awaiting an obstacle transfer.
// Old callbacks must never refill a new board after that await.
patch('src/match3/Match3Process.ts','const roundEpoch = this.match3.board.getAnimationEpoch();',[
 ['private async runProcessRound() {','private async runProcessRound() {\n        const roundEpoch = this.match3.board.getAnimationEpoch();'],
 ['if (!this.processing || !this.match3.isPlaying()) return;\n            // Mutate both grids','if (!this.processing || !this.match3.isPlaying() || roundEpoch !== this.match3.board.getAnimationEpoch()) return;\n            // Mutate both grids']
]);
// Do not iterate a handler array that has been reset/repopulated by a new level.
patch('src/match3/Match3Special.ts','const triggerEpoch = this.match3.board.getAnimationEpoch();',[
 [`        if (!this.isSpecial(pieceType)) return;
        for (const special of this.specialHandlers) {
            await special.trigger(pieceType, position);
        }`,`        if (!this.isSpecial(pieceType)) return;
        const triggerEpoch = this.match3.board.getAnimationEpoch();
        for (const special of this.specialHandlers) {
            if (triggerEpoch !== this.match3.board.getAnimationEpoch()) return;
            await special.trigger(pieceType, position);
        }`]
]);
// Resolution of a cancelled/superseded tween must not unlock a newer fall.
patch('src/match3/Match3Piece.ts','private fallAnimationId = 0;',[
 ['private animationVersion = 0;','private animationVersion = 0;\n    private fallAnimationId = 0;'],
 [`    public async animateFall(x: number, y: number) {
        this.lock();`,`    public async animateFall(x: number, y: number) {
        const fallId = ++this.fallAnimationId;
        this.lock();`],
 ['if (version !== this.animationVersion) return;\n        this.fallTargetY = undefined;','if (version !== this.animationVersion || fallId !== this.fallAnimationId) return;\n        this.fallTargetY = undefined;']
]);
execFileSync(process.execPath,[fileURLToPath(new URL('./cascade-session-regression.mjs',import.meta.url)),root],{stdio:'inherit'});
console.log('Cascade stability: reset-safe queue, guarded gravity and bonus dispatch, current fall owns unlock. Original timing and game rules retained.');

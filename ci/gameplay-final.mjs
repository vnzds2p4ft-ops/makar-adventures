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
// Every group containing a point includes a line of 3 or a 2x2 square
// containing that point. Gold extensions belong to a line, as do 2x3/3x2
// rectangles. This cheap predicate never determines bonus type or ranking.
patch('src/match3/Match3Utility.ts','export function match3HasLocalPattern(',[
 ['export function match3GetMatches(grid: Match3Grid, filter?: Match3Position[], matchSize = 3, commonTypes?: Match3Type[]) {',`/** Exact existence check for a common match containing one cell. */
export function match3HasLocalPattern(grid: Match3Grid, p: Match3Position, commonTypes: Match3Type[]): boolean {
    const r=p.row, c=p.column, t=grid[r]?.[c];
    if (!t || t < 0 || !commonTypes.includes(t)) return false;
    if ((grid[r]?.[c-2]===t && grid[r]?.[c-1]===t) ||
        (grid[r]?.[c-1]===t && grid[r]?.[c+1]===t) ||
        (grid[r]?.[c+1]===t && grid[r]?.[c+2]===t) ||
        (grid[r-2]?.[c]===t && grid[r-1]?.[c]===t) ||
        (grid[r-1]?.[c]===t && grid[r+1]?.[c]===t) ||
        (grid[r+1]?.[c]===t && grid[r+2]?.[c]===t)) return true;
    for (let dr=-1;dr<=1;dr+=2) for (let dc=-1;dc<=1;dc+=2) {
        if (grid[r+dr]?.[c]===t && grid[r]?.[c+dc]===t && grid[r+dr]?.[c+dc]===t) return true;
    }
    return false;
}

export function match3GetMatches(grid: Match3Grid, filter?: Match3Position[], matchSize = 3, commonTypes?: Match3Type[]) {`]
]);
patch('src/match3/BoardRecovery.ts','const valid = match3HasLocalPattern(',[
 ['match3GetMatches, match3SwapPieces, type Match3Grid','match3GetMatches, match3HasLocalPattern, match3SwapPieces, type Match3Grid'],
 ['const valid = match3GetMatches(copy,[a,b],3,common).length > 0;','const valid = match3HasLocalPattern(copy,a,common) || match3HasLocalPattern(copy,b,common);']
]);
patch('src/match3/SmartHints.ts','if (!match3HasLocalPattern(copy,a,common)',[
 ['match3GetGroups, match3IncludesPosition','match3GetGroups, match3HasLocalPattern, match3IncludesPosition'],
 ['            match3SwapPieces(copy,a,b);\n            const groups=match3GetGroups(copy,common)',`            match3SwapPieces(copy,a,b);
            if (!match3HasLocalPattern(copy,a,common) && !match3HasLocalPattern(copy,b,common)) {
                match3SwapPieces(copy,a,b);
                continue;
            }
            const groups=match3GetGroups(copy,common)`]
]);
patch('src/match3/Match3Board.ts','const candidatePiece = this.getPieceByPosition(position);',[
 ['            if (this.getTypeByPosition(position) === type && !this.getPieceByPosition(position)?.isLocked() && this.getPieceByPosition(position)) targets.push(position);',`            if (this.getTypeByPosition(position) !== type) continue;
            const candidatePiece = this.getPieceByPosition(position);
            if (candidatePiece && !candidatePiece.isLocked()) targets.push(position);`]
]);
// At screen teardown destroy only the VFX-owned canvas textures and detached
// sprites. Never destroy shared game atlas textures or active actors.
patch('src/ui/GameEffects.ts','public releaseIdleResources() {',[
 ['    public pauseGoalFlights(paused: boolean) {',`    /** Release this screen's private canvas textures and detached visual sprites. */
    public releaseIdleResources() {
        for (const sprite of this.spritePool) {
            if (!sprite.destroyed) sprite.destroy();
        }
        this.spritePool.length = 0;
        const glow = this.glowTexture, smoke = this.smokeTexture;
        this.glowTexture = this.smokeTexture = undefined;
        if (glow) glow.destroy(true);
        if (smoke && smoke !== glow) smoke.destroy(true);
    }

    public pauseGoalFlights(paused: boolean) {`]
]);
patch('src/screens/GameScreen.ts','this.vfx.releaseIdleResources();',[
 ['        this.obstacles.reset([]);\n        this.match3.reset();\n    }','        this.obstacles.reset([]);\n        this.match3.reset();\n        this.vfx.releaseIdleResources();\n    }']
]);
execFileSync(process.execPath,[fileURLToPath(new URL('./gameplay-final-regression.mjs',import.meta.url)),root],{stdio:'inherit'});
console.log('Gameplay Final 1.0: local match prefilter, single sphere lookup, private VFX resource teardown. Match rules, hints, timing, visuals unchanged.');

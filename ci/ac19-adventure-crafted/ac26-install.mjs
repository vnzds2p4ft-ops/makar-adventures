// AC.26 — turn remaining moves into a real two-phase finale, then stop.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../../puzzling-potions'),src=path.join(here,'ac26-source');
const source=name=>fs.readFileSync(path.join(src,name),'utf8');
const edit=(file,from,to)=>{
 const p=path.join(root,file),text=fs.readFileSync(p,'utf8');
 if(text.includes(to))return;
 if(text.split(from).length!==2)throw Error('AC.26 anchor '+file+' '+from);
 fs.writeFileSync(p,text.replace(from,()=>to));
};
const screen='src/screens/GameScreen.ts',process='src/match3/Match3Process.ts',board='src/match3/Match3Board.ts';
fs.copyFileSync(path.join(src,'VictoryFinale26.ts'),path.join(root,'src/match3/VictoryFinale26.ts'));
edit(process,"import { runGrandFinale } from './GrandFinale';","import { planVictoryCharges, runVictoryFinale26, type FinaleCharge } from './VictoryFinale26';");
{
 const p=path.join(root,process),text=fs.readFileSync(p,'utf8');
 const next=source('process-method.txt');
 if(!text.includes(next)){
  const start=text.indexOf('    public async celebrateVictory('),end=text.indexOf('    /** A forming bonus holds only',start);
  if(start<0 || end<0 || !(/runGrandFinale\(\{|runVictoryFinale26\(\{/.test(text.slice(start,end))))throw Error('AC.26 prior finale method');
  fs.writeFileSync(p,text.slice(0,start)+next+text.slice(end));
 }
}
edit(board,'        deviceOrigin?: { x: number; y: number },\n    ) {','        deviceOrigin?: { x: number; y: number },\n        finaleFlight = false,\n    ) {');
edit(board,'        } else await piece.animateSpawn(deviceOrigin);',`        } else if (finaleFlight && deviceOrigin && special) {
            // Both layers share board coordinates. The flight starts outside
            // the board mask; return the same real sprite on landing.
            const epoch = this.animationEpoch;
            this.formationLayer.addChild(piece);
            try { await piece.animateSpawn(deviceOrigin); }
            finally {
                if (epoch===this.animationEpoch && this.pieces.includes(piece)) this.piecesContainer.addChild(piece);
            }
        } else await piece.animateSpawn(deviceOrigin);`);
edit(board,'    /**\n     * Pop a list of pieces all together',source('held-method.txt')+'    /**\n     * Pop a list of pieces all together');
edit(screen,"import { surfaceTile44 } from '../ui/SurfaceLighting44';","import { surfaceTile44 } from '../ui/SurfaceLighting44';\nimport { approvedBonusAlias } from '../ui/BonusArt214';\nimport type { FinaleCharge } from '../match3/VictoryFinale26';");
edit(screen,'    private victoryHasMotion = false;','    private finaleMoves?: number;\n    private victoryHasMotion = false;');
edit(screen,'    private clearVictory() {\n        this.opensJungle = false;','    private clearVictory() {\n        this.finaleMoves = undefined;\n        this.opensJungle = false;');
edit(screen,'        this.movesLabel.text = this.level.moves;','        this.movesLabel.text = this.finaleMoves ?? this.level.moves;');
edit(screen,'    private async showVictory(level: number, grade: number, coins: number | undefined) {',source('screen-overflow.txt')+'    private async showVictory(level: number, grade: number, coins: number | undefined) {');
edit(screen,'            await this.match3.process.celebrateVictory(active);',`            this.clearMoveCountdown();
            this.finaleMoves = this.level.moves;
            this.updateHud();
            await this.match3.process.celebrateVictory(
                active,
                this.level.moves,
                left => { if (active()) { this.finaleMoves = left; this.updateHud(); } },
                () => this.match3.board.piecesContainer.toLocal(this.movesLabel.getGlobalPosition()),
                (charge,live) => this.flyFinaleOverflow(charge,live),
            );
            if (active()) this.obstaclesV2.adapter.finish();`);
edit(screen,"        if (!active()) return;\n        this.comboLabel.text = '';","        if (!active()) return;\n        this.finaleMoves = 0;\n        this.updateHud();\n        this.comboLabel.text = '';");
fs.copyFileSync(path.join(src,'ac26-finale-regression.cjs'),path.join(root,'scripts/ac26-finale-regression.cjs'));
// Keep the existing source-contract test, alongside the new runtime suite.
// The source still calls the real popPiece and saves before victory; only the
// old bounded-cascade runner is no longer used by Match3Process.
const pkg=path.join(root,'package.json'),p=fs.readFileSync(pkg,'utf8'),marker='node scripts/ac26-finale-regression.cjs && ';
if(!JSON.parse(p).scripts.prebuild.includes(marker)){
 const next=p.replace(/("prebuild"\s*:\s*")/,('$1'+marker));
 if(next===p||!JSON.parse(next).scripts.prebuild.startsWith(marker))throw Error('AC.26 missing prebuild hook');
 fs.writeFileSync(pkg,next);
}
console.log('AC.26: countdown flights, existing/new bonus volleys, one ordinary refill, no post-win match processing.');

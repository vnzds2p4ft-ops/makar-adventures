import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=process.argv[2]||'puzzling-potions';
const read=p=>fs.readFileSync(path.join(root,'src',p),'utf8');
const write=(p,s)=>fs.writeFileSync(path.join(root,'src',p),s);
const once=(s,a,b)=>{if(s.split(a).length!==2)throw Error('Obstacle audit anchor mismatch: '+a.slice(0,120));return s.replace(a,()=>b);};
let actions=read('match3/Match3Actions.ts');
if(!actions.includes('const accepted = await this.swapPieces(pieceA, pieceB);')){
    actions=once(actions,'await this.swapPieces(pieceA, pieceB);\n            if (epoch === board.getAnimationEpoch()) this.match3.process.start();','const accepted = await this.swapPieces(pieceA, pieceB);\n            if (accepted && epoch === board.getAnimationEpoch()) this.match3.process.start();');
    const from=actions.indexOf('    private async swapPieces(');
    const to=actions.indexOf('    /** Resolve the match made by the exchanged common chip',from);
    if(from<0||to<0)throw Error('Obstacle audit swap body unavailable');
    let swap=actions.slice(from,to);
    swap=once(swap,'if (epoch !== board.getAnimationEpoch()) return;','if (epoch !== board.getAnimationEpoch()) return false;');
    const end=swap.lastIndexOf('    }');
    if(end<0)throw Error('Obstacle audit swap body incomplete');
    swap=swap.slice(0,end)+'        return valid && epoch === board.getAnimationEpoch();\n'+swap.slice(end);
    actions=actions.slice(0,from)+swap+actions.slice(to);
    write('match3/Match3Actions.ts',actions);
}
let layer=read('ui/ObstacleLayer.ts');
if(!layer.includes('public finishHoneyMove()')){
    // Honey must use the complete sequence, not just its first gravity wave.
    // Run this before releasing the optional freeze zone so it still protects
    // the cells throughout the move on which the player used it.
    const old=`        const honey = this.state.spreadHoney(board.grid.length,board.columns,p=>board.grid[p.row]?.[p.column]>=0,p=>!this.freeze.contains(p));
        if (honey) this.draw(honey);`;
    layer=once(layer,old,'');
    layer=once(layer,'    private cancelTransition(art: Container) {',`    public finishHoneyMove() {
        const board = this.board;
        const honey = this.state.spreadHoney(board.grid.length,board.columns,p=>board.grid[p.row]?.[p.column]>=0,p=>!this.freeze.contains(p));
        if (honey) this.draw(honey);
    }
    private cancelTransition(art: Container) {`);
    write('ui/ObstacleLayer.ts',layer);
}
let screen=read('screens/GameScreen.ts');
if(!screen.includes('this.obstacles.finishHoneyMove();')){
    screen=once(screen,'private onProcessComplete() {\n        this.obstacles.finishFreezeMove();','private onProcessComplete() {\n        this.obstacles.finishHoneyMove();\n        this.obstacles.finishFreezeMove();');
    write('screens/GameScreen.ts',screen);
}
execFileSync(process.execPath,[fileURLToPath(new URL('./obstacle-regression-v1.mjs',import.meta.url)),root],{stdio:'inherit'});
console.log('Obstacle audit: invalid swaps do not advance devices; honey uses the completed sequence.');

import fs from 'node:fs';
const root='ci/gameplay-integration-v2',base='puzzling-potions/src/match3/',marker='// MAKAR_GAMEPLAY_INTEGRATION_QA_V2';
function edit(file,update) {
    const path=base+file;let s=fs.readFileSync(path,'utf8');if(s.includes(marker))return;
    s=update(s);fs.writeFileSync(path,marker+'\n'+s);
}
function replace(source,from,to,count=1) {
    const re=new RegExp(from.source,'g'),hits=[...source.matchAll(re)];
    if(hits.length!==count)throw Error('Gameplay Integration QA V2 patch mismatch '+from+' ('+hits.length+')');
    return source.replace(re,to);
}
edit('Match3Piece.ts',s=>{
    const start=s.indexOf('    public async animateFall('),end=s.indexOf('    /** Anticipation:',start);
    if(start<0||end<0)throw Error('QA V2 fall method missing');
    let block=s.slice(start,end);
    block=replace(block,/        reveal\(\);\s*if \(ready\)/,'        try {\n        reveal();\n        if (ready)');
    block=replace(block,/        this\.updateShadow\(\);\s*this\.unlock\(\);\s*\}/, `        this.updateShadow();
        this.unlock();
        } catch (error) {
            // Logical gravity has already committed the destination. A failed
            // presentation must not leave a live chip between cells or locked.
            // Never touch a pooled/restarted piece owned by another animation.
            if (version !== this.animationVersion || fallId !== this.fallAnimationId) return;
            console.warn('[Match3] Fall presentation fallback', error);
            resolveAndKillTweens(this.position);
            this.position.set(x, y);
            if (track?.entryY !== undefined) this.alpha = 1;
            this.stopBirth();
            this.resetFeel();
            this.fallTargetY = undefined;
            this.updateShadow();
            this.unlock();
        }
    }`);
    return s.slice(0,start)+block+s.slice(end);
});
edit('Match3Process.ts',s=>{
    s=replace(s,/await Promise\.all\(columns\.map\(\(c\) => this\.fallAndRefill\(c\)\)\);/,'await this.drainFallTasks(columns.map((c) => this.fallAndRefill(c)));');
    const start=s.indexOf('    private async applyGravity('),end=s.indexOf('    /** Check the grid',start);
    if(start<0||end<0)throw Error('QA V2 gravity methods missing');
    const block=replace(s.slice(start,end),/await Promise\.all\(animPromises\);/,'await this.drainFallTasks(animPromises);',2);
    return s.slice(0,start)+`    /** A failed sprite must not release its column while a sibling still lands. */
    private async drainFallTasks(tasks: Promise<unknown>[]) {
        const results = await Promise.allSettled(tasks);
        const failed = results.find((result) => result.status === 'rejected');
        if (failed?.status === 'rejected') throw failed.reason;
    }

`+block+s.slice(end);
});
fs.copyFileSync(root+'/regression.cjs','puzzling-potions/scripts/gameplay-integration-v2-regression.cjs');
const path='puzzling-potions/package.json',pkg=JSON.parse(fs.readFileSync(path,'utf8')),cmd='node scripts/gameplay-integration-v2-regression.cjs';
if(!pkg.scripts.prebuild.includes(cmd)){pkg.scripts.prebuild=cmd+' && '+pkg.scripts.prebuild;pkg.scripts['test:gameplay-integration-v2']=cmd;fs.writeFileSync(path,JSON.stringify(pkg,null,2)+'\n');}
console.log('Gameplay Integration QA V2: safe fall presentation fallback, sibling drain, current V4 fixtures.');

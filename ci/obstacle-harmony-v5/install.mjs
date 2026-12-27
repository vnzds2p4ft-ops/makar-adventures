import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_OBSTACLE_HARMONY_V53',pending=new Map();
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
function once(s,old,next,label){assert.equal(s.split(old).length,2,'Obstacle Harmony 5.3 source mismatch: '+label);return s.replace(old,()=>next);}
function edit(p,fn){const s=read(p);if(!s.includes(marker))pending.set(p,marker+'\n'+fn(s));}
edit('src/ui/ObstacleLayer.ts',s=>{
 s=once(s,"import { HarmonyWrapRelease, harmonyCrate, harmonyLock, harmonyWrap, harmonySprite } from './ObstacleHarmonyV4';","import { HarmonyWrapRelease, harmonyCrate, harmonyLock, harmonyWrap, harmonySprite } from './ObstacleHarmonyV4';\nimport { OrganicFall53, harmony5Texture, harmony5Sprite, isOrganicKind } from './ObstacleHarmonyV5';",'render import');
 s=once(s,'    private readonly harmonyFx = new HarmonyWrapRelease(this.obstacleEffects);','    private readonly harmonyFx = new HarmonyWrapRelease(this.obstacleEffects);\n    private readonly organicFx = new OrganicFall53(this.obstacleEffects);','bounded owned fragments');
 s=once(s,"    public override destroy(options?: Parameters<Container['destroy']>[0]) {\n        this.harmonyFx.clear();","    public override destroy(options?: Parameters<Container['destroy']>[0]) {\n        this.organicFx.clear();\n        this.harmonyFx.clear();",'destroy');
 s=once(s,'    reset(items: ObstacleSpec[]) {\n        this.harmonyFx.clear();','    reset(items: ObstacleSpec[]) {\n        this.organicFx.clear();\n        this.harmonyFx.clear();','reset');
 s=once(s,'    public refreshHarmonyArt() {',`    public refreshHarmony5Art() {
        for (const o of this.state.cells) {
            if (!harmony5Texture(o.kind, o.hp)) continue;
            const key=this.key(o), old=this.markers.get(key);
            if(old){this.cancelTransition(old);this.markers.delete(key);old.destroy({children:true});}
            this.draw(o);
        }
    }
    public refreshHarmonyArt() {`,'live preload refresh');
 s=once(s,"            if (o.kind === 'shell' && shellTexture()) {",`            if (isOrganicKind(o.kind) && harmony5Texture(o.kind, o.hp+1)) {
                const oldHp=mark ? (this.markerHp.get(mark) ?? o.hp+1):o.hp+1;
                if(mark)mark.destroy({children:true});
                if(o.hp>0)this.draw(o);
                if(mark&&!reducedEffects()){
                    const at=this.board.getViewPositionByGridPosition(o);
                    const tile=this.board.tileSize;
                    const last=this.board.getViewPositionByGridPosition({row:this.board.grid.length-1,column:o.column});
                    this.organicFx.start(o.kind,oldHp,at.x,at.y,tile,last.y+tile*.5);
                }
                // Existing state already consumed exactly one hit; no generic flying debris.
                continue;
            }
            if (o.kind === 'shell' && shellTexture()) {`,'natural downward organic destruction');
 s=once(s,'        if(o.kind===\'crate\'&&harmonyCrate(o.hp))piece.visible=o.hp<3;',`        if(o.kind==='crate'&&harmonyCrate(o.hp))piece.visible=o.hp<3;
        if(isOrganicKind(o.kind)&&harmony5Texture(o.kind,o.hp))piece.visible=o.hp<3;`,'full cover then genuine same-carrier reveal');
 s=once(s,'        if (reducedEffects()) { this.harmonyFx.clear(); this.shellHoneyFx.clear(); this.vineFx.clear(); this.iceFx.clear(); }\n        else { this.harmonyFx.tick(dt); this.shellHoneyFx.tick(dt); this.vineFx.tick(dt); this.iceFx.tick(dt); }',`        if (reducedEffects()) { this.organicFx.clear(); this.harmonyFx.clear(); this.shellHoneyFx.clear(); this.vineFx.clear(); this.iceFx.clear(); }
        else { this.organicFx.tick(dt); this.harmonyFx.tick(dt); this.shellHoneyFx.tick(dt); this.vineFx.tick(dt); this.iceFx.tick(dt); }`,'animation tick and reduced effects');
 s=once(s,'        const fitted=wrap??solid;',`        const organic=harmony5Texture(o.kind,o.hp);
        if(organic){
            const icon=harmony5Sprite(organic,s);
            this.markerHp.set(c,o.hp);this.coverPiece(o);c.addChild(icon);
            this.addChildAt(c,this.getChildIndex(this.obstacleEffects));this.markers.set(this.key(o),c);return c;
        }
        const fitted=wrap??solid;`,'exact registered matte art, independent of legacy strip');
 return s;
});
edit('src/screens/GameScreen.ts',s=>{
 s=once(s,"import { loadObstacleHarmonyArt, harmonyGoal, type HarmonyKind } from '../ui/ObstacleHarmonyV4';","import { loadObstacleHarmonyArt, harmonyGoal, type HarmonyKind } from '../ui/ObstacleHarmonyV4';\nimport { loadHarmony5Art, harmony5Texture, isHarmony5Kind, type Harmony5Kind } from '../ui/ObstacleHarmonyV5';",'screen preload');
 s=once(s,'        const harmonyKinds=new Set<HarmonyKind>();',`        const harmony5Kinds=new Set<Harmony5Kind>();
        for(const o of this.level.spec.obstacles)if(isHarmony5Kind(o.kind))harmony5Kinds.add(o.kind);
        const harmony5Loading=harmony5Kinds.size?loadHarmony5Art([...harmony5Kinds]):undefined;
        const harmonyKinds=new Set<HarmonyKind>();`,'only load present families');
 return once(s,'        setCuePause(false);\n        void playCampaignMusic(this.level.spec.id);',`        if(harmony5Loading){
            await harmony5Loading;this.obstacles.refreshHarmony5Art();
            this.level.spec.goals.forEach((goal,i)=>{
                const tex=goal.name.startsWith('obstacle-')?harmony5Texture(goal.name.slice(9),3):undefined;
                if(tex&&this.goalIcons[i]){
                    this.goalIcons[i].texture=tex;this.fitGoalIcon(i,goalSlot(i,this.level.spec.goals.length).size*.79);
                }
            });
        }
        setCuePause(false);
        void playCampaignMusic(this.level.spec.id);`,'refresh goals and field before entrance');
});
edit('scripts/ac2405-obstacle-impact-regression.cjs',s=>{
 s=once(s,'const board={tileSize:50,getViewPositionByGridPosition:', 'const board={tileSize:50,grid:Array.from({length:9},()=>Array(7).fill(1)),getViewPositionByGridPosition:','test board geometry');
 return once(s,'})().catch(e=>{console.error(e);process.exitCode=1;});',fs.readFileSync(path.join(here,'legacy-tests.txt'),'utf8')+'\n})().catch(e=>{console.error(e);process.exitCode=1;});','actual obstacle layer tests');
});
const manifest=JSON.parse(fs.readFileSync(path.join(here,'manifest.json'),'utf8'));
for(const [name,meta] of Object.entries(manifest.assets)){
 const b=fs.readFileSync(path.join(here,name));
 assert.equal(createHash('sha256').update(b).digest('hex'),meta.sha256,name);
 assert.equal(b.length,meta.bytes);
 assert.equal(b.subarray(0,4).toString(),'RIFF');assert.equal(b.subarray(8,12).toString(),'WEBP');
 assert.equal(b.subarray(12,16).toString(),'VP8L');assert.equal(b[20],0x2f);
 const bits=b.readUInt32LE(21);assert.equal((bits&0x3fff)+1,meta.width);assert.equal(((bits>>>14)&0x3fff)+1,meta.height);assert(bits&(1<<28));
 pending.set('public/adventure-crafted/obstacle-harmony-v5/'+name,b);
}
for(const [dest,src] of [
 ['src/ui/ObstacleHarmonyV5.ts','ObstacleHarmonyV5.ts'],
 ['public/adventure-crafted/obstacle-harmony-v5/manifest.json','manifest.json'],
 ['scripts/obstacle-harmony-v5-regression.cjs','obstacle-harmony-v5-regression.cjs']
])pending.set(dest,fs.readFileSync(path.join(here,src)));
const pkg=JSON.parse(read('package.json'));
for(const [key,cmd] of [['prebuild','node scripts/obstacle-harmony-v5-regression.cjs'],['test:build-output','node scripts/obstacle-harmony-v5-regression.cjs --dist']]){
 if(!pkg.scripts[key].includes(cmd))pkg.scripts[key]=cmd+' && '+pkg.scripts[key];
}
pending.set('package.json',JSON.stringify(pkg,null,2)+'\n');
for(const [p,b] of pending){fs.mkdirSync(path.dirname(path.join(root,p)),{recursive:true});fs.writeFileSync(path.join(root,p),b);}
console.log('Obstacle Harmony 5.3 installed: three stone, flower and shrub stages; full-cell covers; real-carrier reveal; falling organic pieces; unchanged HP, hits and generator.');

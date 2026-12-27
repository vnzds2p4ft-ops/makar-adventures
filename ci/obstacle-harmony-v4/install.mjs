import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_OBSTACLE_HARMONY_V4', pending=new Map();
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
function once(s,old,next,label){assert.equal(s.split(old).length,2,'Obstacle Harmony V4 source mismatch: '+label);return s.replace(old,()=>next);}
function edit(p,fn){const s=read(p);if(!s.includes(marker))pending.set(p,marker+'\n'+fn(s));}
edit('src/ui/ObstacleLayer.ts',s=>{
 s=once(s,"import { VineReleaseV2, vineOverlayTexture } from './VineProductionV2';","import { VineReleaseV2, vineOverlayTexture } from './VineProductionV2';\nimport { HarmonyWrapRelease, harmonyCrate, harmonyLock, harmonyWrap, harmonySprite } from './ObstacleHarmonyV4';",'2D art');
 s=once(s,'    private readonly vineFx = new VineReleaseV2(this.obstacleEffects);','    private readonly vineFx = new VineReleaseV2(this.obstacleEffects);\n    private readonly harmonyFx = new HarmonyWrapRelease(this.obstacleEffects);','fitted release lifecycle');
 s=once(s,"    public override destroy(options?: Parameters<Container['destroy']>[0]) {\n        this.shellHoneyFx.clear();","    public override destroy(options?: Parameters<Container['destroy']>[0]) {\n        this.harmonyFx.clear();\n        this.shellHoneyFx.clear();",'destroy');
 s=once(s,'    reset(items: ObstacleSpec[]) {\n        this.shellHoneyFx.clear();','    reset(items: ObstacleSpec[]) {\n        this.harmonyFx.clear();\n        this.shellHoneyFx.clear();','reset');
 s=once(s,'    armFreeze(p: Cell) {',`    public refreshHarmonyArt() {
        for (const o of this.state.cells) {
            if (!['crate','lock','colorLock','chain','vine'].includes(o.kind)) continue;
            const name=this.board.getPieceByPosition(o)?.name;
            const tex=o.kind==='crate'?harmonyCrate(o.hp):o.kind==='lock'||o.kind==='colorLock'?harmonyLock(o.color)
                :o.kind==='chain'||o.kind==='vine'?harmonyWrap(o.kind,o.hp,name):undefined;
            if (!tex) continue;
            const key=this.key(o),old=this.markers.get(key);
            this.harmonyFx.finish(key);this.vineFx.finish(key);
            if(old){this.cancelTransition(old);this.markers.delete(key);old.destroy({children:true});}
            this.draw(o);
        }
    }
    armFreeze(p: Cell) {`,'refresh registered markers');
 s=once(s,"            if (o.kind === 'vine') this.vineFx.finish(this.key(o));","            if (o.kind === 'vine') this.vineFx.finish(this.key(o));\n            if (o.kind === 'vine' || o.kind === 'chain') this.harmonyFx.finish(this.key(o));",'cancel rapid duplicate art');
 s=once(s,"            if (o.kind === 'vine' && vineOverlayTexture(o.hp || 1)) {",`            if (o.kind === 'vine' || o.kind === 'chain') {
                const carrier=this.board.getPieceByPosition(o), name=carrier?.name;
                const oldHp=mark ? (this.markerHp.get(mark) ?? o.hp+1):o.hp+1;
                const tex=harmonyWrap(o.kind,oldHp,name);
                if(tex&&carrier&&name){
                    if(mark)mark.destroy({children:true});
                    const next=o.hp>0?this.draw(o):undefined;
                    if(mark&&!reducedEffects()){
                        const at=this.board.getViewPositionByGridPosition(o);
                        this.harmonyFx.start(this.key(o),tex,name,at.x,at.y,this.board.tileSize,next,
                            ()=>this.board.getPieceByPosition(o)===carrier&&carrier.name===name);
                    }
                    continue;
                }
            }
            if (o.kind === 'vine' && vineOverlayTexture(o.hp || 1)) {`,'fitted release instead of old coil');
 s=once(s,'        piece.visible = showsCoveredPiece(o.kind);',`        piece.visible = showsCoveredPiece(o.kind);
        if(o.kind==='crate'&&harmonyCrate(o.hp))piece.visible=o.hp<3;
        if((o.kind==='lock'||o.kind==='colorLock')&&harmonyLock(o.color))piece.visible=false;`,'progressive reveal only when replacement art ready');
 s=once(s,'        if (reducedEffects()) { this.shellHoneyFx.clear(); this.vineFx.clear(); this.iceFx.clear(); }\n        else { this.shellHoneyFx.tick(dt); this.vineFx.tick(dt); this.iceFx.tick(dt); }',`        if (reducedEffects()) { this.harmonyFx.clear(); this.shellHoneyFx.clear(); this.vineFx.clear(); this.iceFx.clear(); }
        else { this.harmonyFx.tick(dt); this.shellHoneyFx.tick(dt); this.vineFx.tick(dt); this.iceFx.tick(dt); }`,'fitted animation tick');
 s=once(s,"        const flatShell=o.kind==='shell'?shellTexture():undefined;",`        const pieceName=this.board.getPieceByPosition(o)?.name;
        const wrap=o.kind==='vine'||o.kind==='chain'?harmonyWrap(o.kind,o.hp,pieceName):undefined;
        const solid=o.kind==='crate'?harmonyCrate(o.hp):o.kind==='lock'||o.kind==='colorLock'?harmonyLock(o.color):undefined;
        const fitted=wrap??solid;
        if(fitted){
            const icon=harmonySprite(fitted,s,wrap?pieceName:undefined);
            this.markerHp.set(c,o.hp);this.coverPiece(o);c.addChild(icon);
            this.addChildAt(c,this.getChildIndex(this.obstacleEffects));this.markers.set(this.key(o),c);return c;
        }
        const flatShell=o.kind==='shell'?shellTexture():undefined;`,'all 23 art variants');
 return s;
});
edit('src/ui/ObstaclePreviewArt2509.ts',s=>{
 s=once(s,"import { loadCrateDestructionArt } from './CrateDestructionV2';","import { loadCrateDestructionArt } from './CrateDestructionV2';\nimport { harmonyCrate } from './ObstacleHarmonyV4';",'V2 registry');
 return once(s,"    const variant = kind === 'turtle'", "    const crate=kind==='crate'&&stage>0?harmonyCrate(stage):undefined;\n    if(crate)return crate;\n    const variant = kind === 'turtle'",'V2 crate and goal');
});
edit('src/ui/ObstaclePreviewLayer2509.ts',s=>{
 s=once(s,"import { CrateDestructionV2 } from './CrateDestructionV2';","import { CrateDestructionV2 } from './CrateDestructionV2';\nimport { harmonyCrate } from './ObstacleHarmonyV4';",'V2 art visibility');
 s=once(s,'            piece.visible = !solid;',`            const crate = set.find(o=>o.kind==='crate');
            piece.visible = !solid || !!(crate&&crate.value<3&&harmonyCrate(crate.value));`,'V2 same real carrier exposed only after hit');
 s=once(s,'            const scale = (s * 1.02) / Math.max(1, texture.width, texture.height);','            const scale = (s * (o.kind===\'crate\'&&harmonyCrate(o.value)?1:1.02)) / Math.max(1, texture.width, texture.height);','V2 cell fit');
 return once(s,"sprite.y = ground || o.kind === 'iceV2' ? 0 : -s * 0.035;","sprite.y = ground || o.kind === 'iceV2' || (o.kind==='crate'&&harmonyCrate(o.value)) ? 0 : -s * 0.035;",'same registered crate position');
});
edit('src/screens/GameScreen.ts',s=>{
 s=once(s,"import { loadVineProductionArt, vineOverlayTexture } from '../ui/VineProductionV2';","import { loadVineProductionArt, vineOverlayTexture } from '../ui/VineProductionV2';\nimport { loadObstacleHarmonyArt, harmonyGoal, type HarmonyKind } from '../ui/ObstacleHarmonyV4';",'selective visual loading');
 s=once(s,'    public async show() {\n        const needsShell=',`    public async show() {
        const harmonyKinds=new Set<HarmonyKind>();
        for(const o of this.level.spec.obstacles){
            if(o.kind==='crate'||o.kind==='vine'||o.kind==='chain')harmonyKinds.add(o.kind);
            if(o.kind==='lock'||o.kind==='colorLock')harmonyKinds.add('lock');
        }
        if(this.obstaclesV2.active&&this.obstaclesV2.adapter.field.snapshot().some(o=>o.kind==='crate'))harmonyKinds.add('crate');
        const harmonyLoading=harmonyKinds.size?loadObstacleHarmonyArt([...harmonyKinds]):undefined;
        const needsShell=`,'preload only active families');
 s=once(s,'        if (this.obstaclesV2.active) {\n            await loadV2ObstacleArt','        if(harmonyLoading)await harmonyLoading;\n        if (this.obstaclesV2.active) {\n            await loadV2ObstacleArt','V2 preload before refresh');
 s=once(s,'        setCuePause(false);\n        void playCampaignMusic(this.level.spec.id);',`        if(harmonyLoading){
            await harmonyLoading;this.obstacles.refreshHarmonyArt();
            this.level.spec.goals.forEach((goal,i)=>{
                const kind=goal.name.slice(9),color=kind==='colorLock'?this.level.spec.obstacles.find(o=>o.kind==='colorLock')?.color:undefined;
                const tex=harmonyGoal(kind,color);
                if(tex&&goal.name.startsWith('obstacle-')&&this.goalIcons[i]){
                    this.goalIcons[i].texture=tex;
                    this.fitGoalIcon(i,goalSlot(i,this.level.spec.goals.length).size*.79);
                }
            });
        }
        setCuePause(false);
        void playCampaignMusic(this.level.spec.id);`,'new matched HUD goal');
 return s;
});
edit('scripts/ac2405-obstacle-impact-regression.cjs',s=>once(s,"})().catch(e=>{console.error(e);process.exitCode=1;});",fs.readFileSync(path.join(here,'legacy-tests.txt'),'utf8')+"\n})().catch(e=>{console.error(e);process.exitCode=1;});",'legacy real-layer new art audit'));
edit('scripts/ac2509-obstacle-preview-regression.cjs',s=>once(s," console.log('AC.25.09–20: '+checks+",fs.readFileSync(path.join(here,'v2-tests.txt'),'utf8')+"\n console.log('AC.25.09–20: '+checks+",'V2 real-layer new crate audit'));
const manifest=JSON.parse(fs.readFileSync(path.join(here,'manifest.json'),'utf8'));
for(const [name,meta] of Object.entries(manifest.assets)){
 const b=fs.readFileSync(path.join(here,name));
 assert.equal(createHash('sha256').update(b).digest('hex'),meta.sha256);
 assert.equal(b.length,meta.bytes);
 assert.equal(b.readUIntLE(24,3)+1,meta.width);assert.equal(b.readUIntLE(27,3)+1,meta.height);assert(b[20]&0x10);
 pending.set('public/adventure-crafted/obstacle-harmony-v4/'+name,b);
}
pending.set('src/ui/ObstacleHarmonyV4.ts',fs.readFileSync(path.join(here,'ObstacleHarmonyV4.ts')));
pending.set('public/adventure-crafted/obstacle-harmony-v4/manifest.json',fs.readFileSync(path.join(here,'manifest.json')));
pending.set('scripts/obstacle-harmony-v4-regression.cjs',fs.readFileSync(path.join(here,'obstacle-harmony-v4-regression.cjs')));
const pkg=JSON.parse(read('package.json'));
for(const [key,cmd] of [['prebuild','node scripts/obstacle-harmony-v4-regression.cjs'],['test:build-output','node scripts/obstacle-harmony-v4-regression.cjs --dist']]){
 if(!pkg.scripts[key].includes(cmd))pkg.scripts[key]=cmd+' && '+pkg.scripts[key];
}
pending.set('package.json',JSON.stringify(pkg,null,2)+'\n');
for(const [p,b] of pending){fs.mkdirSync(path.dirname(path.join(root,p)),{recursive:true});fs.writeFileSync(path.join(root,p),b);}
console.log('Obstacle Harmony 4.0 installed: 23 original 2D sprites, registered crate stages, fitted live-chip wraps and color locks.');

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_SHELL_HONEY_PRODUCTION_V1',pending=new Map();
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
function once(s,old,next,label){assert.equal(s.split(old).length,2,'Shell Honey source mismatch: '+label);return s.replace(old,()=>next);}
function edit(p,fn){const s=read(p);if(!s.includes(marker))pending.set(p,marker+'\n'+fn(s));}
edit('src/ui/ObstacleLayer.ts',s=>{
    s=once(s,"import { VineReleaseV2, vineOverlayTexture } from './VineProductionV2';","import { VineReleaseV2, vineOverlayTexture } from './VineProductionV2';\nimport { ShellHoneyFx, HoneyMaterialLayer, shellTexture, honeyTexture, honeyPairFrame, hasHoneyMaterial, SHELL_HONEY_DURATION } from './ShellHoneyProductionV1';",'production module');
    s=once(s,'    private readonly honeyArt = new Graphics();','    private readonly honeyArt = new Graphics();\n    private readonly honeyMaterialHost = new Container();\n    private readonly honeyMaterial = new HoneyMaterialLayer(this.honeyMaterialHost);','dedicated honey RGBA layer');
    s=once(s,'    private readonly vineFx = new VineReleaseV2(this.obstacleEffects);','    private readonly vineFx = new VineReleaseV2(this.obstacleEffects);\n    private readonly shellHoneyFx = new ShellHoneyFx(this.obstacleEffects);','bounded shell and isolated honey controller');
    s=once(s,'this.addChild(this.honeyArt, this.freezeArt, this.obstacleEffects);','this.addChild(this.honeyArt, this.honeyMaterialHost, this.freezeArt, this.obstacleEffects);','layer z order');
    s=once(s,"    public override destroy(options?: Parameters<Container['destroy']>[0]) {\n        this.vineFx.clear();","    public override destroy(options?: Parameters<Container['destroy']>[0]) {\n        this.shellHoneyFx.clear();\n        this.honeyMaterial.clear();\n        this.vineFx.clear();",'destroy cleanup');
    s=once(s,'    reset(items: ObstacleSpec[]) {\n        this.vineFx.clear();','    reset(items: ObstacleSpec[]) {\n        this.shellHoneyFx.clear();\n        this.honeyMaterial.clear();\n        this.vineFx.clear();','reset cleanup');
    s=once(s,'    /** Refresh only the existing ice markers after preloading; state and carriers are not reset. */',`    /** Swap art alone once loaded; never reset the board or the original rules. */
    public refreshShellHoneyArt() {
        for (const o of this.state.cells) {
            if (o.kind !== 'shell' || !shellTexture()) continue;
            const key = this.key(o), old = this.markers.get(key);
            if (old) {
                this.cancelTransition(old);
                this.markers.delete(key);
                old.destroy({ children: true });
            }
            this.draw(o);
        }
        this.drawHoney();
    }
    /** Refresh only the existing ice markers after preloading; state and carriers are not reset. */`,'visual refresh');
    s=once(s,"            if (o.kind === 'honey') {\n                if (!o.hp",`            if (o.kind === 'honey') {
                if (honeyTexture() && !o.hp) {
                    const connected = this.state.cells.some(h=>h.kind==='honey' && Math.abs(h.row-o.row)+Math.abs(h.column-o.column)===1);
                    if (!connected) {
                        if (!reducedEffects()) {
                            const at=this.board.getViewPositionByGridPosition(o);
                            this.shellHoneyFx.start(this.key(o), 'honey', at.x, at.y, this.board.tileSize);
                        }
                        continue;
                    }
                    if (this.honeyMotion && (hasHoneyMaterial() || honeyPairFrame(0,true))) continue;
                    if (reducedEffects()) continue;
                }
                if (!o.hp`,'isolated contraction and connected retreat do not double splash');
    s=once(s,"            // Shared flat cover: no old authored block strip, no obsolete fragments.",`            if (o.kind === 'shell' && shellTexture()) {
                if (mark) mark.destroy({ children: true });
                if (o.hp>0) this.draw(o);
                else if (mark && !reducedEffects()) {
                    const at=this.board.getViewPositionByGridPosition(o);
                    this.shellHoneyFx.start(this.key(o), 'shell', at.x, at.y, this.board.tileSize);
                }
                continue;
            }
            // Shared flat cover: no old authored block strip, no obsolete fragments.`,'confirmed shell hit and authored fracture');
    s=once(s,'        const g = this.honeyArt;\n        g.clear();','        const g = this.honeyArt;\n        g.clear();\n        this.honeyMaterial.clear();','release old production texture before drawing');
    s=once(s,'1 - honeyGrowthProgress(motion.elapsed)\n                : honeyGrowthProgress(motion.elapsed)', '1 - honeyGrowthProgress(motion.elapsed, SHELL_HONEY_DURATION)\n                : honeyGrowthProgress(motion.elapsed, SHELL_HONEY_DURATION)','cosmetic motion duration');
    s=once(s,'        this.honeyFrame = Math.round(progress * 16);','        this.honeyFrame = motion ? Math.floor(motion.elapsed * 60 / 1000) : -1;','atlas frame tick');
    s=once(s,'        // Each connected component has exactly one material fill;',`        const exact=honeyTexture();
        const origin=this.board.getViewPositionByGridPosition({row:0,column:0});
        if (exact && !motion && cells.length && contours.length===cells.length && contours.every(l=>l.area===1)) {
            for (const c of cells) {
                const at=this.board.getViewPositionByGridPosition(c);
                this.honeyMaterial.place(exact,at.x,at.y,size,size);
            }
            return;
        }
        // The authored left-to-right sequence is exact for this topology only.
        // All other orientations, holes and clusters use the actual grid contour.
        if (motion && cells.length===2 && motion.growth.from.row===motion.growth.to.row &&
            motion.growth.from.column+1===motion.growth.to.column) {
            const frame=honeyPairFrame(motion.elapsed,!!motion.retreat);
            if(frame){
                const at=this.board.getViewPositionByGridPosition(motion.growth.from);
                this.honeyMaterial.place(frame,at.x+size*.5,at.y,size*2,size);
                return;
            }
        }
        if (!motion && cells.length===2 && cells[0].row===cells[1].row && Math.abs(cells[0].column-cells[1].column)===1) {
            const pair=honeyPairFrame(0,true);
            if(pair){
                const at=this.board.getViewPositionByGridPosition({row:cells[0].row,column:Math.min(cells[0].column,cells[1].column)});
                this.honeyMaterial.place(pair,at.x+size*.5,at.y,size*2,size);
                return;
            }
        }
        if(this.honeyMaterial.contour(contours,origin,size))return;
        // Each connected component has exactly one material fill;`,'original approved material and general contour fallback');
    s=once(s,'        if (reducedEffects()) { this.vineFx.clear(); this.iceFx.clear(); }\n        else { this.vineFx.tick(dt); this.iceFx.tick(dt); }','        if (reducedEffects()) { this.shellHoneyFx.clear(); this.vineFx.clear(); this.iceFx.clear(); }\n        else { this.shellHoneyFx.tick(dt); this.vineFx.tick(dt); this.iceFx.tick(dt); }','reduced motion cleanup');
    s=once(s,'this.honeyMotion.elapsed >= 270 || reducedEffects()','this.honeyMotion.elapsed >= SHELL_HONEY_DURATION || reducedEffects()','animation terminal');
    s=once(s,'                const progress = honeyGrowthProgress(this.honeyMotion.elapsed);\n                if (Math.round((this.honeyMotion.retreat ? 1 - progress : progress) * 16) !== this.honeyFrame)\n                    this.drawHoney();','                if (Math.floor(this.honeyMotion.elapsed * 60 / 1000) !== this.honeyFrame) this.drawHoney();','new frame advancement');
    return once(s,"        const flatVine = o.kind === 'vine' ? vineOverlayTexture(o.hp) : undefined;",`        const flatShell=o.kind==='shell'?shellTexture():undefined;
        if(flatShell){
            const icon=new Sprite(flatShell);icon.anchor.set(.5);icon.scale.set(s/160);icon.eventMode='none';
            this.markerHp.set(c,o.hp);this.coverPiece(o);c.addChild(icon);
            this.addChildAt(c,this.getChildIndex(this.obstacleEffects));this.markers.set(this.key(o),c);return c;
        }
        const flatVine = o.kind === 'vine' ? vineOverlayTexture(o.hp) : undefined;`,'exact shell resting frame');
});
edit('src/screens/GameScreen.ts',s=>{
    s=once(s,"import { loadVineProductionArt, vineOverlayTexture } from '../ui/VineProductionV2';","import { loadVineProductionArt, vineOverlayTexture } from '../ui/VineProductionV2';\nimport {loadShellHoneyArt,shellTexture,honeyTexture} from '../ui/ShellHoneyProductionV1';",'preload art');
    s=once(s,'    public async show() {\n        const vineLoading',`    public async show() {
        const needsShell=this.level.spec.obstacles.some(o=>o.kind==='shell'), needsHoney=this.level.spec.obstacles.some(o=>o.kind==='honey');
        const shellHoneyLoading=needsShell||needsHoney?loadShellHoneyArt(needsShell,needsHoney):undefined;
        const vineLoading`,'load only when needed');
    return once(s,'        setCuePause(false);\n        void playCampaignMusic(this.level.spec.id);',`        if(shellHoneyLoading){
            await shellHoneyLoading;this.obstacles.refreshShellHoneyArt();
            this.level.spec.goals.forEach((goal,i)=>{
                const tex=goal.name==='obstacle-shell'?shellTexture():goal.name==='obstacle-honey'?honeyTexture():undefined;
                if(tex&&this.goalIcons[i]){
                    this.goalIcons[i].texture=tex;this.fitGoalIcon(i,goalSlot(i,this.level.spec.goals.length).size*.79);
                }
            });
        }
        setCuePause(false);
        void playCampaignMusic(this.level.spec.id);`,'update goal art without altering goal count');
});
edit('scripts/ac2405-obstacle-impact-regression.cjs',s=>{
    s=once(s,'let reduced=false, spear=false, flashes=0, vineLoads=0;','let reduced=false, spear=false, flashes=0, vineLoads=0, shellHoneyLoads=0;','new preload count');
    s=once(s,"const size=alias?.startsWith('vine-wrap-21-release-')?768:192;return {width:size,height:size,orig:{width:size,height:size},source:{alias}};", "if(alias?.startsWith('shell-honey-v1-')){shellHoneyLoads++;const name=alias.slice('shell-honey-v1-'.length);const a=require('../src/ui/ShellHoneyLayouts.ts').shellHoneyLayouts[name];return {width:a.width,height:a.height,orig:{width:a.width,height:a.height},source:{alias}};}const size=alias?.startsWith('vine-wrap-21-release-')?768:192;return {width:size,height:size,orig:{width:size,height:size},source:{alias}};",'mock dimensions');
    return once(s,"    console.log('Vine Wrap 2.1: loaded once, matchable locked live chip, 3 stages, actual release frame advance, rapid hits, one goal, replacement, limits and reduced effects verified.');",`    console.log('Vine Wrap 2.1: loaded once, matchable locked live chip, 3 stages, actual release frame advance, rapid hits, one goal, replacement, limits and reduced effects verified.');
    const {loadShellHoneyArt,shellTexture,ShellHoneyFx,shellHoneyFrame}=require('../src/ui/ShellHoneyProductionV1.ts');
    await Promise.all([loadShellHoneyArt(true,true),loadShellHoneyArt(true,true)]);assert.equal(shellHoneyLoads,4);
    assert.deepEqual([0,17,250,499,500].map(shellHoneyFrame),[0,1,15,29,29]);
    const sh=host(),sl=sh.layer;sl.reset([{...p,kind:'shell',hp:1}]);sl.refreshShellHoneyArt();
    assert.equal(sl.markers.get(key).children[0].texture,shellTexture());assert.equal(sh.piece.visible,false);assert.equal(sh.piece.locked,true);
    sl.hit(p,false,new Set());assert.equal(sh.goals(),0);assert.equal(sl.shellHoneyFx.activeCount,0);
    const sb=new Set();sl.hit(p,true,sb);assert.equal(sh.goals(),1);assert.equal(sh.piece.visible,true);assert.equal(sh.piece.locked,false);
    assert.equal(sl.shellHoneyFx.activeCount,1);assert.equal(sl.particles.length,0);assert.equal(sl.transitions.length,0);
    const sf=sl.obstacleEffects.children[0],firstFrame=sf.texture;sl.tick(50);assert.notEqual(sf.texture,firstFrame);
    sl.hit(p,true,sb);assert.equal(sh.goals(),1);
    for(let i=0;i<10;i++)sl.tick(50);assert.equal(sl.shellHoneyFx.activeCount,0);assert.equal(sl.obstacleEffects.children.length,0);
    const h=host();h.layer.reset([{...p,kind:'honey',hp:1}]);assert.equal(h.piece.visible,true);assert.equal(h.piece.locked,true);
    h.layer.hit(q,false,new Set());assert.equal(h.goals(),1);assert.equal(h.piece.locked,false);assert.equal(h.layer.shellHoneyFx.activeCount,1);
    assert.equal(h.layer.honeySplashes.length,0);h.layer.reset([]);assert.equal(h.layer.shellHoneyFx.activeCount,0);
    reduced=true;sl.reset([{...p,kind:'shell',hp:1}]);sl.hit(p,true);assert.equal(sl.shellHoneyFx.activeCount,0);
    const limit=new ShellHoneyFx(new Container());for(let i=0;i<30;i++)limit.start(String(i),'honey',0,0,50);assert.equal(limit.activeCount,24);limit.clear();assert.equal(limit.activeCount,0);
    console.log('Shell Honey V1: live shell and honey carriers, exact frame advance, one goal, no duplicate debris, reduced effects and bounded cleanup.');`,'real obstacle hit verification');
});
const manifest=JSON.parse(fs.readFileSync(path.join(here,'manifest.json'),'utf8'));
const hash=b=>createHash('sha256').update(b).digest('hex');
for(const [name,m] of Object.entries(manifest.assets)){
    const b=fs.readFileSync(path.join(here,name));
    assert.equal(hash(b),m.sha256,name);assert.equal(b.length,m.bytes);assert.equal(m.layout.length,30);
    assert.equal(b.subarray(12,16).toString(),'VP8L');assert.equal(b[20],0x2f);const bits=b.readUInt32LE(21);assert.equal((bits&0x3fff)+1,m.width);assert.equal(((bits>>>14)&0x3fff)+1,m.height);assert(bits&(1<<28));
    pending.set('public/adventure-crafted/shell-honey-production-v1/'+name,b);
}
const surface=fs.readFileSync(path.join(here,'honey-surface.png'));
assert.equal(hash(surface), '7779bb73694ec53dc5d2e57e5db2e3c35b5d96fed286dd6a8da383a852f4b6c5');
pending.set('public/adventure-crafted/shell-honey-production-v1/honey-surface.png',surface);
for(const name of ['ShellHoneyLayouts.ts','HoneyMaterialV1.ts','ShellHoneyProductionV1.ts'])pending.set('src/ui/'+name,fs.readFileSync(path.join(here,name)));
pending.set('scripts/shell-honey-production-v1-regression.cjs',fs.readFileSync(path.join(here,'shell-honey-production-v1-regression.cjs')));
const pkg=JSON.parse(read('package.json'));
for(const [key,cmd] of [['prebuild','node scripts/shell-honey-production-v1-regression.cjs'],['test:build-output','node scripts/shell-honey-production-v1-regression.cjs --dist']]){
    assert.equal(typeof pkg.scripts[key],'string',key);if(!pkg.scripts[key].includes(cmd))pkg.scripts[key]=cmd+' && '+pkg.scripts[key];
}
pending.set('package.json',JSON.stringify(pkg,null,2)+'\n');
for(const [p,b] of pending){fs.mkdirSync(path.dirname(path.join(root,p)),{recursive:true});fs.writeFileSync(path.join(root,p),b);}
console.log('Shell & Honey 2D Production 1.0 installed: original trimmed 30-frame atlas and connected amber material; unchanged gameplay.');

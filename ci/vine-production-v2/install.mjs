// Vine Wrap 2.1: approved smooth coil art, 13-frame physical shortening, original live chip/rules.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=process.env.VINE_PRODUCTION_ROOT||path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_VINE_WRAP_21', pending=new Map();
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
function once(s,old,next,label){assert.equal(s.split(old).length,2,'Vine Production source mismatch: '+label);return s.replace(old,()=>next);}
function edit(p,fn){const s=read(p);if(!s.includes(marker))pending.set(p,marker+'\n'+fn(s));}
edit('src/ui/ObstacleLayer.ts',s=>{
    s=once(s,"import { IceFractureV2, iceOverlayTexture } from './IceProductionV2';","import { IceFractureV2, iceOverlayTexture } from './IceProductionV2';\nimport { VineReleaseV2, vineOverlayTexture } from './VineProductionV2';",'legacy vine controller import');
    s=once(s,'    private readonly iceFx = new IceFractureV2(this.obstacleEffects);','    private readonly iceFx = new IceFractureV2(this.obstacleEffects);\n    private readonly vineFx = new VineReleaseV2(this.obstacleEffects);','controller on obstacle host');
    s=once(s,'    public override destroy(options?: Parameters<Container[\'destroy\']>[0]) {\n        this.iceFx.clear();','    public override destroy(options?: Parameters<Container[\'destroy\']>[0]) {\n        this.vineFx.clear();\n        this.iceFx.clear();','destroy active wraps');
    s=once(s,'    reset(items: ObstacleSpec[]) {\n        this.iceFx.clear();','    reset(items: ObstacleSpec[]) {\n        this.vineFx.clear();\n        this.iceFx.clear();','reset active wraps before old markers');
    s=once(s,'    armFreeze(p: Cell) {',`    /** Replace the existing art only; no reset of the chip, HP or campaign. */
    public refreshVineArt() {
        for (const o of this.state.cells) {
            if (o.kind !== 'vine' || !vineOverlayTexture(o.hp)) continue;
            const key = this.key(o);
            this.vineFx.finish(key);
            const old = this.markers.get(key);
            if (old) {
                this.cancelTransition(old);
                this.markers.delete(key);
                old.destroy({ children: true });
            }
            this.draw(o);
        }
    }
    armFreeze(p: Cell) {`,'marker-only visual refresh');
    s=once(s,'            const mark = this.markers.get(this.key(o));','            if (o.kind === \'vine\') this.vineFx.finish(this.key(o));\n            const mark = this.markers.get(this.key(o));','rapid hits cancel older vine animation');
    s=once(s,'            const next = o.hp > 0 ? this.draw(o) : undefined;',`            if (o.kind === 'vine' && vineOverlayTexture(o.hp || 1)) {
                const before = mark ? (this.markerHp.get(mark) ?? o.hp + 1) : o.hp + 1;
                if (mark) mark.destroy({ children: true });
                const nextVine = o.hp > 0 ? this.draw(o) : undefined;
                const carrier = this.board.getPieceByPosition(o);
                if (mark && carrier && !reducedEffects()) {
                    const at = this.board.getViewPositionByGridPosition(o);
                    this.vineFx.start(this.key(o), before, at.x, at.y, this.board.tileSize, nextVine,
                        () => this.board.getPieceByPosition(o) === carrier);
                }
                // The full release sequence already contains each moving stem and its leaves.
                // No duplicate generic debris, no delay to the logical hit or unlock.
                continue;
            }
            const next = o.hp > 0 ? this.draw(o) : undefined;`,'only confirmed damage starts new atlas');
    s=once(s,'        if (reducedEffects()) this.iceFx.clear();\n        else this.iceFx.tick(dt);','        if (reducedEffects()) { this.vineFx.clear(); this.iceFx.clear(); }\n        else { this.vineFx.tick(dt); this.iceFx.tick(dt); }','shared reduced-effects and lifecycle');
    return once(s,"        const flatIce = o.kind === 'ice' ? iceOverlayTexture(o.hp) : undefined;\n        if (flatIce) {",`        const flatVine = o.kind === 'vine' ? vineOverlayTexture(o.hp) : undefined;
        if (flatVine) {
            const icon = new Sprite(flatVine);
            icon.anchor.set(0.5);
            icon.scale.set((s * 1.02) / Math.max(1, flatVine.width, flatVine.height));
            icon.eventMode = 'none';
            this.markerHp.set(c, o.hp);
            this.coverPiece(o);
            c.addChild(icon);
            this.addChildAt(c, this.getChildIndex(this.obstacleEffects));
            this.markers.set(this.key(o), c);
            return c;
        }
        const flatIce = o.kind === 'ice' ? iceOverlayTexture(o.hp) : undefined;
        if (flatIce) {`,'centered full authored coil on live chip');
});
edit('src/screens/GameScreen.ts',s=>{
    s=once(s,"import { loadIceProductionArt, iceOverlayTexture } from '../ui/IceProductionV2';","import { loadIceProductionArt, iceOverlayTexture } from '../ui/IceProductionV2';\nimport { loadVineProductionArt, vineOverlayTexture } from '../ui/VineProductionV2';",'preload and goal icon import');
    s=once(s,'    public async show() {\n        if (this.level.spec.obstacles.some((o) => o.kind === \'ice\')) {',`    public async show() {
        const vineLoading = this.level.spec.obstacles.some((o) => o.kind === 'vine') ? loadVineProductionArt() : undefined;
        if (this.level.spec.obstacles.some((o) => o.kind === 'ice')) {`,'start vine preload together with ice');
    return once(s,'        setCuePause(false);\n        void playCampaignMusic(this.level.spec.id);',`        if (vineLoading) {
            await vineLoading;
            this.obstacles.refreshVineArt();
            const vineGoal = vineOverlayTexture(3);
            if (vineGoal) this.level.spec.goals.forEach((goal, i) => {
                if (goal.name === 'obstacle-vine' && this.goalIcons[i]) {
                    this.goalIcons[i].texture = vineGoal;
                    this.fitGoalIcon(i, goalSlot(i, this.level.spec.goals.length).size * .79);
                }
            });
        }
        setCuePause(false);
        void playCampaignMusic(this.level.spec.id);`,'ready before gameplay, matching goal icon');
});
edit('scripts/ac2405-obstacle-impact-regression.cjs',s=>{
    s=once(s,'let reduced=false, spear=false, flashes=0;','let reduced=false, spear=false, flashes=0, vineLoads=0;','deduplicated asset fixture');
    s=once(s,"Assets:{async load(){return {width:192,height:192,orig:{width:192,height:192},source:{}};}}","Assets:{async load({alias}={}){if(alias?.startsWith('vine-wrap-21-'))vineLoads++;const size=alias?.startsWith('vine-wrap-21-release-')?768:192;return {width:size,height:size,orig:{width:size,height:size},source:{alias}};}}",'mock real atlas dimensions');
    return once(s,"    console.log('Ice Production 2.0: legacy cover identity, stage handoff, once-per-wave goal, visibility and reduced effects verified.');",`    console.log('Ice Production 2.0: legacy cover identity, stage handoff, once-per-wave goal, visibility and reduced effects verified.');
    const {loadVineProductionArt,vineOverlayTexture,VineReleaseV2}=require('../src/ui/VineProductionV2.ts');
    reduced=false;await Promise.all([loadVineProductionArt(),loadVineProductionArt()]);await loadVineProductionArt();assert.equal(vineLoads,6);
    const v=host(),vl=v.layer;vl.reset([{...p,kind:'vine',hp:3}]);vl.refreshVineArt();
    assert.equal(vl.markers.get(key).children[0].texture,vineOverlayTexture(3));assert.equal(v.piece.visible,true);assert.equal(v.piece.locked,true);assert.equal(vl.iceMatchable(p),true);
    const vBatch=new Set(),first=vl.markers.get(key);vl.hit(q,false,vBatch);
    assert.equal(first.destroyed,true);assert.equal(vl.vineFx.activeCount,1);assert.equal(vl.markers.get(key).children[0].texture,vineOverlayTexture(2));
    assert.equal(vl.markers.get(key).alpha,0);assert.equal(vl.particles.length,0);assert.equal(vl.transitions.length,0);
    const fx=vl.obstacleEffects.children[0],frame0=fx.texture;vl.tick(40);assert.notEqual(fx.texture,frame0);
    vl.hit(p,true,vBatch);assert.equal(vl.vineFx.activeCount,1);assert.equal(vl.markers.get(key).children[0].texture,vineOverlayTexture(2));
    vl.hit(p,true,new Set());assert.equal(fx.destroyed,true);assert.equal(vl.vineFx.activeCount,1);assert.equal(vl.markers.get(key).children[0].texture,vineOverlayTexture(1));assert.equal(v.goals(),0);
    for(let i=0;i<10;i++)vl.tick(50);assert.equal(vl.vineFx.activeCount,0);assert.equal(vl.markers.get(key).alpha,1);assert.equal(vl.obstacleEffects.children.length,0);
    vl.hit(p,true,new Set());assert.equal(v.piece.visible,true);assert.equal(v.piece.locked,false);assert.equal(v.goals(),1);assert.equal(vl.markers.size,0);
    for(let i=0;i<10;i++)vl.tick(50);assert.equal(vl.vineFx.activeCount,0);assert.equal(vl.obstacleEffects.children.length,0);
    vl.reset([{...p,kind:'vine',hp:2}]);reduced=true;vl.hit(p,true);assert.equal(vl.vineFx.activeCount,0);assert.equal(vl.markers.get(key).alpha,1);
    reduced=false;vl.hit(p,true);vl.reset([]);assert.equal(vl.vineFx.activeCount,0);assert.equal(vl.obstacleEffects.children.length,0);
    const testHost=new Container(),ctrl=new VineReleaseV2(testHost);let present=true;
    const incoming=new Container();assert.equal(ctrl.start('carrier',2,0,0,50,incoming,()=>present),true);assert.equal(incoming.alpha,0);
    present=false;ctrl.tick(50);assert.equal(ctrl.activeCount,0);assert.equal(incoming.alpha,1);assert.equal(testHost.children.length,0);
    for(let i=0;i<40;i++)ctrl.start(String(i),3,0,0,50,undefined,()=>true);
    assert.equal(ctrl.activeCount,24);for(let i=0;i<10;i++)ctrl.tick(50);assert.equal(ctrl.activeCount,0);assert.equal(testHost.children.length,0);
    console.log('Vine Wrap 2.1: loaded once, matchable locked live chip, 3 stages, actual release frame advance, rapid hits, one goal, replacement, limits and reduced effects verified.');`,'actual legacy vine layer and renderer fixture');
});
const manifest=JSON.parse(fs.readFileSync(path.join(here,'manifest.json'),'utf8'));
const hash=b=>createHash('sha256').update(b).digest('hex');
for(const name of Object.keys(manifest.assets)){
    const b=fs.readFileSync(path.join(here,name)),m=manifest.assets[name],target='public/adventure-crafted/vine-production-v2/'+name;
    assert.equal(hash(b),m.sha256,name);assert.equal(b.length,m.bytes);
    assert.equal(b.readUIntLE(24,3)+1,m.width);assert.equal(b.readUIntLE(27,3)+1,m.height);assert(b[20]&0x10);
    if(fs.existsSync(path.join(root,target)))assert.equal(hash(fs.readFileSync(path.join(root,target))),m.sha256,'Unexpected existing vine asset '+name);
    pending.set(target,b);
}
const pkg=JSON.parse(read('package.json'));
for(const [key,cmd] of [['prebuild','node scripts/vine-production-v2-regression.cjs'],['test:build-output','node scripts/vine-production-v2-regression.cjs --dist']]){
    assert.equal(typeof pkg.scripts[key],'string',key);if(!pkg.scripts[key].includes(cmd))pkg.scripts[key]=cmd+' && '+pkg.scripts[key];
}
pending.set('package.json',JSON.stringify(pkg,null,2)+'\n');
for(const name of ['VineReleaseMotion.ts','VineProductionV2.ts'])pending.set('src/ui/'+name,fs.readFileSync(path.join(here,name)));
pending.set('scripts/vine-production-v2-regression.cjs',fs.readFileSync(path.join(here,'vine-production-v2-regression.cjs')));
for(const [p,b] of pending){fs.mkdirSync(path.dirname(path.join(root,p)),{recursive:true});fs.writeFileSync(path.join(root,p),b);}
console.log('Vine Wrap 2.1 installed: three matched stages, 13-frame transparent release per hit, bounded cover animation, unchanged rules.');

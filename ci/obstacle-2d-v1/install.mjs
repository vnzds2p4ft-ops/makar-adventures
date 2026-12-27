// Approved Stone / Ice / Crate 2D animation production. Apply last; no gameplay mutations.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=process.env.OBSTACLE_2D_ROOT || path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_OBSTACLE_2D_V1',pending=new Map();
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const once=(s,a,b,label)=>{assert.equal(s.split(a).length,2,'Obstacle 2D anchor: '+label);return s.replace(a,()=>b)};
function edit(p,fn){const s=read(p);if(!s.includes(marker))pending.set(p,marker+'\n'+fn(s));}

edit('src/ui/ObstacleLayer.ts',s=>{
    s=once(s,"import { VineReleaseV2, vineOverlayTexture } from './VineProductionV2';",
        "import { VineReleaseV2, vineOverlayTexture } from './VineProductionV2';\nimport { Obstacle2DPlayback, obstacle2DReady, obstacle2DTexture, obstacle2DPlacement } from './Obstacle2DProduction';",'legacy import');
    s=once(s,'    private readonly vineFx = new VineReleaseV2(this.obstacleEffects);','    private readonly vineFx = new VineReleaseV2(this.obstacleEffects);\n    private readonly obstacle2DFx = new Obstacle2DPlayback(this.obstacleEffects);','legacy controller');
    s=once(s,"    public override destroy(options?: Parameters<Container['destroy']>[0]) {\n        this.vineFx.clear();","    public override destroy(options?: Parameters<Container['destroy']>[0]) {\n        this.obstacle2DFx.clear();\n        this.vineFx.clear();",'legacy teardown');
    s=once(s,'    reset(items: ObstacleSpec[]) {\n        this.vineFx.clear();','    reset(items: ObstacleSpec[]) {\n        this.obstacle2DFx.clear();\n        this.vineFx.clear();','legacy reset');
    s=once(s,'    armFreeze(p: Cell) {',`    /** Replace only applicable visual markers after preloading, preserving HP and cell ownership. */
    public refreshObstacle2DArt() {
        for (const o of this.state.cells) {
            if (!obstacle2DTexture(o.kind, o.hp)) continue;
            const key = this.key(o);
            this.obstacle2DFx.finish(key);
            const old = this.markers.get(key);
            if (old) {
                this.cancelTransition(old);
                this.markers.delete(key);
                old.destroy({ children: true });
            }
            this.draw(o);
        }
    }
    armFreeze(p: Cell) {`,'legacy static refresh');
    s=once(s,"            if (o.kind === 'vine') this.vineFx.finish(this.key(o));","            this.obstacle2DFx.finish(this.key(o));\n            if (o.kind === 'vine') this.vineFx.finish(this.key(o));",'rapid confirmed hit');
    s=once(s,'            // Shared flat cover: no old authored block strip, no obsolete fragments.',`            // The approved frame strip includes every chip and shard; the legacy path remains a fallback.
            const paintedBefore = mark ? (this.markerHp.get(mark) ?? o.hp + 1) : o.hp + 1;
            if (mark && obstacle2DReady(o.kind, paintedBefore, o.hp)) {
                mark.destroy({ children: true });
                const nextPainted = o.hp > 0 ? this.draw(o) : undefined;
                if (!reducedEffects()) {
                    const at = this.board.getViewPositionByGridPosition(o);
                    const carrier = this.board.getPieceByPosition(o);
                    this.obstacle2DFx.start(this.key(o), o.kind, paintedBefore, o.hp,
                        at.x, at.y, this.board.tileSize, nextPainted,
                        o.kind === 'ice' && o.hp > 0 && carrier
                            ? () => this.board.getPieceByPosition(o) === carrier : undefined);
                }
                continue;
            }
            // Shared flat cover: no old authored block strip, no obsolete fragments.`,'legacy exact affected hit');
    s=once(s,'        if (reducedEffects()) { this.vineFx.clear(); this.iceFx.clear(); }','        if (reducedEffects()) this.obstacle2DFx.clear();\n        else this.obstacle2DFx.tick(dt);\n        if (reducedEffects()) { this.vineFx.clear(); this.iceFx.clear(); }','legacy ticker');
    return once(s,"        const flatVine = o.kind === 'vine' ? vineOverlayTexture(o.hp, this.board.getPieceByPosition(o)?.name) : undefined;",`        const painted = obstacle2DTexture(o.kind, o.hp);
        if (painted) {
            const icon = new Sprite(painted);
            const placement = obstacle2DPlacement(o.kind, s);
            icon.anchor.set(placement.anchorX, placement.anchorY);
            icon.scale.set(placement.scale);
            icon.eventMode = 'none';
            this.markerHp.set(c, o.hp);
            this.coverPiece(o);
            c.addChild(icon);
            this.addChildAt(c, this.getChildIndex(this.obstacleEffects));
            this.markers.set(this.key(o), c);
            return c;
        }
        const flatVine = o.kind === 'vine' ? vineOverlayTexture(o.hp, this.board.getPieceByPosition(o)?.name) : undefined;`,'legacy art-only flat markers');
});

edit('src/ui/ObstaclePreviewArt2509.ts',s=>{
    s=once(s,"import { loadIceOverlayStage, loadIceProductionArt } from './IceProductionV2';","import { loadIceOverlayStage, loadIceProductionArt } from './IceProductionV2';\nimport { obstacle2DTexture } from './Obstacle2DProduction';",'V2 static import');
    return once(s,") {\n    const variant = kind === 'turtle' || kind === 'sandWorm' || kind === 'movingPlatform' || kind === 'movingGuardian' ?",") {\n    const painted = obstacle2DTexture(kind, stage);\n    if (painted) return painted;\n    const variant = kind === 'turtle' || kind === 'sandWorm' || kind === 'movingPlatform' || kind === 'movingGuardian' ?",'V2 board and HUD texture parity');
});

edit('src/ui/ObstaclePreviewLayer2509.ts',s=>{
    s=once(s,"import { IceFractureV2 } from './IceProductionV2';","import { IceFractureV2 } from './IceProductionV2';\nimport { Obstacle2DPlayback, obstacle2DReady, obstacle2DTexture, obstacle2DPlacement } from './Obstacle2DProduction';",'V2 import');
    s=once(s,'private readonly iceFx = new IceFractureV2(this);','private readonly iceFx = new IceFractureV2(this);\n    private readonly obstacle2DFx = new Obstacle2DPlayback(this);','V2 controller');
    s=once(s,'    private clearArt() {\n        this.crateFx.clear();','    private clearArt() {\n        this.obstacle2DFx.clear();\n        this.crateFx.clear();','V2 reset and refresh');
    s=once(s,"    public get active() {","    public override destroy(options?: Parameters<Container['destroy']>[0]) {\n        this.obstacle2DFx.clear();\n        super.destroy(options);\n    }\n    public get active() {",'V2 teardown');
    s=once(s,'            sprite.scale.set(scale);\n            // Ground meshes were lit with the same fixed camera and fit inside the tile.',`            if (texture === obstacle2DTexture(o.kind, o.value)) {
                const placement = obstacle2DPlacement(o.kind, s);
                sprite.anchor.set(placement.anchorX, placement.anchorY);
                sprite.scale.set(placement.scale);
            } else sprite.scale.set(scale);
            // Ground meshes were lit with the same fixed camera and fit inside the tile.`,'V2 full-cell stable art');
    s=once(s,"sprite.y = ground || o.kind === 'iceV2' ? 0 : -s * 0.035;","sprite.y = ground || o.kind === 'iceV2' || texture === obstacle2DTexture(o.kind, o.value) ? 0 : -s * 0.035;",'flat painted crate centered');
    s=once(s,"            const iceHit = change.kind === 'iceV2' && change.action === 'damage';","            const iceHit = change.kind === 'iceV2' && change.action === 'damage';\n            const paintedHit = change.action === 'damage' && obstacle2DReady(change.kind, change.before, change.after);\n            if (paintedHit) this.obstacle2DFx.finish(id);",'confirmed V2 hit');
    s=once(s,'                if (animate && !iceHit && this.motions.length < 96) {','                if (animate && !iceHit && !paintedHit && this.motions.length < 96) {','no duplicate stage animation');
    s=once(s,"            if (obstacleRule(change.kind).blocks || change.kind === 'magicTrap') this.syncPiece(change.cell);\n            this.burst(change);",`            if (obstacleRule(change.kind).blocks || change.kind === 'magicTrap') this.syncPiece(change.cell);
            if (paintedHit) {
                if (animate) {
                    const at = this.board.getViewPositionByGridPosition(change.cell);
                    const carrier = this.board.getPieceByPosition(change.cell);
                    this.obstacle2DFx.start(id, change.kind, change.before, change.after,
                        at.x, at.y, this.board.tileSize, this.marks.get(id)?.art,
                        change.kind === 'iceV2' && change.after > 0 && carrier
                            ? () => this.board.getPieceByPosition(change.cell) === carrier : undefined);
                }
            } else this.burst(change);`,'single visual playback on genuine change');
    return once(s,'        if (reducedEffects()) { this.crateFx.clear(); this.iceFx.clear(); }','        if (reducedEffects()) this.obstacle2DFx.clear();\n        else this.obstacle2DFx.tick(delta);\n        if (reducedEffects()) { this.crateFx.clear(); this.iceFx.clear(); }','V2 ticker');
});

edit('src/screens/GameScreen.ts',s=>{
    s=once(s,"import { loadVineProductionArt, vineOverlayTexture } from '../ui/VineProductionV2';","import { loadVineProductionArt, vineOverlayTexture } from '../ui/VineProductionV2';\nimport { loadObstacle2DArt, obstacle2DTexture } from '../ui/Obstacle2DProduction';",'screen import');
    s=once(s,'    public async show() {\n        const vineLoading',`    public async show() {
        const obstacle2DKinds = [
            ...this.level.spec.obstacles.map((o) => o.kind),
            ...this.obstaclesV2.adapter.field.snapshot().map((o) => o.kind),
        ];
        // Await before the existing V2 field refresh / HUD refresh. No hit-time loading.
        await loadObstacle2DArt(obstacle2DKinds);
        const vineLoading`,'preload applicable family before existing refresh');
    return once(s,'        setCuePause(false);\n        void playCampaignMusic(this.level.spec.id);',`        if (obstacle2DKinds.some((kind) => kind === 'stone' || kind === 'ice' || kind === 'crate' || kind === 'flower' || kind === 'vegetation')) {
            this.obstacles.refreshObstacle2DArt();
            this.level.spec.goals.forEach((goal, i) => {
                const stage = goal.name === 'obstacle-stone' ? ['stone', 1] as const
                    : goal.name === 'obstacle-ice' ? ['ice', 2] as const
                    : goal.name === 'obstacle-crate' ? ['crate', 3] as const
                    : goal.name === 'obstacle-flower' ? ['flower', 3] as const
                    : goal.name === 'obstacle-vegetation' ? ['vegetation', 3] as const : undefined;
                const texture = stage ? obstacle2DTexture(stage[0], stage[1]) : undefined;
                if (texture && this.goalIcons[i]) {
                    this.goalIcons[i].texture = texture;
                    this.fitGoalIcon(i, goalSlot(i, this.level.spec.goals.length).size * .79);
                }
            });
        }
        setCuePause(false);
        void playCampaignMusic(this.level.spec.id);`,'legacy goal parity');
});


edit('scripts/ac2405-obstacle-impact-regression.cjs',s=>{
    s=once(s,"return {width:192,height:192,orig:{width:192,height:192},source:{alias}};}}};",
        "if(alias?.startsWith('obstacle-2d-v1-')){const d=alias.split('-').at(-1).split('x').map(Number);return {width:d[0],height:d[1],orig:{width:d[0],height:d[1]},source:{alias}};}return {width:192,height:192,orig:{width:192,height:192},source:{alias}};}}};",'legacy test atlas sizes');
    const anchor="    console.log('Vine 2D 1.0: loaded once, matchable locked live chip, 3 stages, actual release frame advance, rapid hits, one goal, replacement, limits and reduced effects verified.');";
    return once(s,anchor,anchor+'\n'+fs.readFileSync(path.join(here,'legacy-route-test.txt'),'utf8'),'legacy actual renderer test');
});
edit('scripts/ac2509-obstacle-preview-regression.cjs',s=>{
    s=once(s,'Assets:{async load(){loads++;return tex;}}','Assets:{async load({alias}={}){loads++;if(alias?.startsWith(\'obstacle-2d-v1-\')){const [width,height]=alias.split(\'-\').at(-1).split(\'x\').map(Number);return {width,height,source:{alias}};}return tex;}}','V2 test atlas sizes');
    const anchor=" console.log('AC.25.09–20: '+checks+' assertions — registered art, real rule adapter, per-hit goals, water plans, stage transitions, source integration and lifecycle.');";
    return once(s,anchor,fs.readFileSync(path.join(here,'v2-route-test.txt'),'utf8')+'\n'+anchor,'V2 actual renderer test');
});

const manifest=JSON.parse(fs.readFileSync(path.join(here,'manifest.json'),'utf8'));
assert.equal(manifest.version,'MAKAR-OBSTACLE-2D-1');
assert.equal(manifest.frameSize,160);assert.equal(manifest.frames,30);
assert.deepEqual(Object.keys(manifest.assets).sort(),['crate-1.webp','crate-2.webp','crate-3.webp','flower-1.webp','flower-2.webp','flower-3.webp','ice-1.webp','ice-2.webp','stone-1.webp','vegetation-1.webp','vegetation-2.webp','vegetation-3.webp']);
for(const [file,m] of Object.entries(manifest.assets)){
    const b=fs.readFileSync(path.join(here,file));
    assert.equal(b.length,m.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),m.sha256);
    assert.equal(b.subarray(12,16).toString(),'VP8L');assert.equal(b[20],0x2f);
    const bits=b.readUInt32LE(21);assert.equal((bits&0x3fff)+1,m.width);assert.equal(((bits>>>14)&0x3fff)+1,m.height);
    assert((bits>>>28)&1);assert(m.width<=1024&&m.height<=1024);assert.equal(m.layout.length,30);
    for(const [x,y,w,h,ox,oy] of m.layout)assert(w>=1&&h>=1&&x>=0&&y>=0&&x+w<=m.width&&y+h<=m.height&&ox>=0&&oy>=0&&ox+w<=160&&oy+h<=160);
    pending.set('public/adventure-crafted/obstacle-2d-v1/'+file,b);
}
pending.set('public/adventure-crafted/obstacle-2d-v1/manifest.json',fs.readFileSync(path.join(here,'manifest.json')));
for(const file of ['Obstacle2DLayout.ts','Obstacle2DProduction.ts'])pending.set('src/ui/'+file,fs.readFileSync(path.join(here,file)));
pending.set('scripts/obstacle-2d-v1-regression.cjs',fs.readFileSync(path.join(here,'obstacle-2d-v1-regression.cjs')));
const pkg=JSON.parse(read('package.json'));
for(const [name,cmd] of [['prebuild','node scripts/obstacle-2d-v1-regression.cjs'],['test:build-output','node scripts/obstacle-2d-v1-regression.cjs --dist']]){
    assert.equal(typeof pkg.scripts[name],'string');
    if(!pkg.scripts[name].includes(cmd))pkg.scripts[name]=cmd+' && '+pkg.scripts[name];
}
pending.set('package.json',JSON.stringify(pkg,null,2)+'\n');
for(const [f,b] of pending){const p=path.join(root,f);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,b);}
console.log('Obstacle 2D V1 installed: twelve approved 30-frame sequences; static and goal art, both legacy and V2; fallback, rules unchanged.');

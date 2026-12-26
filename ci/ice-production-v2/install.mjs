// Ice Production 2.0 — original flat transparent overlays; legacy and V2 hit rules untouched.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=process.env.ICE_PRODUCTION_ROOT||path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_ICE_PRODUCTION_V2',pending=new Map();
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const once=(s,old,next,label)=>{assert.equal(s.split(old).length,2,'Ice Production source mismatch: '+label);return s.replace(old,()=>next);};
function edit(p,fn){const s=read(p);if(!s.includes(marker))pending.set(p,marker+'\n'+fn(s));}
edit('src/ui/ObstaclePreviewArt2509.ts',s=>{
    s=once(s,"import { loadCrateDestructionArt } from './CrateDestructionV2';","import { loadCrateDestructionArt } from './CrateDestructionV2';\nimport { loadIceOverlayStage, loadIceProductionArt } from './IceProductionV2';",'shared preloader');
    s=once(s,"const texture = await Assets.load<Texture>({\n                        alias: 'ac2509-obstacle-' + name,","const texture = name === 'iceV2-1' || name === 'iceV2-2'\n                        ? await loadIceOverlayStage(name === 'iceV2-1' ? 1 : 2)\n                        : await Assets.load<Texture>({\n                        alias: 'ac2509-obstacle-' + name,",'deduplicated stage loads');
    return once(s,"    if (mode === 'crate' || mode === 'mixed') {","    if (mode === 'ice') return Promise.all([loading, loadIceProductionArt()]).then(() => undefined);\n    if (mode === 'crate' || mode === 'mixed') {",'only V2 ice loads fragments');
});
edit('src/ui/ObstaclePreviewLayer2509.ts',s=>{
    s=once(s,"import { CrateDestructionV2 } from './CrateDestructionV2';","import { CrateDestructionV2 } from './CrateDestructionV2';\nimport { IceFractureV2 } from './IceProductionV2';",'V2 ice FX');
    s=once(s,'private readonly crateFx = new CrateDestructionV2(this);','private readonly crateFx = new CrateDestructionV2(this);\n    private readonly iceFx = new IceFractureV2(this);','V2 local controller');
    s=once(s,'        this.crateFx.clear();\n        const all','        this.crateFx.clear();\n        this.iceFx.clear();\n        const all','V2 reset clears ice');
    s=once(s,'sprite.y = ground ? 0 : -s * 0.035;','sprite.y = ground || o.kind === \'iceV2\' ? 0 : -s * 0.035;','flat centered cover');
    s=once(s,"        if (change.kind === 'crate' && change.action === 'damage') {","        if (change.kind === 'iceV2' && change.action === 'damage') {\n            const p = this.board.getViewPositionByGridPosition(change.cell);\n            this.iceFx.burst(p.x, p.y, this.board.tileSize, change.after === 0, change.cell.row, change.cell.column);\n            return;\n        }\n        if (change.kind === 'crate' && change.action === 'damage') {",'ice material fragments only on confirmed damage');
    s=once(s,"            const crateHit = change.kind === 'crate' && change.action === 'damage';","            const crateHit = change.kind === 'crate' && change.action === 'damage';\n            const iceHit = change.kind === 'iceV2' && change.action === 'damage';",'identify cover impacts');
    s=once(s,"this.retire(old, animate && !crateHit && change.kind !== 'rotatingDisc');","this.retire(old, animate && !crateHit && !iceHit && change.kind !== 'rotatingDisc');",'no duplicate icy cover');
    s=once(s,"                if (animate && this.motions.length < 96) {\n                    mark.art.alpha = crateHit","                if (animate && !iceHit && this.motions.length < 96) {\n                    mark.art.alpha = crateHit",'ice stays flat, immediately shows next damage stage');
    return once(s,'        if (reducedEffects()) this.crateFx.clear();\n        else this.crateFx.tick(delta);','        if (reducedEffects()) { this.crateFx.clear(); this.iceFx.clear(); }\n        else { this.crateFx.tick(delta); this.iceFx.tick(delta); }','V2 fragment lifecycle');
});
edit('src/ui/ObstacleLayer.ts',s=>{
    s=once(s,"import { reducedEffects } from './PremiumEffects';","import { reducedEffects } from './PremiumEffects';\nimport { IceFractureV2, iceOverlayTexture } from './IceProductionV2';",'legacy ice FX import');
    s=once(s,'private readonly obstacleEffects = new Container();','private readonly obstacleEffects = new Container();\n    private readonly iceFx = new IceFractureV2(this.obstacleEffects);','legacy particle host');
    s=once(s,'    public override destroy(options?: Parameters<Container[\'destroy\']>[0]) {','    public override destroy(options?: Parameters<Container[\'destroy\']>[0]) {\n        this.iceFx.clear();','legacy destroy');
    s=once(s,'    reset(items: ObstacleSpec[]) {','    reset(items: ObstacleSpec[]) {\n        this.iceFx.clear();','legacy reset');
    s=once(s,'    armFreeze(p: Cell) {',`    /** Refresh only the existing ice markers after preloading; state and carriers are not reset. */
    public refreshIceArt() {
        for (const o of this.state.cells) {
            if (o.kind !== 'ice' || !iceOverlayTexture(o.hp)) continue;
            const old = this.markers.get(this.key(o));
            if (old) {
                this.cancelTransition(old);
                this.markers.delete(this.key(o));
                old.destroy({ children: true });
            }
            this.draw(o);
        }
    }
    armFreeze(p: Cell) {`,'legacy marker-only refresh');
    s=once(s,'            const next = o.hp > 0 ? this.draw(o) : undefined;',`            // Shared flat cover: no old authored block strip, no obsolete fragments.
            if (o.kind === 'ice' && iceOverlayTexture(o.hp || 1)) {
                if (mark) mark.destroy({ children: true });
                if (o.hp > 0) this.draw(o);
                if (!reducedEffects()) {
                    const at = this.board.getViewPositionByGridPosition(o);
                    this.iceFx.burst(at.x, at.y, this.board.tileSize, o.hp === 0, o.row, o.column);
                }
                continue;
            }
            const next = o.hp > 0 ? this.draw(o) : undefined;`,'legacy confirmed-hit stage handoff');
    s=once(s,'    tick(dt: number) {','    tick(dt: number) {\n        if (reducedEffects()) this.iceFx.clear();\n        else this.iceFx.tick(dt);','legacy particle lifecycle');
    return once(s,'        if (!this.initialHp.has(o)) this.initialHp.set(o, o.hp);',`        if (!this.initialHp.has(o)) this.initialHp.set(o, o.hp);
        const flatIce = o.kind === 'ice' ? iceOverlayTexture(o.hp) : undefined;
        if (flatIce) {
            // Transparent chip cover, not a solid object. Do not tint, shift or shadow it.
            const icon = new Sprite(flatIce);
            icon.anchor.set(0.5);
            icon.scale.set((s * 1.02) / Math.max(1, flatIce.width, flatIce.height));
            icon.eventMode = 'none';
            this.markerHp.set(c, o.hp);
            this.coverPiece(o);
            c.addChild(icon);
            this.addChildAt(c, this.getChildIndex(this.obstacleEffects));
            this.markers.set(this.key(o), c);
            return c;
        }`,'same alpha asset applies to legacy cells');
});
edit('src/screens/GameScreen.ts',s=>{
    s=once(s,"import { ObstacleLayer } from '../ui/ObstacleLayer';","import { ObstacleLayer } from '../ui/ObstacleLayer';\nimport { loadIceProductionArt, iceOverlayTexture } from '../ui/IceProductionV2';",'ordinary level preloader import');
    return once(s,'    public async show() {',`    public async show() {
        if (this.level.spec.obstacles.some((o) => o.kind === 'ice')) {
            await loadIceProductionArt();
            this.obstacles.refreshIceArt();
            const iceGoal = iceOverlayTexture(2);
            if (iceGoal) this.level.spec.goals.forEach((goal, i) => {
                if (goal.name === 'obstacle-ice' && this.goalIcons[i]) {
                    this.goalIcons[i].texture = iceGoal;
                    this.fitGoalIcon(i, goalSlot(i, this.level.spec.goals.length).size * .79);
                }
            });
        }`,'legacy ice ready before play, matching goal icon');
});
edit('scripts/ac2509-obstacle-preview-regression.cjs',s=>{
    s=once(s,"const crateFragments=fs.readFileSync('public/adventure-crafted/obstacles2509/crate-fragments.webp');",`const iceShards=fs.readFileSync('public/adventure-crafted/obstacles2509/ice-shards.webp');
eq(iceShards.subarray(0,4).toString(),'RIFF');eq(iceShards.subarray(8,12).toString(),'WEBP');ok(iceShards.length>1000&&iceShards.length<24000);
if(process.argv.includes('--dist'))eq(fs.readFileSync('dist/adventure-crafted/obstacles2509/ice-shards.webp').equals(iceShards),true);
const crateFragments=fs.readFileSync('public/adventure-crafted/obstacles2509/crate-fragments.webp');`,'check bundled shards');
    s=once(s,"eq(loads,25,'crate atlas loads once and only for applicable modes');","eq(loads,25,'crate atlas loads once and only for applicable modes');\n await loadV2ObstacleArt('ice');await loadV2ObstacleArt('ice');eq(loads,26,'ice fragments load once; existing overlay textures shared');",'preload once');
    return once(s," layer.reset('mixed2');layer.refresh();const before=layer.children.length;",` // Ice V2: a visible carrier remains in the same cell; only the cover changes.
 const iceChips=new Map(),iceBoard={...board,getPieceByPosition:q=>{const k=q.row+':'+q.column;if(!iceChips.has(k))iceChips.set(k,{visible:true,locked:false,isLocked(){return this.locked;},lock(){this.locked=true;},unlock(){this.locked=false;}});return iceChips.get(k);}};
 const iceLayer=new ObstaclePreviewLayer2509(iceBoard);let iceGoals=0;iceLayer.onGoal=()=>iceGoals++;
 iceLayer.reset('ice');iceLayer.refresh();const iceCell=p(4,4),iceKey='4:4:iceV2',iceCarrier=iceBoard.getPieceByPosition(iceCell);
 eq(iceCarrier.visible,true);eq(iceCarrier.isLocked(),true);eq(iceLayer.adapter.field.isMatchableCover(iceCell),true);
 iceLayer.adapter.match([p(4,3)],new Set());eq(iceLayer.iceFx.activeCount,0);
 const oldIce=iceLayer.marks.get(iceKey).art,iceBatch=new Set();
 iceLayer.adapter.hit(iceCell,true,iceBatch);eq(oldIce.destroyed,true);eq(iceLayer.iceFx.activeCount,5);eq(iceLayer.motions.length,0);
 eq(iceLayer.marks.get(iceKey).sprite.y,0);eq(iceLayer.marks.get(iceKey).art.alpha,1);eq(iceCarrier.visible,true);eq(iceGoals,0);
 iceLayer.adapter.hit(iceCell,true,iceBatch);eq(iceLayer.iceFx.activeCount,5);
 for(let i=0;i<12;i++)iceLayer.tick(40);eq(iceLayer.iceFx.activeCount,0);
 iceLayer.adapter.hit(iceCell,true,new Set());eq(iceLayer.iceFx.activeCount,10);eq(iceLayer.marks.has(iceKey),false);
 eq(iceCarrier.visible,true);eq(iceCarrier.isLocked(),false);eq(iceGoals,1);
 iceLayer.reset();eq(iceLayer.iceFx.activeCount,0);eq(iceLayer.children.length,0);
 reduced=true;iceLayer.reset('ice');iceLayer.refresh();iceLayer.adapter.hit(iceCell,true,new Set());eq(iceLayer.iceFx.activeCount,0);eq(iceLayer.motions.length,0);
 reduced=false;iceLayer.reset();eq(iceLayer.children.length,0);
 const {IceFractureV2}=require('../src/ui/IceProductionV2.ts'),iceHost=new Container(),iceStress=new IceFractureV2(iceHost);
 for(let i=0;i<30;i++)iceStress.burst(i,0,50,true,i,2);eq(iceStress.activeCount,48);ok(iceHost.children.some(x=>x instanceof Sprite));
 for(let i=0;i<10;i++)iceStress.tick(50);eq(iceStress.activeCount,0);eq(iceHost.children.length,0);
 layer.reset('mixed2');layer.refresh();const before=layer.children.length;`,'V2 actual cover, adjacency rules, distinct stages and bounded cleanup');
});
edit('scripts/ac2405-obstacle-impact-regression.cjs',s=>{
    s=once(s,"    if(r==='pixi.js')return {Container,Graphics,Sprite,FillGradient};",`    if(r==='pixi.js')return {Container,Graphics,Sprite,FillGradient,Rectangle:class{constructor(x,y,width,height){Object.assign(this,{x,y,width,height});}},Texture:class{constructor(o){Object.assign(this,{source:o.source,width:o.frame.width,height:o.frame.height,orig:{width:o.frame.width,height:o.frame.height}});}},Assets:{async load(){return {width:192,height:192,orig:{width:192,height:192},source:{}};}}};`,'legacy fixture represents loaded shared assets while preserving missing-art test');
    return once(s,"console.log('AC.24.05: material profiles, HP-stage handoff, rapid hits, reduced effects and lifecycle verified');",`console.log('AC.24.05: material profiles, HP-stage handoff, rapid hits, reduced effects and lifecycle verified');
(async()=>{
    global.document={baseURI:'https://test.invalid/'};
    const {loadIceProductionArt,iceOverlayTexture}=require('../src/ui/IceProductionV2.ts');
    reduced=false;await loadIceProductionArt();
    const {layer,piece,goals}=host();
    layer.reset([{...p,kind:'ice',hp:2}]);layer.refreshIceArt();
    const key=p.row+':'+p.column,mark=layer.markers.get(key);
    assert.equal(mark.children[0].texture,iceOverlayTexture(2));assert.equal(piece.visible,true);assert.equal(piece.locked,true);
    const batch=new Set();layer.hit(p,true,batch);assert.equal(mark.destroyed,true);assert.equal(layer.iceFx.activeCount,5);
    assert.equal(layer.markers.get(key).children[0].texture,iceOverlayTexture(1));assert.equal(layer.transitions.length,0);assert.equal(layer.particles.length,0);
    layer.hit(p,true,batch);assert.equal(layer.iceFx.activeCount,5);assert.equal(goals(),0);
    layer.hit(p,true,new Set());assert.equal(piece.visible,true);assert.equal(piece.locked,false);assert.equal(goals(),1);assert.equal(layer.iceFx.activeCount,15);
    for(let i=0;i<10;i++)layer.tick(50);
    assert.equal(layer.iceFx.activeCount,0);assert.equal(layer.obstacleEffects.children.length,0);
    reduced=true;layer.reset([{...p,kind:'ice',hp:2}]);layer.hit(p,true,new Set());assert.equal(layer.iceFx.activeCount,0);
    layer.reset([]);assert.equal(layer.obstacleEffects.children.length,0);
    console.log('Ice Production 2.0: legacy cover identity, stage handoff, once-per-wave goal, visibility and reduced effects verified.');
})().catch(e=>{console.error(e);process.exitCode=1;});`,'legacy real layer regression stays intact and additional shared-art path');
});
const manifest=JSON.parse(fs.readFileSync(path.join(here,'manifest.json'),'utf8'));
const old={
    'iceV2-1.webp':'7fe6ce7471475ad25353b4ef076f3da9b4df4df6e31eb8350dc321b1830ca54f',
    'iceV2-2.webp':'91914af806585fdfb73faa84a5c43626e2d05a0f716d872b049a98c89c5e58b5'
};
// Accept the prior 2.0 release when reapplying on an already-installed source tree.
const previous20={
    'iceV2-1.webp':'e51a05e0883087bbf692511d62a5e1737e5149683bd0ca40f286a4c0c70d69a9',
    'iceV2-2.webp':'a320176fb2ec92cbb09e4d03973b329a6f1e5c59cd8fe58611ef243ba820dd0d',
    'ice-shards.webp':'dec92be8fce85386ef854cd4868a0f59e8dfd37e59072d5d991ff12b40ef36a2'
};
const previous21={
    'iceV2-1.webp':'5257dc84cfd9869c2f70bc0bfb05b08c368b13ce59efd76fcbb639bf1ab66707',
    'iceV2-2.webp':'1927e4d8011e6b51e42c097445a3e71d30a105c13f2247e36e8731d2773289aa',
    'ice-shards.webp':'c7a1620047bf20bc899fdaac102a257e88394de95b730caf1bc4b51308b9fbb8'
};
const hash=b=>createHash('sha256').update(b).digest('hex');
for(const name of ['iceV2-1.webp','iceV2-2.webp','ice-shards.webp']){
    const bytes=fs.readFileSync(path.join(here,name)),meta=manifest.assets[name];
    assert.equal(hash(bytes),meta.sha256,name);assert.equal(bytes.length,meta.bytes);
    assert.equal(bytes.readUIntLE(24,3)+1,192);assert.equal(bytes.readUIntLE(27,3)+1,192);assert(bytes[20]&0x10);
    const p='public/adventure-crafted/obstacles2509/'+name,target=path.join(root,p);
    if(fs.existsSync(target)){const h=hash(fs.readFileSync(target));assert(h===meta.sha256||h===old[name]||h===previous20[name]||h===previous21[name],'Unexpected prior ice asset '+name);}
    else assert(!old[name],'Missing original ice asset '+name);
    pending.set(p,bytes);
}
const pkg=read('package.json'),data=JSON.parse(pkg);
for(const [key,cmd] of [['prebuild','node scripts/ice-production-v2-regression.cjs'],['test:build-output','node scripts/ice-production-v2-regression.cjs --dist']]){
    assert.equal(typeof data.scripts[key],'string',key);
    if(!data.scripts[key].includes(cmd))data.scripts[key]=cmd+' && '+data.scripts[key];
}
pending.set('package.json',JSON.stringify(data,null,2)+'\n');
for(const name of ['IceFractureMotion.ts','IceProductionV2.ts'])pending.set('src/ui/'+name,fs.readFileSync(path.join(here,name)));
pending.set('scripts/ice-production-v2-regression.cjs',fs.readFileSync(path.join(here,'ice-production-v2-regression.cjs')));
for(const [p,b] of pending)fs.writeFileSync(path.join(root,p),b);
console.log('Square Ice Production 2.2: legacy + V2 transparent covers, two damage stages, shared preloading and bounded ice shards; original gameplay unchanged.');

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_CRYSTAL_GROWTH_V1',pending=new Map();
function once(s,old,next,label){
 const n=typeof old==='string'?s.split(old).length-1:[...s.matchAll(new RegExp(old.source,old.flags.includes('g')?old.flags:old.flags+'g'))].length;
 assert.equal(n,1,'Crystal Growth 1.0 source mismatch: '+label);return s.replace(old,next);
}
function edit(p,fn){const target=path.join(root,p),s=fs.readFileSync(target,'utf8');if(!s.includes(marker))pending.set(target,marker+'\n'+fn(s));}
edit('src/match3/ObstacleField2508.ts',s=>{
 s=once(s,'treasureMatches?: readonly FieldCell[];','treasureMatches?: readonly FieldCell[]; crystalMatches?: readonly FieldCell[];','source cells');
 s=once(s,/\.\.\.detail,\s*\}\);\s*\}\s*if \(spread\)/,m=>m.replace('...detail,','...detail, ...(crystal?{crystalMatches:treasureMatched}:{}) ,'),'real charge sources');
 return s;
});
edit('src/ui/ObstaclePreviewArt2509.ts',s=>{
 s="import { loadCrystalGrowthArt, crystalGoalTexture } from './CrystalGrowthArt';\n"+s;
 s=once(s,/\.\.\.\(mode\s*===\s*'amphora'\s*\|\|\s*mode\s*===\s*'mixed2'\s*\?\s*\[loadAmphoraWaterArt\(\)\]\s*:\s*\[\]\)/,
   "...(mode==='amphora'||mode==='mixed2'?[loadAmphoraWaterArt()]:[]), ...(mode==='crystal'||mode==='mixed2'?[loadCrystalGrowthArt()]:[])",'lazy atlas load');
 s=once(s,"if (kind === 'magicCrystal') return v2Texture(kind, 3, 'leaf') ?? Texture.EMPTY;","if (kind === 'magicCrystal') return crystalGoalTexture() ?? v2Texture(kind, 3, 'leaf') ?? Texture.EMPTY;",'goal icon');
 return s;
});
edit('src/ui/ObstaclePreviewLayer2509.ts',s=>{
 s="import { CrystalGrowthVisual, CrystalGrowthFx, crystalArtReady } from './CrystalGrowthArt';\nimport type { CrystalStage, CrystalPoint } from './CrystalGrowthMotion';\n"+s;
 s=once(s,'amphora?: WaterAmphoraVisual;','amphora?: WaterAmphoraVisual; crystal?: CrystalGrowthVisual;','mark type');
 s=once(s,/private readonly amphoraMarks\s*=\s*new Set<WaterAmphoraVisual>\(\);/,(m)=>m+`
    private readonly crystalFx=new CrystalGrowthFx(this);
    private readonly crystalMarks=new Set<CrystalGrowthVisual>();
    public crystalGoalTarget?:()=>CrystalPoint|undefined;
    public crystalGoalFlightPending(){return this.crystalFx.hasFlights;}`,'fx owners');
 s=once(s,'private clearArt() {','private clearArt() {\n        this.crystalFx.clear();this.crystalMarks.clear();','teardown');
 s=once(s,'private destroyHarmonyMark(mark: Mark) {','private destroyHarmonyMark(mark: Mark) {\n        if(mark.crystal)this.crystalMarks.delete(mark.crystal);','mark cleanup');
 s=once(s,'private draw(o: FieldObstacle, register = true) {',`private draw(o: FieldObstacle, register = true) {
        if(o.kind==='magicCrystal' && o.color && crystalArtReady()){
            const p=this.board.getViewPositionByGridPosition(o);
            const art=new CrystalGrowthVisual(o.value as CrystalStage,o.color,this.board.tileSize);
            art.position.set(p.x,p.y);this.addChild(art);
            const mark:Mark={art,crystal:art};
            if(register){this.marks.set(markKey(o,o.kind),mark);this.crystalMarks.add(art);}
            return mark;
        }`,'registered crystal');
 s=once(s,'const animate = !reducedEffects();',`const animate = !reducedEffects();
            if(change.kind==='magicCrystal' && old?.crystal && (change.action==='charge'||change.action==='collect')){
                const p=this.board.getViewPositionByGridPosition(change.cell), tile=this.board.tileSize, color=old.crystal.color;
                if(animate)this.crystalFx.charge((change.crystalMatches??[]).map(c=>this.board.getViewPositionByGridPosition(c)),p,tile,color);
                if(change.after<3)old.crystal.impact(change.after as CrystalStage,animate);
                else{
                    if(animate)this.crystalFx.collect(p,this.crystalGoalTarget?.(),tile,color,old.crystal.growth.span);
                    this.marks.delete(id);this.destroyHarmonyMark(old);
                }
                this.syncPiece(change.cell);
                const goal=creditedGoal(change);if(goal)this.onGoal?.(goal,change);
                continue;
            }`,'same mark growth, exact sources and final flight');
 s=once(s,'const delta = Math.min(50, Math.max(0, dt));',`const delta = Math.min(50, Math.max(0, dt));
        const crystalAnimate=!reducedEffects();
        if(crystalAnimate)this.crystalFx.tick(delta);else this.crystalFx.clear();
        for(const art of this.crystalMarks)art.tick(delta,crystalAnimate);`,'bounded animation');
 return s;
});
edit('src/screens/GameScreen.ts',s=>{
 s=once(s,'this.obstaclesV2.onGoal = (name, change) => {',`this.obstaclesV2.crystalGoalTarget=()=>{
            const i=this.level.spec.goals.findIndex(g=>g.name===v2Goal('magicCrystal'));
            const icon=i>=0&&this.level.remaining[i]>0?this.goalIcons[i]:undefined;
            return icon?this.obstaclesV2.toLocal(icon.getGlobalPosition()):undefined;
        };
        this.obstaclesV2.onGoal = (name, change) => {`,'actual HUD objective position');
 s=once(s,'if (active() && !reducedEffects()) await this.vfx.settleGoalFlights(epoch, active);',`if (active() && !reducedEffects()) await this.vfx.settleGoalFlights(epoch, active);
            for(let elapsed=0;elapsed<750&&active()&&!reducedEffects()&&this.obstaclesV2.crystalGoalFlightPending();elapsed+=50)
                if(!(await this.match3.board.waitForSpecial(50,epoch)))break;`,'victory waits for final collectible');
 return s;
});
edit('scripts/ac2509-obstacle-preview-regression.cjs',s=>{
 s=once(s,"for(let i=0;i<3;i++)a.match([p(2,2)],new Set(),'piece-newt');",`const crystalSources=[p(2,0),p(2,1),p(2,2)];
 a.match(crystalSources,new Set(),'piece-frog');eq(changes.at(-1).action,'reject');
 for(let i=0;i<3;i++){a.match(crystalSources,new Set(),'piece-newt');eq(changes.at(-1).crystalMatches,crystalSources);}`,'real groups and matching color');
 s=once(s,"layer.reset('amphora');layer.refresh();\n const waterCell",`layer.reset('crystal');layer.refresh();
 const crystalCell=p(2,3),crystalKey='2:3:magicCrystal',crystalStart=goals,crystalMark=layer.marks.get(crystalKey);
 const crystalGroup=[p(2,0),p(2,1),p(2,2)];layer.crystalGoalTarget=()=>({x:91,y:-230});
 eq(crystalMark.crystal.growth.stage,0);
 layer.adapter.hit(crystalCell,true,new Set());eq(crystalMark.crystal.growth.stage,0);
 layer.adapter.match(crystalGroup,new Set(),'piece-frog');eq(crystalMark.crystal.growth.stage,0);
 const crystalBatch=new Set();layer.adapter.match(crystalGroup,crystalBatch,'piece-newt');
 eq(layer.marks.get(crystalKey),crystalMark);eq(crystalMark.crystal.growth.stage,1);ok(layer.crystalFx.count>0);
 layer.adapter.match(crystalGroup,crystalBatch,'piece-newt');eq(crystalMark.crystal.growth.stage,1);
 for(let i=0;i<8;i++)layer.tick(50);
 eq(crystalMark.crystal.growth.span,.49);
 layer.adapter.match(crystalGroup,new Set(),'piece-newt');eq(crystalMark.crystal.growth.stage,2);
 layer.adapter.match(crystalGroup,new Set(),'piece-newt');eq(layer.marks.has(crystalKey),false);eq(goals,crystalStart+1);
 eq(board.getPieceByPosition(crystalCell).visible,true);ok(layer.crystalGoalFlightPending());
 for(let i=0;i<15;i++)layer.tick(50);eq(layer.crystalGoalFlightPending(),false);eq(layer.crystalFx.count,0);
 layer.reset();eq(layer.crystalMarks.size,0);eq(layer.children.length,0);
 layer.reset('crystal');layer.refresh();reduced=true;
 layer.adapter.match(crystalGroup,new Set(),'piece-newt');eq(layer.marks.get(crystalKey).crystal.growth.span,.49);eq(layer.crystalFx.count,0);
 reduced=false;layer.reset();eq(layer.children.length,0);
 layer.reset('amphora');layer.refresh();
 const waterCell`,'renderer growth, duplicate, release and cleanup');
 const start=s.indexOf("await loadV2ObstacleArt('mixed2')");assert.ok(start>=0);
 s=s.slice(0,start)+s.slice(start).replace(/eq\(loads,(\d+)/g,(_,n)=>'eq(loads,'+(+n+1));
 return s;
});
for(const [target,value] of pending)fs.writeFileSync(target,value);
for(const [source,target] of [['CrystalGrowthMotion.ts','src/ui/CrystalGrowthMotion.ts'],['CrystalGrowthArt.ts','src/ui/CrystalGrowthArt.ts'],['crystal-growth-regression.cjs','scripts/crystal-growth-regression.cjs']])fs.copyFileSync(path.join(here,source),path.join(root,target));
const dir=path.join(root,'public/adventure-crafted/crystal-growth-v1');fs.mkdirSync(dir,{recursive:true});fs.copyFileSync(path.join(here,'atlas.webp'),path.join(dir,'atlas.webp'));
const packagePath=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(packagePath,'utf8'));
for(const [key,flag] of [['prebuild',''],['test:build-output',' --dist']])if(!pkg.scripts[key].includes('crystal-growth-regression'))pkg.scripts[key]='node scripts/crystal-growth-regression.cjs'+flag+' && '+pkg.scripts[key];
fs.writeFileSync(packagePath,JSON.stringify(pkg,null,2)+'\n');
console.log('Crystal Growth 1.0 installed: colored matte crystal, real match energy, goal flight.');

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_SAND_PRODUCTION_V1',pending=new Map();
function once(s,old,next,label){
 const n=typeof old==='string'?s.split(old).length-1:[...s.matchAll(new RegExp(old.source,old.flags.includes('g')?old.flags:old.flags+'g'))].length;
 assert.equal(n,1,'Sand Production 1.0 source mismatch: '+label);return s.replace(old,next);
}
function edit(p,fn){const target=path.join(root,p),s=fs.readFileSync(target,'utf8');if(!s.includes(marker))pending.set(target,marker+'\n'+fn(s));}
edit('src/ui/ObstaclePreviewArt2509.ts',s=>{
 s="import { loadSandProductionArt, sandGoalTexture } from './SandProductionArt';\n"+s;
 s=once(s,/\.\.\.\(mode\s*===\s*'crystal'\s*\|\|\s*mode\s*===\s*'mixed2'\s*\?\s*\[loadCrystalGrowthArt\(\)\]\s*:\s*\[\]\)/,
  "...(mode==='crystal'||mode==='mixed2'?[loadCrystalGrowthArt()]:[]), ...(mode==='sand'||mode==='mixed2'?[loadSandProductionArt()]:[])",'applicable level atlas');
 s=once(s,'export function v2GoalTexture(kind: FieldObstacleKind) {',`export function v2GoalTexture(kind: FieldObstacleKind) {
    if(kind==='sand')return sandGoalTexture()??v2Texture(kind,2)??Texture.EMPTY;`,'goal icon');
 return s;
});
edit('src/ui/ObstaclePreviewLayer2509.ts',s=>{
 s="import { SandVisual, SandDustFx, sandArtReady } from './SandProductionArt';\nimport type { SandStage } from './SandProductionMotion';\n"+s;
 s=once(s,'crystal?: CrystalGrowthVisual;','crystal?: CrystalGrowthVisual; sand?: SandVisual;','mark type');
 s=once(s,/private readonly crystalMarks\s*=\s*new Set<CrystalGrowthVisual>\(\);/,m=>m+'\n    private readonly sandFx=new SandDustFx(this);\n    private readonly sandMarks=new Set<SandVisual>();','visual ownership');
 s=once(s,'private destroyHarmonyMark(mark: Mark) {','private destroyHarmonyMark(mark: Mark) {\n        if(mark.sand)this.sandMarks.delete(mark.sand);','mark cleanup');
 s=once(s,'private clearArt() {','private clearArt() {\n        this.sandFx.clear();this.sandMarks.clear();','reset');
 s=once(s,'private draw(o: FieldObstacle, register = true) {',`private draw(o: FieldObstacle, register = true) {
        if(o.kind==='sand' && (o.value===1||o.value===2) && sandArtReady()){
            const p=this.board.getViewPositionByGridPosition(o),sand=new SandVisual(o.value,this.board.tileSize,p.x,p.y);
            this.ground.addChild(sand.ground);this.addChild(sand.front);this.setChildIndex?.(sand.front,0);
            const mark:Mark={art:sand.ground,front:sand.front,sand};
            if(register){this.marks.set(markKey(o,o.kind),mark);this.sandMarks.add(sand);}
            return mark;
        }`,'registered rear and front layers');
 s=once(s,'const animate = !reducedEffects();',`const animate = !reducedEffects();
            if(change.kind==='sand' && old?.sand && (change.action==='damage'||change.action==='collect')){
                const p=this.board.getViewPositionByGridPosition(change.cell);
                if(animate)this.sandFx.hit(p.x,p.y,this.board.tileSize,change.before as SandStage,
                    change.cell.row*19+change.cell.column*7+change.before*73);
                if(change.after>0)old.sand.impact(animate);
                else{this.marks.delete(id);this.destroyHarmonyMark(old);}
                const goal=creditedGoal(change);if(goal)this.onGoal?.(goal,change);
                continue;
            }`,'same cell, impact once, goal only on final clearing');
 s=once(s,'const delta = Math.min(50, Math.max(0, dt));',`const delta = Math.min(50, Math.max(0, dt));
        const sandAnimate=!reducedEffects();
        if(sandAnimate)this.sandFx.tick(delta);else this.sandFx.clear();
        for(const sand of this.sandMarks)sand.tick(delta,sandAnimate);`,'bounded frame motion');
 return s;
});
edit('scripts/ac2509-obstacle-preview-regression.cjs',s=>{
 s=once(s,"layer.reset('crystal');layer.refresh();\n const crystalCell",`layer.reset('sand');layer.refresh();
 const sandCell=p(7,3),sandKey='7:3:sand',sandStart=goals,sandMark=layer.marks.get(sandKey);
 eq(sandMark.sand.settle.stage,2);eq(sandMark.art.parent,layer.ground);eq(sandMark.front.parent,layer);
 eq(board.getPieceByPosition(sandCell).isLocked(),false);eq(board.getPieceByPosition(sandCell).visible,true);
 layer.adapter.match([p(6,1),p(6,2),p(6,3)],new Set(),'piece-dragon');eq(sandMark.sand.settle.stage,2);
 const sandBatch=new Set(),sandGroup=[p(5,3),p(6,3),p(7,3)];
 layer.adapter.match(sandGroup,sandBatch,'piece-frog');eq(layer.marks.get(sandKey),sandMark);eq(sandMark.sand.settle.stage,1);ok(layer.sandFx.count>0);
 layer.adapter.hit(sandCell,false,sandBatch);eq(layer.marks.get(sandKey),sandMark);
 eq(goals,sandStart);eq(board.getPieceByPosition(sandCell).isLocked(),false);
 for(let i=0;i<16;i++)layer.tick(50);
 eq(sandMark.sand.settle.fullAlpha,0);eq(layer.sandFx.count,0);eq(sandMark.front.parent,layer);
 layer.adapter.hit(sandCell,true,new Set());eq(layer.marks.has(sandKey),false);eq(goals,sandStart+1);eq(board.getPieceByPosition(sandCell).isLocked(),false);ok(layer.sandFx.count>0);
 layer.adapter.hit(sandCell,true,new Set());eq(goals,sandStart+1);
 for(let i=0;i<16;i++)layer.tick(50);eq(layer.sandFx.count,0);
 layer.reset();eq(layer.sandMarks.size,0);eq(layer.children.length,0);eq(layer.ground.children.length,0);
 layer.reset('sand');layer.refresh();reduced=true;
 layer.adapter.match(sandGroup,new Set(),'piece-frog');eq(layer.marks.get(sandKey).sand.settle.fullAlpha,0);eq(layer.sandFx.count,0);
 layer.adapter.hit(sandCell,true,new Set());eq(layer.sandFx.count,0);eq(layer.marks.has(sandKey),false);
 reduced=false;layer.reset();eq(layer.children.length,0);eq(layer.ground.children.length,0);
 layer.reset('sand');layer.refresh();
 layer.adapter.match(sandGroup,new Set(),'piece-frog');layer.adapter.hit(sandCell,true,new Set());ok(layer.sandFx.count>0);
 layer.reset();eq(layer.sandFx.count,0);eq(layer.sandMarks.size,0);eq(layer.children.length,0);eq(layer.ground.children.length,0);
 const {SandDustFx}=require('../src/ui/SandProductionArt.ts'),sandHost=new Container(),sandStress=new SandDustFx(sandHost);
 for(let i=0;i<20;i++)sandStress.hit(i,0,50,2,i);eq(sandStress.count,96);eq(sandHost.children.length,1);
 for(let i=0;i<16;i++)sandStress.tick(50);eq(sandStress.count,0);eq(sandHost.children.length,0);
 layer.reset('crystal');layer.refresh();
 const crystalCell`,'two hits, match and bonus, fixed layers, dust, duplicate guard and reduced effects');
 const start=s.indexOf("await loadV2ObstacleArt('mixed2')");assert.ok(start>=0);
 s=s.slice(0,start)+s.slice(start).replace(/eq\(loads,(\d+)/g,(_,n)=>'eq(loads,'+(+n+1));
 return s;
});
for(const [target,value] of pending)fs.writeFileSync(target,value);
for(const [source,target] of [['SandProductionMotion.ts','src/ui/SandProductionMotion.ts'],['SandProductionArt.ts','src/ui/SandProductionArt.ts'],['sand-production-regression.cjs','scripts/sand-production-regression.cjs']])fs.copyFileSync(path.join(here,source),path.join(root,target));
const dir=path.join(root,'public/adventure-crafted/sand-production-v1');fs.mkdirSync(dir,{recursive:true});fs.copyFileSync(path.join(here,'atlas.webp'),path.join(dir,'atlas.webp'));
const packagePath=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(packagePath,'utf8'));
for(const [key,flag] of [['prebuild',''],['test:build-output',' --dist']])if(!pkg.scripts[key].includes('sand-production-regression'))pkg.scripts[key]='node scripts/sand-production-regression.cjs'+flag+' && '+pkg.scripts[key];
fs.writeFileSync(packagePath,JSON.stringify(pkg,null,2)+'\n');
console.log('Sand Production 1.0 installed: fixed dry ground coating, two stages, falling particles and goal icon.');

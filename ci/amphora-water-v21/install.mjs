import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_AMPHORA_WATER_V21',pending=new Map();
function once(s,old,next,label){
 const n=typeof old==='string'?s.split(old).length-1:[...s.matchAll(new RegExp(old.source,old.flags.includes('g')?old.flags:old.flags+'g'))].length;
 assert.equal(n,1,'Amphora Water 2.1 source mismatch: '+label);return s.replace(old,next);
}
function edit(p,fn){const target=path.join(root,p),s=fs.readFileSync(target,'utf8');if(!s.includes(marker))pending.set(target,marker+'\n'+fn(s));}
edit('src/ui/ObstaclePreviewArt2509.ts',s=>{
 s="import { loadAmphoraWaterArt, amphoraWaterTexture } from './AmphoraWaterArt';\n"+s;
 s=once(s,/\.\.\.\(mode\s*===\s*'chest'\s*\|\|\s*mode\s*===\s*'mixed2'\s*\?\s*\[loadTreasureRegionArt\(\)\]\s*:\s*\[\]\)/,
   "...(mode==='chest'||mode==='mixed2'?[loadTreasureRegionArt()]:[]), ...(mode==='amphora'||mode==='mixed2'?[loadAmphoraWaterArt()]:[])",'lazy atlas load');
 s=once(s,/const crate\s*=\s*kind\s*===\s*'crate'\s*&&\s*stage\s*>\s*0\s*\?\s*harmonyCrate\(stage\)\s*:\s*undefined;/,`if(kind==='sealedAmphora'){
        const waterAmphora=amphoraWaterTexture(stage);if(waterAmphora)return waterAmphora;
    }
    const crate = kind === 'crate' && stage > 0 ? harmonyCrate(stage) : undefined;`,'stage and goal texture');
 return s;
});
edit('src/ui/ObstaclePreviewLayer2509.ts',s=>{
 s="import { WaterAmphoraVisual, AmphoraWaterFx, amphoraWaterTexture } from './AmphoraWaterArt';\nimport type { AmphoraStage } from './AmphoraWaterMotion';\n"+s;
 s=once(s,'treasure?: TreasureRegionVisual;','treasure?: TreasureRegionVisual; amphora?: WaterAmphoraVisual;','mark type');
 s=once(s,/private readonly treasureFx\s*=\s*new TreasureCollectionFx\(this\);/,(m)=>m+'\n    private readonly amphoraFx=new AmphoraWaterFx(this);\n    private readonly amphoraMarks=new Set<WaterAmphoraVisual>();','fx owners');
 s=once(s,'private clearArt() {','private clearArt() {\n        this.amphoraFx.clear();this.amphoraMarks.clear();','teardown');
 s=once(s,'private destroyHarmonyMark(mark: Mark) {','private destroyHarmonyMark(mark: Mark) {\n        if(mark.amphora)this.amphoraMarks.delete(mark.amphora);','mark cleanup');
 s=once(s,'private draw(o: FieldObstacle, register = true) {',`private draw(o: FieldObstacle, register = true) {
        const amphoraTexture=o.kind==='sealedAmphora'?amphoraWaterTexture(o.value):undefined;
        if(amphoraTexture){
            const p=this.board.getViewPositionByGridPosition(o);
            const art=new WaterAmphoraVisual(o.value as AmphoraStage,this.board.tileSize,amphoraTexture);
            art.position.set(p.x,p.y);this.addChild(art);
            const mark:Mark={art,amphora:art};
            if(register){this.marks.set(markKey(o,o.kind),mark);this.amphoraMarks.add(art);}
            return mark;
        }`,'registered water vessel');
 s=once(s,'const animate = !reducedEffects();',`const animate = !reducedEffects();
            if(change.kind==='sealedAmphora' && old?.amphora && (change.action==='damage'||change.action==='collect')){
                const p=this.board.getViewPositionByGridPosition(change.cell);
                if(animate)this.amphoraFx.hit(p.x,p.y,this.board.tileSize,change.after,old.amphora.drain.level);
                if(change.after>0)old.amphora.impact(change.after as AmphoraStage,animate);
                else{this.marks.delete(id);this.destroyHarmonyMark(old);}
                this.syncPiece(change.cell);
                const goal=creditedGoal(change);if(goal)this.onGoal?.(goal,change);
                continue;
            }`,'update intact mark, once-only goal, release chip');
 s=once(s,'const delta = Math.min(50, Math.max(0, dt));',`const delta = Math.min(50, Math.max(0, dt));
        const amphoraAnimate=!reducedEffects();
        if(amphoraAnimate)this.amphoraFx.tick(delta);else this.amphoraFx.clear();
        for(const art of this.amphoraMarks)art.tick(delta,this.amphoraFx,amphoraAnimate);`,'per-frame bounded visual motion');
 return s;
});
edit('scripts/ac2509-obstacle-preview-regression.cjs',s=>{
 s=once(s,"['roundRect','stroke','fill','circle','moveTo','lineTo']","['roundRect','stroke','fill','circle','moveTo','lineTo','clear','bezierCurveTo','quadraticCurveTo']",'mock Graphics clear');
 s=once(s,"layer.reset('chest');layer.refresh();",`layer.reset('amphora');layer.refresh();
 const waterCell=p(5,5),waterKey='5:5:sealedAmphora',waterStart=goals,waterMark=layer.marks.get(waterKey);
 eq(waterMark.amphora.drain.stage,3);eq(waterMark.amphora.drain.level,.96);
 layer.adapter.hit(waterCell,true,new Set());eq(layer.marks.get(waterKey),waterMark);eq(waterMark.amphora.drain.stage,2);
 for(let i=0;i<18;i++)layer.tick(50);eq(waterMark.amphora.drain.level,.72);eq(waterMark.amphora.drain.active,false);
 layer.adapter.hit(waterCell,true,new Set());eq(waterMark.amphora.drain.stage,1);layer.tick(50);ok(waterMark.amphora.drain.level<.72);
 layer.adapter.hit(waterCell,true,new Set());eq(layer.marks.has(waterKey),false);eq(goals,waterStart+1);eq(board.getPieceByPosition(waterCell).visible,true);ok(layer.amphoraFx.count>0);
 for(let i=0;i<20;i++)layer.tick(50);eq(layer.amphoraFx.count,0);
 layer.reset();eq(layer.amphoraMarks.size,0);eq(layer.children.length,0);
 layer.reset('amphora');layer.refresh();reduced=true;
 layer.adapter.hit(waterCell,true,new Set());eq(layer.marks.get(waterKey).amphora.drain.level,.72);eq(layer.amphoraFx.count,0);
 reduced=false;layer.reset();eq(layer.children.length,0);
 layer.reset('chest');layer.refresh();`,'real adapter renderer stages and cleanup');
 const start=s.indexOf("await loadV2ObstacleArt('mixed2')");assert.ok(start>=0);
 s=s.slice(0,start)+s.slice(start).replace(/eq\(loads,(\d+)/g,(_,n)=>'eq(loads,'+(+n+1));
 return s;
});
for(const [target,value] of pending)fs.writeFileSync(target,value);
for(const [source,target] of [['AmphoraWaterMotion.ts','src/ui/AmphoraWaterMotion.ts'],['AmphoraWaterArt.ts','src/ui/AmphoraWaterArt.ts'],['amphora-water-regression.cjs','scripts/amphora-water-regression.cjs']])fs.copyFileSync(path.join(here,source),path.join(root,target));
const dir=path.join(root,'public/adventure-crafted/amphora-water-v21');fs.mkdirSync(dir,{recursive:true});fs.copyFileSync(path.join(here,'atlas.webp'),path.join(dir,'atlas.webp'));
const packagePath=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(packagePath,'utf8'));
for(const [key,flag] of [['prebuild',''],['test:build-output',' --dist']])if(!pkg.scripts[key].includes('amphora-water-regression'))pkg.scripts[key]='node scripts/amphora-water-regression.cjs'+flag+' && '+pkg.scripts[key];
fs.writeFileSync(packagePath,JSON.stringify(pkg,null,2)+'\n');
console.log('Amphora Water 2.1 installed: approved ceramic atlas, staged liquid, gravity-driven visual fragments.');

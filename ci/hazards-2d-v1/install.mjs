import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=process.env.HAZARDS_ROOT||path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_HAZARDS_2D_V1', pending=new Map();
const flex=s=>new RegExp(s.trim().split(/\s+/).map(x=>x.replace(/[.*+?^$${}()|[\]\\]/g,'\\$&')).join('\\s*'),'g');
function one(s,a,b,label){const re=typeof a==='string'?flex(a):new RegExp(a.source,a.flags.includes('g')?a.flags:a.flags+'g');assert.equal([...s.matchAll(re)].length,1,label||String(a));return s.replace(re,b);}
function edit(file,fn){const target=path.join(root,file),s=fs.readFileSync(target,'utf8');if(!s.includes(marker))pending.set(target,marker+'\n'+fn(s));}
edit('src/ui/ObstaclePreviewArt2509.ts',s=>{
 s="import { loadHazardObstacleArt, hazardObstacleTexture, hazardOverlayTexture } from './HazardObstacleArt';\n"+s;
 s=one(s,'return Promise.all([loading, loading2512]).then(() => undefined);','return Promise.all([loading, loading2512, loadHazardObstacleArt()]).then(() => undefined);');
 s=one(s,'const frontier = frontierTexture(kind, stage);','const hazard = hazardObstacleTexture(kind, stage); if (hazard) return hazard; const frontier = frontierTexture(kind, stage);');
 s=one(s,"return textures.get(name + '-1');","return hazardOverlayTexture(name) ?? textures.get(name + '-1');");
 return s;
});
edit('src/ui/ObstaclePreviewLayer2509.ts',s=>{
 s="import { isProductionHazard } from './HazardObstacleArt';\n"+s;
 s=one(s,'type RelicFlight = { art: Sprite; elapsed: number; x: number; y: number; base: number };','type RelicFlight = { art: Sprite; elapsed: number; x: number; y: number; base: number; target?: {x:number;y:number} };');
 s=one(s,'public crystalGoalTarget?: () => CrystalPoint | undefined;','public crystalGoalTarget?: () => CrystalPoint | undefined; public pearlGoalTarget?: () => {x:number;y:number} | undefined;');
 s=one(s,"sprite.y = ground ||","sprite.y = ground || isProductionHazard(o.kind) ||");
 // Bound the new art to the cell and use the existing warning opacity animation.
 s=one(s,"add(o, 'captured', v2Texture('magicTrap', 2), 0x60c2a2);","add(o, 'captured', v2Texture('magicTrap', 2), 0xeaa347);");
 // Remove the old full-sprite fade when a pearl or trap breaks. The visible open shell/frame retires normally.
 s=one(s,/'magicTrap',\s*'pearlShell',\s*'ancientStatue',/,"'ancientStatue',");
 // Preserve the goal event and send the isolated pearl art to the exact HUD icon once.
 s=one(s,"const finalTexture = change.kind === 'regeneratingCrystal'",`if (animate && change.kind === 'pearlShell' && change.after === 0 && (change.action === 'damage' || change.action === 'collect') && this.relics.length < 12) {
     const texture = v2Texture('pearlShell', 0);
     if (texture) {
         const p = this.board.getViewPositionByGridPosition(change.cell), art = new Sprite(texture);
         art.anchor.set(0.5);
         const base = this.board.tileSize * 0.65 / Math.max(1, texture.width, texture.height);
         art.position.set(p.x,p.y);
         art.scale.set(base);
         this.addChild(art);
         this.relics.push({art,elapsed:0,x:p.x,y:p.y,base,target:this.pearlGoalTarget?.() ?? {x:0,y:-this.board.getHeight()/2-14}});
     }
 } 
 const finalTexture = change.kind === 'regeneratingCrystal'`);
 s=one(s,"finalTexture ) { const full = this.draw(","finalTexture && change.kind !== 'pearlShell' ) { const full = this.draw(");
 // Newly approved shards fall rather than leave a second silhouette.
 s=one(s, "if (this.particles.length >= 72) return;", `if (isProductionHazard(change.kind) && change.after===0 && (change.action==='damage'||change.action==='collect')) {
     const p=this.board.getViewPositionByGridPosition(change.cell), size=this.board.tileSize;
     for(let i=0;i<12 && this.particles.length<72;i++){
         const w=size*(0.075+(i%4)*0.012),a=i*2.399963;
         const palette=change.kind==='magicTrap'?[0xeaa347,0x9e5b1d]:change.kind==='frostTotem'?[0x6dbbd4,0xb2f1ff]:change.kind==='sandVortex'?[0xe8b15d,0xb76d27]:[0xf6a68d,0xbb5748];
         const grain=new Graphics().moveTo(-w,-w*.6).lineTo(w*.9,-w*.35).lineTo(w*.3,w).lineTo(-w*.7,w*.4).lineTo(-w,-w*.6).fill(palette[i%2]);
         grain.position.set(p.x,p.y); this.addChild(grain);
         this.particles.push({art:grain,elapsed:0,dx:Math.cos(a)*size*.78,dy:size*(0.45+(i%3)*.17),life:420+i*12,x:p.x+Math.cos(a)*size*.22,y:p.y+Math.sin(a)*size*.22});
     }
     return;
 }
 if (this.particles.length >= 72) return;`);
 s=one(s,"const t = Math.min(1, r.elapsed / 490), ease = t * t;",`const t = Math.min(1, r.elapsed / (r.target ? 600 : 490)), ease = t * t;
            if (r.target) {
                r.art.position.set(r.x+(r.target.x-r.x)*ease,r.y+(r.target.y-r.y)*ease-Math.sin(Math.PI*t)*this.board.tileSize*.6);
                r.art.scale.set(r.base*(1-.62*t));
                r.art.alpha=t<.86?1:(1-t)/.14;
                if(t>=1){r.art.destroy();this.relics.splice(i,1);} 
                continue;
            }`);
 return s;
});
edit('src/screens/GameScreen.ts',s=>one(s,'this.obstaclesV2.onGoal = (name, change) => {',`this.obstaclesV2.pearlGoalTarget = () => {
            const i=this.level.spec.goals.findIndex(g=>g.name===v2Goal('pearlShell'));
            const icon=i>=0&&this.level.remaining[i]>0?this.goalIcons[i]:undefined;
            return icon?this.obstaclesV2.toLocal(icon.getGlobalPosition()):undefined;
        };
        this.obstaclesV2.onGoal = (name, change) => {`));
// One additional lazily loaded atlas; retain every historical count assertion.
const previewPath=path.join(root,'scripts/ac2509-obstacle-preview-regression.cjs');
const preview=fs.readFileSync(previewPath,'utf8');
if(!preview.includes('MAKAR_HAZARDS_2D_ATLAS_TEST')){
 const start=preview.indexOf("await loadV2ObstacleArt('mixed4')");
 assert.ok(start>=0);
 const tail=preview.slice(start).replace(/eq\(loads,(\d+)(?=[,)])/g,(_,n)=>'eq(loads,'+(Number(n)+1));
 const next=preview.slice(0,start)+tail;
 pending.set(previewPath,'// MAKAR_HAZARDS_2D_ATLAS_TEST\n'+next.replace("for(const name of ['freeze','frostWarning','vortexWarning'])ok(v2HazardTexture(name));","for(const name of ['freeze','frostWarning','vortexWarning'])ok(v2HazardTexture(name)); eq(v2Texture('pearlShell',0).width,252); eq(v2Texture('magicTrap',2).width,252);"));
}
for(const [target,s] of pending)fs.writeFileSync(target,s);
fs.copyFileSync(path.join(here,'HazardObstacleArt.ts'),path.join(root,'src/ui/HazardObstacleArt.ts'));
const dir=path.join(root,'public/adventure-crafted/hazards-2d-v1');fs.mkdirSync(dir,{recursive:true});fs.copyFileSync(path.join(here,'atlas.webp'),path.join(dir,'atlas.webp'));
fs.copyFileSync(path.join(here,'hazards-2d-regression.cjs'),path.join(root,'scripts/hazards-2d-regression.cjs'));
const pkgPath=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath));
for(const [key,flag] of [['prebuild',''],['test:build-output',' --dist']])if(!pkg.scripts[key].includes('hazards-2d-regression'))pkg.scripts[key]='node scripts/hazards-2d-regression.cjs'+flag+' && '+pkg.scripts[key];
fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');
console.log('Hazards 2D 1.0: installed approved 2D atlas, destruction and HUD pearl flight.');

import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=process.env.FINALE_2D_ROOT||path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_FINALE_2D_V1',pending=new Map();
const flex=s=>new RegExp(s.trim().split(/\s+/).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('\\s*'),'g');
function one(s,a,b){const r=typeof a==='string'?flex(a):new RegExp(a.source,a.flags.includes('g')?a.flags:a.flags+'g');assert.equal([...s.matchAll(r)].length,1,String(a));return s.replace(r,b);}
function edit(file,fn){const target=path.join(root,file),s=fs.readFileSync(target,'utf8');if(!s.includes(marker))pending.set(target,marker+'\n'+fn(s));}
edit('src/ui/ObstaclePreviewArt2509.ts',s=>{
 s="import {loadFinaleObstacleArt,finaleObstacleTexture} from './FinaleObstacleArt';\n"+s;
 s=one(s,'return Promise.all([loading, loading2520]).then(() => undefined);','return Promise.all([loading,loading2520,loadFinaleObstacleArt()]).then(()=>undefined);');
 s=one(s,/\.\.\.\(mode\s*===\s*'platform'\s*\|\|\s*mode\s*===\s*'mixed11'\s*\?\s*\[loadElementalObstacleArt\(\)\]\s*:\s*\[\]\),?/,"...(mode==='platform'||mode==='mixed11'?[loadElementalObstacleArt()]:[]),...(mode==='platform'?[]:[loadFinaleObstacleArt()]),");
 s=one(s,'const elemental = elementalObstacleTexture(kind, stage, color, direction);','const finale=finaleObstacleTexture(kind,stage,color,direction,phase);if(finale)return finale;const elemental=elementalObstacleTexture(kind,stage,color,direction);');
 return s;
});
edit('src/ui/ObstaclePreviewLayer2509.ts',s=>{
 s="import {finaleObstacleTexture} from './FinaleObstacleArt';\n"+s;
 s=one(s,'private burst(change: FieldChange) {\n        if (reducedEffects()) return;',`private burst(change: FieldChange) {
 if(reducedEffects())return;
 if(change.kind==='waterAltar'&&['charge','flood'].includes(change.action)&&finaleObstacleTexture(change.kind,change.after)){
    this.rewardFx.wave(this.board.getViewPositionByGridPosition(change.cell),this.board.tileSize*(change.action==='flood'?1.5:.55),0x67f0ef);return;
 }
 if(change.kind==='magicVortex'&&change.action==='absorb'&&change.source&&finaleObstacleTexture(change.kind,1)){
    this.rewardFx.wave(this.board.getViewPositionByGridPosition(change.source),this.board.tileSize*.53,0xb38cff);return;
 }
 if(['prismCrystal','movingGuardian','chameleon','magicVortex'].includes(change.kind)&&['damage','refract'].includes(change.action)&&finaleObstacleTexture(change.kind,change.before,change.color,change.direction)){
    const p=this.board.getViewPositionByGridPosition(change.cell),size=this.board.tileSize;
    const palettes={coral:[0xff9c81,0xe85151],aqua:[0x94f0ff,0x25acdf],leaf:[0xbbf08b,0x67bd68],gold:[0xffe592,0xe4a33e]};
    const palette=change.kind==='movingGuardian'?[0xb9c7d8,0xe6ac3a]:change.kind==='magicVortex'?[0x9b7af0,0x67dcff]:palettes[change.color??'aqua'];
    for(let i=0;i<(change.after===0?14:7)&&this.particles.length<72;i++){
      const a=i*2.399963,w=size*(.055+(i%3)*.013);
      const art=new Graphics().moveTo(-w,-w*.7).lineTo(w,-w*.25).lineTo(w*.32,w).lineTo(-w*.62,w*.45).lineTo(-w,-w*.7).fill(palette[i%2]);
      art.position.set(p.x,p.y);this.addChild(art);
      this.particles.push({art,elapsed:0,dx:Math.cos(a)*size*.68,dy:size*(.35+(i%4)*.14),life:390+i*13,x:p.x+Math.cos(a)*size*.17,y:p.y+Math.sin(a)*size*.17});
    }
    return;
 }
`);
 s=one(s,"change.kind !== 'rotatingDisc' &&", "change.kind !== 'rotatingDisc' && !(['damage','refract','flood','charge'].includes(change.action)&&finaleObstacleTexture(change.kind,change.before,change.color,change.direction)) &&");
 s=one(s,/"?['"]movingGuardian['"],\s*['"]chameleon['"],\s*['"]magicVortex['"],?\s*\]\.includes\(change\.kind\)\)\)/, "'movingGuardian','chameleon','magicVortex',].includes(change.kind)&&!finaleObstacleTexture(change.kind,change.before,change.color,change.direction)))");
 // The final water/prism authored stage uses the existing flood/refract motion. The final guardian/chameleon/vortex is pure debris.
 return s;
});
edit('scripts/ac2509-obstacle-preview-regression.cjs',s=>{
 const start=s.indexOf("await loadV2ObstacleArt('platform')");assert.ok(start>=0);
 s=s.slice(0,start)+s.slice(start).replace(/eq\(loads,(\d+)(?=[,)])/g,(_,n)=>'eq(loads,'+(Number(n)+1));
 s=one(s,"ok(v2StrikeTexture('prismCrystal'));for(const k of ['movingPlatform','waterAltar','prismCrystal','movingGuardian'])ok(v2GoalTexture(k)!==Texture.EMPTY);",`
 ok(v2StrikeTexture('prismCrystal'));for(const k of ['movingPlatform','waterAltar','prismCrystal','movingGuardian'])ok(v2GoalTexture(k)!==Texture.EMPTY);
 const {finaleObstacleTexture}=require('../src/ui/FinaleObstacleArt.ts');
 for(const hp of [1,2,3]){eq(new Set(fieldColors.map(color=>v2Texture('prismCrystal',hp,color))).size,4);eq(new Set(fieldDirections.map(direction=>v2Texture('movingGuardian',hp,undefined,direction))).size,4);}
 for(let hp=0;hp<=3;hp++)eq(v2Texture('waterAltar',hp),finaleObstacleTexture('waterAltar',hp));
 `);
 s=one(s,"ok(v2HazardTexture('vortexPullTarget'));for(const k of ['chameleon','magicVortex'])ok(v2GoalTexture(k)!==Texture.EMPTY);",`
 ok(v2HazardTexture('vortexPullTarget'));for(const k of ['chameleon','magicVortex'])ok(v2GoalTexture(k)!==Texture.EMPTY);
 for(const hp of [1,2,3]){
 eq(new Set(fieldColors.map(color=>v2Texture('chameleon',hp,color))).size,4);
 ok(v2Texture('magicVortex',hp)!==v2Texture('magicVortex',hp,undefined,undefined,'cooldown'));
 eq(v2Texture('magicVortex',hp),finaleObstacleTexture('magicVortex',hp));
 }
 `);
 s=one(s,"eq(waterPiece.isLocked(),true);\n for(let i=0;i<3;i++)live.adapter.match([p(3,1)],new Set());","eq(waterPiece.isLocked(),true);eq(live.marks.get('3:2:waterAltar').sprite.texture,finaleObstacleTexture('waterAltar',0));for(let i=0;i<3;i++){live.adapter.match([p(3,1)],new Set());if(i<2)eq(live.marks.get('3:2:waterAltar').sprite.texture,finaleObstacleTexture('waterAltar',i+1));}");
 s=one(s,"eq(fake.getPieceByPosition(gt),guardRider);eq(at(live.adapter,gt,'movingGuardian').direction,'down');","eq(fake.getPieceByPosition(gt),guardRider);eq(at(live.adapter,gt,'movingGuardian').direction,'down');eq(live.marks.get('3:3:movingGuardian').sprite.texture,finaleObstacleTexture('movingGuardian',3,undefined,'down'));");
 return s;
});
for(const [file,s] of pending)fs.writeFileSync(file,s);
fs.copyFileSync(path.join(here,'FinaleObstacleArt.ts'),path.join(root,'src/ui/FinaleObstacleArt.ts'));
const dir=path.join(root,'public/adventure-crafted/finale-2d-v1');fs.mkdirSync(dir,{recursive:true});fs.copyFileSync(path.join(here,'atlas.webp'),path.join(dir,'atlas.webp'));
fs.copyFileSync(path.join(here,'finale-2d-regression.cjs'),path.join(root,'scripts/finale-2d-regression.cjs'));
const pkgPath=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath));
for(const [key,flag] of [['prebuild',''],['test:build-output',' --dist']])if(!pkg.scripts[key].includes('finale-2d-regression'))pkg.scripts[key]='node scripts/finale-2d-regression.cjs'+flag+' && '+pkg.scripts[key];
fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');
console.log('Finale 2D: final five approved obstacles, four colours, guardian directions and active/calm vortex.');

import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=process.env.ELEMENTAL_2D_ROOT||path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_ELEMENTAL_2D_V1',pending=new Map();
const flex=s=>new RegExp(s.trim().split(/\s+/).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('\\s*'),'g');
function one(s,a,b){const r=typeof a==='string'?flex(a):new RegExp(a.source,a.flags.includes('g')?a.flags:a.flags+'g');assert.equal([...s.matchAll(r)].length,1,String(a));return s.replace(r,b);}
function edit(file,fn){const target=path.join(root,file),s=fs.readFileSync(target,'utf8');if(!s.includes(marker))pending.set(target,marker+'\n'+fn(s));}
edit('src/ui/ObstaclePreviewArt2509.ts',s=>{
 s="import {loadElementalObstacleArt,elementalObstacleTexture} from './ElementalObstacleArt';\n"+s;
 s=one(s,'return Promise.all([loading, loading2518]).then(() => undefined);','return Promise.all([loading,loading2518,loadElementalObstacleArt()]).then(()=>undefined);');
 s=one(s,'return Promise.all([loading, loading2519]).then(() => undefined);',"return Promise.all([loading,loading2519,...(mode==='platform'||mode==='mixed11'?[loadElementalObstacleArt()]:[])]).then(()=>undefined);");
 s=one(s,'const guardian = guardianObstacleTexture(kind, stage, direction);','const elemental=elementalObstacleTexture(kind,stage,color,direction);if(elemental)return elemental;const guardian=guardianObstacleTexture(kind,stage,direction);');
 s=one(s,"return textures.get('regeneratingCrystal-' + stage + '-' + wait);","return elementalObstacleTexture('regeneratingCrystal',stage)??textures.get('regeneratingCrystal-' + stage + '-' + wait);");
 return s;
});
edit('src/ui/ObstaclePreviewLayer2509.ts',s=>{
 s="import {elementalGroundFront,elementalObstacleTexture,elementalFragment} from './ElementalObstacleArt';\n"+s;
 s=one(s,'mark.front.alpha = mark.art.alpha;','mark.front.position.set(mark.art.position.x,mark.art.position.y);mark.front.alpha = mark.art.alpha;');
 s=one(s,"// Stable owner mark: a key and its vault share the same distinct mark.",`if(o.kind==='regeneratingCrystal'&&o.value<3&&register&&elementalObstacleTexture(o.kind,o.value)){
 const repair=new Graphics();
 for(let i=0;i<2;i++)repair.circle((i-.5)*s*.15,-s*.36,s*.045).fill(i<(o.regenWait??0)?0x91ffca:0x455d58).stroke({color:0xd8f4d4,width:s*.018});
 art.addChild(repair);
 }
 // Stable owner mark: a key and its vault share the same distinct mark.`);
 s=one(s,"o.phase !== 'cooldown' &&","o.phase !== 'cooldown' && !(o.kind==='movingPlatform'&&elementalObstacleTexture(o.kind,o.value,undefined,o.direction)) &&");
 s=one(s,'?? harmony61Front(o.kind, o.value))','?? elementalGroundFront(o.kind,o.value,o.direction) ?? harmony61Front(o.kind, o.value))');
 s=one(s,'mark.art.position.set(start.x, start.y);','mark.art.position.set(start.x, start.y);this.syncHarmonyFront(mark);');
 s=one(s,'crawl.mark.art.scale.set(1);','crawl.mark.art.scale.set(1);this.syncHarmonyFront(crawl.mark);');
 s=one(s,'crawl.mark.art.scale.set(1 + Math.sin(Math.PI * t) * 0.035);','crawl.mark.art.scale.set(1 + Math.sin(Math.PI * t) * 0.035);this.syncHarmonyFront(crawl.mark);');
 s=one(s,"if (change.kind === 'iceGuardian' && change.action === 'damage') {",`if(change.kind==='regeneratingCrystal'&&change.action==='regenerate'&&elementalObstacleTexture(change.kind,change.after)){this.rewardFx.wave(this.board.getViewPositionByGridPosition(change.cell),this.board.tileSize*.7,0x9dffd1);return;}
 if(['magma','regeneratingCrystal','sandAmphora','sandAmphoraFill','magicBarrier','movingPlatform'].includes(change.kind)&&['damage','reveal','collect'].includes(change.action)&&elementalObstacleTexture(change.kind,change.before,change.color,change.direction)){
    const p=this.board.getViewPositionByGridPosition(change.cell),size=this.board.tileSize,texture=elementalFragment(change.kind);
    const palette=change.kind==='sandAmphora'||change.kind==='sandAmphoraFill'?[0xf4c36f,0xca8844]:change.kind==='magicBarrier'?[0xe69062,0xe6bc6c]:[0x9eacb8,0xd7a555];
    for(let i=0;i<(texture?3:change.after===0?14:6)&&this.particles.length<72;i++){
        const a=i*2.399963,w=size*(.055+(i%3)*.012);
        const art=texture?new Sprite(texture):new Graphics().moveTo(-w,-w*.65).lineTo(w,-w*.32).lineTo(w*.24,w).lineTo(-w*.6,w*.42).lineTo(-w,-w*.65).fill(palette[i%2]);
        if(art instanceof Sprite){art.anchor.set(.5);art.scale.set(size*.43/Math.max(1,art.texture.width));}
        art.position.set(p.x,p.y);this.addChild(art);
        this.particles.push({art,elapsed:0,dx:Math.cos(a)*size*.65,dy:size*(.39+(i%4)*.13),life:410+i*12,x:p.x+Math.cos(a)*size*.16,y:p.y+Math.sin(a)*size*.14});
    }
    return;
 }
 if (change.kind === 'iceGuardian' && change.action === 'damage') {`);
 s=one(s,"change.kind !== 'rotatingDisc' &&\n                        !(change.kind === 'ancientAltar'","change.kind !== 'rotatingDisc' && !( ['damage','reveal','collect'].includes(change.action)&&elementalObstacleTexture(change.kind,change.before,change.color,change.direction)) &&\n                        !(change.kind === 'ancientAltar'");
 s=one(s,"change.kind !== 'fruitVine'\n            ) {","change.kind !== 'fruitVine' && !(elementalObstacleTexture(change.kind,change.before,change.color,change.direction))\n            ) {");
 s=one(s,/'magma',\s*'regeneratingCrystal',\s*'magicBarrier',\s*'movingPlatform',\s*'movingGuardian',/,"'movingGuardian',");
 return s;
});
edit('scripts/ac2509-obstacle-preview-regression.cjs',s=>{
 const start=s.indexOf("await loadV2ObstacleArt('magma')");assert.ok(start>=0);
 s=s.slice(0,start)+s.slice(start).replace(/eq\(loads,(\d+)(?=[,)])/g,(_,n)=>'eq(loads,'+(Number(n)+1));
 s=one(s,"eq(hotPiece.isLocked(),false);eq(hotPiece.visible,true);","ok(live.marks.get('5:1:magma').front);eq(hotPiece.isLocked(),false);eq(hotPiece.visible,true);");
 s=one(s,"ok(live.marks.has('2:2:sandAmphoraFill'));eq(live.marks.has('2:2:sandAmphora'),false);","ok(live.marks.get('2:2:sandAmphoraFill').front);eq(live.marks.has('2:2:sandAmphora'),false);");
 s=one(s,"ok(live.marks.has('3:2:movingPlatform'));eq(live.marks.has('3:1:movingPlatform'),false);","ok(live.marks.has('3:2:movingPlatform'));const platformMark=live.marks.get('3:2:movingPlatform');ok(platformMark.front);eq(platformMark.front.position.x,platformMark.art.position.x);eq(platformMark.front.position.y,platformMark.art.position.y);eq(live.marks.has('3:1:movingPlatform'),false);");
 return s;
});
for(const [file,s] of pending)fs.writeFileSync(file,s);
fs.copyFileSync(path.join(here,'ElementalObstacleArt.ts'),path.join(root,'src/ui/ElementalObstacleArt.ts'));
const dir=path.join(root,'public/adventure-crafted/elemental-2d-v1');fs.mkdirSync(dir,{recursive:true});fs.copyFileSync(path.join(here,'atlas.webp'),path.join(dir,'atlas.webp'));
fs.copyFileSync(path.join(here,'elemental-2d-regression.cjs'),path.join(root,'scripts/elemental-2d-regression.cjs'));
const pkgPath=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath));
for(const [key,flag] of [['prebuild',''],['test:build-output',' --dist']])if(!pkg.scripts[key].includes('elemental-2d-regression'))pkg.scripts[key]='node scripts/elemental-2d-regression.cjs'+flag+' && '+pkg.scripts[key];
fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');
console.log('Elemental 2D: five approved obstacles, four barrier colors, four platform directions, stable ground fronts.');

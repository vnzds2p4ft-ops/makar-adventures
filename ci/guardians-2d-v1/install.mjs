import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=process.env.GUARDIANS_2D_ROOT||path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_GUARDIANS_2D_V1',pending=new Map();
const flex=s=>new RegExp(s.trim().split(/\s+/).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('\\s*'),'g');
function one(s,a,b){let r=typeof a==='string'?flex(a):new RegExp(a.source,a.flags.includes('g')?a.flags:a.flags+'g');assert.equal([...s.matchAll(r)].length,1,String(a));return s.replace(r,b);}
function edit(file,fn){const target=path.join(root,file),s=fs.readFileSync(target,'utf8');if(!s.includes(marker))pending.set(target,marker+'\n'+fn(s));}
edit('src/ui/ObstaclePreviewArt2509.ts',s=>{
 s="import {loadGuardianObstacleArt,guardianObstacleTexture,guardianPair,guardianIce} from './GuardianObstacleArt';\n"+s;
 s=one(s,'return Promise.all([loading, loading2517]).then(() => undefined);','return Promise.all([loading,loading2517,loadGuardianObstacleArt()]).then(()=>undefined);');
 s=one(s,'return Promise.all([loading, loading2516, loadRuinObstacleArt()]).then(() => undefined);',"return Promise.all([loading,loading2516,loadRuinObstacleArt(),...(mode==='guardian'?[loadGuardianObstacleArt()]:[])]).then(()=>undefined);");
 s=one(s,'const ruin = ruinObstacleTexture(kind, stage);','const guardian=guardianObstacleTexture(kind,stage,direction);if(guardian)return guardian;const ruin=ruinObstacleTexture(kind,stage);');
 s=one(s,"return textures.get((name === 'warning' ? 'guardianWarning' : 'guardianFreeze') + '-1');","return (name==='freeze'?guardianIce():undefined)??textures.get((name === 'warning' ? 'guardianWarning' : 'guardianFreeze') + '-1');");
 s=one(s,"return textures.get('pairedRune-' + glyph + '-' + stage);","return guardianPair(glyph,stage)??textures.get('pairedRune-' + glyph + '-' + stage);");
 return s;
});
edit('src/ui/ObstaclePreviewLayer2509.ts',s=>{
 s="import {fittedReinforcedChain,guardianChainFragments,guardianObstacleTexture} from './GuardianObstacleArt';\n"+s;
 s=one(s,'type Particle = { art: Graphics;','type Particle = { art: Graphics|Sprite;');
 s=one(s,': v2Texture(o.kind, o.value, o.color, o.direction, o.phase);',": (o.kind==='reinforcedChain'?fittedReinforcedChain(o.value,this.board.getPieceByPosition(o)?.name):undefined)??v2Texture(o.kind, o.value, o.color, o.direction, o.phase);");
 s=one(s,"(o.kind === 'movingGuardian' || o.kind === 'chameleon' || o.kind === 'magicVortex') && register","(o.kind === 'movingGuardian' || o.kind === 'chameleon' || o.kind === 'magicVortex'||o.kind==='iceGuardian'||o.kind==='lightningOrb') && register");
 s=one(s,'.fill(i < o.value ? 0xffd07e : 0x454541)',".fill(i < o.value ? o.kind==='iceGuardian'?0xa5f1ff:o.kind==='lightningOrb'?0xc6a5ff:0xffd07e : 0x454541)");
 s=one(s,"if (change.kind === 'iceV2' && change.action === 'damage') {","if(change.kind==='iceGuardian'&&change.action==='damage'){const p=this.board.getViewPositionByGridPosition(change.cell);this.iceFx.burst(p.x,p.y,this.board.tileSize,change.after===0,change.cell.row,change.cell.column);return;}\n if(change.kind==='reinforcedChain'&&change.action==='damage'&&guardianChainFragments()){const p=this.board.getViewPositionByGridPosition(change.cell),size=this.board.tileSize,tex=guardianChainFragments()!;for(let i=0;i<3&&this.particles.length<72;i++){const art=new Sprite(tex);art.anchor.set(.5);art.scale.set(size*.44/Math.max(1,tex.width));this.addChild(art);this.particles.push({art,elapsed:0,dx:(i-1)*size*.43,dy:size*.63,life:450+i*30,x:p.x,y:p.y});}return;}\n if (change.kind === 'iceV2' && change.action === 'damage') {");
 s=one(s,"change.kind === 'ancientGolem') &&","change.kind === 'ancientGolem'||change.kind==='sandWorm') &&");
 s=one(s,"change.kind === 'sarcophagus'\n                        ? [0xe4ba76, 0x997045]","change.kind==='sandWorm'?[0xd6aa66,0xba7541]:change.kind === 'sarcophagus' ? [0xe4ba76, 0x997045]");
 s=one(s,/'iceGuardian',\s*'reinforcedChain',\s*'sandWorm',/,"");
 s=one(s,"animate &&\n                        !crateHit &&\n                        !iceHit &&","animate &&\n                        !crateHit &&\n                        !iceHit && !(change.action==='damage'&&['iceGuardian','reinforcedChain','sandWorm'].includes(change.kind)&&guardianObstacleTexture(change.kind,change.before)) &&");
 return s;
});
const preview='scripts/ac2509-obstacle-preview-regression.cjs';
edit(preview,s=>{
 const start=s.indexOf("await loadV2ObstacleArt('guardian')");assert.ok(start>=0);
 return s.slice(0,start)+s.slice(start).replace(/eq\(loads,(\d+)(?=[,)])/g,(_,n)=>'eq(loads,'+(Number(n)+1));
});
for(const [file,s] of pending)fs.writeFileSync(file,s);
fs.copyFileSync(path.join(here,'GuardianObstacleArt.ts'),path.join(root,'src/ui/GuardianObstacleArt.ts'));
const dir=path.join(root,'public/adventure-crafted/guardians-2d-v1');fs.mkdirSync(dir,{recursive:true});fs.copyFileSync(path.join(here,'atlas.webp'),path.join(dir,'atlas.webp'));
fs.copyFileSync(path.join(here,'guardians-2d-regression.cjs'),path.join(root,'scripts/guardians-2d-regression.cjs'));
const pkgPath=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath));
for(const [key,flag] of [['prebuild',''],['test:build-output',' --dist']])if(!pkg.scripts[key].includes('guardians-2d-regression'))pkg.scripts[key]='node scripts/guardians-2d-regression.cjs'+flag+' && '+pkg.scripts[key];
fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');
console.log('Guardians 2D: five approved original 2D obstacles, shaped chains and falling fragments.');

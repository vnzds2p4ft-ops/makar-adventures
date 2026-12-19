import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const base=path.resolve(process.argv[2]||'puzzling-potions');
const source=path.join(path.dirname(new URL(import.meta.url).pathname),'gv40-art');
const marker='GAMEPLAY_VISUAL_40';
function edit(file,fn){const f=path.join(base,file),s=fs.readFileSync(f,'utf8');if(!s.includes('/* '+marker+' */')){const t=fn(s);if(t===s)throw Error('No change: '+file);fs.writeFileSync(f,t+'\n/* '+marker+' */\n');}}
function replace(s,a,b){if(s.split(a).length!==2)throw Error('Gameplay Visual anchor not unique: '+a.slice(0,100));return s.replace(a,()=>b);}
const out=path.join(base,'public/author-gameplay-40');
fs.mkdirSync(out,{recursive:true});
const manifest=JSON.parse(fs.readFileSync(path.join(source,'manifest.json'),'utf8'));
for(const f of manifest.files){
 const bytes=fs.readFileSync(path.join(source,f.file));if(createHash('sha256').update(bytes).digest('hex')!==f.sha256)throw Error('Asset hash mismatch: '+f.file);
 const target=f.file.startsWith('tiles/')?path.join(base,'raw-assets/game{m}/game-atlas{tps}',path.basename(f.file)):path.join(out,f.file);
 fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes);
}
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
const atlasNames=manifest.obstacles;
const uiFiles=manifest.files.filter(f=>f.file.startsWith('ui/')).map(f=>f.file);
const registry=`import { Cache, Rectangle, Texture } from 'pixi.js';
/** One shared atlas for all obstacles and registered material debris. The old IDs
 * remain unchanged, and fallback art is still available if a test omits this atlas. */
export const gameplay40AtlasKey='gameplay-visual-40-atlas';
export const gameplay40AtlasNames=${JSON.stringify(atlasNames)} as const;
const tile=192,columns=8;
export const gameplay40UiFiles=${JSON.stringify(uiFiles)} as const;
export const gameplay40UiKey=(file:string)=>'gameplay-visual-40:'+file;
export const gameplay40Assets=()=>[
 {alias:gameplay40AtlasKey,src:new URL('author-gameplay-40/obstacles.webp',document.baseURI).href},
 ...gameplay40UiFiles.map(file=>({alias:gameplay40UiKey(file),src:new URL('author-gameplay-40/'+file,document.baseURI).href})),
];
export function registerGameplayVisual40(){
 if(!Cache.has(gameplay40AtlasKey))return;
 const atlas=Texture.from(gameplay40AtlasKey);
 for(let i=0;i<gameplay40AtlasNames.length;i++){
  const key='gv40-'+gameplay40AtlasNames[i];if(Cache.has(key))continue;
  Cache.set(key,new Texture({source:atlas.source,frame:new Rectangle((i%columns)*tile,Math.floor(i/columns)*tile,tile,tile)}));
 }
}
export function gameplay40ObstacleAlias(name:string){const key='gv40-'+name;return Cache.has(key)?key:name;}
export function gameplay40Fragment(kind:string,index:number,fallback?:string){
 const material=kind==='ice'?'ice':['crate','chest'].includes(kind)?'wood':['vine','vegetation','flower'].includes(kind)?'leaf':['stone','shell','layered','idol','generator','platform','fountain'].includes(kind)?'stone':undefined;
 const key=material?'gv40-debris-'+material+'-'+(index%4):undefined;
 return key&&Cache.has(key)?key:fallback;
}
export const gameplay40UiMap:Partial<Record<number,string>>={1:'ui/moves-plaque.webp',2:'ui/goals-plaque.webp',5:'ui/goals-title.webp',10:'ui/tile-cell.webp',11:'ui/tile-cell.webp',16:'ui/toolbar-base.webp',17:'ui/booster-slot.webp',18:'ui/settings-button.webp',20:'ui/counter-badge.webp'};
`;
fs.writeFileSync(path.join(base,'src/ui/GameplayVisual40.ts'),registry);
edit('src/utils/assets.ts',s=>{
 s="import { registerGameplayVisual40 } from '../ui/GameplayVisual40';\n"+s;
 return replace(s,"await Assets.load(matteGameplayAssets());","{await Assets.load(matteGameplayAssets());registerGameplayVisual40();}");
});
edit('src/ui/PremiumMatteGameplay.ts',s=>{
 s="import { gameplay40Assets, gameplay40UiKey, gameplay40UiMap } from './GameplayVisual40';\n"+s;
 s=replace(s,"export const authorFieldSprite = (file:AuthorPath) => Sprite.from(authorFieldKey(file));","export const authorFieldSprite = (file:AuthorPath) => Sprite.from(file==='portrait/teal-inset.webp'&&Cache.has(gameplay40UiKey('ui/teal-inset.webp'))?gameplay40UiKey('ui/teal-inset.webp'):authorFieldKey(file));");
 s=replace(s,"export const matteGameplayAssets = () => [","export const matteGameplayAssets = () => [\n    ...gameplay40Assets(),");
 return replace(s,"const approved=authorMap[id];","const visual40=gameplay40UiMap[id];\n    if(visual40&&Cache.has(gameplay40UiKey(visual40)))return Texture.from(gameplay40UiKey(visual40));\n    const approved=authorMap[id];");
});
edit('src/ui/VisualHarmony.ts',s=>{
 s=replace(s,"boardBacking: 0x123c3c, cellTint: 0xf2f7f6, alternateTint: 0xe8f1ef,","boardBacking: 0x063d3d, cellTint: 0xffffff, alternateTint: 0xf1f8f5,");
 s=replace(s,"stoneTint: 0xfff2e1, panelTint: 0xfff7e9, toolbarTint: 0xfff1dc,","stoneTint: 0xffefd7, panelTint: 0xffffff, toolbarTint: 0xffffff,");
 s=replace(s,"titleInk: 0x522913, titleFill: 0xffefd0, countInk: 0x502a1a,","titleInk: 0xffe5b8, titleFill: 0x583018, countInk: 0x502a1a,");
 return s;
});
edit('src/screens/GameScreen.ts',s=>{
 s="import { gameplay40ObstacleAlias } from '../ui/GameplayVisual40';\n"+s;
 s=replace(s,"obstacle ? obstacleGoalTexture(goal.name.slice(9) as ObstacleKind) : goal.name","obstacle ? gameplay40ObstacleAlias(obstacleGoalTexture(goal.name.slice(9) as ObstacleKind)) : goal.name");
 s=replace(s,"this.level.moves <= 5 ? 0xff8b82 : matteGameplayEnabled() ? harmonyField.titleFill : 0xffffff","this.level.moves <= 5 ? (matteGameplayEnabled()?0xa63329:0xff8b82) : matteGameplayEnabled() ? harmonyField.titleFill : 0xffffff");
 s=replace(s,"label.style.stroke={color:harmonyField.titleInk,width:2.1,join:\"round\"};label.style.fill=harmonyField.titleFill;","label.style.stroke={color:harmonyField.titleInk,width:.65,join:\"round\"};label.style.fill=harmonyField.titleFill;");
 s=replace(s,"label.style.dropShadow={color:harmonyField.titleInk,alpha:.56,angle:Math.PI/2,distance:1.1,blur:.5};","label.style.dropShadow={color:0x684023,alpha:.16,angle:Math.PI/2,distance:.6,blur:.4};");
 return replace(s,"this.movesLabel.style.fill=this.level.moves<=5?0xff8b82:harmonyField.titleFill;","this.movesLabel.style.fill=this.level.moves<=5?0xa63329:harmonyField.titleFill;");
});
edit('src/ui/PremiumObstacleArt.ts',s=>{
 s=replace(s,"const fall=destroyed&&!vines&&!brittle;","const fall=destroyed&&!vines&&!brittle;\n    const rooted=kind==='vine'&&!destroyed;");
 s=replace(s,"scale:vines?1-.38*smooth:destroyed?1-.22*smooth:1-.035*Math.sin(Math.PI*t),","scale:rooted?1:vines?1-.38*smooth:destroyed?1-.22*smooth:1-.035*Math.sin(Math.PI*t),");
 s=replace(s,"shiftX:vines?.32*smooth:0,shiftY:vines?-.32*smooth:fall?.32*smooth:0,","shiftX:rooted?0:vines?.32*smooth:0,shiftY:rooted?0:vines?-.32*smooth:fall?.32*smooth:0,");
 return replace(s,"rotation:vines?.42*smooth:fall?.16*smooth:0,vines,brittle","rotation:rooted?0:vines?.42*smooth:fall?.16*smooth:0,vines,brittle");
});
edit('src/ui/ObstacleLayer.ts',s=>{
 s="import { gameplay40ObstacleAlias, gameplay40Fragment } from './GameplayVisual40';\n"+s;
 s=replace(s,"const icon = Sprite.from(obstacleBoardTexture(o.kind,o.hp));","const icon = Sprite.from(gameplay40ObstacleAlias(obstacleBoardTexture(o.kind,o.hp)));");
 s=replace(s,"const fragment=obstacleFragmentTexture(o.kind,index);","const fragment=gameplay40Fragment(o.kind,index,obstacleFragmentTexture(o.kind,index));");
 s=replace(s,"(destroyed ? .22 : .12)","(destroyed ? .12 : .075)");
 s=replace(s,"outgoing.scale.set(pose.scale);outgoing.alpha=pose.oldAlpha;","outgoing.scale.set(pose.scale);\n            const registeredStage=!!t.previous&&['ice','vine','crate','flower','vegetation'].includes(t.kind);\n            outgoing.alpha=registeredStage?1-Math.max(0,(pose.reveal-.78)/.22):pose.oldAlpha;");
 return replace(s,"color:t.kind==='ice'?0xc1e9f5:0x513a27,width:s*.025,alpha:(1-pose.reveal)*.85","color:t.kind==='ice'?0x407694:0x513a27,width:s*.015,alpha:(1-pose.reveal)*.8");
});
console.log('Gameplay Visual 4.0 installed: four tiles, cream and teal field, all obstacle families and registered debris.');
// Earlier VFX test expected the entire rock to move with the vine. Now the rock
// stays registered and only the material peels away; preserve all other tests.
edit('scripts/gameplay-vfx-24-regression.cjs',s=>replace(s,"if(kind==='vine')assert.ok(b.vines&&b.shiftY<0&&b.rotation>0);","if(kind==='vine'){assert.ok(b.vines&&b.shiftY===0&&b.rotation===0&&b.scale===1);const released=obstacleDamagePose(kind,100,true);assert.ok(released.shiftY<0&&released.rotation>0);}"));
const regression=`const assert=require('node:assert/strict'),fs=require('node:fs'),{createHash}=require('node:crypto'),ts=require(process.env.TYPESCRIPT_PATH||'typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {obstacleKinds}=require('../src/match3/Campaign.ts'),{obstacleBoardTexture,obstacleVisualLayout,obstacleDamagePose}=require('../src/ui/PremiumObstacleArt.ts');
const man=JSON.parse(fs.readFileSync('public/author-gameplay-40/manifest.json','utf8'));
assert.equal(man.obstacles.length,44);assert.equal(new Set(man.obstacles).size,44);assert.equal(man.columns,8);assert.equal(man.tile,192);
for(const kind of obstacleKinds){
 for(let hp=1;hp<=3;hp++){assert.ok(man.obstacles.includes(obstacleBoardTexture(kind,hp)),kind+' missing stage '+hp);const l=obstacleVisualLayout(kind);assert.ok(Math.abs(l.x)+l.size/2<=.5&&Math.abs(l.y)+l.size/2<=.5);}
}
for(const family of ['ice','wood','leaf','stone'])for(let i=0;i<4;i++)assert.ok(man.obstacles.includes('debris-'+family+'-'+i));
for(const v of man.files){const p=v.file.startsWith('tiles/')?'raw-assets/game{m}/game-atlas{tps}/'+v.file.split('/').at(-1):'public/author-gameplay-40/'+v.file;const file=fs.readFileSync(p);assert.equal(createHash('sha256').update(file).digest('hex'),v.sha256,p);if(v.file.startsWith('tiles/')){assert.equal(file.readUInt32BE(16),224);assert.equal(file.readUInt32BE(20),224);assert.equal(file[25],6);}}
const a=obstacleDamagePose('vine',100,false);assert.equal(a.scale,1);assert.equal(a.shiftX,0);assert.equal(a.shiftY,0);
assert.ok(fs.readFileSync('src/ui/ObstacleLayer.ts','utf8').includes('gameplay40ObstacleAlias(obstacleBoardTexture('));
assert.ok(fs.readFileSync('src/screens/GameScreen.ts','utf8').includes('gameplay40ObstacleAlias(obstacleGoalTexture('));
assert.ok(fs.readFileSync('src/utils/assets.ts','utf8').includes('registerGameplayVisual40();'));
console.log('Gameplay Visual 4.0: 23 obstacle types, 44 distinct atlas frames, all damage stages, 16 debris and file hashes verified.');
`;
fs.writeFileSync(path.join(base,'scripts/gameplay-visual-40-regression.cjs'),regression);
const pkgPath=path.join(base,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath,'utf8'));
pkg.scripts['test:gameplay-visual-40']='node scripts/gameplay-visual-40-regression.cjs';
const gate='node scripts/gameplay-visual-40-regression.cjs && ';
if(!pkg.scripts.prebuild.includes(gate))pkg.scripts.prebuild=gate+pkg.scripts.prebuild;
fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');

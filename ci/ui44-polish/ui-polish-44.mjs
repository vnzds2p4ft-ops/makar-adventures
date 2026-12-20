import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const base=path.resolve(process.argv[2]||'puzzling-potions'),here=path.dirname(fileURLToPath(import.meta.url)),marker='AUTHOR_UI_POLISH_44';
function file(p){return fs.readFileSync(path.join(here,p),'utf8');}
function put(p,b){const f=path.join(base,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,b);}
function replace(s,a,b){if(s.split(a).length!==2)throw Error('Polish44 anchor not unique: '+a.slice(0,100));return s.replace(a,()=>b);}
function edit(p,fn){const f=path.join(base,p),s=fs.readFileSync(f,'utf8');if(!s.includes(marker)){const t=fn(s);if(t===s)throw Error('No change '+p);fs.writeFileSync(f,t+'\n/* '+marker+' */\n');}}
put('src/ui/SurfaceLighting44.ts',file('SurfaceLighting44.ts'));
edit('src/ui/GameplayVisual40.ts',s=>{
 s="import { registerSurfaceTiles44, softenObstacleAtlas44 } from './SurfaceLighting44';\n"+s;
 s=replace(s," if(!Cache.has(gameplay40AtlasKey))return;\n const atlas=Texture.from(gameplay40AtlasKey);"," registerSurfaceTiles44();\n if(!Cache.has(gameplay40AtlasKey)||Cache.has('gv40-'+gameplay40AtlasNames[0]))return;\n const atlas=softenObstacleAtlas44(Texture.from(gameplay40AtlasKey),gameplay40AtlasNames,tile,columns);");
 return s;
});
edit('src/match3/Match3Piece.ts',s=>{
 s="import { surfaceTile44 } from '../ui/SurfaceLighting44';\n"+s;
 s=replace(s,'Texture.from(opts.name)','Texture.from(surfaceTile44(opts.name))');
 s=replace(s,'this.image.texture = Texture.from(name);','this.image.texture = Texture.from(surfaceTile44(name));');
 return s;
});
edit('src/screens/GameScreen.ts',s=>{
 s="import { surfaceTile44 } from '../ui/SurfaceLighting44';\n"+s;
 return replace(s,'gameplay40ObstacleAlias(obstacleGoalTexture(goal.name.slice(9) as ObstacleKind)) : goal.name','gameplay40ObstacleAlias(obstacleGoalTexture(goal.name.slice(9) as ObstacleKind)) : surfaceTile44(goal.name)');
});
edit('public/shared-dock.js',s=>replace(s,"nav.classList.add('harmony41-dock','harmony42-dock')","nav.classList.add('harmony41-dock','harmony42-dock','polish44-dock')"));
edit('public/golden-home-polish.css',s=>replace(s,'/* Home only:',file('dock44.css')+'\n/* Home only:'));
edit('src/ui/GoldenReferenceHome.ts',s=>replace(s,'if(paintingState(completedCount()).chapter===0)','if(paintingState(completedCount()).available)'));
edit('src/ui/AtlantisLiveHome.ts',s=>{
 s=replace(s,"import { paintingState } from '../match3/PaintingAdventure';","import { paintingArt, paintingPolygons, paintingState } from '../match3/PaintingAdventure';");
 s=replace(s,'private readonly unlock:UnlockManifest) {','private readonly unlock:UnlockManifest, public readonly paintingChapter:number) {');
 s=replace(s,"const canvas=document.createElement('canvas');\n        const game=", "const paint=paintingState(completedCount());\n        const art=paintingArt[paint.chapter];\n        const canvas=document.createElement('canvas');\n        const game=");
 s=replace(s,"initialState:{coins:0,gems:0,lives:0,progress:0,revealed:[],active:2},","worldArtUrl:paint.chapter>0 && art ? new URL('premium-home/'+art.asset+'.png',document.baseURI).href:undefined,\n            worldPolygons:paint.chapter>0 ? paintingPolygons(paint.chapter+1):[],\n            initialState:{coins:0,gems:0,lives:0,progress:0,revealed:[],worldRegions:paint.regions,active:2},");
 s=replace(s,'new AtlantisLiveHome(canvas,game,actions,unlock)','new AtlantisLiveHome(canvas,game,actions,unlock,paint.chapter)');
 s=replace(s,'world:chapter,progress,maxProgress:30,revealed:this.unlock.unlockOrder.slice(0,count),','world:chapter,progress,maxProgress:30,revealed:this.unlock.unlockOrder.slice(0,count),\n            worldRegions:paint.regions,level,');
 s=replace(s,'const receipt=consumePuzzleWin(completedCount());','const receipt=consumePuzzleWin(completedCount());\n        if(this.paintingChapter>0){this.showPuzzleState(next);return;}');
 return s;
});
edit('src/screens/HomeScreen.ts',s=>replace(s,'        if(this.referenceHome)return;\n        let overlay:',`        if(this.referenceHome instanceof AtlantisLiveHome && this.referenceHome.paintingChapter!==paintingState(completedCount()).chapter){
            const previous=this.referenceHome;this.referenceHome=undefined;previous.parent?.removeChild(previous);previous.destroy({children:true});
        }
        if(this.referenceHome)return;
        let overlay:`));
edit('public/atlantis-j-review/atlantis-home.mjs',s=>{
 s=replace(s,'externalDock=false})','externalDock=false,worldArtUrl,worldPolygons=[]})');
 s=replace(s,' const h43={};',' const h43={};\n const worldPainting=worldArtUrl&&externalDock?await getImage(worldArtUrl):null;');
 s=replace(s,'const entries=Object.entries(refs);','const entries=Object.entries(refs).filter(([key])=>!worldPainting||!["scene","hero"].includes(key));');
 s=replace(s,' const release=c=>{if(ownedCanvases.delete(c)){c.width=1;c.height=1;}};',` const release=c=>{if(ownedCanvases.delete(c)){c.width=1;c.height=1;}};
 const worldGray=worldPainting?allocate(worldPainting.width,worldPainting.height):null;
 if(worldGray){
   worldGray.drawImage(worldPainting,0,0);
   const pixels=worldGray.getImageData(0,0,worldPainting.width,worldPainting.height),a=pixels.data;
   for(let i=0;i<a.length;i+=4){const l=.2126*a[i]+.7152*a[i+1]+.0722*a[i+2];a[i]=a[i+1]=a[i+2]=l;}
   worldGray.putImageData(pixels,0,0);
 }`);
 s=replace(s,' function drawHarmony43Scene(c,geo,lay){',''+file('world44-scene.mjs.txt')+'\n function drawHarmony43Scene(c,geo,lay){\n   if(worldPainting){drawWorld44Scene(c,geo,lay);return;}');
 s=replace(s,'const home43Ready=!!(lay41&&h43.scene&&h43.hero);','const home43Ready=!!(lay41&&(worldPainting||h43.scene&&h43.hero));');
 s=replace(s,'const ax=x+147,ay=y+h/2;','const ax=x+(worldPainting?101:147),ay=y+h/2;');
 s=replace(s,"harmony43Text(c,names.play,x+w/2+37,y+h/2,280,45,'#fff4df',true);","harmony43Text(c,worldPainting && state.level ? names.play+' '+state.level : names.play,x+w/2+37,y+h/2,280,worldPainting?40:45,'#fff4df',true);");
 return s;
});
put('scripts/ui-polish-44-regression.cjs',file('ui-polish-44-regression.cjs'));
const f=path.join(base,'package.json'),pkg=JSON.parse(fs.readFileSync(f,'utf8'));
const gate='node scripts/ui-polish-44-regression.cjs';
pkg.scripts['test:ui-polish-44']=gate;
if(!pkg.scripts.prebuild.includes(gate))pkg.scripts.prebuild=gate+' && '+pkg.scripts.prebuild;
fs.writeFileSync(f,JSON.stringify(pkg,null,2)+'\n');
console.log('UI Polish 4.4: single reference dock, bounded shared surface lighting and existing later-world paintings.');

await import('../ui45-world-stability/world-stability-45.mjs');

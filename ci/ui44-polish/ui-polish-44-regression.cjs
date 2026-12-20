const assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module'),ts=require(process.env.TYPESCRIPT_PATH||'typescript');
const oldLoad=Module._load;
Module._load=function(name,...args){if(name==='pixi.js')return {};return oldLoad.call(this,name,...args);};
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {softenSurface44}=require('../src/ui/SurfaceLighting44.ts');
const pixels=new Uint8ClampedArray([255,220,60,255,90,50,30,255,255,255,255,0,255,255,255,77]);softenSurface44(pixels,.28);
assert.ok(pixels[0]<225&&pixels[0]>205);assert.equal(pixels[3],255);assert.deepEqual([...pixels.slice(4,12)],[90,50,30,255,255,255,255,0]);assert.equal(pixels[15],77);
const {paintingState,paintingPolygons}=require('../src/match3/PaintingAdventure.ts');
for(const chapter of [1,2])for(let n=0;n<30;n++){const paint=paintingState(30*chapter+n);assert.equal(paint.chapter,chapter);assert.equal(paint.revealed,n);assert.equal(paint.regions.length,n);assert.equal(new Set(paint.regions).size,n);assert.equal(paintingPolygons(chapter+1).length,30);}
const read=p=>fs.readFileSync(p,'utf8');
const compact=p=>read(p).replace(/\s+/g,'').replace(/"/g,"'");
assert.match(read('public/shared-dock.js'),/'polish44-dock'/);
const css=read('public/golden-home-polish.css').split('/* Unified walnut dock.')[1].split('/* Home only:')[0];for(const name of ['map','rating','home','team','shop'])assert.match(css,new RegExp(name+'-43.webp'));
for(let n=1;n<5;n++){assert.ok(css.includes('data-active="'+n+'"] .makar-dock-slots .makar-dock-selection{left:'+n*20+'%!important}'));}
assert.ok(css.includes('width:20%!important'));assert.ok(css.includes('grid-template-columns:repeat(5,minmax(0,1fr))'));
assert.match(compact('src/ui/GoldenReferenceHome.ts'),/if\(paintingState\(completedCount\(\)\)\.available\)/);
assert.match(compact('src/ui/AtlantisLiveHome.ts'),/worldRegions:paint\.regions/);
assert.match(read('public/atlantis-j-review/atlantis-home.mjs'),/if\(worldPainting\)\{drawWorld44Scene/);
assert.match(compact('src/ui/SurfaceLighting44.ts'),/name\.startsWith\('sapphire-ice-'\)/);
assert.match(compact('src/match3/Match3Piece.ts'),/Texture\.from\(surfaceTile44\(opts\.name\)\)/);
console.log('UI Polish 4.4: preserved alpha/dark tones, ice bypass, same five tab icons, existing 60 later-world progress states.');

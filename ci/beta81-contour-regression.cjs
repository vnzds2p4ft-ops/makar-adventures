const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const ts = require(process.env.TYPESCRIPT_PATH || 'typescript');
Module._extensions['.ts'] = (m,f) => m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,f);
class Container { constructor(){this.children=[];} addChild(...children){this.children.push(...children);} removeChildren(){return this.children.splice(0);} destroy(){this.destroyed=true;} }
class Graphics extends Container {
    constructor(){super();this.rectangles=[];this.fills=[];this.paths=[];this.path=null;}
    rect(...v){this.rectangles.push(v);return this;}
    fill(color){this.fills.push(color);return this;}
    moveTo(x,y){assert.equal(this.path,null);this.path={points:[[x,y]],corners:[],closed:false};return this;}
    lineTo(x,y){this.path.points.push([x,y]);return this;}
    quadraticCurveTo(x,y,ex,ey){this.path.corners.push([x,y]);this.path.points.push([ex,ey]);return this;}
    closePath(){this.path.closed=true;return this;}
    stroke(style){assert.ok(this.path.closed);this.path.style=style;this.paths.push(this.path);this.path=null;return this;}
}
class Sprite extends Container { constructor(){super();this.anchor={set(){}};this.position={set:(x,y)=>{this.x=x;this.y=y;}};} static from(){return new Sprite();} }
const load=Module._load;Module._load=function(name,...args){if(name==='pixi.js')return {Container,Graphics,Sprite};return load.call(this,name,...args);};
const {Shelf,sapphireCellColor}=require('../src/ui/Shelf.ts');
const {frameLayout}=require('../src/ui/BoardFrameLayout.ts');
const {boardShapes}=require('../src/match3/BoardShape.ts');
const {campaignLevel,campaignSize}=require('../src/match3/Campaign.ts');
let cases=0;
function test(rows,columns,mask){
    const size=50,shelf=new Shelf();shelf.setup({rows,columns,tileSize:size,mask});
    const [cells,art,contour]=shelf.children[0].children;
    const expected=[];for(let r=0;r<rows;r++)for(let c=0;c<columns;c++)if(mask?.[r]?.[c]!=='0')expected.push([r,c]);
    assert.equal(cells.rectangles.length,expected.length);assert.equal(art.children.length,expected.length);
    expected.forEach(([r,c],i)=>{const x=(c-columns/2)*size,y=(r-rows/2)*size;assert.deepEqual(cells.rectangles[i],[x,y,size+.15,size+.15]);assert.equal(art.children[i].x,x+size/2);assert.equal(art.children[i].y,y+size/2);assert.equal(art.children[i].alpha,0);assert.equal(art.children[i].visible,false);assert.equal(cells.fills[i],sapphireCellColor(r,c,rows));});
    assert.deepEqual(shelf.framePadding,{horizontal:size*.38,vertical:size*.45});
    assert.ok(contour.paths.every(p=>p.style.width<=size*.4+1e-7),'unchanged maximum contour thickness');
    const {runs}=frameLayout(rows,columns,mask);
    const edgeKey=(a,b)=>a.join(',')+'>'+b.join(',');
    const expectedEdges=runs.map(run=>{let a=run.axis==='h'?[run.start,run.line]:[run.line,run.start],b=run.axis==='h'?[run.end,run.line]:[run.line,run.end];if(!(run.axis==='h'?run.side===-1:run.side===1))[a,b]=[b,a];return edgeKey(a,b);}).sort();
    for(const [color,width,offset,alpha] of [[2202356,0.4,0,0.1],[664406,0.32,0.025,1],[1194635,0.3,0.016,1],[1396909,0.28,0.008,1],[1599694,0.26,0,1],[1672933,0.24,-0.008,1],[2271219,0.22,-0.016,1],[4245498,0.2,-0.024,1],[6807551,0.18,-0.029,1],[3785465,0.15,-0.023,1],[2138089,0.12,-0.013,1],[1605850,0.09,-0.004,1],[1469131,0.06,0.006,1],[1465272,0.03,0.012,1]]){
        const paths=contour.paths.filter(p=>Math.abs(p.style.width-size*width)<1e-7);
        const actual=[];
        for(const p of paths){assert.equal(p.style.color,color);assert.equal(p.style.alpha,alpha);assert.equal(p.style.cap,'round');assert.equal(p.style.join,'round');assert.ok(p.corners.every(([cx,cy])=>Math.abs(cy/size+rows/2-offset-Math.round(cy/size+rows/2-offset))<1e-7));}
        for(const path of paths){assert.ok(path.closed);assert.ok(path.points.flat().every(Number.isFinite));const corners=path.corners.map(([x,y])=>[Math.round(x/size+columns/2),Math.round(y/size+rows/2)]);for(let i=0;i<corners.length;i++)actual.push(edgeKey(corners[i],corners[(i+1)%corners.length]));}
        assert.deepEqual(actual.sort(),expectedEdges,'all original directed boundary runs retained');
    }
    const previous=shelf.children[0].children.slice();shelf.reset();assert.equal(shelf.children[0].children.length,0);assert.ok(previous.every(c=>c.destroyed));cases++;
}
test(9,7,undefined);for(const mask of Object.values(boardShapes))test(9,7,mask);for(let i=1;i<=campaignSize;i++)test(9,7,campaignLevel(i).mask);
for(let bits=0;bits<512;bits++){const mask=Array.from({length:3},(_,r)=>Array.from({length:3},(_,c)=>bits&(1<<(r*3+c))?'1':'0').join(''));test(3,3,mask);}
console.log(cases+' Sapphire contour and cell mask cases passed (mocked graphics; no GPU rendering).');

const {rasterSapphireFrame,sapphireFrameColor}=require('../src/ui/SapphireReferenceFrame.ts');
const rectangle=[[{x:0,y:0},{x:7,y:0},{x:7,y:9},{x:0,y:9}]];
const shape=[[{x:0,y:0},{x:3,y:0},{x:3,y:2},{x:5,y:2},{x:5,y:5},{x:0,y:5}]];
for(const [loops,w,h] of [[rectangle,7,9],[shape,5,5],[[],3,3]]){
 const r=rasterSapphireFrame(loops,w,h,24);
 assert.equal(r.rgba.length,r.width*r.height*4);
 const alphas=r.rgba.filter((_,i)=>i%4===3);
 assert.equal(alphas.some(a=>a>0),loops.length>0);
 assert.ok(alphas.some(a=>a===0));
 assert.equal(r.pad,24*.22);
}
const glint=sapphireFrameColor(1,0,(180-62)/731,0,.1);
const dark=sapphireFrameColor(1,0,(650-62)/731,0,.75);
assert.ok(glint[0]>dark[0]+80,'reference glints preserved');
console.log('Reference-derived raster frame texture checks passed (no device rendering).');

const luminance = ([r,g,b])=>.2126*r+.7152*g+.0722*b;
const cross = a=>sapphireFrameColor(1,0,.66,.3,a);
assert.ok(luminance(cross(.93))<luminance(cross(.79)),'deep internal bevel behind narrow lip');
assert.ok(luminance(cross(.025))<luminance(cross(.19)),'dark external edge');
const peak=sapphireFrameColor(1,0,(180-62)/731,.3,.19);
const away=sapphireFrameColor(1,0,.66,.3,.19);
assert.ok(luminance(peak)>luminance(away)+45,'localized specular reflection');
for(const dir of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1]])for(let i=0;i<=20;i++)for(let j=0;j<=20;j++){
 const rgb=sapphireFrameColor(...dir,i/20,.5,j/20);
 assert.ok(rgb.every(c=>Number.isInteger(c)&&c>=0&&c<=255),'bounded material colors');
}
console.log('Sapphire final material: dark bevel, narrow lip, localized reflection and color ranges verified');

assert.ok(luminance(cross(.225))>luminance(cross(.025))+65,'distinct dark edge and glossy face');
assert.ok(luminance(cross(.79))>luminance(cross(.93))+55,'defined recessed inner lip');
assert.ok(luminance(peak)>luminance(sapphireFrameColor(1,0,(180-62)/731+.05,.3,.19))+60,'narrow rather than broad specular peak');
console.log('BETA 8.2.4.3 material profile verified');

const components=c=>[(c>>16)&255,(c>>8)&255,c&255];
for(let rows=1;rows<=12;rows++)for(let r=0;r<rows;r++){
 const a=components(sapphireCellColor(r,0,rows)),b=components(sapphireCellColor(r,1,rows));
 assert.ok(a.every((v,i)=>Math.abs(v-b[i])<=6),'subtle checkerboard');
 assert.ok(a[0]<=13&&a[1]<=72&&a[2]<=148,'reference-derived deep blue');
}
assert.ok(sapphireCellColor(0,0,9)>sapphireCellColor(8,0,9),'depth gradient');
console.log('Stage 5 sapphire cell colors and unchanged mask verified');

const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const ts = require(process.env.TYPESCRIPT_PATH || 'typescript');
Module._extensions['.ts'] = (m,f) => m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,f);
class Container { constructor(){this.children=[];} addChild(...children){this.children.push(...children);} removeChildren(){return this.children.splice(0);} destroy(){this.destroyed=true;} }
class Graphics extends Container {
    constructor(){super();this.rectangles=[];this.paths=[];this.path=null;}
    rect(...v){this.rectangles.push(v);return this;}
    fill(){return this;}
    moveTo(x,y){assert.equal(this.path,null);this.path={points:[[x,y]],corners:[],closed:false};return this;}
    lineTo(x,y){this.path.points.push([x,y]);return this;}
    quadraticCurveTo(x,y,ex,ey){this.path.corners.push([x,y]);this.path.points.push([ex,ey]);return this;}
    closePath(){this.path.closed=true;return this;}
    stroke(style){assert.ok(this.path.closed);this.path.style=style;this.paths.push(this.path);this.path=null;return this;}
}
class Sprite extends Container { constructor(){super();this.anchor={set(){}};this.position={set:(x,y)=>{this.x=x;this.y=y;}};} static from(){return new Sprite();} }
const load=Module._load;Module._load=function(name,...args){if(name==='pixi.js')return {Container,Graphics,Sprite};return load.call(this,name,...args);};
const {Shelf}=require('../src/ui/Shelf.ts');
const {frameLayout}=require('../src/ui/BoardFrameLayout.ts');
const {boardShapes}=require('../src/match3/BoardShape.ts');
const {campaignLevel,campaignSize}=require('../src/match3/Campaign.ts');
let cases=0;
function test(rows,columns,mask){
    const size=50,shelf=new Shelf();shelf.setup({rows,columns,tileSize:size,mask});
    const [cells,art,contour]=shelf.children[0].children;
    const expected=[];for(let r=0;r<rows;r++)for(let c=0;c<columns;c++)if(mask?.[r]?.[c]!=='0')expected.push([r,c]);
    assert.equal(cells.rectangles.length,expected.length);assert.equal(art.children.length,expected.length);
    expected.forEach(([r,c],i)=>{const x=(c-columns/2)*size,y=(r-rows/2)*size;assert.deepEqual(cells.rectangles[i],[x,y,size+.15,size+.15]);assert.equal(art.children[i].x,x+size/2);assert.equal(art.children[i].y,y+size/2);assert.equal(art.children[i].alpha,.08);});
    assert.deepEqual(shelf.framePadding,{horizontal:size*.38,vertical:size*.45});
    const {runs}=frameLayout(rows,columns,mask);
    const edgeKey=(a,b)=>a.join(',')+'>'+b.join(',');
    const expectedEdges=runs.map(run=>{let a=run.axis==='h'?[run.start,run.line]:[run.line,run.start],b=run.axis==='h'?[run.end,run.line]:[run.line,run.end];if(!(run.axis==='h'?run.side===-1:run.side===1))[a,b]=[b,a];return edgeKey(a,b);}).sort();
    for(const width of [.4,.32,.28,.23,.17,.1,.032]){
        const paths=contour.paths.filter(p=>Math.abs(p.style.width-size*width)<1e-7);
        const actual=[];
        for(const path of paths){assert.ok(path.closed);assert.ok(path.points.flat().every(Number.isFinite));const corners=path.corners.map(([x,y])=>[Math.round(x/size+columns/2),Math.round(y/size+rows/2)]);for(let i=0;i<corners.length;i++)actual.push(edgeKey(corners[i],corners[(i+1)%corners.length]));}
        assert.deepEqual(actual.sort(),expectedEdges,'all original directed boundary runs retained');
    }
    const previous=shelf.children[0].children.slice();shelf.reset();assert.equal(shelf.children[0].children.length,0);assert.ok(previous.every(c=>c.destroyed));cases++;
}
test(9,7,undefined);for(const mask of Object.values(boardShapes))test(9,7,mask);for(let i=1;i<=campaignSize;i++)test(9,7,campaignLevel(i).mask);
for(let bits=0;bits<512;bits++){const mask=Array.from({length:3},(_,r)=>Array.from({length:3},(_,c)=>bits&(1<<(r*3+c))?'1':'0').join(''));test(3,3,mask);}
console.log(cases+' Sapphire contour and cell mask cases passed (mocked graphics; no GPU rendering).');

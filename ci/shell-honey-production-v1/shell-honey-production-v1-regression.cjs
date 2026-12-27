const assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module');
const ts=require('typescript');
Module._extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {shellHoneyLayouts}=require('../src/ui/ShellHoneyLayouts.ts');
const {shadeHoneyMask}=require('../src/ui/HoneyMaterialV1.ts');
const {honeyContours}=require('../src/ui/HoneySurface.ts');
for(const [name,a] of Object.entries(shellHoneyLayouts)){
    const p='adventure-crafted/shell-honey-production-v1/'+name,b=fs.readFileSync('public/'+p);
    assert.equal(require('node:crypto').createHash('sha256').update(b).digest('hex'),a.sha256);
    assert.equal(a.layout.length,30);
    for(const [x,y,w,h,dx,dy] of a.layout){assert(w>0&&h>0);assert(x+w<=a.width&&y+h<=a.height);assert(dx+w<=a.logicalWidth&&dy+h<=a.logicalHeight);}
    if(process.argv.includes('--dist'))assert(fs.readFileSync('dist/'+p).equals(b));
}
const png='adventure-crafted/shell-honey-production-v1/honey-surface.png';
assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync('public/'+png)).digest('hex'),'7779bb73694ec53dc5d2e57e5db2e3c35b5d96fed286dd6a8da383a852f4b6c5');
if(process.argv.includes('--dist'))assert(fs.readFileSync('dist/'+png).equals(fs.readFileSync('public/'+png)));
const cell=(row,column)=>({row,column});
const l=[cell(0,0),cell(0,1),cell(1,0)];
assert.equal(honeyContours(l).length,1);assert.equal(honeyContours(l)[0].area,3);
const ring=Array.from({length:9},(_,i)=>cell(Math.floor(i/3),i%3)).filter(c=>c.row!==1||c.column!==1);
assert.deepEqual(honeyContours(ring).map(l=>l.area).sort((a,b)=>a-b),[-1,9]);
for(const [a,b] of [[cell(1,1),cell(1,2)],[cell(1,1),cell(1,0)],[cell(1,1),cell(0,1)],[cell(1,1),cell(2,1)]]){
    const contours=honeyContours([a,b],{from:a,to:b},.5);
    assert.equal(contours.length,1);assert.equal(contours[0].area,1.5);
}
const W=96,H=96,mask=new Uint8ClampedArray(W*H),src=new Uint8ClampedArray(192*192*4);
for(let i=0;i<192*192;i++){src[i*4]=210;src[i*4+1]=120;src[i*4+2]=20;src[i*4+3]=120;}
for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(y<48||x<48)mask[y*W+x]=255;
const result=shadeHoneyMask(mask,W,H,src,192),alpha=(x,y)=>result[(y*W+x)*4+3];
assert.equal(alpha(72,72),0);assert.equal(alpha(47,24),120);assert.equal(alpha(48,24),120);assert(alpha(0,24)<120);
console.log('Shell & Honey 1.0: all original atlas hashes, trim placements, four growth directions, concavity/holes, shared seam and transparency checks passed.');

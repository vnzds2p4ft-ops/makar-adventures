import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';
const home=path.resolve(process.argv[2]||'public/adventure-crafted/home-v3');
const {layout}=await import(pathToFileURL(path.join(home,'layout.mjs')));
const {dockC0401Layout}=await import(pathToFileURL(path.join(home,'dock-c0401.mjs')));
const {hudLayoutV4}=await import(pathToFileURL(path.join(home,'hud-v4.mjs')));
const {homeC03Layout,referenceBox,REFERENCE_HITS}=await import(pathToFileURL(path.join(home,'reference-home.mjs')));
const {makePlayGlow,paintPlayGlow,PLAY_GLOW_BOX}=await import(pathToFileURL(path.join(home,'play-glow.mjs')));
const [x,y,w,h]=PLAY_GLOW_BOX;assert(x>=0&&y>=0&&x+w<=850&&y+h<=1850);
const source=fs.readFileSync(path.join(home,'reference-home.mjs'),'utf8'),rt=fs.readFileSync(path.join(home,'runtime.mjs'),'utf8');
assert(source.includes("if(state.showDock!==false)paintPlayGlow(c,frame,state.pressed==='play');"));
assert(source.indexOf('paintPlayGlow(c,frame')<source.indexOf('paintReferenceLevel(c,frame,state.level)'));
assert(rt.includes('./reference-home.mjs?v=2'));
let allocations=0,reads=0,writes=0;
const pixels={data:new Uint8ClampedArray(w*h*4).fill(255)};
const ctx={translate(){},beginPath(){},moveTo(){},bezierCurveTo(){},lineTo(){},closePath(){},stroke(){},fill(){},
 getImageData(){reads++;return pixels;},putImageData(){writes++;}};
const factory=()=>{allocations++;return {getContext:()=>ctx};};
const sprite=makePlayGlow(factory);assert(sprite&&sprite.width===w&&sprite.height===h);
assert.equal(makePlayGlow(factory),sprite);assert.equal(allocations,1);assert.equal(reads,1);assert.equal(writes,1);
assert.equal(pixels.data[3],255);assert(pixels.data[(200*w)*4+3]<255);assert(pixels.data[((h-1)*w)*4+3]<5);
let n=0;for(const [vw,vh,safe] of [[320,568,{}],[390,844,{top:47,bottom:34}],[420,912,{top:62,bottom:34}],[430,932,{top:59,bottom:34}],[768,1024,{top:24,bottom:20}],[844,390,{left:47,right:20,bottom:21}]]){
 const l=homeC03Layout(hudLayoutV4(dockC0401Layout(layout(vw,vh,safe,'atlantis'))),true);
 const glow=referenceBox(l.referenceScene,PLAY_GLOW_BOX),draws=[];
 const c={save(){},restore(){},drawImage(layer,...box){draws.push({layer,box,alpha:this.globalAlpha,mode:this.globalCompositeOperation});}};
 assert(paintPlayGlow(c,l.referenceScene,false));assert(paintPlayGlow(c,l.referenceScene,true));
 for(const d of draws){assert.equal(d.layer,sprite);assert.deepEqual(d.box,glow);assert.equal(d.mode,'screen');}
 assert(draws[1].alpha>draws[0].alpha);assert(glow[1]+glow[3]<l.barY);assert(glow[1]>l.hud[1]+l.hud[3]);
 for(const [name,box] of Object.entries(REFERENCE_HITS))assert.deepEqual(l[name],referenceBox(l.referenceScene,box));
 n++;
}
assert.equal(allocations,1);assert.equal(reads,1);assert.equal(writes,1);
console.log('[Home C04.03] PASS '+n+' responsive viewport checks, one cached texture, tapered exterior halo and press emphasis; original Play, Tasks, Events targets preserved.');

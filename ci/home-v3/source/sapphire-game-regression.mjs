import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
const require=createRequire(import.meta.url);
const src=n=>fs.readFileSync('src/'+n,'utf8');
const source=src('ui/SapphireGameplayArt.ts');
let art;
try{
 const ts=require('typescript');
 const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
 art=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
}catch(e){
 if(e.code!=='MODULE_NOT_FOUND')throw e;
 art=await import(pathToFileURL(path.resolve('src/ui/SapphireGameplayArt.ts')));
}
const {sapphireGoalSlot:slot,sapphireGameplay:p,sapphireIconAlpha:alpha,sapphireToolCanvas}=art;
assert.equal(p.portraitX,0);assert(p.goalsX<0&&p.movesX>0);
for(let n=1;n<=4;n++){
 for(let i=0;i<n;i++){
  const s=slot(i,n,false),o=slot(i,n,true);
  assert(s.x-s.size/2>=-170&&s.x+s.size/2<=-56,'all real goal icons remain on left');
  assert(s.countX-s.countWidth/2>=-170&&s.countX+s.countWidth/2<=-56,'counts stay clear of Makar');
  assert(s.iconY-s.size/2>=p.titleY+5&&s.countY+s.countHeight/2<143);
  assert(o.size<=s.size);
 }
}
const screen=src('screens/GameScreen.ts'),matte=src('ui/PremiumMatteGameplay.ts'),premium=src('ui/PremiumHud.ts');
const compact=s=>s.replace(/\s+/g,'');
assert(compact(screen).includes('this.portrait.position.set(sapphireGameplay.portraitX,sapphireGameplay.portraitY)'));
assert(compact(screen).includes('this.movesTitle.position.set(sapphireGameplay.movesX,sapphireGameplay.titleY)'));
assert(compact(screen).includes('this.goalsTitle.position.set(sapphireGameplay.goalsX,sapphireGameplay.titleY)'));
assert((screen.match(/sapphireGoalSlot\(/g)||[]).length>=3,'live counts, pulses and layout share geometry');
assert(matte.includes('sapphireGameplay.alternate')&&matte.includes('base.addChild(rim)'));
assert(compact(matte).includes('sapphireToolTexture(slot,craftedFieldTexture'));
assert(compact(premium).includes('sapphireGearTexture(craftedFieldTexture')&&compact(premium).includes('sapphireTrayTexture('));
assert(compact(matte).includes('this.icon.visible=!locked&&!this.crafted')&&compact(matte).includes('this.craftedSelection.visible=selected&&!locked&&this.crafted'));
const home=await import(pathToFileURL(path.resolve('public/adventure-crafted/home-v3/runtime.mjs')));
assert.equal(home.playGlowTone('green'),'120,226,108');
assert.equal(home.playGlowTone('yellow'),'255,212,90');
assert.equal(home.playGlowTone('orange'),'255,93,78');
assert.equal(home.playGlowTone('hard'),home.playGlowTone('red'));
assert.equal(home.playGlowTone(undefined),home.playGlowTone('green'));
// Test alpha-only composition: original RGB/source data is never mutated.
const w=64,h=64,original=new Uint8ClampedArray(w*h*4);
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const i=(y*w+x)*4,solid=x>=22&&x<=42&&y>=20&&y<=44;
 original.set(solid?[240,170,22,255]:[99,40,0,255],i);
}
const before=original.slice(),mask=alpha(original,w,h);
assert.deepEqual(original,before);assert.equal(mask[30*w+32],255);assert.equal(mask[0],0);assert.equal(mask[12*w+12],0);
let canvas;
try{canvas=require('@napi-rs/canvas');}catch{}
if(canvas){
 const {createCanvas,loadImage}=canvas;
 // Render actual baked booster files. Do not regenerate/alter any master.
 for(const [slotNumber,name] of [[0,'tool-0'],[1,'tool-1'],[2,'tool-2'],[3,'tool-3'],[-1,'gear']]){
  const file='public/adventure-crafted/field/'+name+'.webp';
  const img=await loadImage(file),cc=createCanvas(img.width,img.height),ctx=cc.getContext('2d');
  ctx.drawImage(img,0,0);const data=ctx.getImageData(0,0,img.width,img.height).data;
  const copy=data.slice(),a=alpha(data,img.width,img.height,slotNumber===-1,slotNumber);
  const keep=a.filter(x=>x>=240).length;
  assert(keep>img.width*img.height*.07&&keep<img.width*img.height*.61,name+' actual retained icon coverage '+keep);
  assert.deepEqual(data,copy);
  const result=sapphireToolCanvas(createCanvas,img,img.width,img.height,slotNumber===-1,slotNumber);
  assert.equal(result.width,img.width);assert.equal(result.height,img.height);
  assert(result.toBuffer('image/png').length>500);
 }
 // A visible light near the rock, with the far scene fully unchanged,
 // and actual per-difficulty channel dominance.
 const glow=createCanvas(220,220),ctx=glow.getContext('2d');
 const x=72,y=72,size=76,b=[x,y,size,size];
 const artImg=await loadImage('public/adventure-crafted/field/gear.webp');
 for(const difficulty of ['green','yellow','orange']){
  ctx.fillStyle='#243b4c';ctx.fillRect(0,0,220,220);
  home.paintPlayGlow(ctx,artImg,b,difficulty);
  const far=[...ctx.getImageData(0,0,1,1).data],sample=[...ctx.getImageData(x-3,y+size/2,1,1).data];
  assert.deepEqual(far,[36,59,76,255]);
  assert(sample[0]>far[0]||sample[1]>far[1]||sample[2]>far[2]);
  if(difficulty==='orange')assert(sample[0]-far[0]>sample[1]-far[1]);
  if(difficulty==='green')assert(sample[1]-far[1]>sample[0]-far[0]);
 }
}
console.log('Sapphire gameplay regression: all goal layouts, actual renderer bindings, icon alpha preservation and difficulty glow passed.');

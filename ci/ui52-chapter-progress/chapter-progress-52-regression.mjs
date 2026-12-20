import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chapterSkin52,chapterTitleLayout52,progressRatio52,drawChapterProgress52} from '../public/atlantis-j-review/chapter-progress-52.mjs';
import {home43Layout} from '../public/atlantis-j-review/home-43-layout.mjs';
import {labels} from '../public/atlantis-j-review/atlantis-typography.mjs';
const noop=()=>{},drawn=[],texts=[],grad={addColorStop:noop};
let font='900 56px test';
const ctx=new Proxy({save:noop,restore:noop,measureText(t){const size=Number(/([\d.]+)px/.exec(font)?.[1]||56);return {width:[...t].length*size*.61,actualBoundingBoxAscent:size*.74,actualBoundingBoxDescent:size*.19};},drawImage(i){drawn.push(i.key);},fillText(t,x,y){assert(Number.isFinite(x)&&Number.isFinite(y));texts.push(t);},createLinearGradient:()=>grad},{get(o,k){return k==='font'?font:k in o?o[k]:noop;},set(o,k,v){if(k==='font')font=v;else o[k]=v;return true;}});
for(const name of ['Атлантида','Таинственные джунгли','Дикое сафари','Затерянный мир динозавров','Тайны Древнего Египта','Ледяное королевство','Таємничі джунглі','The Lost World of Dinosaurs']){
 for(const ratio of [.57,.8,1]){
  const f=chapterTitleLayout52(ctx,name,393/ratio,77,1);
  assert.equal(f.lines.join(' '),name);assert(f.lines.length<=2);
  assert(f.ms.every(m=>m.w<=393/ratio-4));assert(f.ms.reduce((h,m)=>h+m.a+m.d,0)+f.gap*(f.lines.length-1)<=73);
 }
}
for(const [n,m,v] of [[0,30,0],[1,30,1/30],[21,30,.7],[30,30,1],[45,50,.9],[50,50,1],[-2,30,0],[100,50,1],[1,0,0]])assert.equal(progressRatio52(n,m),v);
for(const [name,w,h] of [['banner-52.png',986,224],['progress-52.png',802,122]]){const b=fs.readFileSync(new URL('../public/author-ui-harmony/home43/'+name,import.meta.url));assert.equal(b.subarray(1,4).toString(),'PNG');assert.equal(b.readUInt32BE(16),w);assert.equal(b.readUInt32BE(20),h);}
for(const [w,h,top,bottom] of [[320,568,20,0],[390,844,47,34],[430,932,59,34]]){
 const g={width:w,height:h,logicalHeight:h/(w/709),scale:w/709,insets:{top,bottom}};
 const lay=home43Layout(g);const d=labels({world:'Таинственные джунгли',progress:1,maxProgress:30}),names=Object.fromEntries(d.slots.map(([k,v])=>[k,v]));
 drawChapterProgress52(ctx,lay,{banner52:{key:'banner52'},progress52:{key:'progress52'}},names,d);
 drawChapterProgress52(ctx,lay,{},names,d);
 assert(texts.includes('1/30'));assert(lay.bannerBox.every(Number.isFinite));assert(lay.progressBox.every(Number.isFinite));
}
assert(drawn.includes('banner52')&&drawn.includes('progress52'));
console.log('Chapter Progress 5.2: both PNG masters, long RU/UA/EN titles, responsive layouts, correct 0–100% progress and missing-art fallback passed.');

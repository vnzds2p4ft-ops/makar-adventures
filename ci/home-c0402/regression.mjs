import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';
const pub=path.resolve(process.argv[2]||'public'),home=path.join(pub,'adventure-crafted/home-v3'),read=f=>fs.readFileSync(f,'utf8');
const {layout,dockFractions}=await import(pathToFileURL(path.join(home,'layout.mjs')));
const {dockC0401Metrics,dockC0401Layout}=await import(pathToFileURL(path.join(home,'dock-c0401.mjs')));
const {hudLayoutV4,paintHudV4}=await import(pathToFileURL(path.join(home,'hud-v4.mjs')));
const {homeC03Layout}=await import(pathToFileURL(path.join(home,'reference-home.mjs')));
const css=read(path.join(pub,'adventure-crafted/dock-c0401/dock.css')),rt=read(path.join(home,'runtime.mjs'));
assert(css.includes('width:calc(var(--ac-dock-width)*.26015)')&&css.includes('font-size:min(clamp(12.32px,calc(var(--ac-dock-width)*.0364),22.4px)'));
assert(css.includes('var(--c0402-original-selected)*1.10')&&css.includes('var(--c0401-safe-inset)'));
assert(rt.includes('iw=selected?m.selectedWidth:u*.1492')&&rt.includes('m.captionHeight/2,m.captionSize'));
assert(rt.includes('./dock-c0401.mjs?v=2')&&rt.includes('./hud-v4.mjs?v=2&font=c0402'));
let n=0;
for(const [w,h,safe] of [[320,568,0],[375,667,0],[390,844,34],[405,880,34],[420,912,34],[430,932,34],[390,645,34],[768,1024,20],[844,390,21],[420,912,0]]){
 const l=layout(w,h,{bottom:safe},'jungle'),u=l.u,m=dockC0401Metrics(u,h,safe),g=Math.min(.029,Math.max(0,(h/u-1.82)*.16));
 const lift=Math.min(u*.035,Math.max(u*.010,safe*.5)),oldLens=u*(.238+g)+lift,oldInset=Math.max(u*.018,safe),oldCaption=u*(.041+g*.10);
 const oldScroll=Math.max(1,Math.min(u*(.164+g*.98),oldLens-oldInset-oldCaption-u*.002));
 const oldIconBottom=Math.max(u*(.032+g*.065),safe-u*.014),oldSize=Math.max(11,Math.min(u*.0325,20));
 assert(Math.abs(m.barHeight-(u*(.185+g)+lift))<1e-7,'rail stays in the same place');
 assert(Math.abs(m.selectedWidth/(u*.2365)-1.10)<1e-7);
 assert(m.selectedHeight>=oldScroll*1.08-1e-7&&m.selectedHeight<=oldScroll*1.10+1e-7,'active icon grows ~10%');
 assert(Math.abs(m.captionSize-Math.min(m.captionHeight/1.05,oldSize*1.12))<1e-6,'label grows 12% when available');
 assert(m.captionInset>=safe&&m.captionSize*1.05<=m.captionHeight+1e-7,'caption clears device inset and fits its line');
 assert(m.iconBottom<oldIconBottom,'less unused bottom space');
 assert(m.iconBottom+m.iconHeight<=m.barHeight-m.rail+1e-7);
 const f=homeC03Layout(hudLayoutV4(dockC0401Layout(l)),true);
 assert.deepEqual(f.hud,hudLayoutV4(l).hud,'HUD geometry unchanged');
 for(const k of ['tasks','events','play'])assert(f[k][1]+f[k][3]<f.barY);
 for(let selected=0;selected<5;selected++){
  const widths=dockFractions(selected);
  assert(m.selectedWidth<=u*widths[selected].width,'active icon fits the slot');
  n++;
 }
}
for(const f of [path.resolve('index.html'),path.join(pub,'campaign.html')].filter(f=>fs.existsSync(f)))assert(read(f).includes('dock-c0401/dock.css?v=1&polish=2'));
// A font-measuring test context verifies fitted dynamic values, not a baked-in picture.
const l=hudLayoutV4(layout(420,912,{top:62,bottom:34},'atlantis'));
function render(state){
 const calls=[];const c={save(){},restore(){},translate(){},scale(){},beginPath(){},moveTo(){},lineTo(){},quadraticCurveTo(){},closePath(){},clip(){},strokeText(){},
 measureText(v){const size=parseFloat(this.font.split(' ')[1]),width=String(v).length*size*.62;return {width,actualBoundingBoxAscent:size*.74,actualBoundingBoxDescent:size*.14,actualBoundingBoxLeft:width/2,actualBoundingBoxRight:width/2};},
 fillText(v,x,y,max){calls.push({v:String(v),x,y,size:parseFloat(this.font.split(' ')[1]),width:this.measureText(v).width,max});}};
 paintHudV4(c,{},l,state,{},()=>[]);
 assert(calls.length===3);for(const t of calls){assert(t.width<=t.max+1e-7);assert(Number.isFinite(t.x)&&Number.isFinite(t.y));}
 return calls;
}
const full=render({coins:5010,lives:5});
assert.equal(full[0].v,'5 010');assert.equal(full[0].size,36.5);assert.equal(full[1].v,'5');assert.equal(full[1].size,45);assert.equal(full[2].v,'Полные');
assert.equal(render({coins:123456789,lives:2,lifeCountdown:'09:28'})[2].v,'09:28');
assert.equal(render({coins:0,lives:0,lifeTimerText:'00:58'})[2].v,'00:58');
assert.equal(render({coins:42,lives:5,unlimitedLives:true})[1].v,'∞');
assert.equal(render({coins:42,lives:5,unlimitedLives:true})[2].v,'∞');
assert.equal(render({coins:-1,lives:-1})[0].v,'0');
console.log('[Home C04.02] PASS '+n+' dock device/tab checks and live coin/life/timer/infinity text cases; no rail, scene or HUD geometry drift.');

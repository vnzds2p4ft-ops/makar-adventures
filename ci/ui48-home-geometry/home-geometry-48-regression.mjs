import assert from 'node:assert/strict';
import fs from 'node:fs';
import {geometry,harmony41Layout} from '../public/atlantis-j-review/atlantis-home.mjs';
import {home43Layout,dock48Height,registered48Transform} from '../public/atlantis-j-review/home-43-layout.mjs';
import {worldPictureBox45} from '../public/atlantis-j-review/world-jigsaw-45.mjs';
const near=(a,b,t)=>assert.ok(Math.abs(a-b)<=t,a+' vs '+b);
const r=geometry(377,818,{}),l=home43Layout(r),s=r.scale;
near(l.hud[0].box[0]*s,20,3);near(l.hud[0].box[2]*s,64,3);
near(l.bannerBox[0]*s,60,5);near(l.bannerBox[1]*s,66,5);
near(l.progressBox[0]*s,82,3);near(l.progressBox[1]*s,115,5);
near(l.actions[0].box[0]*s,15,2);near(l.actions[0].box[1]*s,541,5);
near(l.actions[4].box[0]*s,53,2);near(l.actions[4].box[1]*s,636,5);
near(818-dock48Height(r),731,2);
for(const [w,h,top,bottom] of [[320,568,20,0],[375,667,20,0],[377,818,0,0],[390,844,47,34],[430,932,59,34],[393,852,59,34],[390,700,47,34],[414,736,20,0],[320,586,47,34]]){
 const g=geometry(w,h,{top,bottom}),l=home43Layout(g);assert.deepEqual(l,harmony41Layout(g));
 const targets=[...l.hud,l.gallery,...l.actions];assert.equal(targets.length,11);
 for(const {box:[x,y,ww,hh]} of targets){assert.ok(x>=0&&x+ww<=709&&y*g.scale>=top);assert.ok((y+hh)*g.scale<=h-dock48Height(g)+.0001);}
 for(let i=0;i<targets.length;i++)for(let j=i+1;j<targets.length;j++){
  const [x,y,ww,hh]=targets[i].box,[X,Y,WW,HH]=targets[j].box;
  assert.ok(x+ww<=X||X+WW<=x||y+hh<=Y||Y+HH<=y,targets[i].name+' overlaps '+targets[j].name);
 }
 const p=registered48Transform(g,l,[92,345,525,665]);
 assert.ok(p.dy>=l.progressBox[1]+l.progressBox[3]&&p.dy+665*p.ss<=l.panelTop-7.99);
 const [,y,pw,ph]=worldPictureBox45(l,720,960);assert.ok(y>=l.progressBox[1]+l.progressBox[3]&&y+ph<=l.panelTop-7.99);near(pw/ph,.75,1e-8);
}
const read=f=>fs.readFileSync(f,'utf8'),a=read('public/atlantis-j-review/atlantis-home.mjs'),b=read('public/atlantis-j-review/world-home-45.mjs');
for(const f of [a,b]){assert.ok(f.includes('drawHomeWallet48(')&&f.includes('drawHomeActions48('));}
assert.ok(!b.includes('lay.gallery={'));
assert.ok(a.includes('puzzleTransform48(geo,lay)')&&a.includes('puzzleTransform48(last)'));
const css=read('public/golden-home-polish.css');assert.ok(css.includes('--author-shared-dock-height:max(min(23vw,112px,22dvh),calc(15.3vw + env(safe-area-inset-bottom,0px)))'));assert.ok(css.includes('inset:6px 6px max(15px,env(safe-area-inset-bottom,0px))'));
console.log('Home Geometry 4.8: reference positions, common 11 targets, aligned puzzle captures, consistent dock and nine portrait viewport/safe-area checks.');

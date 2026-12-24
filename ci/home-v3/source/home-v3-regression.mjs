import assert from 'node:assert/strict';
import fs from 'node:fs';
import {layout,WORLDS,TABS,worldFile} from '../public/adventure-crafted/home-v3/layout.mjs';
import {AVATARS,BANNERS,cleanAppearance,readAppearance,PROFILE_KEY} from '../public/adventure-crafted/home-v3/appearance.mjs';
const root='public/adventure-crafted/home-v3/assets/';
const cases=[[320,568,{}],[375,667,{}],[390,844,{top:47,bottom:34}],[393,852,{top:59,bottom:34}],[430,932,{top:59,bottom:34}],[768,1024,{top:24,bottom:20}],[844,390,{left:47,right:20,bottom:21}]];
function overlaps(a,b){return a[0]+a[2]>b[0]+.01&&b[0]+b[2]>a[0]+.01&&a[1]+a[3]>b[1]+.01&&b[1]+b[3]>a[1]+.01;}
for(const [w,h,safe] of cases){
 const l=layout(w,h,safe);
 assert.equal(l.tabs.length,5);assert.equal(new Set(l.hits.map(x=>x.name)).size,l.hits.length);
 for(const {name,box:[x,y,bw,bh]} of l.hits){
  assert(x>=0&&y>=0&&x+bw<=w+.01&&y+bh<=h+.01,name+' outside viewport');
  assert(bw>0&&bh>0,name+' invalid hit');
 }
 for(let i=0;i<l.hits.length;i++)for(let j=i+1;j<l.hits.length;j++)assert(!overlaps(l.hits[i].box,l.hits[j].box),l.hits[i].name+' overlaps '+l.hits[j].name);
 assert(l.hud[1]>= (safe.top||0));assert(l.usableBottom<=h-(safe.bottom||0)+.01);
 assert(l.play[1]+l.play[3]<=l.lens[1]);
 // Home and the shared DOM dock are physical-bottom aligned, without
 // stretching their images to account for the iOS home-indicator inset.
 assert(Math.abs(l.bar[3]-l.u*.175)<.001);
 assert(Math.abs(l.lens[3]-l.u*.238)<.001);
 assert(Math.abs(l.bar[1]+l.bar[3]-h)<.001);
 assert(Math.abs(l.lens[1]+l.lens[3]-h)<.001);
 const noBottomInset=layout(w,h,{...safe,bottom:0});
 assert.deepEqual(l.bar,noBottomInset.bar);
 assert.deepEqual(l.lens,noBottomInset.lens);
 assert.deepEqual(l.tabs,noBottomInset.tabs);
}
function webp(file){const b=fs.readFileSync(file);assert(b.length>1000&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP',file);}
for(const w of WORLDS){webp(root+'backgrounds/'+worldFile(w)+'.webp');webp(root+'foreground/'+worldFile(w)+'.webp');}
assert.equal(AVATARS.length,6);assert.equal(BANNERS.length,6);
for(const id of AVATARS)webp(root+'avatars/'+id+'.webp');
for(const id of BANNERS)webp(root+'banners/'+id+'.webp');
for(const t of TABS)webp(root+'icons/'+(t==='rating'?'ranking':t)+'.webp');
for(const id of AVATARS)for(const banner of BANNERS)assert.deepEqual(cleanAppearance(id,banner),{avatar:id,banner});
assert.deepEqual(cleanAppearance('old-avatar','ice'),{avatar:'makar',banner:'ice'});
globalThis.localStorage={getItem:k=>k===PROFILE_KEY?JSON.stringify({avatarId:'mimi',bannerId:'egypt'}):null};
assert.deepEqual(readAppearance(),{avatar:'mimi',banner:'egypt'});
const source=fs.readFileSync('src/ui/AdventureCraftedHome.ts','utf8');
for(const marker of ['home-v3/runtime.mjs','adventure-crafted/home.mjs','requestCraftedProfileTab','consumePuzzleWin','capturePuzzlePiece','this.actions.play()','openHomeActivity(name)'])assert(source.includes(marker),marker);
const profile=fs.readFileSync('src/match3/AdventureCraftedProfile.ts','utf8');assert(profile.includes(PROFILE_KEY));assert(profile.includes('takeCraftedProfileTab'));
const dock=fs.readFileSync('public/shared-dock.js','utf8');
assert(dock.includes('--ac-dock-tail:0px;'));
assert(dock.includes('.ac-dock-art::before{display:none!important;content:none!important;background:none!important}'));
console.log('Home V3 PASS — 7 viewport/safe-area cases, physical-bottom dock proportions, no stretched inset, separate hits, six world pairs, 36 saved appearance combinations, real action/puzzle hooks.');

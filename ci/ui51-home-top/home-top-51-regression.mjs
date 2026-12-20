import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {geometry} from '../public/atlantis-j-review/atlantis-home.mjs';
import {home43Layout,dock48Height} from '../public/atlantis-j-review/home-43-layout.mjs';
import {hudSkin51,drawTopHud51} from '../public/atlantis-j-review/home-top-51.mjs';
const dir='public/author-ui-harmony/home43/';
for(const [f,w,h,hash] of [['wallet-51.png',1130,176,'d8e8e87b2f3e4e36c058aa5fb2fbeec1ee17ceb53025d52a3c702a719dd53c83'],['avatar-frame-51.png',248,248,'858de2cee9640fd535b329fd9b47e2c077ddbf6f0ff1ede3487f40af63b0b6da'],['settings-51.png',144,144,'70ca54596af88de078afdcc8b3fce4969ee58ba2c85861612e0162c5a1183200']]){
 const b=fs.readFileSync(dir+f);assert.equal(b.subarray(1,4).toString(),'PNG');assert.equal(b.readUInt32BE(16),w);assert.equal(b.readUInt32BE(20),h);assert.equal(b[25],6,'RGBA PNG');assert.equal(createHash('sha256').update(b).digest('hex'),hash);
}
for(const [w,h,t,b] of [[320,568,20,0],[375,667,20,0],[377,818,0,0],[390,844,47,34],[430,932,59,34],[393,852,59,34],[390,700,47,34],[414,736,20,0],[320,586,47,34]]){
 const g=geometry(w,h,{top:t,bottom:b}),l=home43Layout(g),u=l.density;
 const [x,y,ww,hh]=l.walletBox,[ax,ay,aw,ah]=l.hud[0].box;
 assert.ok(y*g.scale>=t&&ay*g.scale>=t+(t?8:0),'below status zone');
 assert.ok(x+ww<=709&&ax+aw<=l.hud[1].box[0]+.00001);
 for(let i=0;i<3;i++){const [a,b,c,d]=hudSkin51.wells[i];assert.deepEqual(l.hud[i+1].box,[x+a,l.top+(19+b)*u,c,d*u]);assert.ok(a+c<ww&&b+d<=88);}
 const [sx,sy,sw,sh]=l.hud[4].box;assert.ok(sx>=600&&sx+sw<=709&&sy+sh<l.actions[3].box[1]&&sy>l.gallery.box[1]+l.gallery.box[3],'settings above events');
 const boxes=[...l.hud,l.gallery,...l.actions];
 for(const {box:[x,y,bw,bh]} of boxes)assert.ok(x>=0&&x+bw<=709&&y*g.scale>=t&&(y+bh)*g.scale<=h-dock48Height(g)+.001);
 for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const [x,y,w,h]=boxes[i].box,[X,Y,W,H]=boxes[j].box;assert.ok(x+w<=X||X+W<=x||y+h<=Y||Y+H<=y,boxes[i].name+' vs '+boxes[j].name);}
}
const l=home43Layout(geometry(390,844,{top:47,bottom:34})),calls=[];
const c=new Proxy({measureText:s=>({width:String(s).length*20}),drawImage:(im,...a)=>{assert.ok(a.every(Number.isFinite));calls.push(im.id);},fillText:(s,...a)=>{assert.ok(a.every(Number.isFinite));calls.push(s);}}, {get(o,k){return k in o?o[k]:()=>{};}});
const art=Object.fromEntries(['wallet51','frame51','settings51','avatar','coins','lives','gems'].map(id=>[id,{id,width:208,height:214}]));
drawTopHud51(c,l,{coins:6320},art,{coins:'6320',lives:'∞',gems:'2'});
assert.deepEqual(calls,['wallet51','coins','6320','lives','∞','gems','2','avatar','frame51','settings51']);
// Simulate all new optional PNGs failing to decode: the same geometry and
// non-destructive vector fallback still render all real numbers and icons.
const fctx=new Proxy({measureText:s=>({width:String(s).length*20}),createLinearGradient:()=>({addColorStop(){}}),drawImage:(im,...a)=>assert.ok(a.every(Number.isFinite)),fillText:(s,...a)=>assert.ok(a.every(Number.isFinite))},{get(o,k){return k in o?o[k]:()=>{};},set(o,k,v){assert.notEqual(v,'destination-out','never erase the portrait');o[k]=v;return true;}});
drawTopHud51(fctx,l,{coins:1000000},{avatar:art.avatar,coins:art.coins,lives:art.lives,gems:art.gems},{coins:'1м',lives:'∞',gems:'999'});
console.log('Home Top 5.1: three genuine recessed slots, original live balances, safe status clearance, relocated settings, three alpha assets, nine viewports and no overlapping hit targets.');

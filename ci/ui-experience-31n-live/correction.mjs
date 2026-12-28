import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
export function applyCorrection(publicRoot,entries){
 const base=path.join(publicRoot,'adventure-crafted/home-v3');
 function edit(file,pairs){
  let s=fs.readFileSync(file,'utf8');
  for(const [a,b] of pairs){
   if(s.includes(b))continue;
   assert.equal(s.split(a).length,2,'UI 3.1N r2 anchor: '+a.slice(0,90));
   s=s.replace(a,b);
  }
  fs.writeFileSync(file,s);
 }
 edit(path.join(base,'layout.mjs'),[
 [`const centerY=shell[1]+shell[3]/2,bottomY=shell[1]+shell[3];
 const avatarSize=u*.154;
 const avatar=[shell[0]+u*.018,centerY-avatarSize/2,avatarSize,avatarSize];`,
 `// UX31_R2_GEOMETRY: reserve a real inset, including the painted portrait rim.
 const centerY=shell[1]+shell[3]/2-u*.005,bottomY=shell[1]+shell[3];
 const avatarSize=u*.139;
 const avatar=[shell[0]+u*.025,centerY-avatarSize/2,avatarSize,avatarSize];`],
 [`const walletX=avatar[0]+avatar[2]+u*.018,walletW=banner[0]-u*.017-walletX,wellH=u*.110;
 const coinWell=[walletX,centerY-wellH/2,walletW*.55,wellH];
 const lifeWell=[walletX+walletW*.585,centerY-wellH/2,walletW*.415,wellH];
 const gearSize=u*.082;
 const gear=[shell[0]+shell[2]-gearSize-u*.015,Math.max(bottomY-gearSize*.50,banner[1]+bannerH+u*.002),gearSize,gearSize];`,
 `const walletX=avatar[0]+avatar[2]+u*.018,walletW=banner[0]-u*.017-walletX,rowH=u*.072,rowShift=u*.040;
 const coinWell=[walletX,centerY-rowShift-rowH/2,walletW*.58,rowH];
 const gemWell=[walletX,centerY+rowShift-rowH/2,walletW*.58,rowH];
 const wellH=u*.110;
 const lifeWell=[walletX+walletW*.61,centerY-wellH/2,walletW*.39,wellH];
 const gearSize=u*.067;
 const gear=[shell[0]+shell[2]-gearSize-u*.015,Math.max(bottomY-gearSize*.62,banner[1]+bannerH+u*.004),gearSize,gearSize];`],
 ['[Math.max(x,avatar[0]+avatarSize/2-badgeW/2),bottomY-u*.012,badgeW,badgeH]','[shell[0],bottomY-u*.012,badgeW,badgeH]'],
 ["{name:'coinWell',box:coinWell},{name:'lifeWell'","{name:'coinWell',box:coinWell},{name:'gemWell',box:gemWell},{name:'lifeWell'"],
 ['banner,gear,coinWell,lifeWell,islandCard','banner,gear,coinWell,gemWell,lifeWell,islandCard']
 ]);
 const gem='atlantis-j-review/assets/Author_UI_2_1/J1_A12_purple_diamond.webp';
 assert(fs.existsSync(path.join(publicRoot,gem)),'existing wallet crystal asset');
 edit(path.join(base,'runtime.mjs'),[
 ["'./layout.mjs?v=12'","'./layout.mjs?v=13'"],
 ["'icons/coin','icons/heart'","'icons/coin','icons/gem','icons/heart'"],
 ["const imageUrl=name=>new URL('assets/'",`const imageUrl=name=>name==='icons/gem'?new URL('../../${gem}',import.meta.url).href:new URL('assets/'`],
 [`const cw=l.coinWell,lw=l.lifeWell;
 c.save();c.beginPath();c.rect(...cw);c.clip();
 shadowedIcon(c,a['icons/coin'],inset(cw,.015,.075,.29,.85));ink(c,state.coins,cw[0]+cw[2]*.66,cw[1]+cw[3]*.5,u*.039,cw[2]*.61);c.restore();`,
 `const cw=l.coinWell,gw=l.gemWell,lw=l.lifeWell;
 for(const [box,key,value] of [[cw,'icons/coin',state.coins],[gw,'icons/gem',state.gems??0]]){
  c.save();c.beginPath();c.rect(...box);c.clip();
  shadowedIcon(c,a[key],inset(box,.015,.075,.29,.85));
  ink(c,value,box[0]+box[2]*.66,box[1]+box[3]*.5,u*.035,box[2]*.61);c.restore();
 }`]
 ]);
 fs.copyFileSync(path.join(here,'correction.css'),path.join(publicRoot,'adventure-crafted/ui-experience-31n-r2.css'));
 for(const entry of entries){
  const tag='<link rel="stylesheet" href="./adventure-crafted/ui-experience-31n-r2.css?v=1">';
  let s=fs.readFileSync(entry,'utf8');if(!s.includes(tag)){assert.equal(s.split('</head>').length,2);fs.writeFileSync(entry,s.replace('</head>',tag+'</head>'));}
 }
}
if(process.argv[2]==='--dist'){
 const root=path.resolve(process.argv[3]);applyCorrection(root,[path.join(root,'index.html'),path.join(root,'campaign.html')]);
}

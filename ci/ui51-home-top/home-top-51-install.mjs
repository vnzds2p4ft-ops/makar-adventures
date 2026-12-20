import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const base=path.resolve(process.argv[2]||'puzzling-potions'),here=path.dirname(fileURLToPath(import.meta.url));
const dir='public/atlantis-j-review/',artDir='public/author-ui-harmony/home43/',read=f=>fs.readFileSync(path.join(base,f),'utf8'),write=(f,s)=>fs.writeFileSync(path.join(base,f),s),marker='/* AUTHOR_HOME_TOP_51 */';
function edit(f,fn){const s=read(f);if(s.includes(marker))return;const next=fn(s);if(next===s)throw Error('Home Top 5.1: no changes '+f);write(f,next+'\n'+marker+'\n');}
function replace(s,a,b){if(!s.includes(a))throw Error('Home Top 5.1: missing anchor '+a.slice(0,120));return s.replace(a,b);}
function range(s,a,b,repl){const x=s.indexOf(a),y=s.indexOf(b,x+a.length);if(x<0||y<0)throw Error('Home Top 5.1: missing block '+a);return s.slice(0,x)+repl+s.slice(y);}
fs.copyFileSync(path.join(here,'material-finish-521.mjs'),path.join(base,dir,'material-finish-521.mjs'));
fs.copyFileSync(path.join(here,'home-top-51.mjs'),path.join(base,dir,'home-top-51.mjs'));
for(const file of ['wallet-51.png','avatar-frame-51.png','settings-51.png'])fs.copyFileSync(path.join(here,file),path.join(base,artDir,file));
edit(dir+'home-43-layout.mjs',s=>{
 s="import {hudSkin51} from './home-top-51.mjs';\n"+s;
 s=replace(s,'const top=safeTop+4*u;','const top=safeTop+(safeTop>0?25:4)*u;');
 s=replace(s,'const av=118*u,avatarX=38+(118-av)/2;','const av=124*u,avatarX=38+(124-av)/2;');
 s=replace(s,'const titleY=top+122*u,progressY=titleY+92*u;','const titleY=top+128*u,progressY=titleY+92*u;');
 s=replace(s,'walletBox:[97,top+17*u,585,83*u]','walletBox:[95,top+19*u,565,88*u]');
 s=replace(s,`{name:'coins',box:[163,top+23*u,181,71*u]},
   {name:'lives',box:[348,top+23*u,133,71*u]},
   {name:'gems',box:[485,top+23*u,132,71*u]},
   {name:'settings',box:[620,top+23*u,60,71*u]}`,`...hudSkin51.wells.map(([x,y,w,h],i)=>({name:['coins','lives','gems'][i],box:[95+x,top+(19+y)*u,w,h*u]})),
   {name:'settings',box:[610,quickY-91*u,94,84*u]}`);
 return s;
});
edit(dir+'home-widgets-48.mjs',s=>{
 s=replace(s,"import {labels} from './atlantis-typography.mjs';","import {labels} from './atlantis-typography.mjs';\nimport {drawTopHud51} from './home-top-51.mjs';");
 s=range(s,' const [wx,wy,ww,wh]=lay.walletBox;',' const [bx,by,bw,bh]=lay.bannerBox;', ' drawTopHud51(c,lay,state,art,names);\n');
 return s;
});
edit(dir+'atlantis-home.mjs',s=>{
 s=replace(s,"import {drawHomeWallet48,drawHomeActions48} from './home-widgets-48.mjs';","import {drawHomeWallet48,drawHomeActions48} from './home-widgets-48.mjs';\nimport {loadHudFont51} from './home-top-51.mjs';");
 s=replace(s,'await loadOriginalFont(fontUrl);','await loadOriginalFont(fontUrl);if(externalDock)await loadHudFont51();');
 s=replace(s,"calendar:'calendar-43.webp'}","calendar:'calendar-43.webp',wallet51:'wallet-51.png',frame51:'avatar-frame-51.png',settings51:'settings-51.png'}");
 return s;
});
edit(dir+'world-home-45.mjs',s=>{
 s=replace(s,"import {drawHomeWallet48,drawHomeActions48} from './home-widgets-48.mjs';","import {drawHomeWallet48,drawHomeActions48} from './home-widgets-48.mjs';\nimport {loadHudFont51} from './home-top-51.mjs';");
 s=replace(s,'await loadOriginalFont(fontUrl);','await loadOriginalFont(fontUrl);await loadHudFont51();');
 s=replace(s,'const paths={wallet:',"const paths={wallet51:url(home,'wallet-51.png'),frame51:url(home,'avatar-frame-51.png'),settings51:url(home,'settings-51.png'),wallet:");
 return s;
});
fs.copyFileSync(path.join(here,'home-top-51-regression.mjs'),path.join(base,'scripts/home-top-51-regression.mjs'));
const f='package.json',p=JSON.parse(read(f)),gate='node scripts/home-top-51-regression.mjs';p.scripts['test:home-top-51']=gate;if(!p.scripts.prebuild.includes(gate))p.scripts.prebuild=gate+' && '+p.scripts.prebuild;write(f,JSON.stringify(p,null,2)+'\n');
console.log('Home Top 5.1: one molded 3-well wallet, cohesive circular portrait, clean rounded numbers, safe-area clearance, settings moved beside the scene.');
await import('../ui52-chapter-progress/chapter-progress-52-install.mjs');

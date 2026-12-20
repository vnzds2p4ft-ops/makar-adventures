import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const base=path.resolve(process.argv[2]||'puzzling-potions'),here=path.dirname(fileURLToPath(import.meta.url));
const read=f=>fs.readFileSync(path.join(base,f),'utf8'),write=(f,s)=>fs.writeFileSync(path.join(base,f),s);
const dir='public/atlantis-j-review/',marker='/* AUTHOR_HOME_GEOMETRY_48 */';
function edit(f,fn){
 const old=read(f);if(old.includes(marker))return;
 const next=fn(old);if(next===old)throw Error('Home geometry 4.8: missing changes in '+f);write(f,next+'\n'+marker+'\n');
}
function replace(s,a,b){if(!s.includes(a))throw Error('Home geometry 4.8: missing anchor '+a.slice(0,100));return s.replace(a,b);}
function range(s,start,end,repl){const a=s.indexOf(start),b=s.indexOf(end,a+start.length);if(a<0||b<0)throw Error('Home geometry 4.8: missing block '+start);return s.slice(0,a)+repl+s.slice(b);}
for(const name of ['home-43-layout.mjs','home-widgets-48.mjs'])fs.copyFileSync(path.join(here,name),path.join(base,dir,name));
edit(dir+'atlantis-home.mjs',s=>{
 s=replace(s,"import {home43Layout,cover43Dimensions} from './home-43-layout.mjs';","import {home43Layout,cover43Dimensions,registered48Transform} from './home-43-layout.mjs';\nimport {drawHomeWallet48,drawHomeActions48} from './home-widgets-48.mjs';");
 s=range(s,' function harmony43Wallet(c,lay,d){',' // Paint the backdrop before capturing',` let widgets48;
 function harmony48Art(){
   if(widgets48)return widgets48;
   const top=name=>manifest.top.find(e=>assetKey(e.asset).endsWith('/'+name+'.png'));
   const main=name=>manifest.main.find(e=>assetKey(e.asset).endsWith('/'+name+'.png'));
   const asset=e=>e&&images.has(e.asset)?{image:images.get(e.asset),crop:e.source_crop}:null;
   return widgets48={...h43,events:h43.calendar||asset(main('F03_events_balloon')),treasure:harmonyChest,
     avatar:asset(top('J1_A09_avatar_portrait')),avatarFrame:asset(top('A06_avatar_frame')),
     coins:asset(top('J1_A10_coin_M')),lives:asset(top('J1_A11_heart_empty')),gems:asset(top('J1_A12_purple_diamond')),
     settings:asset(top('A07_settings_base')),gear:asset(top('A08_settings_gear')),star:asset(top('B05_progress_gold_star')),
     tasks:asset(main('F01_tasks_parchment')),tournament:asset(main('F02_tournament_trophy'))};
 }
 function harmony43Wallet(c,lay,d){drawHomeWallet48(c,lay,state,harmony48Art(),d);}
 function harmony43Actions(c,lay,variant){drawHomeActions48(c,lay,state,harmony48Art());}
 function puzzleTransform48(geo,lay){
   return externalDock&&h43.scene&&h43.hero?registered48Transform(geo,lay||home43Layout(geo),pz.box):{
     ss:geo.sceneScale,dx:W*(1-geo.sceneScale)/2+px*geo.sceneScale,dy:345*(1-geo.sceneScale)+py*geo.sceneScale};
 }
`);
 s=replace(s,'const bw=rx-lx,bh=ry-ly,pad=5,density=2,ss=geo.sceneScale;\n   const dx=W*(1-ss)/2+(px+lx)*ss,dy=345*(1-ss)+(py+ly)*ss;', 'const bw=rx-lx,bh=ry-ly,pad=5,density=2,{ss,dx:ox,dy:oy}=puzzleTransform48(geo);\n   const dx=ox+lx*ss,dy=oy+ly*ss;');
 s=replace(s,'const ss=last.sceneScale,s=last.scale;\n   const bounds={x:(W*(1-ss)/2+px*ss)*s,y:(345*(1-ss)+py*ss)*s,width:pw*ss*s,height:ph*ss*s};','const {ss,dx,dy}=puzzleTransform48(last),s=last.scale;\n   const bounds={x:dx*s,y:dy*s,width:pw*ss*s,height:ph*ss*s};');
 s=replace(s,'const ss=geo.sceneScale,dx=W*(1-ss)/2+px*ss,dy=345*(1-ss)+py*ss;','const {ss,dx,dy}=puzzleTransform48(geo,lay);');
 // Include the altered vertical origin in the cache key when safe-area changes.
 s=replace(s,'[puzzleKey,lay.sceneEnd,ss,canvas.width,canvas.height]','[puzzleKey,lay.sceneEnd,ss,dx,dy,canvas.width,canvas.height]');
 s=replace(s,'if(lay41){if(home43Ready){harmony43Wallet(ctx,lay41,d);harmony43Actions(ctx,lay41,variant);}else{drawHarmony41Hud(ctx,lay41,d);drawHarmony41Actions(ctx,lay41,variant);}}','if(lay41){harmony43Wallet(ctx,lay41,d);harmony43Actions(ctx,lay41,variant);}');

 return s;
});
edit(dir+'world-home-45.mjs',s=>{
 s=replace(s,"import {home43Layout,cover43Dimensions} from './home-43-layout.mjs';","import {home43Layout,cover43Dimensions} from './home-43-layout.mjs';\nimport {drawHomeWallet48,drawHomeActions48} from './home-widgets-48.mjs';");
 s=range(s,' function wallet(d,names){',' function paint(){','');
 s=range(s,'function rounded(c,','function cover(c,','');
 s=replace(s,' const d=labels(state),names=Object.fromEntries(d.slots.map(([id,v])=>[id,v]));wallet(d,names);actions(names);return geo;', ' drawHomeWallet48(ctx,lay,state,art);drawHomeActions48(ctx,lay,state,art,{showLevel:true});return geo;');
 s=replace(s,'lay=home43Layout(geo);lay.gallery={name:\'gallery\',box:[64,lay.titleY,581,131]};box=', 'lay=home43Layout(geo);box=');
 // Use exactly the same crop as the original Atlantis manifest for matching icon sizing.
 s=replace(s,' let state={lang:',` for(const [name,crop] of Object.entries({avatar:[0,3,208,211],tasks:[24.548644,18.079745,180.963317,186.105263],tournament:[15.522329,27.027113,213.477671,196.311802]})){
   if(art[name])art[name]={image:art[name],crop};
 }
 let state={lang:`);
 return s;
});
edit('public/golden-home-polish.css',s=>{
 const dock='max(min(23vw,112px,22dvh),calc(15.3vw + env(safe-area-inset-bottom,0px)))';
 s=replace(s,'--author-shared-dock-height:min(18vw,90px,18dvh)!important','--author-shared-dock-height:'+dock+'!important');
 s=replace(s,'--dock-base:min(18vw,90px,18dvh)!important;--dock-safe:0px!important','--dock-base:'+dock+'!important;--dock-safe:0px!important');
 const i=s.indexOf('/* Unified walnut dock.');if(i<0)throw Error('Unified dock absent');
 let tail=s.slice(i);
 tail=tail.replaceAll('inset:5px 6px 8px!important','inset:6px 6px max(15px,env(safe-area-inset-bottom,0px))!important')
 .replaceAll('top:3px!important;bottom:auto!important;width:min(60%,36px)!important;height:clamp(22px,7.6vw,34px)!important','top:5px!important;bottom:auto!important;width:min(64%,42px)!important;height:clamp(23px,8.1vw,40px)!important')
 .replaceAll('top:0!important;width:min(67%,41px)!important;height:clamp(27px,8.8vw,38px)!important','top:3px!important;width:min(68%,44px)!important;height:clamp(26px,8.6vw,42px)!important')
 .replaceAll('bottom:5px!important;font-size:clamp(8px,2.45vw,12px)!important','bottom:6px!important;font-size:clamp(9px,3vw,14px)!important');
 return s.slice(0,i)+tail;
});
for(const name of ['ui-home-43-regression.mjs','ui-harmony-41-regression.mjs']){
 edit('scripts/'+name,s=>{
   s=replace(s,"import fs from 'node:fs';","import fs from 'node:fs';\nimport {dock48Height,registered48Transform} from '../public/atlantis-j-review/home-43-layout.mjs';");
   s=replace(s,'dock=Math.min(.18*w,90,.18*h)','dock=dock48Height(g)');
   if(name==='ui-home-43-regression.mjs'){
    s=replace(s,'const pzBottom=345*(1-g.sceneScale)+(345+665)*g.sceneScale;','const pz=registered48Transform(g,l,[92,345,525,665]);const pzBottom=pz.dy+665*pz.ss;');
    s=replace(s,'assert.match(home,/\\[\'#39d9ba\',\'#087a6e\'\\]','assert.match(fs.readFileSync(\'public/atlantis-j-review/home-widgets-48.mjs\',\'utf8\'),/\\[\'#39d9ba\',\'#087a6e\'\\]');
   }return s;
 });
}
// The legacy render regression must test the calendar preference and its original
// balloon fallback independently now that the same widgets render over either backdrop.
edit('scripts/ui-harmony-40-regression.mjs',s=>{
 s=replace(s,"import fs from 'node:fs';","import fs from 'node:fs';\nimport {dock48Height} from '../public/atlantis-j-review/home-43-layout.mjs';");
 s=replace(s,'measureText:()=>({actualBoundingBoxLeft:0','measureText:t=>({width:String(t).length*15,actualBoundingBoxLeft:0');
 s=replace(s,'let failIcon=false,failHero=false,failScene=false;','let failIcon=false,failHero=false,failScene=false,failCalendar=false;');
 s=replace(s,"||(failScene&&this.url.includes('scene-43.webp')))","||(failScene&&this.url.includes('scene-43.webp'))||(failCalendar&&this.url.includes('calendar-43.webp')))");
 s=replace(s,"[null,'icon','hero','scene']","[null,'icon','hero','scene','calendar']");
 s=replace(s,"failScene=missing==='scene';","failScene=missing==='scene';failCalendar=missing==='calendar';");
 s=replace(s,'(y+bh)*g.scale<=h-Math.min(.18*w,90,.18*h)','(y+bh)*g.scale<=h-dock48Height(g)');
 return s;
});
fs.copyFileSync(path.join(here,'home-geometry-48-regression.mjs'),path.join(base,'scripts/home-geometry-48-regression.mjs'));
const f='package.json',p=JSON.parse(read(f)),gate='node scripts/home-geometry-48-regression.mjs';p.scripts['test:home-geometry-48']=gate;if(!p.scripts.prebuild.includes(gate))p.scripts.prebuild=gate+' && '+p.scripts.prebuild;write(f,JSON.stringify(p,null,2)+'\n');
console.log('Home Geometry 4.8: shared wallet, title/progress and actions, common safe-area dock, original chapter assets and mask IDs.');

await import('../ui49-puzzle-palette/puzzle-palette-49-install.mjs');

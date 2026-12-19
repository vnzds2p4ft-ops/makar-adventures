import fs from 'node:fs';
import path from 'node:path';
const base=path.resolve(process.argv[2]||'puzzling-potions');
const here=path.dirname(new URL(import.meta.url).pathname);
const marker='AUTHOR_UI_HARMONY_40';
function edit(p,fn){const f=path.join(base,p),s=fs.readFileSync(f,'utf8');if(!s.includes(marker)){const t=fn(s);if(t===s)throw Error('No change '+p);fs.writeFileSync(f,t+'\n/* '+marker+' */\n');}}
function replace(s,a,b){if(s.split(a).length!==2)throw Error('UI Harmony anchor not unique: '+a.slice(0,90));return s.replace(a,()=>b);}
const art=path.join(base,'public/author-ui-harmony');fs.mkdirSync(art,{recursive:true});fs.copyFileSync(path.join(here,'ui40-art/makar-buddy.webp'),path.join(art,'makar-buddy.webp'));
const css=fs.readFileSync(path.join(here,'ui40-visual.css'),'utf8');
edit('public/golden-home-polish.css',s=>s+'\n'+css);
edit('public/author-map-v1/map.css',s=>s+`
.author-map-shell .author-map-head{background:linear-gradient(#fff2d1,#eac68a)!important;box-shadow:0 2px 5px #563c2840!important}
.author-map-shell h1.author-map-title{color:#573018!important;background:linear-gradient(#fff2ce,#f0ca88)!important;border:1px solid #c99b57;border-radius:9px;text-shadow:none!important}
.author-map-shell .author-map-jump,.author-map-shell .author-dialog-action{background:linear-gradient(#159f92,#076b67)!important;color:#fff7da!important;border:2px solid #e8bd63!important;text-shadow:0 1px 2px #084e50}
.author-map-shell .author-dialog-head{background:linear-gradient(#fff2d1,#eac68a);color:#543018}
.author-map-shell .author-dialog-title{color:#543018;text-shadow:none}
`);
edit('src/ui/PremiumShop.ts',s=>replace(s,"wallet.setAttribute('aria-label','Игровые ресурсы');","wallet.setAttribute('aria-label','Игровые ресурсы');d.insertBefore(wallet,header);"));
edit('src/utils/socialAccount.ts',s=>{
s=replace(s,"export interface TestGiftWallet {","export interface TestGiftWallet { snapshot?():{coins:number;lives:number;crystals:number;unlimitedUntil:number};");
s=replace(s,"const header=el(d,'header','rating-header');","mountHarmonyWallet(d,giftWallet);const header=el(d,'header','rating-header');");
s=replace(s,"const header=el(d,'header','team-header');","mountHarmonyWallet(d,giftWallet);const header=el(d,'header','team-header');");
s+=`
function mountHarmonyWallet(dialog:HTMLDialogElement,walletSource?:TestGiftWallet){
    if(!walletSource?.snapshot)return;
    const wallet=document.createElement('section');wallet.className='harmony-wallet';wallet.setAttribute('aria-label','Игровые ресурсы');dialog.append(wallet);
    const items=[['Монеты','J1_A10_coin_M.webp'],['Жизни','J1_A11_heart_empty.webp'],['Кристаллы','J1_A12_purple_diamond.webp']];
    const values=items.map(([label,art])=>{const item=document.createElement('div');item.setAttribute('aria-label',label);const icon=document.createElement('img');icon.alt='';icon.src=new URL('atlantis-j-review/assets/Author_UI_2_1/'+art,document.baseURI).href;const value=document.createElement('strong');item.append(icon,value);wallet.append(item);return value;});
    const refresh=()=>{const s=walletSource.snapshot?.();if(!s)return;const amounts=[s.coins,s.unlimitedUntil>Date.now()?'∞':s.lives,s.crystals];values.forEach((v,i)=>v.textContent=String(amounts[i]));};
    refresh();
    const timer=window.setInterval(()=>{if(dialog.isConnected)refresh();else window.clearInterval(timer);},1000);
    dialog.addEventListener('close',()=>window.clearInterval(timer),{once:true});
}
`;

s=replace(s,"function drawRow(row:RankResponse['rows'][number])","function drawRow(row:RankResponse['rows'][number],parent=body)");
s=replace(s,"const r=el(body,'article','rating-row rank-'","const r=el(parent,'article','rating-row rank-'");
s=replace(s,"for(const row of data.rows)drawRow(row);",`const leaders=[2,1,3].map(rank=>data.rows.find(row=>row.rank===rank&&Number.isSafeInteger(row.score)&&row.score>=0&&typeof row.alias==='string'));
            if(leaders.every(Boolean)){const podium=el(body,'div','harmony-podium');for(const row of leaders)if(row)drawRow(row,podium);for(const row of data.rows)if(row.rank>3)drawRow(row);}
            else for(const row of data.rows)drawRow(row);`);
return s;
});
edit('src/ui/AtlantisLiveHome.ts',s=>replace(s,"case 'tasks':case 'tournament':case 'events':openHomeActivity(hit.name);break;","case 'tasks':case 'tournament':case 'events':openHomeActivity(hit.name);break;\n            case 'treasure':openHomeActivity('tasks');break;"));
edit('public/atlantis-j-review/atlantis-home.mjs',s=>{
s=replace(s,"export async function createAtlantisHome(",`export const harmonyActionRects=Object.freeze([{name:'tasks',box:[35,1015,149,112]},{name:'treasure',box:[198,1015,149,112]},{name:'tournament',box:[361,1015,149,112]},{name:'events',box:[524,1015,149,112]},{name:'play',box:[135,1140,439,105]}]);
export async function createAtlantisHome(`);
s=replace(s,"const images=new Map();",`const images=new Map();
 const harmonyHero=externalDock?await getImage(new URL('../author-ui-harmony/makar-buddy.webp',import.meta.url)).catch(()=>null):null;
 const harmonyChest=harmonyHero?await getImage(new URL('../premium-shop/author-v1/ui/standard-chest.webp',import.meta.url)).catch(()=>null):null;
 // The optimized manifest omits the three original icon sprites because the
 // legacy buttons are pre-composited. Harmony draws them separately.
 if(harmonyHero)await Promise.all(manifest.main.filter(e=>/F0[123]_(tasks_parchment|tournament_trophy|events_balloon)\\.png$/.test(assetKey(e.asset))).map(async e=>{
   try{images.set(e.asset,await getImage(resolveAsset?resolveAsset(e.asset):assetURL(assetsBase,e.asset)));}
   catch(error){console.warn('[UI Harmony] optional button icon unavailable',e.asset,error);}
 }));`);
s=replace(s,"for(const e of manifest.foreground){","for(const e of manifest.foreground){\n   if(harmonyHero&&(e===charEntry||e===rockEntry||e===rippleEntry))continue;");
s=replace(s,"// J.13: three original separate scenery decorations at marked coordinates.","if(harmonyHero)ctx.drawImage(harmonyHero,88,440,533,533);\n // J.13: three original separate scenery decorations at marked coordinates.");
s=replace(s,"const topIDs=new Set(",`function harmonyPanel(c,x,y,w,h,r,top,bottom,edge){
   c.save();c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);
   const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,top);g.addColorStop(1,bottom);c.fillStyle=g;c.fill();
   c.strokeStyle=edge;c.lineWidth=3;c.stroke();c.restore();
 }
 function harmonyCaption(c,value,x,y,w,size,color){
   c.save();c.font='900 '+size+'px "Makar Adventure Ultra Puffy",system-ui';c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(value,x,y,w);c.restore();
 }
 function drawHarmonyActions(c,shift,variant){
   const names=Object.fromEntries(labels(state).slots.map(([id,v])=>[id,v]));
   const suffix={tasks:'F01_tasks_parchment.png',tournament:'F02_tournament_trophy.png',events:'F03_events_balloon.png'};
   const treasure=({en:'Treasures',uk:'Скарби',ua:'Скарби'})[state.lang]||'Сокровища';
   harmonyPanel(c,22,1004+shift,665,256,25,'#fce4b4','#e3b46e','#bc863e');
   for(const {name,box:[x,rawY,w,h]} of harmonyActionRects){const y=rawY+shift;
     if(name==='play'){const colors=[['#1aa79a','#076861'],['#efbe53','#a86b13'],['#ed9a46','#a84f20']][variant];harmonyPanel(c,x,y,w,h,45,...colors,'#fbd57b');harmonyCaption(c,'▶  '+names.play,x+w/2,y+h/2,w-35,42,'#fff4d6');continue;}
     harmonyPanel(c,x,y,w,h,19,'#fff1d4','#ecc58a','#bd8e47');
     if(name==='treasure'&&harmonyChest){const ratio=harmonyChest.width/harmonyChest.height,iw=Math.min(94,64*ratio),ih=iw/ratio;c.drawImage(harmonyChest,x+(w-iw)/2,y+5+(64-ih)/2,iw,ih);}
     else if(suffix[name]){const e=manifest.main.find(e=>assetKey(e.asset).endsWith('/'+suffix[name]));if(e&&images.has(e.asset)){const ratio=e.width/Math.max(1,e.height),a=Math.min(65,72/ratio),b=a*ratio;drawEntry(c,{...e,x:x+(w-b)/2,y:y+5,width:b,height:a});}else harmonyCaption(c,({tasks:'▤',tournament:'★',events:'◆'})[name],x+w/2,y+34,60,43,'#966121');}
     else harmonyCaption(c,'★',x+w/2,y+34,60,43,'#966121');
     harmonyCaption(c,name==='treasure'?treasure:names[name],x+w/2,y+88,w-9,22,'#623519');
   }
 }
 const topIDs=new Set(`);
s=replace(s,"if(assetKey(e.asset).endsWith('/B03_R2_progress_empty_base.png'))continue;","if(assetKey(e.asset).endsWith('/B03_R2_progress_empty_base.png'))continue;if(harmonyHero&&assetKey(e.asset).endsWith('/B01_R2_world_title_plaque.png')){harmonyPanel(ctx,e.x,e.y+topShift,e.width,e.height,18,'#fff1ce','#e7bf81','#b88942');continue;}");
s=replace(s,"ctx.scale(sceneScale,sceneScale);for(const e of manifest.main)","ctx.scale(sceneScale,sceneScale);if(harmonyHero){drawHarmonyActions(ctx,mainShift,variant);}else for(const e of manifest.main)");
s=replace(s,"if(externalDock&&filter('activeTab'))continue;ctx.save();","if(externalDock&&filter('activeTab'))continue;if(harmonyHero&&filter('tasks'))continue;ctx.save();");
s=replace(s,"metrics.push(...drawTypography(ctx,state,filter));","metrics.push(...drawTypography(ctx,state,id=>filter(id)&&!(harmonyHero&&id==='world')));if(harmonyHero&&filter('world'))harmonyCaption(ctx,d.slots.find(s=>s[0]==='world')[1],354,268,360,34,'#563018');");
s=replace(s,"...['tasks','tournament','events','play'].map((name,i)=>({name,box:mainBox([[30,187,335,479][i],1055+mainShift,[150,145,145,205][i],142])})),","...(harmonyHero?harmonyActionRects.map(({name,box:[x,y,w,h]})=>({name,box:mainBox([x,y+mainShift,w,h])})):['tasks','tournament','events','play'].map((name,i)=>({name,box:mainBox([[30,187,335,479][i],1055+mainShift,[150,145,145,205][i],142])}))),");
return s;
});
// Opt-in review uses the exact same modern canvas route without requiring WebGL.
edit('public/atlantis-j-review/index.html',s=>replace(s,"viewportInsets:inset});resize();","viewportInsets:inset,externalDock:params.get('harmony')==='1',initialState:params.get('harmony')==='1'?{coins:3790,gems:2,lives:5,progress:23,revealed:Array.from({length:23},(_,i)=>i+1),difficulty:'yellow'}:{}});resize();"));
console.log('UI Harmony 4.0 installed: all five tabs, original buttons, genuine ranking podium and home hero.');
// Check the exact layout used by the production canvas, without a GPU or browser.
const test=path.join(base,'scripts/ui-harmony-40-regression.mjs');
fs.writeFileSync(test,`import assert from 'node:assert/strict';
import fs from 'node:fs';
import {harmonyActionRects,geometry,createAtlantisHome} from '../public/atlantis-j-review/atlantis-home.mjs';
assert.equal(new Set(harmonyActionRects.map(x=>x.name)).size,5);
for(const size of [[320,568],[375,667],[390,844],[430,932],[414,736]]){
 const g=geometry(...size),k=g.sceneScale;
 for(const {box:[x,y,w,h]} of harmonyActionRects){
  const a=(709*(1-k)/2+x*k)*g.scale,b=(345*(1-k)+(y+g.mainShift)*k)*g.scale;
  assert.ok(a>=0&&a+w*k*g.scale<=size[0]);
  assert.ok(b+h*k*g.scale<=size[1]-Math.min(.18*size[0],90,.18*size[1]));
 }
}
for(let i=0;i<harmonyActionRects.length;i++)for(let j=i+1;j<harmonyActionRects.length;j++){
 const [x,y,w,h]=harmonyActionRects[i].box,[X,Y,W,H]=harmonyActionRects[j].box;
 assert.ok(x+w<=X||X+W<=x||y+h<=Y||Y+H<=y);
}
assert.equal(fs.readFileSync('public/author-ui-harmony/makar-buddy.webp').subarray(8,12).toString(),'WEBP');
for(const file of ['public/golden-home-polish.css','public/author-map-v1/map.css','src/utils/socialAccount.ts','src/ui/AtlantisLiveHome.ts','src/ui/PremiumShop.ts'])assert.ok(fs.readFileSync(file,'utf8').includes('AUTHOR_UI_HARMONY_40'),file);

 // Exercise the actual rendering path with a strict 2D canvas double. Unlike
 // a layout-only test, this fails if drawImage receives an unloaded texture.
 const manifest=JSON.parse(fs.readFileSync('public/atlantis-j-review/layout.json','utf8'));
 const nop=()=>{};const gradient=()=>({addColorStop:(p,c)=>{assert.ok(Number.isFinite(p));assert.equal(typeof c,'string');}});
 const drawn=new Set(),loaded=new Set();
 function canvas(){
   const c={width:709,height:1536,style:{}};
   const imageData=(w,h)=>({data:new Uint8ClampedArray(w*h*4),width:w,height:h});
   const ctx=new Proxy({canvas:c,getImageData:(x,y,w,h)=>imageData(w,h),createImageData:imageData,createLinearGradient:gradient,createRadialGradient:gradient,
   measureText:()=>({actualBoundingBoxLeft:0,actualBoundingBoxRight:1,actualBoundingBoxAscent:1,actualBoundingBoxDescent:1}),
   drawImage:(im,...a)=>{assert.ok(im,'drawImage called with unloaded sprite');assert.ok(a.every(Number.isFinite),'finite geometry');if(im.url)drawn.add(im.url);},
   fillText:(t,...a)=>{assert.notEqual(t,undefined);assert.ok(a.every(Number.isFinite));}
   },{get(o,k){return k in o?o[k]:nop;}});
   c.getContext=()=>ctx;return c;
 }
 globalThis.document={createElement:canvas,fonts:{add:nop,ready:Promise.resolve()}};
 globalThis.window={devicePixelRatio:3};
 globalThis.cancelAnimationFrame=nop;globalThis.requestAnimationFrame=()=>1;
 globalThis.FontFace=class{status='loaded';load(){return Promise.resolve(this);}};
 let failIcon=false;
 globalThis.Image=class{width=1000;height=1000;set src(s){this.url=String(s);queueMicrotask(()=>{if(failIcon&&this.url.includes('F01_tasks_parchment'))this.onerror();else {loaded.add(this.url);this.onload();}});}};
 for(const missing of [false,true]){
   failIcon=missing;
   const home=await createAtlantisHome({canvas:canvas(),manifestData:manifest,fontUrl:'fake',externalDock:true});
   home.resize(390,844,{top:47,bottom:34});home.setState({coins:3790,lives:5,gems:2,progress:23,revealed:Array.from({length:23},(_,i)=>i+1),difficulty:'yellow'});
   assert.ok(home.hitBoxes().some(h=>h.name==='treasure'),'Harmony layout active');
   home.destroy();
 }
 for(const name of ['F01_tasks_parchment','F02_tournament_trophy','F03_events_balloon']){
   assert.ok([...loaded].some(url=>url.includes(name)),'loaded '+name);
   assert.ok([...drawn].some(url=>url.includes(name)),'rendered '+name);
 }
 console.log('UI Harmony 4.0: actual Home render at level 24 and optional icon failure both passed.');
console.log('UI Harmony 4.0: five non-overlapping buttons across five iPhone sizes, asset and installation verified.');
`);
const pkgPath=path.join(base,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath,'utf8'));
pkg.scripts['test:ui-harmony-40']='node scripts/ui-harmony-40-regression.mjs';
const gate='node scripts/ui-harmony-40-regression.mjs && ';
if(!pkg.scripts.prebuild.includes(gate))pkg.scripts.prebuild=gate+pkg.scripts.prebuild;
fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');

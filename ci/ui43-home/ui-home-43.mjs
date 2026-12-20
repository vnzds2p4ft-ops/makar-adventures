import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const base=path.resolve(process.argv[2]||'puzzling-potions'),here=path.dirname(new URL(import.meta.url).pathname),marker='AUTHOR_UI_HOME_43';
const hash=b=>createHash('sha256').update(b).digest('hex');
function put(p,b){const f=path.join(base,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,b);}
function replace(s,a,b){if(s.split(a).length!==2)throw Error('Home43 anchor not unique: '+a.slice(0,140));return s.replace(a,()=>b);}
function edit(p,fn){const f=path.join(base,p),s=fs.readFileSync(f,'utf8');if(!s.includes(marker)){const t=fn(s);if(t===s)throw Error('No change '+p);fs.writeFileSync(f,t+'\n/* '+marker+' */\n');}}
const records=JSON.parse(fs.readFileSync(path.join(here,'home43-assets.json'),'utf8'));
for(const item of records){
 const bytes=Buffer.concat(item.parts.map(part=>fs.readFileSync(path.join(here,'parts',part))));
 if(bytes.length!==item.size||hash(bytes)!==item.sha)throw Error('Home 4.3 artwork corrupted: '+item.name);
 put('public/author-ui-harmony/home43/'+item.name,bytes);
}
put('public/atlantis-j-review/home-43-layout.mjs',fs.readFileSync(path.join(here,'home-43-render.mjs')));
edit('public/golden-home-polish.css',s=>s+'\n'+fs.readFileSync(path.join(here,'home-43-dock.css'),'utf8'));
edit('public/atlantis-j-review/atlantis-home.mjs',s=>{
 s=replace(s,"const W=709,H=1536;","import {home43Layout,cover43Dimensions} from './home-43-layout.mjs';\nconst W=709,H=1536;");
 const a=s.indexOf('export function harmony41Layout(geo){'),b=s.indexOf(' export async function createAtlantisHome(',a);
 if(a<0||b<0)throw Error('Home layout anchor missing');
 s=s.slice(0,a)+'export function harmony41Layout(geo){return home43Layout(geo);}\n'+s.slice(b);
 s=replace(s," const harmonyHero=externalDock?await getImage",` const h43={};
 if(externalDock){
   const refs={scene:'scene-43.webp',hero:'hero-43.webp',wallet:'wallet-43.webp',banner:'banner-43.webp',action:'action-43.webp',play:'play-43.webp',calendar:'calendar-43.webp'};
   // Decode in bounded groups; fallback to the prior Home if the landscape or hero is unavailable.
   const entries=Object.entries(refs);
   for(let i=0;i<entries.length;i+=3)await Promise.all(entries.slice(i,i+3).map(async ([key,file])=>{h43[key]=await getImage(new URL('../author-ui-harmony/home43/'+file,import.meta.url)).catch(()=>null);}));
   h43.parchment=await getImage(new URL('../author-ui-harmony/parchment-41.webp',import.meta.url)).catch(()=>null);
 }
 const harmonyHero=externalDock?await getImage`);
 s=replace(s,' function drawHarmony41Hud(c,lay,d){',fs.readFileSync(path.join(here,'home-43-canvas.txt'),'utf8')+'\n function drawHarmony41Hud(c,lay,d){');
 const shade=s.match(/ function contactShade\(cx,cy,rx,ry,alpha,color='29,21,15'\)\{[^\n]+\}/)?.[0];
 if(!shade)throw Error('Contact shade anchor missing');
 s=replace(s,shade,'');
 s=replace(s,' // Original sky artwork full bleed via uniform cover; no UI/scene screenshot.',` const lay41=externalDock?harmony41Layout(geo):null;
 const home43Ready=!!(lay41&&h43.scene&&h43.hero);
 ${shade}
 if(home43Ready){drawHarmony43Scene(ctx,geo,lay41);}else{
 // Original sky artwork full bleed via uniform cover; no UI/scene screenshot.`);
 s=replace(s,' const lay41=externalDock?harmony41Layout(geo):null;\n if(lay41&&harmonyHero){',' if(lay41&&harmonyHero){');
 s=replace(s,'   ctx.drawImage(harmonyHero,hx,hy,hw,hh);\n }\n if(!lay41)','   harmony43Fit(ctx,harmonyHero,hx,hy,hw,hh,\'bottom\');\n }\n }\n if(!lay41)');
 s=replace(s,' if(lay41){drawHarmony41Hud(ctx,lay41,d);drawHarmony41Actions(ctx,lay41,variant);}',' if(lay41){if(home43Ready){harmony43Wallet(ctx,lay41,d);harmony43Actions(ctx,lay41,variant);}else{drawHarmony41Hud(ctx,lay41,d);drawHarmony41Actions(ctx,lay41,variant);}}');
 return s;
});
edit('src/ui/AtlantisLiveHome.ts',s=>{
 s=replace(s,'private rewardHud?:{scale:number;topShift:number};','private rewardHud?:{scale:number;topShift:number;hits:Hit[]};');
 s=replace(s,'const {scale,topShift}=this.rewardHud,w=this.puzzleViewW,h=this.puzzleViewH;','const {scale,topShift,hits}=this.rewardHud,w=this.puzzleViewW,h=this.puzzleViewH;');
 s=replace(s,'const targets={coins:pos(163,199),crystals:pos(490,199),lives:pos(339,199),stars:pos(73,199)};',`const hudPoint=(name:string,x:number,y:number)=>{const hit=hits.find(item=>item.name===name);if(!hit)return pos(x,y);const [bx,by,bw,bh]=hit.box;return {x:left+(bx+(name==='avatar'?bw*.5:Math.min(32,bw*.5)))*scale*sx,y:top+(by+bh*.5)*scale*sy};};
            const targets={coins:hudPoint('coins',163,199),crystals:hudPoint('gems',490,199),lives:hudPoint('lives',339,199),stars:hudPoint('avatar',73,199)};`);
 s=replace(s,'this.rewardHud={scale:geometry.scale,topShift:geometry.topShift};','this.rewardHud={scale:geometry.scale,topShift:geometry.topShift,hits:this.game.hitBoxes()};');
 // Early versions added a duplicate hit target at legacy coordinates.
 const old="boxes.push({name:'gallery',box:[172,241+geometry.topShift,365,109]});";
 if(!s.includes("if(!boxes.some(hit=>hit.name==='gallery'))")&&s.includes(old))s=replace(s,old,"if(!boxes.some(hit=>hit.name==='gallery'))"+old);
 return s;
});
edit('scripts/ui-harmony-40-regression.mjs',s=>{
 // Exercise new calendar as well as the old optional icon when the new art fails.
 s=replace(s,'let failIcon=false;','let failIcon=false,failScene=false;');
 s=replace(s,"if(failIcon&&this.url.includes('F01_tasks_parchment'))this.onerror();","if((failIcon&&this.url.includes('F01_tasks_parchment'))||(failScene&&this.url.includes('scene-43.webp')))this.onerror();");
 s=replace(s,'for(const missing of [false,true]){\n   failIcon=missing;','for(const [missing,sceneMissing] of [[false,false],[true,false],[false,true]]){\n   failIcon=missing;failScene=sceneMissing;');
 s=replace(s,"assert.ok(home.hitBoxes().some(h=>h.name==='treasure'),'Harmony layout active');","assert.ok(home.hitBoxes().some(h=>h.name==='treasure'),'Harmony layout active');assert.equal(home.hitBoxes().length,11);");
 s=replace(s,"console.log('UI Harmony 4.0: actual Home render at level 24 and optional icon failure both passed.');","for(const name of ['scene-43.webp','hero-43.webp','calendar-43.webp','wallet-43.webp','banner-43.webp','action-43.webp','play-43.webp'])assert.ok([...drawn].some(url=>url.includes(name)),'Home43 rendered '+name);\n console.log('UI Home 4.3: live render, level 24, optional icon failure and old scene fallback passed.');");
 return s;
});
put('scripts/ui-home-43-regression.mjs',fs.readFileSync(path.join(here,'home-43-regression.mjs')));
put('scripts/home43-assets.json',fs.readFileSync(path.join(here,'home43-assets.json')));
const pkgPath=path.join(base,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath,'utf8'));
pkg.scripts['test:ui-home-43']='node scripts/ui-home-43-regression.mjs';
const gate='node scripts/ui-home-43-regression.mjs && ';if(!pkg.scripts.prebuild.includes(gate))pkg.scripts.prebuild=gate+pkg.scripts.prebuild;
fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');
console.log('Home Final Polish 4.3: installed without category, map or gameplay changes.');

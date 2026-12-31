import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
const root=path.resolve(process.env.QA_DIST || process.argv[2] || 'dist');
const out=path.resolve(process.env.QA_OUTPUT || 'qa-release-evidence');
fs.mkdirSync(out,{recursive:true});
const results=[],missing=[];
function check(name,condition,details){results.push({name,pass:!!condition,...(details===undefined?{}:{details})});if(!condition)missing.push(name)}
function file(p){const dest=path.resolve(root,p);assert(dest.startsWith(root+path.sep),'path outside artifact');return dest}
function exists(p){try{return fs.statSync(file(p)).isFile()&&fs.statSync(file(p)).size>0}catch{return false}}
function read(p){return fs.readFileSync(file(p),'utf8')}
const canonical=['index.html','campaign.html','story.html','editor.html','manifest.webmanifest','assets/assets-manifest.json','adventure-crafted/home-v3/runtime.mjs','adventure-crafted/home-v3/layout.mjs','adventure-crafted/home-v3/reference-home.mjs','adventure-crafted/home-v3/assets/home-c03/scene.webp','adventure-crafted/home-v3/assets/home-c03/task-badge.png','adventure-crafted/map/live-map.mjs','adventure-crafted/map/chapter-gallery.mjs','shared-dock.js'];
for(const f of canonical)check('output '+f,exists(f));
function reference(ref,from){
 if(!ref||/^(#|https?:|data:|blob:|mailto:|\/\/)/i.test(ref))return;
 const p=decodeURIComponent(ref.split(/[?#]/)[0]);if(!p)return;
 const r=p.startsWith('/')?p.slice(1):path.posix.normalize(path.posix.join(path.posix.dirname(from),p));
 check(from+' -> '+r,exists(r));
}
for(const page of ['index.html','campaign.html']){
 if(!exists(page))continue;
 const s=read(page);
 for(const tag of s.matchAll(/<(?:script|link)\b[^>]*>/gi)){
  const ref=tag[0].match(/\b(?:src|href)\s*=\s*["']([^"']+)["']/i);
  if(ref)reference(ref[1],page);
 }
 for(const f of ['navigation-motion-v1.css','navigation-motion-v1.js','premium-ui-refinement-v1.css','interface-finish-v2.css']){
  check(page+' includes '+f,s.includes('adventure-crafted/'+f));
 }
 for(const ext of ['css','js'])check(page+' final-fix motion cache '+ext,s.includes('navigation-motion-v1.'+ext+'?v=3')&&!/navigation-motion-v1\.(css|js)\?v=[12]["']/.test(s));
 check(page+' latest refinement order',s.indexOf('interface-finish-v2.css')>s.indexOf('premium-ui-refinement-v1.css')&&s.indexOf('premium-ui-refinement-v1.css')>s.indexOf('categories-v4.css'));
}
if(exists('index.html')){const s=read('index.html');check('reward visuals present',s.includes('reward-progression-v1.css'));check('bundled JS entry exists',/<script[^>]+type="module"[^>]+src="\.\/assets\//.test(s));}
if(exists('manifest.webmanifest')){
 const m=JSON.parse(read('manifest.webmanifest'));check('manifest standalone',m.display==='standalone'&&m.scope==='./');
 for(const icon of m.icons??[])reference(icon.src,'manifest.webmanifest');
}
if(exists('assets/assets-manifest.json')){
 const m=JSON.parse(read('assets/assets-manifest.json'));
 for(const n of ['preload','home','common','game','result'])check('bundle: '+n,m.bundles?.some(x=>x.name===n&&x.assets?.length>0));
}
for(const f of ['adventure-crafted/navigation-motion-v1.css','adventure-crafted/navigation-motion-v1.js','adventure-crafted/premium-ui-refinement-v1.css','adventure-crafted/reward-progression-v1.css'])check('present '+f,exists(f));
if(exists('adventure-crafted/navigation-motion-v1.css')){
 const css=read('adventure-crafted/navigation-motion-v1.css');
 check('no category-wide entry or exit keyframes',!css.includes('@keyframes ma-nav-in{')&&!css.includes('@keyframes ma-nav-out{')&&css.includes('ma-nav-title-in'));
 check('category scrollers stay fully opaque and static',css.includes('animation:none!important;opacity:1!important;transform:none!important;scale:1!important;'));
}
if(exists('adventure-crafted/navigation-motion-v1.js')){
 const js=read('adventure-crafted/navigation-motion-v1.js');
 check('category exit never awaits an animation timer',js.includes("if(kind==='category')return Promise.resolve();"));
 check('subtab animation only targets selected button',js.includes("button.animate?.([{transform:'scale(.975)'")&&!js.includes('node.animate?.'));
 check('bounded low priority shop warmup present',js.includes("const art=['featured','chest','coins','crystals','gift']")&&js.includes("img.fetchPriority='low'"));
}
if(exists('adventure-crafted/interface-finish-v2.css')){
 const css=read('adventure-crafted/interface-finish-v2.css');
 check('static expedition materials without rendering filters',css.includes('--ex-rim')&&!/\b(?:backdrop-filter|filter|will-change|animation):/.test(css));
}
if(exists('shared-dock.js')){
 const dock=read('shared-dock.js');
 check('compiled latest dock intent guard',dock.includes('if(onSelect)onSelect(i);else if(active!==i)go(i)'));
 check('no runtime dock canvas readback or encoding',dock.includes("tabs[i]+'-smooth.png'")&&!dock.includes('smoothDockRaster')&&!dock.includes('toDataURL('));
 for(const n of ['map','rating','home','team','shop'])check('offline dock art '+n,exists('adventure-crafted/controls/dock-'+n+'-smooth.png'));
}
if(exists('adventure-crafted/map/chapter-gallery.mjs'))check('compiled history restoration',read('adventure-crafted/map/chapter-gallery.mjs').includes("window.addEventListener('pageshow',onPageShow)"));
if(exists('adventure-crafted/home-v3/runtime.mjs')){
 const runtime=read('adventure-crafted/home-v3/runtime.mjs');
 check('compiled premium HUD material',runtime.includes("face.addColorStop(.42,'#3f6881')")&&runtime.includes("face.addColorStop(.58,'#96bbca')")&&runtime.includes("rim.addColorStop(.24,'#7297ac')")&&runtime.includes('paintHudRim(c,b,u*.032,u)')&&runtime.includes('paintPortrait(c,l,profile)'));
}
const matte='adventure-crafted/ui-experience-31n.css';
check('compiled 3.1N matte stylesheet',exists(matte));
for(const page of ['index.html','campaign.html'])if(exists(page)){const html=read(page);check(page+' 3.1N stylesheet order',html.includes(matte+'?v=1')&&html.indexOf(matte)>html.indexOf('interface-finish-v2.css'));}
if(exists('adventure-crafted/home-v3/layout.mjs')){
 const {layout}=await import(pathToFileURL(file('adventure-crafted/home-v3/layout.mjs')));
 const {banner,bannerCut,shell,gear,x,u,bar,lens}=layout(420,912,{top:62,bottom:34},'atlantis');
 check('compiled 3.2 panorama opening',bannerCut>0&&banner[3]>shell[3]*.80&&Math.abs((banner[1]-shell[1])/(shell[3]/.158)-.013)<.00001&&banner[2]>shell[2]*.48&&shell[0]+shell[2]<=x+u*.96001&&gear[0]+gear[2]<=x+u*.96001&&Math.abs(bar[3]/u-.214)<.00001&&Math.abs(lens[3]/u-.267)<.00001);
}
if(exists('adventure-crafted/home-v3/layout.mjs')){
 const {layout,HUD_BODY,WORLDS}=await import(pathToFileURL(file('adventure-crafted/home-v3/layout.mjs')));
 check('HUD visible shell geometry exported',Array.isArray(HUD_BODY));
 for(const world of WORLDS){
  for(const part of ['landscape','foreground']){
   const p='adventure-crafted/home-v3/assets/scenes/'+world+'-'+part+'.webp';
   let valid=false;if(exists(p)){const b=fs.readFileSync(file(p));valid=b.subarray(0,4).toString()==='RIFF'&&b.subarray(8,12).toString()==='WEBP';}
   check('chapter art '+world+' '+part,valid);
  }
  if(!Array.isArray(HUD_BODY))continue;
  for(const [w,h,top,bottom] of [[320,568,20,0],[375,667,20,0],[390,844,47,34],[430,932,59,34]]){
   const l=layout(w,h,{top,bottom},world),body=l.shell;
   const inside=([x,y,w,h],[bx,by,bw,bh])=>x>=bx-.1&&y>=by-.1&&x+w<=bx+bw+.1&&y+h<=by+bh+.1;
   const center=b=>b[1]+b[3]/2;
   const overlap=(a,b)=>Math.max(a[0],b[0])<Math.min(a[0]+a[2],b[0]+b[2])&&Math.max(a[1],b[1])<Math.min(a[1]+a[3],b[1]+b[3]);
   const ok=l.avatar[0]<body[0]&&l.avatar[1]<body[1]&&l.avatar[1]+l.avatar[3]>body[1]+body[3]&&inside(l.banner,body)&&Math.abs(center(l.avatar)-center(l.banner))<.1&&!overlap(l.avatar,l.levelBadge)&&overlap(l.banner,l.gear)&&!overlap(l.bannerHit,l.gear);
   check('HUD geometry '+world+' '+w+'x'+h,ok,{avatar:l.avatar,banner:l.banner});
  }
 }
}
const sha=exists('index.html')?crypto.createHash('sha256').update(fs.readFileSync(file('index.html'))).digest('hex'):null;
const summary={candidate:process.env.GITHUB_SHA||null,indexSha256:sha,kind:'compiled-artifact static audit; not device performance',passed:results.filter(x=>x.pass).length,total:results.length,failures:missing,checks:results};
fs.writeFileSync(path.join(out,'artifact-audit.json'),JSON.stringify(summary,null,2));
console.log('Compiled artifact checks:',summary.passed+'/'+summary.total,missing.length?missing:'PASS');
if(missing.length)process.exitCode=1;


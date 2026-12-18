// Premium Matte launch v3: independent final build overlay.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
const root='puzzling-potions', art='ci/launch-v4';
function read(f){return fs.readFileSync(path.join(root,f),'utf8');}
function write(f,s){fs.writeFileSync(path.join(root,f),s);}
function replace(s,a,b,label){assert.equal(s.split(a).length,2,'Launch anchor: '+label);return s.replace(a,()=>b);}

// Visual Harmony: read verified chunks of the approved character art.
const artCounts={"makar-icon-1024.png":7,"makar-icon-180.png":1,"makar-icon-192.png":1,"makar-icon-32.png":1,"makar-icon-512.png":2,"native.png":15,"splash.webp":2};
const artHashes={"makar-icon-1024.png":"dffd43046667d69ddb5a775f561998ea66ea5dfd3ccef95f56e0484dd7b33d9b","makar-icon-180.png":"f6d1c8d67003545635848ca5f2291538e18e3e00f2671dde5af34dad0e7dd1fd","makar-icon-192.png":"22d34d538aef5452276a3a32ed99ecd95a5a33c1e8cdf52b59c36a45f48deae1","makar-icon-32.png":"cdb3b7afa30e82f1cef47a349f1e5fcc3cacba4598c29ac1f79a4a98b4275d83","makar-icon-512.png":"6563d94b00553d7ba49ec0476462ed4770afa4e4d101b56fad2bf58913e0d5a9","splash.webp":"8ea7f701b6609e09265a293b8a30aab09cdc3d8ceee2dc044c47f90493b9715b","native.png":"5850d7f99c9b773d4745310b07df4808757b18752cec26776b12688c91d7d305"};
function readArt(name){
 const parts=Array.from({length:artCounts[name]},(_,i)=>fs.readFileSync(path.join(art,name+'.'+String(i).padStart(2,'0'))));
 const bytes=Buffer.concat(parts);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),artHashes[name],'Visual Harmony asset hash: '+name);
 return bytes;
}
const sizes=[32,180,192,512,1024];
const iconDir=path.join(root,'public/app-icons');
fs.mkdirSync(iconDir,{recursive:true});
for(const size of sizes){
 const name='makar-icon-'+size+'.png', bytes=readArt(name);
 assert.equal(bytes.readUInt32BE(16),size);assert.equal(bytes.readUInt32BE(20),size);assert.equal(bytes[25],2);
 fs.writeFileSync(path.join(iconDir,name),bytes);
}
// The approved full-bleed source is retained outside the web runtime; legacy audit name receives 1024px deployment master.
fs.writeFileSync(path.join(iconDir,'makar-approved-original.png'),readArt('makar-icon-1024.png'));
const launchDir=path.join(root,'public/launch-v3');
fs.mkdirSync(launchDir,{recursive:true});
fs.writeFileSync(path.join(launchDir,'splash.webp'),readArt('splash.webp'));
const native=readArt('native.png');
assert.equal(native.readUInt32BE(16),1170);assert.equal(native.readUInt32BE(20),2532);
fs.writeFileSync(path.join(launchDir,'splash-1170x2532.png'),native);
const css=`
#startup-loading {
 position:fixed;inset:0;z-index:900;overflow:hidden;
 background:#12484c url('./launch-v3/splash.webp') center center/cover no-repeat;
 color:#fff3d9; text-align:center; font-family:system-ui,sans-serif;
}
:is(#startup-loading,#makar-launch-cover) .launch-progress {
 position:absolute;bottom:max(5.2%,calc(env(safe-area-inset-bottom,0px) + 22px));
 left:50%;transform:translateX(-50%);width:min(74vw,340px);
 padding:8px 10px 5px;
 background:linear-gradient(180deg,rgba(34,26,14,.10),rgba(30,25,14,.38));
 border-radius:22px;text-align:center!important;z-index:1;
}
:is(#startup-loading,#makar-launch-cover) .launch-track {
 box-sizing:border-box; position:relative;height:clamp(18px,3.2vw,26px);padding:3px;
 background:linear-gradient(#8b471a,#e7a047 21%,#ffe19a 31%,#cc862a 76%,#8a4718);
 border:1px solid #ffdb88;border-radius:99px;box-shadow:0 2px 4px #30210f88,inset 0 1px 1px #fff0ac;
}
:is(#startup-loading,#makar-launch-cover) .launch-well{height:100%;border-radius:99px;overflow:hidden;background:linear-gradient(#3e1b0b,#6c3618)}
:is(#startup-loading,#makar-launch-cover) .launch-fill{
 position:relative;height:100%;width:12%;border-radius:99px;overflow:hidden;
 background:linear-gradient(#fff0a0 0%,#f5c251 25%,#e5a01f 78%,#b56e17 100%);
 box-shadow:inset 0 1px 2px #fff9bfaa;transition:width .34s ease-out;
}
:is(#startup-loading,#makar-launch-cover) .launch-fill::after {
 content:'';position:absolute;inset:0;background:linear-gradient(105deg,transparent 17%,#fff4c088 48%,transparent 80%);
 transform:translateX(-100%);animation:launch-v3-shimmer 1.55s linear infinite;
}
#makar-launch-cover:has(#makar-launch-recovery:not([hidden])) .launch-progress{visibility:hidden}
@keyframes launch-v3-shimmer{to{transform:translateX(100%)}}
:is(#startup-loading,#makar-launch-cover) .launch-label{
 display:block;box-sizing:border-box;width:100%;margin:7px 0 0;text-align:center!important;
 font-size:clamp(13px,3.5vw,17px);font-weight:800;line-height:1.2;
 color:#fff3d7;text-shadow:0 1px 2px #301b08,0 0 5px #301b08;
}
/* Native iOS status-bar blur is not a CSS filter. Leave only artwork in that zone.
   Shift the unscaled approved splash down a small safe-area-aware amount; crop
   only water at the bottom. Non-iOS and the actual game UI are unchanged. */
@media (orientation: portrait) and (max-aspect-ratio: 3/4){
 html.golden-ios-standalone :is(#startup-loading,#makar-launch-cover){
  --launch-safe-shift:clamp(36px,calc(env(safe-area-inset-top,0px) - 1px),50px);
  background-size:190% auto!important;background-position:center top!important;
 }
 html.golden-ios-standalone :is(#startup-loading,#makar-launch-cover)::before{
  content:'';position:absolute;pointer-events:none;z-index:0;
  top:var(--launch-safe-shift);left:0;right:0;bottom:calc(-1 * var(--launch-safe-shift));
  background:url('./launch-v3/splash.webp') center center/cover no-repeat;
  -webkit-mask-image:linear-gradient(to bottom, transparent 0,#000 12px);
  mask-image:linear-gradient(to bottom, transparent 0,#000 12px);
 }
 html.golden-ios-standalone #makar-launch-recovery{z-index:2}
}
@media (min-aspect-ratio: 3/4){#startup-loading,#makar-launch-cover{background-size:contain;background-color:#164f53}}
@media (prefers-reduced-motion:reduce){:is(#startup-loading,#makar-launch-cover) .launch-fill{transition:none}:is(#startup-loading,#makar-launch-cover) .launch-fill::after{animation:none}}
`;
let html=read('index.html');
const progress=`<div class="launch-progress">
        <div class="launch-track" aria-hidden="true"><div class="launch-well"><div id="launch-progress-fill" class="launch-fill"></div></div></div>
        <p class="launch-label">Загрузка приключения…</p>
      </div>`;
const hasGolden=html.includes('id="makar-launch-cover"');
assert.match(html,/<div id="startup-loading"[\s\S]*?<\/div>/,'Original startup overlay');
html=html.replace(/<div id="startup-loading"[\s\S]*?<\/div>/,`<div id="startup-loading" role="status" aria-live="polite" aria-label="Makar’s Adventures — Загрузка">${hasGolden?'':progress}</div>`);
if(hasGolden){
    // Golden Launch 2 exists above the legacy #startup-loading overlay in the live branch.
    html=replace(html,'<div id="makar-launch-recovery"',progress+'<div id="makar-launch-recovery"','primary progress');
    // Apply the new art to both the immediate HTML background and the overlay.
    html=html.replaceAll('makar-launch-2/loading.webp','launch-v3/splash.webp')
             .replaceAll('makar-launch-2/loading-1170x2532.png','launch-v3/splash-1170x2532.png')
             .replaceAll('#dfa050 url','#12484c url');
    assert.ok(!html.includes('makar-launch-2/loading'),'no legacy launch art');
}
const preload=html.includes('href="./launch-v3/splash.webp"')?'':'    <link rel="preload" href="./launch-v3/splash.webp" as="image" />\n';
html=replace(html,'    <style>',preload+'    <style>'+css,'inline splash CSS');
html=html.replace('content="#4c0b92"','content="#12484c"');
html=html.replace('href="./manifest.webmanifest"','href="./manifest.webmanifest?v=4"');
for(const f of ['index.html','public/campaign.html','public/story.html','public/editor.html']){
 let s=f==='index.html'?html:read(f);
 s=s.replace(/<link\b[^>]*\brel=["'](?:apple-touch-icon(?:-precomposed)?|(?:shortcut )?icon)["'][^>]*>/gi,'');
 assert.ok(s.includes('</head>'),'html head: '+f);
 s=s.replace('</head>','<link rel="icon" type="image/png" sizes="32x32" href="./app-icons/makar-icon-32.png?v=4"><link rel="apple-touch-icon" sizes="180x180" href="./app-icons/makar-icon-180.png?v=4"></head>');
 write(f,s);
}
const manifest=JSON.parse(read('public/manifest.webmanifest'));
manifest.background_color='#12484c';manifest.theme_color='#12484c';
manifest.icons=[192,512,1024].map(n=>({src:'app-icons/makar-icon-'+n+'.png',sizes:n+'x'+n,type:'image/png',purpose:'any'}));
write('public/manifest.webmanifest',JSON.stringify(manifest,null,2)+'\n');
// Milestones reflect completed boot steps, not a simulated timer or fake byte percentage.
// The existing success/error paths remove the overlay immediately and never delay the game.
let main=read('src/main.ts');
const helper=`/** Startup-only progress, advances on completed initialization milestones. */
function updateLaunchProgress(value: number) {
    const fill = document.getElementById('launch-progress-fill');
    if (fill) fill.style.width = value + '%';
}

`;
main=replace(main,'/** Setup app and initialise assets */',helper+'/** Setup app and initialise assets */','progress helper');
main=replace(main,'    // Add pixi canvas element','    updateLaunchProgress(28);\n\n    // Add pixi canvas element','renderer ready');
main=replace(main,'    await initAssets();','    await initAssets();\n    updateLaunchProgress(57);','assets ready');
main=replace(main,'    startupReady = true;','    startupReady = true;','readiness guard');
main=replace(main,"    document.getElementById('startup-loading')?.remove();\n    startupReady = true;","    updateLaunchProgress(100);\n    document.getElementById('startup-loading')?.remove();\n    startupReady = true;",'route ready');
write('src/main.ts',main);
const sha=createHash('sha256').update(fs.readFileSync(path.join(iconDir,'makar-approved-original.png'))).digest('hex');
let iconTest=read('scripts/premium649-regression.mjs');
iconTest=replace(iconTest,'feb1441a22e45bbd59af0c23e5be2d36ef7b9755906260ca635de044b79b96f4',sha,'new deployed icon hash');
write('scripts/premium649-regression.mjs',iconTest);
let audit=read('scripts/build-audit.mjs');
audit=replace(audit,"'premium-gameplay/loading.png','manifest.webmanifest'","'premium-gameplay/loading.png','launch-v3/splash.webp','launch-v3/splash-1170x2532.png','manifest.webmanifest'",'output audit');
write('scripts/build-audit.mjs',audit);
console.log('Visual Harmony launch v4: approved new Makar icon and splash; real startup milestones unchanged.');


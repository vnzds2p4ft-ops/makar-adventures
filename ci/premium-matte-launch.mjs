// Sapphire launch v6: unified app icon, native launch and live loading illustrations.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
const root='puzzling-potions', art='ci/launch-v5';
function read(f){return fs.readFileSync(path.join(root,f),'utf8');}
function write(f,s){fs.writeFileSync(path.join(root,f),s);}
function replace(s,a,b,label){assert.equal(s.split(a).length,2,'Launch anchor: '+label);return s.replace(a,()=>b);}

// Visual Harmony: read verified chunks of the approved character art.
const artCounts={"makar-icon-1024.png":8,"makar-icon-180.png":1,"makar-icon-192.png":1,"makar-icon-32.png":1,"makar-icon-512.png":3,"native.png":18,"splash.webp":2};
const artHashes={"makar-icon-1024.png":"dc073a969dc8f1238c25b784290189024b26c29f19e79f7429e5fdf63bfb924b","makar-icon-180.png":"d4274fbdc5328d36a0a68d9e8af89fb462e98255868b33e3541c7dc86c3442d6","makar-icon-192.png":"a7b8c815071b5113d43f4184cb52e43167096a37aa7a8866fe51f8fb31d53e08","makar-icon-32.png":"039efef2cdda960be17db8935672bf81e774f1afff16dc5d71a50e8282228151","makar-icon-512.png":"085c7d3c38375fb1ea7ebdf6cb4c9259dd37510e065d3ac376de7aa5a4a65caf","native.png":"7a0e1d22914406195228814d35e4d0dce1b16a9aa84898bb056adb05dcaadee5","splash.webp":"fbfe55d8f29c89245c2d7ec88a23b3a2953d400c01c146445c626dc7d15e2939"};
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
/* Sapphire launch V6: all artwork is composed at the native portrait ratio;
   the shared logo sits below the status-bar zone. One background only. */
#startup-loading {
 position:fixed;inset:0;z-index:900;overflow:hidden;
 background:#19334f url('./launch-v3/splash.webp?v=6') center center/cover no-repeat;
 color:#fff6e5;text-align:center;font-family:system-ui,sans-serif;
}
:is(#startup-loading,#makar-launch-cover) .launch-progress {
 position:absolute;bottom:max(5.2%,calc(env(safe-area-inset-bottom,0px) + 18px));
 left:50%;transform:translateX(-50%);width:min(74vw,340px);
 padding:8px 9px 5px;text-align:center!important;z-index:1;
}
:is(#startup-loading,#makar-launch-cover) .launch-track {
 box-sizing:border-box;position:relative;height:clamp(17px,3.6vw,24px);padding:3px;
 background:linear-gradient(155deg,#709cb5 0%,#4b7a97 44%,#2c536c 100%);
 border:1px solid #7ea4ba;border-radius:99px;
 box-shadow:0 2px 5px #102d48a0,inset 0 1px 1px #d3e4ed7a;
}
:is(#startup-loading,#makar-launch-cover) .launch-well {
 height:100%;border-radius:99px;overflow:hidden;
 background:linear-gradient(180deg,#1b364a,#2b5369);
 box-shadow:inset 0 1px 2px #102a4080;
}
:is(#startup-loading,#makar-launch-cover) .launch-fill {
 position:relative;height:100%;width:12%;border-radius:99px;overflow:hidden;
 background:linear-gradient(180deg,#95d5cf 0%,#51b5bb 38%,#318b9c 100%);
 box-shadow:inset 0 1px 1px #e3f1e498;transition:width .34s ease-out;
}
:is(#startup-loading,#makar-launch-cover) .launch-fill::after {
 content:'';position:absolute;inset:0;background:linear-gradient(105deg,transparent 17%,#eaf8f052 48%,transparent 80%);
 transform:translateX(-100%);animation:launch-v3-shimmer 1.55s linear infinite;
}
#makar-launch-cover:has(#makar-launch-recovery:not([hidden])) .launch-progress{visibility:hidden}
@keyframes launch-v3-shimmer{to{transform:translateX(100%)}}
:is(#startup-loading,#makar-launch-cover) .launch-label {
 display:block;box-sizing:border-box;width:100%;margin:7px 0 0;text-align:center!important;
 font-family:"Makar Sapphire Soft","M PLUS Rounded 1c",system-ui,sans-serif;
 font-size:clamp(13px,3.5vw,17px);font-weight:800;line-height:1.2;
 color:#fff6e5;text-shadow:0 1px 2px #17344a,0 0 7px #17344a;
}
#makar-launch-cover #makar-launch-recovery{
 z-index:2;background:#244760f2;border:1px solid #81a6bb;color:#fff6e5;
}
#makar-launch-cover #makar-launch-recovery button{
 background:linear-gradient(180deg,#5996b2,#366a87);border:1px solid #83a9bc;color:#fff6e5;
}
/* The title is baked at 9.2% of the original portrait. A duplicated, shifted
   picture would cause a seam and mismatched logo position on iOS. */
html.golden-ios-standalone :is(#startup-loading,#makar-launch-cover){
 background-size:cover!important;background-position:center center!important;
}
html.golden-ios-standalone :is(#startup-loading,#makar-launch-cover)::before{content:none!important;display:none!important}
@media (min-aspect-ratio: 3/4){
 html.golden-launch-pending,html.golden-immersive.golden-launch-pending{background-size:contain!important;background-color:#19334f!important}
 #startup-loading,#makar-launch-cover,html.golden-ios-standalone :is(#startup-loading,#makar-launch-cover){background-size:contain!important;background-color:#19334f}
}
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
    html=html.replaceAll('makar-launch-2/loading.webp','launch-v3/splash.webp?v=6')
             .replaceAll('makar-launch-2/loading-1170x2532.png','launch-v3/splash-1170x2532.png?v=6')
             .replaceAll('#dfa050 url','#19334f url');
    assert.ok(!html.includes('makar-launch-2/loading'),'no legacy launch art');
}
const preload=html.includes('href="./launch-v3/splash.webp?v=6"')?'':'    <link rel="preload" href="./launch-v3/splash.webp?v=6" as="image" />\n';
html=replace(html,'    <style>',preload+'    <style>'+css,'inline splash CSS');
html=html.replace('content="#4c0b92"','content="#19334f"');
html=html.replace('href="./manifest.webmanifest"','href="./manifest.webmanifest?v=6"');
for(const f of ['index.html','public/campaign.html','public/story.html','public/editor.html']){
 let s=f==='index.html'?html:read(f);
 s=s.replace(/<link\b[^>]*\brel=["'](?:apple-touch-icon(?:-precomposed)?|(?:shortcut )?icon)["'][^>]*>/gi,'');
 assert.ok(s.includes('</head>'),'html head: '+f);
 s=s.replace('</head>','<link rel="icon" type="image/png" sizes="32x32" href="./app-icons/makar-icon-32.png?v=6"><link rel="apple-touch-icon" sizes="180x180" href="./app-icons/makar-icon-180.png?v=6"></head>');
 write(f,s);
}
const manifest=JSON.parse(read('public/manifest.webmanifest'));
manifest.background_color='#19334f';manifest.theme_color='#19334f';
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
console.log('Sapphire launch V6: new icon, shared logo, two full-bleed scenes and live loading milestones.');



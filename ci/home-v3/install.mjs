// Install the visual skin last, after the verified Adventure Crafted gameplay overlays.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../../puzzling-potions');
const source=name=>fs.readFileSync(path.join(here,'source',name),'utf8');
function patch(file,from,to){
 const p=path.join(root,file),old=fs.readFileSync(p,'utf8');if(old.includes(to))return;
 if(old.split(from).length!==2)throw Error('Home V3 integration anchor missing: '+file+' '+from.slice(0,100));
 fs.writeFileSync(p,old.replace(from,()=>to));
}
const out=path.join(root,'public/adventure-crafted/home-v3');fs.mkdirSync(out,{recursive:true});
for(const name of ['runtime.mjs','layout.mjs','appearance.mjs','home-puzzle.mjs'])fs.copyFileSync(path.join(here,'source',name),path.join(out,name));
// Small checked ZIP chunks allow binary files to be transferred via Git objects.
const manifest=JSON.parse(fs.readFileSync(path.join(here,'assets-manifest.json'),'utf8'));
const digest=b=>createHash('sha256').update(b).digest('hex');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'makar-home-v3-')),archive=path.join(tmp,'assets.zip');
try {
 const fd=fs.openSync(archive,'w');try{
  for(const p of manifest.parts){if(!/^assets-\d{3}\.bin$/.test(p.name))throw Error('Invalid Home V3 part');const data=fs.readFileSync(path.join(here,p.name));if(data.length!==p.bytes||digest(data)!==p.sha256)throw Error('Invalid Home V3 part '+p.name);fs.writeFileSync(fd,data);}
 }finally{fs.closeSync(fd);}
 if(digest(fs.readFileSync(archive))!==manifest.sha256)throw Error('Home V3 archive checksum');
 const names=execFileSync('unzip',['-Z1',archive],{encoding:'utf8'}).trimEnd().split('\n'),expected=new Set(manifest.files.map(f=>f.name));
 if(names.length!==expected.size||names.some(n=>!expected.has(n)||!/^assets\/[a-z-]+\/[a-z0-9-]+\.webp$/.test(n)))throw Error('Unexpected Home V3 asset');
 execFileSync('unzip',['-oq',archive,'-d',out]);
 for(const f of manifest.files)if(digest(fs.readFileSync(path.join(out,f.name)))!==f.sha256)throw Error('Home V3 asset corrupt '+f.name);
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
// Original universal sandstone controls: keep the small independently
// replaceable assets separate from the larger six-world archive.
const actionManifest=JSON.parse(source('stone-actions.json'));
const actionNames=new Set(['stone-tasks','stone-events','stone-level']);
if(actionManifest.length!==actionNames.size||actionManifest.some(f=>!actionNames.delete(f.name)))throw Error('Invalid stone actions manifest');
const actionOut=path.join(out,'assets/actions');fs.mkdirSync(actionOut,{recursive:true});
for(const f of actionManifest){
 const data=Buffer.from(source(f.name+'.b64').trim(),'base64');
 if(data.length!==f.bytes||digest(data)!==f.sha256||data.toString('ascii',0,4)!=='RIFF'||data.toString('ascii',8,12)!=='WEBP')throw Error('Stone action integrity: '+f.name);
 fs.writeFileSync(path.join(actionOut,f.name+'.webp'),data);
}
// Six independent landscapes and alpha foregrounds, plus shared controls, are
// assembled from checked WebP chunks; no text or HUD is baked into the art.
const sapphireDir=path.join(here,'source/new-art');
const sapphireManifest=JSON.parse(fs.readFileSync(path.join(sapphireDir,'manifest.json'),'utf8'));
const sapphireExpected=new Set([...['atlantis','jungle','safari','dinosaurs','egypt','ice'].flatMap(w=>['landscape','foreground'].map(l=>'scenes/'+w+'-'+l+'.webp')),'actions/sapphire-tasks.webp','actions/sapphire-events.webp','actions/sapphire-level.webp','actions/sapphire-lock.webp']);
for(const f of sapphireManifest){
 const rel=f.folder+'/'+f.name;
 if(!sapphireExpected.delete(rel)||!f.parts.length||f.parts.some(p=>!p.startsWith(f.name+'.part-')||!/^[-a-z.0-9]+\.bin$/.test(p)))throw Error('Invalid sapphire art name '+rel);
 const bytes=Buffer.concat(f.parts.map(p=>fs.readFileSync(path.join(sapphireDir,p))));
 if(bytes.length!==f.bytes||digest(bytes)!==f.sha256||bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP')throw Error('Sapphire art integrity '+rel);
 const target=path.join(out,'assets',rel);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes);
}
if(sapphireExpected.size)throw Error('Missing sapphire art');
// V3.4: fix transient standalone WebKit width/height drift before the Pixi
// host allocates its canvas. Keep the existing event-driven resize watcher.
const viewportFile=path.join(root,'src/utils/AtlantisViewport.mjs');
const viewportSource=fs.readFileSync(viewportFile,'utf8');
const viewportResolver=/export function resolveAtlantisViewport\(v\)\s*\{[\s\S]*?\n\}\s*(?=function isIOSStandalone\()/;
if(!viewportResolver.test(viewportSource))throw Error('Home V3.4 viewport resolver anchor missing');
let viewportUpdated=viewportSource.replace(viewportResolver,()=>source('viewport-resolver.mjs')+'\n');
const visibleWidthAnchor=/visualScale:\s*vv\?\.scale/;
if(!viewportUpdated.includes('visualWidth:vv?.width')){
 if(!visibleWidthAnchor.test(viewportUpdated))throw Error('Home V3.4 visible viewport width anchor missing');
 viewportUpdated=viewportUpdated.replace(visibleWidthAnchor,m=>'visualWidth:vv?.width,'+m);
}
fs.writeFileSync(viewportFile,viewportUpdated);
// Paint the native-safe background with the same colour as the actual dock.
// This is scoped to Home; other views retain their existing backgrounds.
const cssPath=path.join(root,'public/golden-home-polish.css');
const css=fs.readFileSync(cssPath,'utf8'),viewportCSS='/* HOME_V34_PHYSICAL_VIEWPORT */';
if(!css.includes(viewportCSS))fs.appendFileSync(cssPath,'\n'+viewportCSS+'\n'+source('viewport.css')+'\n');
const index=path.join(root,'index.html'),indexSource=fs.readFileSync(index,'utf8');
const themeTag=/<meta\b[^>]*\bname=["']theme-color["'][^>]*>/i;
const sapphireTheme='<meta name="theme-color" content="#19334f">';
fs.writeFileSync(index,themeTag.test(indexSource)?indexSource.replace(themeTag,sapphireTheme):indexSource.replace('</head>',sapphireTheme+'</head>'));
const webmanifest=path.join(root,'public/manifest.webmanifest');
if(fs.existsSync(webmanifest)){const manifest=JSON.parse(fs.readFileSync(webmanifest,'utf8'));manifest.theme_color='#19334f';fs.writeFileSync(webmanifest,JSON.stringify(manifest,null,2)+'\n');}
const home='src/ui/AdventureCraftedHome.ts';
patch(home,'    hitBoxes: () => Hit[];',`    hitBoxes: () => Hit[];
    setView?: (view: 'puzzle' | 'island') => boolean;
`);
patch(home,`        const mod = (await import(/* @vite-ignore */ moduleUrl)) as Module;
        const canvas = document.createElement('canvas');
        const runtime = await mod.createAdventureCraftedHome(canvas, world);`,`        const canvas = document.createElement('canvas');
        let runtime: Runtime;
        const v3Url = new URL('adventure-crafted/home-v3/runtime.mjs?v=27', document.baseURI).href;
        try {
            const v3 = (await import(/* @vite-ignore */ v3Url)) as Module;
            runtime = await v3.createAdventureCraftedHome(canvas, world);
        } catch (error) {
            console.warn('[Home V3] new art unavailable, keeping the previous Home', error);
            const mod = (await import(/* @vite-ignore */ moduleUrl)) as Module;
            runtime = await mod.createAdventureCraftedHome(canvas, world);
        }`);
patch(home,`            case 'avatar':
                this.actions.profile();
                return;`,`            case 'avatar':
            case 'banner':
                requestCraftedProfileTab(name === 'banner' ? 'banners' : 'avatars');
                this.actions.profile();
                return;
            case 'puzzleView':
            case 'islandView':
                if (this.runtime.setView?.(name === 'puzzleView' ? 'puzzle' : 'island'))
                    this.texture.source.update();
                return;`);
// Use the existing, fully wired profile window and the existing validated
// appearance save record for both slots, including entry from the banner.
const profile='src/match3/AdventureCraftedProfile.ts',profileView='src/ui/AdventureCraftedProfileView.ts';
patch(profile,"export const AVATARS = [...BANNERS, 'buddy', 'monkey', 'parrot'] as const;","export const AVATARS = ['papa', 'mama', 'marsya', 'emma', 'makar', 'mimi'] as const;");
patch(profile,"avatarId: 'atlantis', bannerId: 'atlantis'","avatarId: 'makar', bannerId: 'atlantis'");
patch(profile,"type Store = Pick<Storage, 'getItem' | 'setItem'>;",`type Store = Pick<Storage, 'getItem' | 'setItem'>;
// One-shot entry into the existing profile window from the two HUD slots.
let requestedTab: 'avatars' | 'banners' = 'avatars';
export function requestCraftedProfileTab(tab: 'avatars' | 'banners') { requestedTab = tab; }
export function takeCraftedProfileTab() { const tab = requestedTab; requestedTab = 'avatars'; return tab; }`);
patch(home,"import { readCraftedProfileAppearance } from '../match3/AdventureCraftedProfile';","import { readCraftedProfileAppearance, requestCraftedProfileTab } from '../match3/AdventureCraftedProfile';");
patch(home,"import type { CraftedAvatarId } from '../match3/AdventureCraftedProfile';","import type { CraftedAvatarId, CraftedBannerId } from '../match3/AdventureCraftedProfile';");
patch(home,"    avatarId: CraftedAvatarId;","    avatarId: CraftedAvatarId;\n    bannerId: CraftedBannerId;\n    eventRewardReady: boolean;");
patch(home,"            avatarId: readCraftedProfileAppearance().avatarId,","            ...readCraftedProfileAppearance(),");
// The same pure row projection drives the native activity modal (including
// unclaimed pending receipts). Read the current wallet on the existing Home
// refresh cycle instead of managing a second notification store or timer.
patch(home,"import { economy } from '../utils/economy';","import { economy } from '../utils/economy';\nimport { craftedActivityRows } from '../match3/AdventureCraftedActivities';");
patch(home,`        const state = {
            ...craftedHomeState(level, economy.snapshot()),`,`        const wallet = economy.snapshot();
        const state = {
            ...craftedHomeState(level, wallet),
            eventRewardReady: !!wallet.rewards && !!wallet.events && craftedActivityRows(wallet, Date.now(), 'events', 'chests').some((row) => row.status === 'ready'),`);
patch(profileView,"    saveCraftedProfileAppearance,","    saveCraftedProfileAppearance,\n    takeCraftedProfileTab,");
patch(profileView,"    private tab: Tab = 'avatars';","    private tab: Tab = takeCraftedProfileTab();");
patch(profileView,"    buddy: 'Бадди',\n    monkey: 'Обезьянка',\n    parrot: 'Попугай',",`    papa: 'Папа',
    mama: 'Мама',
    marsya: 'Марся',
    emma: 'Эмма',
    makar: 'Макар',
    mimi: 'Мими',`);
for(const [kind,ids] of [['avatar',['papa','mama','marsya','emma','makar','mimi']],['banner',['atlantis','jungle','safari','dinosaurs','egypt','ice']]]){
 for(const id of ids)fs.copyFileSync(path.join(out,'assets',kind==='avatar'?'avatars':'banners',id+'.webp'),path.join(root,'public/adventure-crafted/profile',kind+'-'+id+'.webp'));
}
// New common aquamarine avatars, same six appearance IDs. Archive integrity remains untouched.
for(const id of ['papa','mama','marsya','emma','makar','mimi']){
 const data=Buffer.from(source('avatar-sapphire-'+id+'.b64').trim(),'base64');
 if(data.toString('ascii',0,4)!=='RIFF'||data.toString('ascii',8,12)!=='WEBP')throw Error('Invalid sapphire avatar '+id);
 fs.writeFileSync(path.join(out,'assets/avatars',id+'.webp'),data);
 fs.writeFileSync(path.join(root,'public/adventure-crafted/profile','avatar-'+id+'.webp'),data);
}
// Six original world panoramas, framed for the live HUD and profile picker.
// Check the generated asset manifest before overwriting the old archive art.
const bannerManifest=JSON.parse(source('banner-sapphire.json'));
const remainingBanners=new Set(['atlantis','jungle','safari','egypt','dinosaurs','ice']);
for(const f of bannerManifest){
 if(!remainingBanners.delete(f.id))throw Error('Invalid sapphire banner '+f.id);
 const data=Buffer.from(source('banner-sapphire-'+f.id+'.b64').trim(),'base64');
 if(data.length!==f.bytes||digest(data)!==f.sha256||data.toString('ascii',0,4)!=='RIFF'||data.toString('ascii',8,12)!=='WEBP')throw Error('Invalid sapphire banner '+f.id);
 fs.writeFileSync(path.join(out,'assets/banners',f.id+'.webp'),data);
 fs.writeFileSync(path.join(root,'public/adventure-crafted/profile','banner-'+f.id+'.webp'),data);
}
if(remainingBanners.size)throw Error('Missing sapphire banners');
// Replace the legacy parchment profile with the shared matte sapphire skin.
fs.writeFileSync(path.join(root,'public/adventure-crafted/profile/profile.css'),source('profile-sapphire.css'));
patch(profileView,"ROOT + 'profile.css'","ROOT + 'profile.css?v=3'");
patch(profileView,"kind + '-' + id + '.webp', document.baseURI","kind + '-' + id + '.webp' + (kind === 'avatar' ? '?v=2' : '?v=3'), document.baseURI");
// Update the existing real profile regression for the approved six-by-six
// collection, without removing validation or the DOM selection test.
const profileTest='scripts/adventure-crafted-132-profile-regression.cjs';
patch(profileTest,"{avatarId:'atlantis',bannerId:'atlantis'}","{avatarId:'makar',bannerId:'atlantis'}");
patch(profileTest,".avatarId,'atlantis'",".avatarId,'makar'");
patch(profileTest,"{avatarId:'buddy',bannerId:'ice'}","{avatarId:'mimi',bannerId:'ice'}");
patch(profileTest,"assert.equal(choices.length,9);","assert.equal(choices.length,6);");
patch(profileTest,"choices[6].handlers.click();assert.equal(P.readCraftedProfileAppearance().avatarId,'buddy');assert.equal(choices[6].attrs['aria-pressed'],'true');","choices[5].handlers.click();assert.equal(P.readCraftedProfileAppearance().avatarId,'mimi');assert.equal(choices[5].attrs['aria-pressed'],'true');");
patch(profileTest,"54 cosmetic combinations","36 cosmetic combinations");
patch(profileTest,"15 assets","12 assets");
// Preserve the release flag, previous renderer, first-win puzzle receipts and
// all existing dispatch handlers. Shared dock changes visual layers only.
const dock=path.join(root,'public/shared-dock.js'),dockSource=fs.readFileSync(dock,'utf8');
const dockMarker='/* HOME_V3_DOM_DOCK_SKIN */';
// The shared dock is also patched by later gameplay/archive installers.
// Append a DOM-only skin instead of depending on their internal anchors.
if(!dockSource.includes(dockMarker))
 fs.writeFileSync(dock,dockSource+'\n'+dockMarker+'\n'+source('dock-skin.js')+'\n');
const test=path.join(root,'scripts/home-v3-regression.mjs');fs.copyFileSync(path.join(here,'source','home-v3-regression.mjs'),test);
const pkg=path.join(root,'package.json'),p=fs.readFileSync(pkg,'utf8'),cmd='node scripts/home-v3-regression.mjs && ';
if(!JSON.parse(p).scripts.prebuild.includes(cmd)){
 const next=p.replace(/("prebuild"\s*:\s*")/,('$1'+cmd));
 if(next===p)throw Error('Home V3 prebuild hook missing');fs.writeFileSync(pkg,next);
}
console.log('Home V3: verified artwork, live wallet, six chapter skins, appearance picker, puzzle view, island preview and flat shared dock installed.');

// Main Categories V4: matching sapphire surfaces and read-only chapter gallery.
await import('./categories-v4-install.mjs');


// Cache-bust the approved launch V6 artwork only after all legacy exact
// markup overlays have completed. Asset filenames remain audit-compatible.
for(const file of ['index.html','public/campaign.html','public/story.html','public/editor.html']){
 const target=path.join(root,file),html=fs.readFileSync(target,'utf8');
 let next=html.replace(/(app-icons\/makar-icon-(?:32|180)\.png)\?v=4/g,'$1?v=6').replace(/manifest\.webmanifest\?v=4/g,'manifest.webmanifest?v=7');
 if(file==='index.html'){
  // Installed app title and browser title agree, including on iOS.
  next=next.replace(/<title>[^<]*<\/title>/i,"<title>Makar's Adventures</title>");
  for(const name of ['apple-mobile-web-app-title','application-name']){
   const tag=new RegExp('<meta\\b[^>]*\\bname=["\']'+name+'["\'][^>]*>','i');
   const value='<meta name="'+name+'" content="Makar\'s Adventures">';
   next=tag.test(next)?next.replace(tag,value):next.replace('</head>',value+'</head>');
  }
  // The loading bar uses the same satin sapphire material as the current HUD.
  // Only chrome changes: progress animation, recovery, safe areas and art stay intact.
  next=next.replace('</head>',`<style id="sapphire-launch-v7">
:is(#startup-loading,#makar-launch-cover) .launch-progress{background:linear-gradient(180deg,#24466020,#18334c80);border-radius:18px}
:is(#startup-loading,#makar-launch-cover) .launch-track{background:linear-gradient(180deg,#719ab3 0%,#4e7a96 40%,#294b65 100%);border:1px solid #a1becd;box-shadow:0 3px 6px #132d467d,inset 0 1px 1px #cfdee456}
:is(#startup-loading,#makar-launch-cover) .launch-well{background:linear-gradient(180deg,#16344d,#294f68);box-shadow:inset 0 1px 3px #0c263e9c}
:is(#startup-loading,#makar-launch-cover) .launch-fill{background:linear-gradient(180deg,#a6d2dc 0%,#76b5cd 26%,#5098b4 78%,#407c9c 100%);box-shadow:inset 0 1px 1px #d3e9ed80}
:is(#startup-loading,#makar-launch-cover) .launch-fill::after{background:linear-gradient(105deg,transparent 17%,#dcebf12a 48%,transparent 80%)}
:is(#startup-loading,#makar-launch-cover) .launch-label{color:#fff7e6;text-shadow:0 1px 2px #16364f,0 0 5px #16364f}
#makar-launch-recovery{background:#244660ed;color:#fff7e6}
#makar-launch-recovery button{background:#5686a1;color:#fff7e6;border:1px solid #a1becd}
</style></head>`);
  // AC.19.3 uses version-specific aliases in both native and web boot CSS.
  // Redirect every splash surface to the approved V6 assets, not just the preload.
  next=next.replaceAll('launch-v3/splash-ac193-1170x2532.png','launch-v3/splash-1170x2532.png')
   .replaceAll('launch-v3/splash-ac193.webp','launch-v3/splash.webp')
   .replace(/(launch-v3\/splash(?:\.webp|-1170x2532\.png))(?!\?)/g,'$1?v=6')
   .replaceAll('#12484c url','#19334f url')
   .replaceAll('content="#12484c"','content="#19334f"');
  if(next.includes('launch-v3/splash-ac193')||!next.includes('launch-v3/splash.webp?v=6')||!next.includes('launch-v3/splash-1170x2532.png?v=6'))
   throw Error('Final V6 launch references missing');
 }
 fs.writeFileSync(target,next);
}
const launchManifest=path.join(root,'public/manifest.webmanifest');
const launchMeta=JSON.parse(fs.readFileSync(launchManifest,'utf8'));
launchMeta.background_color='#19334f';launchMeta.theme_color='#19334f';
launchMeta.name="Makar's Adventures";launchMeta.short_name="Makar's Adventures";
fs.writeFileSync(launchManifest,JSON.stringify(launchMeta,null,2)+'\n');
console.log('Sapphire launch V6: cache URLs finalized after legacy overlays.');
// Keep the release gate equally strict, but validate the approved V6 art
// instead of requiring the superseded AC.19.3 splash references.
patch('scripts/adventure-crafted-19-output.mjs',
 "for(const f of ['splash-ac193.webp','splash-ac193-1170x2532.png']){assert(main.includes('launch-v3/'+f));assert.equal(hash(path.join(root,'launch-v3',f)),hash(path.resolve('public/launch-v3',f)));}",
 "for(const [f,expected] of Object.entries({'splash.webp':'fbfe55d8f29c89245c2d7ec88a23b3a2953d400c01c146445c626dc7d15e2939','splash-1170x2532.png':'7a0e1d22914406195228814d35e4d0dce1b16a9aa84898bb056adb05dcaadee5'})){assert(main.includes('launch-v3/'+f+'?v=6'));assert.equal(hash(path.join(root,'launch-v3',f)),hash(path.resolve('public/launch-v3',f)));assert.equal(hash(path.join(root,'launch-v3',f)),expected);}assert(!main.includes('launch-v3/splash-ac193'));");

// V8: keep native activity data and route lifecycles; unify only modal presentation.
await import('./sapphire-modals-install.mjs');

// Internal loading tips V1: match the current sapphire UI and board art.
await import('./sapphire-loading-install.mjs');

// Team, shop and fit-content settings refinement, after all existing styles.
await import('./sapphire-refinement-install.mjs');

// Sapphire game HUD, mask-aware board, footer and level difficulty glow.
await import('./sapphire-game-install.mjs');

// Stabilize long iOS entry and match the sapphire medallion/gear fit.
await import('./sapphire-stability-install.mjs');


// Compact sapphire in-level settings rail; no gameplay or hit target changes.
await import('./sapphire-settings-install.mjs');


// Island Development V1: real saved stars, separately built objects and world camera.
await import('./island-install.mjs');


// Original animated world banners; small independent texture after all host overlays.
await import('./banner-motion-install.mjs');

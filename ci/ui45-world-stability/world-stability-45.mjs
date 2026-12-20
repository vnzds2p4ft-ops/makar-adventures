import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const base=path.resolve(process.argv[2]||'puzzling-potions'),here=path.dirname(fileURLToPath(import.meta.url)),marker='AUTHOR_WORLD_STABILITY_45';
function file(p){return fs.readFileSync(path.join(here,p),'utf8');}
function put(p,b){const f=path.join(base,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,b);}
function replace(s,a,b){if(s.split(a).length!==2)throw Error('World45 anchor not unique: '+a.slice(0,100));return s.replace(a,()=>b);}
function edit(p,fn){const f=path.join(base,p),s=fs.readFileSync(f,'utf8');if(!s.includes(marker)){const t=fn(s);if(t===s)throw Error('No change '+p);fs.writeFileSync(f,t+(p.endsWith('.html')?'\n<!-- '+marker+' -->\n':'\n/* '+marker+' */\n'));}}
for(const name of ['world-home-45.mjs','world-jigsaw-45.mjs'])put('public/atlantis-j-review/'+name,file(name));
put('public/author-ui-harmony/world45/safari-bg.png',fs.readFileSync(path.join(base,'raw-assets/game{m}/game-atlas{tps}/premium64-world-safari.png')));
edit('public/atlantis-j-review/atlantis-home.mjs',s=>{
 s="import {createWorldHome45} from './world-home-45.mjs';\n"+s;
 s=replace(s,'externalDock=false,worldArtUrl,worldPolygons=[]})','externalDock=false,worldArtUrl,worldPolygons=[],worldChapter=1})');
 s=replace(s," if(!fontUrl)throw Error('Original Ultra Puffy font URL required');"," if(!fontUrl)throw Error('Original Ultra Puffy font URL required');\n if(worldArtUrl){if(!externalDock)throw Error('World Home requires the shared navigation');return createWorldHome45({canvas,fontUrl,worldArtUrl,worldChapter,initialState,geometry});}");
 return s;
});
edit('src/ui/AtlantisLiveHome.ts',s=>{
 s=replace(s,"worldArtUrl:paint.chapter>0 && art ? new URL('premium-home/'+art.asset+'.png',document.baseURI).href:undefined,","worldArtUrl:paint.chapter>0 && art ? new URL('premium-home/'+art.asset+'.png',document.baseURI).href:undefined,\n            worldChapter:paint.chapter,");
 s=replace(s,'if(this.paintingChapter>0){this.showPuzzleState(next);return;}',`if(this.paintingChapter>0){
            // This is a presentation receipt only; regions and progression still
            // come from the same saved campaign model, including previous wins.
            if(this.puzzleFlight&&!next.worldRegions.includes(this.puzzleFlight.id))this.finishPuzzleFlight(false);
            if(this.puzzleFlight&&!this.puzzleFlight.placed){this.showPuzzleState({...next,worldRegions:next.worldRegions.filter(id=>id!==this.puzzleFlight?.id)});return;}
            if(receipt&&receipt.after%30===progress&&receipt.before%30===progress-1&&progress>0){
                const id=next.worldRegions[next.worldRegions.length-1];
                if(id!==undefined){
                    this.finishPuzzleFlight(false);
                    this.showPuzzleState({...next,worldRegions:next.worldRegions.filter(region=>region!==id)});
                    if(this.startPuzzleFlight(id))return;
                }
            }
            this.showPuzzleState(next);return;
        }`);
 return s;
});
edit('src/ui/PuzzleRevealTicket.ts',s=>{
 s=replace(s,'// Only an actual first win in Atlantis creates a ticket. The adapter\n    // separately checks if that win reveals a new piece (25 across 30 levels).','// Only an actual first win in an illustrated world creates a visual ticket.\n    // The live adapter applies the appropriate existing reveal order.');
 return replace(s,'level>=1&&level<=30&&Number.isInteger(before)\n        &&after===before+1&&before>=0&&after<=30','level>=1&&level<=90&&Number.isInteger(before)\n        &&after===before+1&&before>=0&&after<=90');
});
edit('src/screens/HomeScreen.ts',s=>{
 s=replace(s,'private dockSwitching=false;','private dockSwitching=false;\n    private mapLeaving=false;');
 s=replace(s,'    private syncSharedDock(){','    private syncSharedDock(){\n        if(this.mapLeaving)return;');
 const start=s.indexOf('    private openEmbeddedMap(){'),end=s.indexOf('    private async openDockTab(',start);
 if(start<0||end<=start||s.indexOf('    private openEmbeddedMap(){',start+1)>=0)throw Error('World45 map route anchor missing');
 s=s.slice(0,start)+`    private openStandaloneMap(){
        // Never keep a live Pixi/canvas scene, game warmup and a second full
        // map document in memory together on mobile Safari. The map is its
        // own lightweight same-origin page and owns the same shared dock.
        if(this.mapLeaving)return;this.mapLeaving=true;this.interactiveChildren=false;
        this.sharedDock()?.setActive(0);
        const restore=()=>{if(this.destroyed)return;this.mapLeaving=false;this.interactiveChildren=true;this.syncSharedDock();};
        window.addEventListener('pageshow',restore,{once:true});
        try{window.location.assign(new URL('campaign.html',document.baseURI).href);}
        catch(error){window.removeEventListener('pageshow',restore);restore();throw error;}
    }
`+s.slice(end);
 s=replace(s,"            this.selectTab(i);dock.setActive(i);\n            if(i===0){this.openEmbeddedMap();return;}","            if(i===0){this.openStandaloneMap();return;}\n            this.selectTab(i);dock.setActive(i);");
 s=replace(s,"        const active=this.selected===2&&this.paintingAvailable;\n        this.background.filters=active?[this.monochrome]:[];","        const live=this.selected===2&&this.ready&&this.referenceHome instanceof AtlantisLiveHome;\n        const active=this.selected===2&&this.paintingAvailable&&!live;\n        this.background.visible=!live;\n        this.background.filters=active?[this.monochrome]:[];");
 return s;
});
edit('src/main.ts',s=>{
 s=replace(s,'let warmedGame=false;','let warmedGame=false;\n// iOS Safari shares a constrained memory pool between WebGL and decoded images.\nconst appleTouch=typeof navigator!==\'undefined\'&&(/iPad|iPhone|iPod/i.test(navigator.userAgent)||(navigator.platform===\'MacIntel\'&&navigator.maxTouchPoints>1));');
 return replace(s,'    if(warmedGame||warmupTimer!==undefined||!startupReady||document.hidden||pageHidden||!(navigation.currentScreen instanceof HomeScreen))return;','    if(appleTouch||warmedGame||warmupTimer!==undefined||!startupReady||document.hidden||pageHidden||!(navigation.currentScreen instanceof HomeScreen))return;');
});
edit('public/shared-dock.js',s=>{
 s=replace(s,"function route(i){return i===0?'./campaign.html':i===2?'./':'./?tab='+tabs[i];}","function route(i){return i===0?'./campaign.html':i===2?(mapPage?'./?from=map':'./'):'./?tab='+tabs[i]+(mapPage?'&from=map':'');}");
 return s;
});
edit('index.html',s=>replace(s,'</head>',"<script>if(new URLSearchParams(location.search).get('from')==='map')document.documentElement.classList.add('makar-map-return');</script></head>"));
edit('public/golden-home-polish.css',s=>replace(s,'/* Home only:',file('world45.css')+'\n/* Home only:'));
edit('public/author-map-v1/map.css',s=>s+'\n'+file('map45.css'));
put('scripts/world-stability-45-regression.mjs',file('world-stability-45-regression.mjs'));
const p=path.join(base,'package.json'),pkg=JSON.parse(fs.readFileSync(p,'utf8'));
const gate='node scripts/world-stability-45-regression.mjs';pkg.scripts['test:world-stability-45']=gate;
if(!pkg.scripts.prebuild.includes(gate))pkg.scripts.prebuild=gate+' && '+pkg.scripts.prebuild;
fs.writeFileSync(p,JSON.stringify(pkg,null,2)+'\n');
console.log('World Stability 4.5: direct map route, on-demand iOS gameplay, lightweight illustrated worlds with 30 true interlocking puzzle masks.');

await import("../ui46-world-art/world-art-46.mjs");

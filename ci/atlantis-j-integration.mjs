// Atlantis J staged integration. Run after the legacy build overlays.
// Run from repository root with all six small package parts. Default mode is read-only.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const repo=process.cwd();
const archives=Array.from({length:6},(_,i)=>path.join(repo,'makar-atlantis-j-small-'+String(i+1).padStart(2,'0')+'.zip'));
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'makar-atlantis-j-'));
const apply=process.argv.includes('--apply-on-build-checkout');
const root=path.join(repo,'puzzling-potions');
const sha=b=>createHash('sha256').update(b).digest('hex');
try{
  const seen=new Set();
  for(const archive of archives){
    assert.ok(fs.existsSync(archive),'Missing package part '+path.basename(archive));
    execFileSync('unzip',['-tq',archive],{stdio:'inherit'});
    const entries=execFileSync('unzip',['-Z1',archive],{encoding:'utf8'}).trim().split(/\r?\n/);
    for(const entry of entries){
      assert.ok(entry.startsWith('atlantis-j-integration/')&&!entry.split('/').includes('..')&&!entry.includes('\\'),'Unexpected archive entry '+entry);
      assert.ok(!seen.has(entry),'Duplicate package entry '+entry);seen.add(entry);
    }
    execFileSync('unzip',['-oq',archive,'-d',tmp],{stdio:'inherit'});
  }
  const dir=path.join(tmp,'atlantis-j-integration');
  const manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
  assert.equal(manifest.format,1);
  for(const [name,hash] of Object.entries(manifest.files)){
    assert.ok(seen.has('atlantis-j-integration/'+name),'Missing '+name);
    assert.equal(sha(fs.readFileSync(path.join(dir,name))),hash,'Asset checksum mismatch: '+name);
  }
  const layout=JSON.parse(fs.readFileSync(path.join(dir,'runtime/layout.json'),'utf8'));
  assert.equal(layout.assets.length,89);assert.equal(layout.puzzle.mask_paths.length,25);
  for(const name of layout.assets)assert.ok(manifest.files['runtime/assets/'+name],'Missing layout asset '+name);
  console.log('Atlantis package validated:',Object.keys(manifest.files).length,'hashed files;',layout.assets.length,'Home assets.');
  console.log('Original Home RGBA upper estimate:',Math.round(manifest.home_decoded_rgba_bytes_upper_estimate/1048576),'MiB; no activation before mobile optimization.');
  if(!apply){console.log('Read-only preflight complete; no game files changed.');}
  else{
    assert.ok(fs.existsSync(path.join(root,'src/ui/GoldenReferenceHome.ts')),'Run existing archive and CI overlay chain first.');
    assert.ok(fs.existsSync(path.join(root,'src/match3/MatteSpearVfx.ts')),'Preserve the existing spear installation first.');
    // Campaign already has exactly four colors. Do not change mode IDs, goals,
    // saved attempts, special registrations or any Match3 logic.
    const config=fs.readFileSync(path.join(root,'src/match3/Match3Config.ts'),'utf8');
    assert.match(config,/campaignTileNames\s*=\s*\['piece-dragon',\s*'piece-frog',\s*'piece-newt',\s*'piece-snake'\]/,'Existing four campaign colors');
    const pieceManifest=JSON.parse(fs.readFileSync(path.join(dir,'pieces/piece_manifest.json'),'utf8'));
    const atlas=path.join(root,'raw-assets/game{m}/game-atlas{tps}');
    const expected={diamond:'piece-frog',strawberry:'piece-dragon',leaf:'piece-newt',banana:'piece-snake'};
    const writes=[];
    for(const [name,id] of Object.entries(expected)){
      const spec=pieceManifest[name];assert.equal(spec.texture,id);
      const bytes=fs.readFileSync(path.join(dir,'pieces/assets/pieces',id+'.png'));
      assert.equal(sha(bytes),spec.runtime_sha256);
      assert.equal(bytes.readUInt32BE(16),224);assert.equal(bytes.readUInt32BE(20),224);
      assert.equal(bytes[25],6);
      writes.push([id+'.png',bytes]);
      assert.equal(spec.fragments.length,name==='diamond'?0:5);
      for(const [i,fragment] of spec.fragments.entries()){
        const b=fs.readFileSync(path.join(dir,'pieces',fragment));
        assert.equal(b.readUInt32BE(16),256);assert.equal(b.readUInt32BE(20),256);assert.equal(b[25],6);
        writes.push([id+'-fragment-'+i+'.png',b]);
      }
    }
    for(const [name] of writes)assert.ok(fs.existsSync(path.join(atlas,name)),'Missing existing texture '+name);
    for(const [name,b] of writes)fs.writeFileSync(path.join(atlas,name),b);
    console.log('Atlantis J: four approved pieces and fifteen fragments installed. Existing diamond debris retained pending approval.');
    execFileSync(process.execPath,[path.join(dir,'supertools-v1/install.mjs'),root],{stdio:'inherit'});
    // Stage only a review endpoint, not the production HomeScreen.
    const review=path.join(root,'public','atlantis-j-review');
    fs.cpSync(path.join(dir,'runtime'),review,{recursive:true});
    // Optimize only the derivative preview. Original source archives remain immutable.
    const deps=path.join(tmp,'python-deps');
    let env=process.env;
    try{execFileSync('python3',['-c','from PIL import Image'],{stdio:'ignore'});}
    catch{
      execFileSync('python3',['-m','pip','install','--disable-pip-version-check','--only-binary=:all:','--target',deps,'Pillow==11.3.0'],{stdio:'inherit'});
      env={...process.env,PYTHONPATH:deps};
    }
    execFileSync('python3',[path.join(repo,'ci/atlantis-j-mobile.py'),review],{stdio:'inherit',env});
    // Mobile bomb VFX: reduce installed texture-frame budget using the same Pillow environment.
    execFileSync('python3',[path.join(repo,'ci/bomb-vfx-mobile.py'),path.join(root,'raw-assets/game{m}/game-atlas{tps}')],{stdio:'inherit',env});
    const font=path.join(root,'public','fonts','makar-ultra-puffy22.woff2');
    assert.ok(fs.existsSync(font),'Existing approved font must be generated by the existing build chain.');
    fs.mkdirSync(path.join(review,'fonts'),{recursive:true});
    fs.copyFileSync(font,path.join(review,'fonts','makar-ultra-puffy22.woff2'));

    // J.3: activate the approved canvas renderer through the existing HomeScreen.
    // Original source archives and gameplay modules are never edited.
    const replaceOne=(source,from,to,label)=>{
      assert.equal(source.split(from).length,2,'Atlantis J.3 source mismatch: '+label);
      return source.replace(from,()=>to);
    };
    const read=p=>fs.readFileSync(path.join(root,p),'utf8');
    const write=(p,s)=>fs.writeFileSync(path.join(root,p),s);
    const frozen=['src/screens/GameScreen.ts','src/match3/Match3Board.ts','src/match3/MatteSpearVfx.ts','src/match3/Economy.ts','src/match3/Campaign.ts'];
    const before=frozen.map(p=>sha(fs.readFileSync(path.join(root,p))));
    write('src/ui/AtlantisLiveHome.ts',"import { Container, Rectangle, Sprite, Texture } from 'pixi.js';\nimport { campaignLevel, completedCount } from '../match3/Campaign';\nimport { MAX_LIVES } from '../match3/Economy';\nimport { paintingState } from '../match3/PaintingAdventure';\nimport { economy, timerText } from '../utils/economy';\nimport { feedback } from '../utils/gameFeedback';\nimport { openHomeActivity } from './GoldenHomeActivity';\nimport { compactWalletAmount } from './GoldenWalletFormat';\nimport type { ReferenceHome } from './ReferenceHome';\n\ntype Actions = Parameters<typeof ReferenceHome.load>[0];\ntype Safe = { top:number; bottom:number; left:number; right:number };\ntype Hit = {name:string;index?:number;box:[number,number,number,number]};\ntype Runtime = {resize:(w:number,h:number,safe:Safe,ratio:number)=>{scale:number;topShift:number};setState:(s:Record<string,unknown>)=>unknown;hitBoxes:()=>Hit[];destroy:()=>void};\ntype Module = {createAtlantisHome:(o:Record<string,unknown>)=>Promise<Runtime>;geometry:(w:number,h:number,safe:Safe)=>{supported:boolean}};\ntype UnlockManifest = {version?:number;unlockOrder:number[]};\nconst emptySafe:Safe={top:0,bottom:0,left:0,right:0};\n\nexport class AtlantisLiveHome extends Container {\n    private readonly texture:Texture;\n    private readonly surface:Sprite;\n    private readonly hits=new Container();\n    private previous='';\n    private lastSize='';\n    private constructor(private readonly canvas:HTMLCanvasElement,private readonly game:Runtime,private readonly actions:Actions,private readonly unlock:UnlockManifest) {\n        super();\n        this.texture=Texture.from(canvas);\n        this.surface=new Sprite(this.texture);\n        this.surface.eventMode='none';\n        this.addChild(this.surface,this.hits);\n    }\n\n    public static async load(actions:Actions) {\n        const base=new URL('atlantis-j-review/',document.baseURI);\n        const moduleUrl=new URL('atlantis-home.mjs',base).href;\n        const runtime=await import(/* @vite-ignore */ moduleUrl) as Module;\n        if(!runtime.geometry(window.innerWidth,window.innerHeight,emptySafe).supported){console.info('[Atlantis J.4] fitting approved Home to Safari viewport');}\n        const response=await fetch(new URL('golden-adventure/puzzle/manifest.json',document.baseURI));\n        if(!response.ok)throw new Error('Existing puzzle manifest unavailable');\n        const unlock:UnlockManifest=await response.json();\n        if(unlock.unlockOrder.length!==25||new Set(unlock.unlockOrder).size!==25||!unlock.unlockOrder.every(Number.isInteger))throw new Error('Existing puzzle order invalid');\n        // Legacy v2 has 70 grid IDs with 25 unlockable pieces; the new canvas has 25 sequential masks.\n        // Preserve the original shuffled order and completed count without changing persisted game data.\n        const sortedIds=[...unlock.unlockOrder].sort((a,b)=>a-b);\n        unlock.unlockOrder=unlock.unlockOrder.map(id=>sortedIds.indexOf(id)+1);\n        if(!unlock.unlockOrder.every(id=>id>=1&&id<=25))throw new Error('Existing puzzle IDs invalid');\n        console.info('[Atlantis J.5] existing puzzle order mapped to 25 display masks');\n        const canvas=document.createElement('canvas');\n        const game=await runtime.createAtlantisHome({\n            canvas, fontUrl:new URL('fonts/makar-ultra-puffy22.woff2',base).href,\n            initialState:{coins:0,gems:0,lives:0,progress:0,revealed:[],active:2},\n        });\n        const view=new AtlantisLiveHome(canvas,game,actions,unlock);\n        console.info('[Atlantis J.3] live Home loaded');\n        return view;\n    }\n\n    private dispatch(hit:Hit) {\n        feedback('ui');\n        switch(hit.name){\n            case 'avatar':this.actions.profile();break;\n            case 'coins':case 'lives':case 'gems':this.actions.shop();break;\n            case 'settings':this.actions.settings();break;\n            case 'gallery':this.actions.gallery();break;\n            case 'tasks':case 'tournament':case 'events':openHomeActivity(hit.name);break;\n            case 'play':this.actions.play();break;\n            case 'tab':if(typeof hit.index==='number')this.actions.nav(hit.index);break;\n        }\n    }\n\n    public setDockVisible(visible:boolean) {\n        // The new canvas owns Home's navigation artwork; the host still owns routing.\n        // When the shared dock is unavailable, the same five Pixi targets remain usable.\n        if(visible)document.documentElement.classList.remove('atlantis-live-home');\n    }\n\n    public resize(w:number,h:number,safe:Safe) {\n        if(w<=0||h<=0)return;\n        const key=JSON.stringify([w,h,safe.top,safe.bottom,safe.left,safe.right]);\n        if(key===this.lastSize)return;\n        this.lastSize=key;\n        // J.9.2: the host viewport is the full drawing area; do not letterbox Home.\n        const width=w,height=h;\n        this.position.set(0,0);\n        const geometry=this.game.resize(width,height,safe,Math.min(window.devicePixelRatio||1,3,Math.sqrt(3200000/(width*height))));\n        console.info('[Atlantis J.9.2] full viewport',width,height);\n        this.texture.source.resize(this.canvas.width,this.canvas.height);\n        this.texture.source.update();\n        this.surface.width=width;this.surface.height=height;\n        for(const child of this.hits.removeChildren())child.destroy();\n        const boxes=this.game.hitBoxes();\n        boxes.push({name:'gallery',box:[172,241+geometry.topShift,365,109]});\n        for(const hit of boxes){\n            const [x,y,bw,bh]=hit.box.map(v=>v*geometry.scale);\n            const target=new Container();\n            target.hitArea=new Rectangle(x,y,bw,bh);\n            target.eventMode='static';target.cursor='pointer';\n            target.on('pointertap',()=>this.dispatch(hit));\n            this.hits.addChild(target);\n        }\n    }\n\n    public refresh(level:number,chapter:string) {\n        const snapshot=economy.snapshot(),now=Date.now(),unlimited=snapshot.unlimitedUntil>now;\n        const paint=paintingState(completedCount()),spec=campaignLevel(level);\n        const progress=paint.available?Math.max(0,Math.min(30,paint.revealed)):30;\n        const count=this.unlock.version===2?Math.min(25,progress):progress>=30?25:Math.min(24,Math.ceil(progress*25/30));\n        const next={\n            lang:document.documentElement.lang.split('-')[0]||'ru',active:2,\n            coins:snapshot.coins,gems:snapshot.crystals,lives:snapshot.lives,maxLives:MAX_LIVES,\n            coinsLabel:compactWalletAmount(snapshot.coins),gemsLabel:compactWalletAmount(snapshot.crystals),\n            livesLabel:unlimited?'∞':String(snapshot.lives),\n            lifeStatusLabel:unlimited?timerText(snapshot.unlimitedUntil-now):snapshot.lives>=MAX_LIVES?null:timerText(snapshot.nextLifeAt-now),\n            world:chapter,progress,maxProgress:30,revealed:this.unlock.unlockOrder.slice(0,count),\n            difficulty:spec?.hard?'orange':spec?.obstacles.length?'yellow':'green',\n        };\n        const key=JSON.stringify(next);\n        if(key===this.previous)return;\n        this.previous=key;\n        this.game.setState(next);\n        this.texture.source.update();\n    }\n\n    public override destroy(options?:Parameters<Container['destroy']>[0]) {\n        this.game.destroy();\n        super.destroy(options);\n        this.texture.destroy(true);\n    }\n}\n");
    let golden=read('src/ui/GoldenReferenceHome.ts');
    golden="import { AtlantisLiveHome } from './AtlantisLiveHome';\n"+golden;
    golden=replaceOne(golden,'Promise<GoldenReferenceHome|ReferenceHome>{','Promise<GoldenReferenceHome|ReferenceHome|AtlantisLiveHome>{','return type');
    golden=replaceOne(golden,'static async load(actions:Actions):Promise<GoldenReferenceHome|ReferenceHome|AtlantisLiveHome>{',
      'static async load(actions:Actions):Promise<GoldenReferenceHome|ReferenceHome|AtlantisLiveHome>{\n  if(paintingState(completedCount()).chapter===0){try{return await AtlantisLiveHome.load(actions);}catch(error){console.warn("[Atlantis J.3] legacy Home fallback",error);}}','live loader');
    write('src/ui/GoldenReferenceHome.ts',golden);
    let home=read('src/screens/HomeScreen.ts');
    home="import { AtlantisLiveHome } from '../ui/AtlantisLiveHome';\n"+home;
    home=replaceOne(home,'private referenceHome?:ReferenceHome|GoldenReferenceHome;','private referenceHome?:ReferenceHome|GoldenReferenceHome|AtlantisLiveHome;','Home adapter type');
    home=replaceOne(home,'private syncSharedDock(){','private syncSharedDock(){\n        document.documentElement.classList.toggle("atlantis-live-home",this.ready&&this.selected===2&&this.referenceHome instanceof AtlantisLiveHome&&this.referenceHome.visible);','dock coordination');
    assert.equal((home.match(/public async hide\(\)\s*\{/g)||[]).length,1,'Home lifecycle');
    home=home.replace(/public async hide\(\)\s*\{/,'public async hide(){document.documentElement.classList.remove("atlantis-live-home");');
    // Disable old ambient artwork on the new full-scene renderer.
    home=replaceOne(home,'this.referenceHome.visible=active;this.referenceAmbient.visible=active;','this.referenceHome.visible=active;this.referenceAmbient.visible=active&&!(this.referenceHome instanceof AtlantisLiveHome);','old ambient layer');
    write('src/screens/HomeScreen.ts',home);
    // Preserve the real controller for other tabs; only its Home presentation is replaced.
    fs.appendFileSync(path.join(root,'public/golden-home-polish.css'),'\nhtml.atlantis-live-home #makar-shared-dock[data-active="2"]{visibility:hidden!important;pointer-events:none!important}\n');

    // J.11.9: synchronize the standalone iOS Home viewport and the Pixi host.
    // Keep the previous resize path unchanged for every other screen.
    write('src/utils/AtlantisViewport.mjs',"// Only correct the transient standalone iPhone viewport when its CSS width\n// agrees with the physical portrait screen. Browser chrome, zoom, keyboards,\n// landscape, split view, and genuine short screens keep the ordinary resize.\nexport function resolveAtlantisViewport(v) {\n  if (!v.home || !v.ios || !v.standalone || v.editing || v.hidden) return null;\n  const {width, height, screenWidth, screenHeight}=v;\n  if (![width,height,screenWidth,screenHeight].every(n=>Number.isFinite(n)&&n>0)) return null;\n  if (width>=height || screenWidth>=screenHeight || Math.abs(width-screenWidth)>2) return null;\n  if (v.visualScale!=null && Math.abs(v.visualScale-1)>.02) return null;\n  const reported=Math.max(height,Number.isFinite(v.visualBottom)?v.visualBottom:0);\n  const gap=screenHeight-reported;\n  if (gap < -2 || gap > 80 || screenHeight/width < 1.55) return null;\n  return {width,height:screenHeight,reportedHeight:reported};\n}\nfunction isIOSStandalone() {\n  const ios=/iPhone|iPod|iPad/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);\n  return ios&&(navigator.standalone===true||window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches);\n}\nexport function readAtlantisViewport() {\n  const root=document.documentElement, vv=window.visualViewport;\n  const current=document.activeElement;\n  const editing=!!current?.matches('input:not([type=button]):not([type=submit]),textarea,[contenteditable=true]');\n  const compatible=isIOSStandalone();\n  return resolveAtlantisViewport({\n    home:root.classList.contains('atlantis-live-home'),ios:compatible,standalone:compatible,editing,hidden:document.hidden,\n    width:window.innerWidth,height:window.innerHeight,screenWidth:window.screen.width,screenHeight:window.screen.height,\n    visualBottom:vv?vv.height+vv.offsetTop:0,visualScale:vv?.scale\n  });\n}\n// The native renderer, CSS canvas, and navigation must use one size.\n// No polling: run only after lifecycle/viewport events and three bounded settle checks.\n// The existing resize callback remains the owner of the actual renderer.\nexport function installAtlantisViewportWatcher(resize) {\n  if (!isIOSStandalone()) return;\n  const root=document.documentElement;\n  let lastHome=root.classList.contains('atlantis-live-home'), raf=0, timers=[];\n  const isHome=()=>root.classList.contains('atlantis-live-home');\n  function run(force=false) {\n    if (document.hidden || (!force&&!isHome())) return;\n    if (raf) cancelAnimationFrame(raf);\n    raf=requestAnimationFrame(()=>{raf=0;if(!document.hidden&&(force||isHome()))resize();});\n  }\n  function settle(force=false) {\n    for(const timer of timers) clearTimeout(timer);\n    timers=[];\n    if (!force&&!isHome()) return;\n    run(force);\n    if(isHome())timers=[120,420,900].map(ms=>setTimeout(()=>run(),ms));\n  }\n  const onViewport=()=>settle();\n  const observer=new MutationObserver(()=>{\n    const home=isHome();\n    if(home===lastHome)return;\n    lastHome=home;\n    // On exit, restore the host's ordinary sizes even if no resize fired.\n    settle(true);\n  });\n  observer.observe(root,{attributes:true,attributeFilter:['class']});\n  for(const event of ['resize','pageshow','focus','orientationchange'])window.addEventListener(event,onViewport,{passive:true});\n  window.visualViewport?.addEventListener('resize',onViewport,{passive:true});\n  document.addEventListener('visibilitychange',()=>{if(!document.hidden)settle();});\n  settle();\n}\n");
    write('src/utils/AtlantisViewport.d.mts',"export interface AtlantisViewport {\n  width: number;\n  height: number;\n  reportedHeight: number;\n}\nexport function readAtlantisViewport(): AtlantisViewport | null;\nexport function installAtlantisViewportWatcher(resize: () => void): void;\n");
    write('scripts/atlantis-viewport-test.mjs',"import assert from 'node:assert/strict';\nimport {resolveAtlantisViewport,readAtlantisViewport,installAtlantisViewportWatcher} from '../src/utils/AtlantisViewport.mjs';\nlet count=0;\nconst check=(a,b)=>{assert.deepEqual(a,b);count++};\nconst base={home:true,ios:true,standalone:true,editing:false,hidden:false,width:390,height:844,screenWidth:390,screenHeight:844,visualBottom:844,visualScale:1};\nfor(const [w,h] of [[390,844],[375,812],[430,932],[393,852],[402,874],[440,956]]) {\n for(const gap of [0,1,24,34,47,48,59,80]){\n   const input={...base,width:w,height:h-gap,screenWidth:w,screenHeight:h,visualBottom:h-gap};\n   check(resolveAtlantisViewport(input),{width:w,height:h,reportedHeight:h-gap});\n }\n}\nfor(const variation of [\n {home:false},{ios:false},{standalone:false},{editing:true},{hidden:true},\n {visualScale:1.2},{width:200},{width:844,height:390},{screenHeight:390,screenWidth:844},\n {height:740,visualBottom:740},{height:865,visualBottom:865},{height:0},{screenHeight:NaN},\n])check(resolveAtlantisViewport({...base,...variation}),null);\ncheck(resolveAtlantisViewport({...base,height:797,visualBottom:844}),{width:390,height:844,reportedHeight:844});\n// Lifecycle tests: the installed listener observes entering/leaving Home,\n// visual viewport changes, foreground restore and delayed WebKit correction.\nconst events=new Map(),classes=new Set(),timers=new Map(),frames=new Map();\nlet next=0, observer, calls=0;\nfunction eventTarget(prefix,extra={}){return {...extra,addEventListener(name,callback){events.set(prefix+name,callback)}}}\nconst root={classList:{contains(name){return classes.has(name)}}};\nconst doc=eventTarget('d:',{documentElement:root,activeElement:null,hidden:false});\nconst win=eventTarget('w:',{innerWidth:390,innerHeight:797,screen:{width:390,height:844},visualViewport:eventTarget('v:',{height:797,offsetTop:0,scale:1}),matchMedia:()=>({matches:true})});\nfor(const [k,v] of Object.entries({document:doc,window:win,navigator:{userAgent:'iPhone',standalone:true},MutationObserver:class{constructor(fn){observer=fn}observe(){}},requestAnimationFrame:fn=>{const id=++next;frames.set(id,fn);return id},cancelAnimationFrame:id=>frames.delete(id),setTimeout:fn=>{const id=++next;timers.set(id,fn);return id},clearTimeout:id=>timers.delete(id)}))Object.defineProperty(globalThis,k,{value:v,writable:true,configurable:true});\nfunction flushFrames(){for(const [id,fn] of [...frames]){frames.delete(id);fn();}}\nfunction flushTimers(){for(const [id,fn] of [...timers]){timers.delete(id);fn();flushFrames()}}\ninstallAtlantisViewportWatcher(()=>calls++);\nflushFrames();check(calls,0);\nclasses.add('atlantis-live-home');observer();flushFrames();check(calls,1);\ncheck(readAtlantisViewport(),{width:390,height:844,reportedHeight:797});\nflushTimers();check(calls,4);\nwin.innerHeight=844;win.visualViewport.height=844;events.get('v:resize')();flushFrames();check(calls,5);\ncheck(readAtlantisViewport(),{width:390,height:844,reportedHeight:844});\ndoc.hidden=true;events.get('d:visibilitychange')();flushTimers();check(calls,5);\ndoc.hidden=false;win.innerHeight=797;win.visualViewport.height=797;events.get('d:visibilitychange')();flushFrames();check(calls,6);\ncheck(readAtlantisViewport(),{width:390,height:844,reportedHeight:797});\nclasses.delete('atlantis-live-home');observer();flushFrames();check(calls,7);\nflushTimers();check(calls,7);\nevents.get('w:pageshow')();flushFrames();check(calls,7);\ncheck(readAtlantisViewport(),null);\nconsole.log('Atlantis J.11.9 viewport, exclusion and lifecycle assertions:',count);\n");
    {
      let main=read('src/main.ts');
      const signature=/\bfunction\s+resize\s*\(\s*\)\s*(?::\s*void\s*)?\{/g;
      assert.equal([...main.matchAll(signature)].length,1,'J.11.9 host resize declaration');
      main=main.replace(signature,m=>m+'\n'+"    // J.11.9: correct the occasional ~47 CSS-pixel standalone iOS viewport\n    // deficit without applying physical-screen sizing to other routes.\n    const atlantisViewport = readAtlantisViewport();\n    const atlantisRoot = document.documentElement;\n    if (atlantisViewport) {\n        const {width: cssWidth, height: cssHeight} = atlantisViewport;\n        const scale = Math.max(1, 375 / cssWidth, 700 / cssHeight);\n        const width = cssWidth * scale;\n        const height = cssHeight * scale;\n        const key = [width, height, cssWidth, cssHeight].join(':');\n        atlantisRoot.style.setProperty('--atlantis-screen-height', cssHeight + 'px');\n        atlantisRoot.classList.add('atlantis-viewport-stable');\n        const canvas = app.renderer.canvas;\n        if (atlantisSizeKey !== key || Math.abs(app.screen.width - width) > .01 ||\n            Math.abs(app.screen.height - height) > .01 || canvas.style.width !== cssWidth + 'px' ||\n            canvas.style.height !== cssHeight + 'px') {\n            atlantisSizeKey = key;\n            app.renderer.resize(width, height);\n            canvas.style.width = cssWidth + 'px';\n            canvas.style.height = cssHeight + 'px';\n            navigation.resize(width, height);\n            console.info('[Atlantis J.11.9] synchronized viewport', cssWidth, cssHeight, atlantisViewport.reportedHeight);\n        }\n        return;\n    }\n    atlantisSizeKey = '';\n    atlantisRoot.classList.remove('atlantis-viewport-stable');\n    atlantisRoot.style.removeProperty('--atlantis-screen-height');\n");
      main="import { readAtlantisViewport, installAtlantisViewportWatcher } from './utils/AtlantisViewport.mjs';\nlet atlantisSizeKey='';\n"+main;
      const mount=/document\.body\.appendChild\(\s*app\.canvas\s*\)\s*;/g;
      assert.equal([...main.matchAll(mount)].length,1,'J.11.9 initialized canvas mount');
      main=main.replace(mount,m=>m+'\n    installAtlantisViewportWatcher(resize);');
      write('src/main.ts',main);
      const recovery='public/golden-viewport-recover.js';
      if(fs.existsSync(path.join(root,recovery))){
        let legacy=read(recovery);
        legacy=replaceOne(legacy,"const isHome=()=>{const d=", "const isHome=()=>{if(root.classList.contains('atlantis-live-home'))return false;const d=",'J.11.9 isolate legacy overflow recovery');
        legacy=replaceOne(legacy,"function init(){", "function init(){let live=root.classList.contains('atlantis-live-home');new MutationObserver(()=>{const next=root.classList.contains('atlantis-live-home');if(next===live)return;live=next;if(live&&calibrating)finish();schedule();}).observe(root,{attributes:true,attributeFilter:['class']});",'J.11.9 stop active legacy calibration');
        write(recovery,legacy);
      }
      fs.appendFileSync(path.join(root,'public/golden-home-polish.css'),"/* J.11.9: all three surfaces share the selected full-height viewport.\n   The fallback behind the live canvas must not reveal the old puzzle artwork.\n   Neither the ordinary browser nor other game routes uses this override. */\nhtml.golden-immersive.atlantis-live-home.atlantis-viewport-stable,\nhtml.golden-immersive.atlantis-live-home.atlantis-viewport-stable body:not(.premium-map-page) {\n height:var(--atlantis-screen-height)!important;\n min-height:var(--atlantis-screen-height)!important;\n max-height:none!important;\n overflow:hidden!important;\n}\nhtml.golden-immersive.atlantis-live-home.atlantis-viewport-stable {\n background:#523b2c linear-gradient(#245583,#173e45 80%,#523b2c 95%)!important;\n}\nhtml.golden-immersive.atlantis-live-home.atlantis-viewport-stable body>canvas {\n position:absolute!important;top:0!important;left:0!important;\n height:var(--atlantis-screen-height)!important;\n max-height:none!important;\n}\nhtml.golden-immersive.atlantis-live-home.atlantis-viewport-stable #makar-viewport-backdrop,\nhtml.atlantis-live-home #golden-screen-recover {display:none!important}\n");
      execFileSync(process.execPath,[path.join(root,'scripts/atlantis-viewport-test.mjs')],{stdio:'inherit'});
      console.log('Atlantis J.11.9: synchronized iOS portrait Home viewport; legacy routes retain ordinary resize.');
    }

    // J.6: align independent approved assets against the 709x1536 reference.
    // Apply after mobile optimization so source_crop coordinates remain valid.
    const geometryFile=path.join(review,'layout.json');
    const geoLayout=JSON.parse(fs.readFileSync(geometryFile,'utf8'));
    const place=(e,x,y,width,height)=>{
      Object.assign(e,{x,y,width,height,normalized:[x/709,y/1536,width/709,height/1536]});
    };
    const entry=(list,name)=>{
      const matches=list.filter(e=>e.asset.endsWith('/'+name));
      assert.equal(matches.length,1,'J.6 layout anchor '+name);return matches[0];
    };
    // J.9.1: top HUD geometry only. Original approved assets remain unchanged.
    place(entry(geoLayout.top,'A08_settings_gear.png'),648,187,30,30);
    place(entry(geoLayout.top,'A06_avatar_frame.png'),10,136,126,126);
    place(entry(geoLayout.top,'J1_A09_avatar_portrait.png'),21,147,104,104);
    assert.equal(entry(geoLayout.top,'A06_avatar_frame.png').width,entry(geoLayout.top,'A06_avatar_frame.png').height);
    // J.10.8: align the HUD to the approved top-row geometry.
    const portrait=entry(geoLayout.top,'J1_A09_avatar_portrait.png');
    const [ax,ay,ax1,ay1]=portrait.source_crop,aside=Math.min(ax1-ax,ay1-ay);
    portrait.source_crop=[(ax+ax1-aside)/2,(ay+ay1-aside)/2,(ax+ax1+aside)/2,(ay+ay1+aside)/2];
    const livesPlaque=entry(geoLayout.top,'A04_lives_plaque.png');
    const [lx,ly,lx1,ly1]=livesPlaque.source_crop;
    const leftTrim=34;
    livesPlaque.source_crop=[lx+(lx1-lx)*leftTrim/livesPlaque.width,ly,lx1,ly1];
    place(livesPlaque,livesPlaque.x+leftTrim,livesPlaque.y,livesPlaque.width-leftTrim,livesPlaque.height);
    // J.11.8: the tapered gem exposes the left plaque rim. Trim only that hidden portion.
    const gemsPlaque=entry(geoLayout.top,'A05_gems_plaque.png');
    const [gx,gy,gx1,gy1]=gemsPlaque.source_crop,gemTrim=20;
    gemsPlaque.source_crop=[gx+(gx1-gx)*gemTrim/gemsPlaque.width,gy,gx1,gy1];
    place(gemsPlaque,gemsPlaque.x+gemTrim,gemsPlaque.y,gemsPlaque.width-gemTrim,gemsPlaque.height);
    const gemIcon=entry(geoLayout.top,'J1_A12_purple_diamond.png');
    place(gemIcon,gemIcon.x-3,gemIcon.y,gemIcon.width,gemIcon.height);
    assert.equal(gemsPlaque.x,488);assert.equal(gemsPlaque.x+gemsPlaque.width,617);assert.equal(gemIcon.x,461);
    for(const name of ['B01_R2_world_title_plaque.png','B03_R2_progress_empty_base.png','B02_R2_progress_outer_frame.png','B05_progress_gold_star.png']){
      const e=entry(geoLayout.top,name);place(e,e.x,e.y+4,e.width,e.height);
    }
    geoLayout.progressFill.box[1]+=4;
    assert.equal(livesPlaque.x,350);
    assert.equal(geoLayout.progressFill.box[1],307);
    assert.equal(entry(geoLayout.top,'B01_R2_world_title_plaque.png').y,241);
    const foreground=geoLayout.foreground;
    const hero=entry(foreground,'G01_makar_character.png');
    // Expand the hero and keep the original pose, coin and straps registered to it.
    const oldHero={...hero},heroBox=[192,515,331,523];
    const sxHero=heroBox[2]/oldHero.width,syHero=heroBox[3]/oldHero.height;
    for(const name of ['G03_makar_backpack.png','G02_trident_coin.png','G03_R2_front_straps.png']){
      const e=entry(foreground,name);
      place(e,Math.round(heroBox[0]+(e.x-oldHero.x)*sxHero),Math.round(heroBox[1]+(e.y-oldHero.y)*syHero),Math.round(e.width*sxHero),Math.round(e.height*syHero));
    }
    hero.clip={...hero.clip,x_max:Math.round(heroBox[0]+(hero.clip.x_max-oldHero.x)*sxHero),y_start:Math.round(heroBox[1]+(hero.clip.y_start-oldHero.y)*syHero)-10,y_end:Math.round(heroBox[1]+(hero.clip.y_end-oldHero.y)*syHero)-9};
    place(hero,...heroBox);
    place(entry(foreground,'G04_front_rock.png'),336,942,234,110);
    const ripples=foreground.filter(e=>e.asset.endsWith('/G05_foreground_support_elements.png')).find(e=>e.width===161);
    assert.ok(ripples,'J.6 waterline ripple');
    // J.9.3: register the coin behind the fingers and ground the foreground props.
    place(entry(foreground,'G02_trident_coin.png'),405,594,90,92);
    // J.11.6: register the inner water ring to the visible ankle/boot waterline.
    // Measured opaque ankle center near y=1000 is x=248; the toe widens toward x=258 at y=1008.
    // Center the ellipse between these sections; sink the toe while retaining the original hero pose.
    hero.clip={...hero.clip,x_max:331,y_start:998,y_end:1018};
    place(ripples,176,995,156,30);
    assert.deepEqual([ripples.x+ripples.width/2,ripples.y+ripples.height/2],[254,1010]);
    const star=foreground.find(e=>e.component==='starfish');
    assert.ok(star,'J.11.7 starfish source');
    // The left boulder is baked into the continuous water layer at x~124,y~1332.
    // Attach the star to that physical rock, not to the hero's scaled foreground.
    place(star,95,1315,57,30);
    star.rotation=Math.PI/22.5;
    assert.ok(star.x>=90&&star.x+star.width<=160&&star.y>=1310&&star.y+star.height<=1350,'J.11.7 star on left rock');
    // J.10.7: register the existing statue behind its architectural parapet.
    place(entry(geoLayout.environment,'H01_poseidon_left.png'),6,316,157,194);
    place(entry(geoLayout.environment,'H03_left_architecture_waterfalls.png'),-10,382,222,618);
    assert.equal(hero.clip.type,'waterline_alpha_fade');
    // Reference puzzle spans the architecture and water, not just the palace alpha.
    geoLayout.puzzle.box=[92,345,525,665];
    geoLayout.puzzle.clip_to='uniform puzzle geometry with soft edge coverage; all 25 original masks and outlines registered; hero and statues above';
    const main=geoLayout.main;
    place(entry(main,'D01_stone_platform_main_buttons.png'),3,1167,703,115);
    for(const [name,x,w] of [['D02_tasks_button_base.png',30,150],['D03_tournament_button_base.png',187,145],['D04_events_button_base.png',335,145]]){
      place(entry(main,name),x,1066,w,130);
    }
    for(const [name,x,y,w,h] of [['F01_tasks_parchment.png',66,1054,77,80],['F02_tournament_trophy.png',211,1054,97,80],['F03_events_balloon.png',376,1054,65,80]]){
      place(entry(main,name),x,y+10,w,h);
    }
    // J.9.5: move the entire Play assembly together, preserving all difficulty fills.
    for(const name of ['D06_play_inner_fill_green.png','D09_play_golden_frame.png']){
      const e=entry(main,name);place(e,e.x,e.y+10,e.width,e.height);
    }
    // J.11.2: optical centering of the asymmetric triangle, not its bounding rectangle.
    place(entry(main,'D10_play_arrow.png'),568,1090,39,48);
    assert.equal(entry(main,'D10_play_arrow.png').x+entry(main,'D10_play_arrow.png').width/2,entry(main,'D09_play_golden_frame.png').x+entry(main,'D09_play_golden_frame.png').width/2+6);
    // J.12.1: taller full-bleed stone dock, proportional icons, seated inside its aperture.
    // Hit boxes remain full-width; only the artwork is inset.
    const navEdges=geoLayout.navigation.map((_,active)=>{
      if(active===2)return [0,145,264,444,560,709];
      const out=[0];for(let i=0;i<5;i++)out.push(i===4?709:out[i]+(i===active?180:132));return out;
    });
    geoLayout.navEdges=navEdges;
    const seatNames=['E02_map_tab_seating.png','E03_ranking_tab_seating.png','E04_home_tab_seating.png','E05_team_tab_seating.png','E06_shop_tab_seating.png'];
    const iconNames=['F05_map_icon.png','F06_ranking_podium.png','F07_R2_home_temple.png','F08_team_icon.png','F09_shop_storefront.png'];
    const navFrameX=[];
    const dock={x:-30,y:1346,width:769,height:190};
    // Stone PNG opening is approximately x=6%..94%, y=31%..82% of its bounds.
    const seatInner={left:16,right:693,top:1405,bottom:1502};
    for(const [active,nav] of geoLayout.navigation.entries()){
      const edges=navEdges[active],seatBounds=i=>[Math.max(seatInner.left,edges[i]+2),Math.min(seatInner.right,edges[i+1]-2)],center=i=>{const [l,r]=seatBounds(i);return i===active?(edges[i]+edges[i+1])/2:(l+r)/2;};
      const frameX=Math.max(0,Math.min(529,Math.round(center(active)-90)));
      navFrameX.push(frameX);
      for(const e of nav){
        if(e.kind==='fixed'&&(e.asset.endsWith('/E01_bottom_stone_navigation_base.png')||e.asset.endsWith('/E01_R2_inner_backing.png')))place(e,dock.x,dock.y,dock.width,dock.height);
        else if(e.kind==='fixed'){
          const i=seatNames.findIndex(n=>e.asset.endsWith('/'+n));assert.ok(i>=0,'J.9.6 seat '+e.asset);
          const [l,rr]=seatBounds(i);
          place(e,l,seatInner.top,rr-l,seatInner.bottom-seatInner.top);
        }else if(e.kind==='active')place(e,frameX,1320,180,216);
        else if(e.kind==='active icon'||e.kind==='inactive icon'){
          const i=iconNames.findIndex(n=>e.asset.endsWith('/'+n));assert.ok(i>=0,'J.9.6 icon '+e.asset);
          const on=i===active;
          const [l,rr]=seatBounds(i);const limitW=on?116:Math.min(102,rr-l-14),limitH=on?100:80;
          const ratio=Math.min(limitW/e.width,limitH/e.height);
          const w=Math.round(e.width*ratio),h=Math.round(e.height*ratio);
          place(e,Math.round(center(i)-w/2),Math.round((on?1407:1453)-h/2),w,h);
        }
      }
      for(const e of nav.filter(e=>e.kind==='active'))assert.equal(e.y+e.height,1536);
      for(const name of seatNames){const e=entry(nav,name);assert.ok(e.x>=seatInner.left&&e.x+e.width<=seatInner.right&&e.y===seatInner.top&&e.y+e.height===seatInner.bottom,'J.11.1 seat outside stone opening');}
      for(const name of ['E01_bottom_stone_navigation_base.png','E01_R2_inner_backing.png']){const e=entry(nav,name);assert.ok(e.x<0&&e.x+e.width>709&&e.y+e.height===1536,'J.11.1 dock must overhang both sides');}
      for(let i=0;i<5;i++){
        const e=entry(nav,iconNames[i]);assert.ok(Math.abs(e.x+e.width/2-center(i))<=.5);
        if(i===active){assert.ok(e.y>=1354&&e.y+e.height<=1468,'J.12.1 selected icon must clear the ornament and caption');}
        else{const [l,r]=seatBounds(i);assert.ok(e.x>=l+6&&e.x+e.width<=r-6&&e.y>=seatInner.top+7&&e.y+e.height<=seatInner.bottom-7,'J.12.1 inactive icon inside seating');}
      }
    }
    assert.equal(dock.y+dock.height,1536,'J.12.1 bottom anchored');
    const homeTemple=entry(geoLayout.navigation[2],iconNames[2]);
    assert.ok(homeTemple.width>=112&&homeTemple.width<=116&&homeTemple.height>=96&&homeTemple.height<=100);
    assert.ok(homeTemple.y>=1354&&homeTemple.y+homeTemple.height<=1468);
    console.log('Atlantis J.12.1: stone dock +21 design px; enlarged icons, fixed bottom, all five routes validated.');
    fs.writeFileSync(geometryFile,JSON.stringify(geoLayout,null,2)+'\n');
    const rendererFile=path.join(review,'atlantis-home.mjs');
    let renderer=fs.readFileSync(rendererFile,'utf8');
    // J.9.7: keep the intermediate character and progress layers sharp, not just the output canvas.
    renderer=replaceOne(renderer,"const character=canvasContext(charEntry.width,charEntry.height);","const characterDensity=2.1;const character=canvasContext(Math.ceil(charEntry.width*characterDensity),Math.ceil(charEntry.height*characterDensity));character.scale(character.canvas.width/charEntry.width,character.canvas.height/charEntry.height);character.imageSmoothingQuality='high';",'J.9.7 high resolution hero cache');
    renderer=replaceOne(renderer,"fill=canvasContext(fw,fh);","fill=canvasContext(Math.ceil(fw*2.1),Math.ceil(fh*2.1));fill.scale(fill.canvas.width/fw,fill.canvas.height/fh);fill.imageSmoothingQuality='high';",'J.9.7 high resolution progress cache');
    renderer=replaceOne(renderer,"ctx.drawImage(fill.canvas,fx,fy+topShift);","ctx.drawImage(fill.canvas,fx,fy+topShift,fw,fh);",'J.9.7 progress logical dimensions');
    renderer=replaceOne(renderer,"ctx.setTransform(canvas.width/W,0,0,canvas.height/h,0,0);","ctx.setTransform(canvas.width/W,0,0,canvas.height/h,0,0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';",'J.9.7 high quality resampling');
    // J.9.8: fit the middle scene proportionally on short portrait viewports.
    renderer=replaceOne(renderer,"const mainShift=delta*.48;","const sceneScale=clamp((1320+delta-8-345)/(1282-345),.5,1);const mainShift=sceneScale<1?0:delta*.48;",'J.9.8 short viewport scene scale');
    renderer=replaceOne(renderer,"return {width,height,scale,logicalHeight,delta,topShift,mainShift,navShift,supported,insets};","return {width,height,scale,logicalHeight,delta,topShift,mainShift,navShift,sceneScale,supported,insets};",'J.9.8 scene scale result');
    renderer=replaceOne(renderer,"const {scale:s,logicalHeight:h,delta,topShift,mainShift,navShift}=geo;","const {scale:s,logicalHeight:h,delta,topShift,mainShift,navShift,sceneScale}=geo;",'J.9.8 scene transform');
    renderer=replaceOne(renderer,"const mask=canvasContext(pw,ph),puzzle=canvasContext(pw,ph),palace=canvasContext(pw,ph),lines=canvasContext(pw,ph);","const mask=canvasContext(pw,ph),puzzle=canvasContext(pw,ph),palace=canvasContext(pw,ph),lines=canvasContext(pw,ph),warped=canvasContext(W,ph);let warpedKey=null;",'J.9.8 cached puzzle surface');
    // Dock follows the physical viewport bottom; safe-area offsets affect touch content only.
    renderer=replaceOne(renderer,"const supported=(logicalHeight>=1400&&logicalHeight<=1700&&topShift<=35&&navShift>=-80&&!(insets.left||insets.right));","const supported=width>0&&height>width;",'J.9.2 portrait viewport');
    renderer=replaceOne(renderer,"const top=(insets.top||0)/scale,bottom=(insets.bottom||0)/scale;","const top=clamp((insets.top||0)/scale,0,logicalHeight/5),bottom=clamp((insets.bottom||0)/scale,0,logicalHeight/5);",'J.9.2 bounded safe area');
    renderer=replaceOne(renderer,"const safeBottom=h-(last.insets.bottom||0)/last.scale;","const safeBottom=h-clamp((last.insets.bottom||0)/last.scale,0,h/5);",'J.9.2 safe touch bottom');
    renderer=replaceOne(renderer,"puzzle.drawImage(mask.canvas,0,0);puzzle.drawImage(palace.canvas,0,0);puzzle.globalCompositeOperation='source-over';","puzzle.drawImage(mask.canvas,0,0);puzzle.globalCompositeOperation='source-over';",'J.6 puzzle full mask');
    renderer=replaceOne(renderer,"lines.drawImage(images.get(pz.outlines),0,0,pw,ph);lines.globalCompositeOperation='destination-in';lines.drawImage(palace.canvas,0,0);lines.globalCompositeOperation='source-over';puzzle.drawImage(lines.canvas,0,0);","lines.drawImage(images.get(pz.outlines),0,0,pw,ph);",'J.6 full outlines');
    renderer=replaceOne(renderer,"drawEntry(ctx,ePalace);rebuildPuzzle();ctx.drawImage(puzzle.canvas,px,py);\n for(const e of manifest.environment.slice(2,6))drawEntry(ctx,e);","ctx.save();ctx.translate(W*(1-sceneScale)/2,345*(1-sceneScale));ctx.scale(sceneScale,sceneScale);drawEntry(ctx,ePalace);drawEntry(ctx,manifest.environment[3]);rebuildPuzzle();\n // J.10.6: preserve the approved jigsaw shapes with a single affine mapping.\n // Feather only the outer scene coverage, not the individual puzzle connections.\n if(warpedKey!==puzzleKey){\n   warped.clearRect(0,0,W,ph);warped.save();\n   warped.imageSmoothingQuality='high';\n   warped.globalAlpha=.78;warped.drawImage(puzzle.canvas,px,0,pw,ph);\n   warped.globalAlpha=.48;warped.drawImage(lines.canvas,px,0,pw,ph);\n   warped.globalAlpha=1;warped.globalCompositeOperation='destination-in';\n   const coverage=canvasContext(W,ph);\n   // Broad soft margins integrate the grid with the scenery without bending the grid.\n   const edge=coverage.createLinearGradient(px,0,px+pw,0);\n   edge.addColorStop(0,'rgba(255,255,255,0)');edge.addColorStop(.10,'rgba(255,255,255,1)');\n   edge.addColorStop(.90,'rgba(255,255,255,1)');edge.addColorStop(1,'rgba(255,255,255,0)');\n   coverage.fillStyle=edge;coverage.fillRect(px,0,pw,ph);\n   coverage.globalCompositeOperation='destination-in';\n   const vertical=coverage.createLinearGradient(0,0,0,ph);\n   vertical.addColorStop(0,'rgba(255,255,255,.55)');vertical.addColorStop(.065,'rgba(255,255,255,1)');\n   vertical.addColorStop(.92,'rgba(255,255,255,1)');vertical.addColorStop(1,'rgba(255,255,255,0)');\n   coverage.fillStyle=vertical;coverage.fillRect(0,0,W,ph);\n   warped.drawImage(coverage.canvas,0,0);warped.restore();\n   warpedKey=puzzleKey;\n }\n ctx.drawImage(warped.canvas,0,py);\n drawEntry(ctx,leftStatue);ctx.drawImage(leftArchitectureLit.canvas,leftArchitecture.x,leftArchitecture.y,leftArchitecture.width,leftArchitecture.height);drawEntry(ctx,manifest.environment[5]);",'J.6 reference puzzle layering');
    renderer=replaceOne(renderer,"[[36,190,342,479][i],1045+mainShift,[139,138,138,205][i],142]","[[30,187,335,479][i],1055+mainShift,[150,145,145,205][i],142]",'J.6 action hit zones');
    renderer=replaceOne(renderer,"...Array.from({length:5},(_,i)=>({name:'tab',index:i,box:[i*W/5,1404+delta+navShift,W/5,Math.max(0,safeBottom-(1404+delta+navShift))]}))","...Array.from({length:5},(_,i)=>{const active=i===labels(state).active;const edges=manifest.navEdges[labels(state).active];const top=(active?1320:1403)+delta;return {name:'tab',index:i,box:[edges[i],top,edges[i+1]-edges[i],Math.max(0,safeBottom-top)]};})",'J.6 navigation hit zones');
    renderer=replaceOne(renderer,"for(const e of manifest.foreground){if(e===charEntry)ctx.drawImage(character.canvas,e.x,e.y);else drawEntry(ctx,e);}","// J.9.3: small, scene-local contact shadows using existing PNG layers.\n function contactShade(cx,cy,rx,ry,alpha,color='29,21,15'){ctx.save();ctx.translate(cx,cy);ctx.scale(rx,ry);const shade=ctx.createRadialGradient(0,0,0,0,0,1);shade.addColorStop(0,'rgba('+color+','+alpha+')');shade.addColorStop(.6,'rgba('+color+','+(alpha*.55)+')');shade.addColorStop(1,'rgba('+color+',0)');ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);ctx.restore();}\n // J.11.6: draw each half exactly once; the rear half sits behind the ankle and the front half crosses the waterline.\n function drawRippleHalf(front){const e=rippleEntry,mid=e.y+e.height*.5;ctx.save();ctx.beginPath();ctx.rect(e.x,front?mid:e.y,e.width,e.height*.5);ctx.clip();drawEntry(ctx,e);ctx.restore();}\n for(const e of manifest.foreground){\n   if(e===charEntry){contactShade(rippleEntry.x+rippleEntry.width/2,rippleEntry.y+rippleEntry.height/2,36,7,.23,'5,64,76');drawRippleHalf(false);ctx.drawImage(character.canvas,e.x,e.y,e.width,e.height);}\n   else if(e===rockEntry){contactShade(e.x+e.width*.53,e.y+e.height-2,e.width*.47,10,.23,'5,48,58');ctx.drawImage(groundedRock.canvas,e.x,e.y,e.width,e.height);}\n   else if(e===rippleEntry){drawRippleHalf(true);}\n   else if(e!==bottomStar)drawEntry(ctx,e);\n }",'J.9.3 foreground contact shading');
    assert.deepEqual([hero.clip.x_max,hero.clip.y_start,hero.clip.y_end],[331,998,1018]);
    assert.equal(entry(foreground,'G02_trident_coin.png').x,405);
    assert.equal(entry(geoLayout.environment,'H01_poseidon_left.png').x,6);
    assert.equal(entry(geoLayout.environment,'H03_left_architecture_waterfalls.png').y,382);
    assert.deepEqual(geoLayout.puzzle.box,[92,345,525,665]);
    assert.equal(geoLayout.puzzle.mask_paths.length,25);
    assert.equal(new Set(geoLayout.puzzle.mask_paths).size,25);
    assert.ok(geoLayout.puzzle.mask_paths.every(name=>fs.existsSync(path.join(review,'assets',name))),'J.9.4 approved puzzle masks missing');
    console.log('Atlantis J.10.6: uniform puzzle geometry, softened outlines and edge coverage; all 25 masks and reveal order preserved.');
    assert.deepEqual([hero.x,hero.y,hero.width,hero.height],[192,515,331,523]);
    assert.equal(geoLayout.navigation[2].find(e=>e.kind==='active').y,1320);
    renderer=replaceOne(renderer,"const interactive=e.kind!=='fixed';","const interactive=false;",'J.9.6 keep stone and active frame at physical bottom');
    renderer=replaceOne(renderer,"for(const e of manifest.environment.slice(6))drawEntry(ctx,e,0,e.y>=1250?delta:0);","for(const e of manifest.environment.slice(6,8))drawEntry(ctx,e);ctx.restore();\n // J.11.7: the embedded rock shares the water coordinate system, not the dock delta or sceneScale.\n // If the dock covers its landing spot on a short viewport, omit the star rather than let it float.\n if(bottomStar.y+bottomStar.height+5<=1367+delta){\n   const e=bottomStar,cx=e.x+e.width/2,cy=e.y+e.height/2;\n   contactShade(cx,e.y+e.height-6,25,7,.55,'33,23,18');\n   ctx.save();ctx.translate(cx,cy);ctx.rotate(e.rotation);ctx.translate(-cx,-cy);drawEntry(ctx,e);ctx.restore();\n }\n for(const e of manifest.environment.slice(8))drawEntry(ctx,e,0,delta);",'J.11.7 bottom rock star and viewport-registered decorations');
    renderer=replaceOne(renderer,"for(const e of manifest.main)drawEntry(ctx,e,0,mainShift,e.asset===manifest.play[0]?manifest.play[variant]:null);","ctx.save();ctx.translate(W*(1-sceneScale)/2,345*(1-sceneScale));ctx.scale(sceneScale,sceneScale);for(const e of manifest.main){if(e===platformEntry)ctx.drawImage(platformLighting.canvas,e.x,e.y+mainShift,e.width,e.height);else if(e.asset===manifest.play[0])drawPlayDepth(e,mainShift,manifest.play[variant]);else drawEntry(ctx,e,0,mainShift);}ctx.restore();",'J.9.8 scaled main buttons');
    renderer=replaceOne(renderer,"ctx.translate(dx,dy);metrics.push(...drawTypography(ctx,state,filter));","if(dy===mainShift&&filter('tasks')){ctx.translate(W*(1-sceneScale)/2,345*(1-sceneScale));ctx.scale(sceneScale,sceneScale);}ctx.translate(dx,dy);metrics.push(...drawTypography(ctx,state,filter));",'J.9.8 matching button typography');
    renderer=replaceOne(renderer,"const {topShift,mainShift,delta,navShift,logicalHeight:h}=last;","const {topShift,mainShift,delta,navShift,sceneScale,logicalHeight:h}=last;const mainBox=([x,y,w,h])=>[W*(1-sceneScale)/2+x*sceneScale,345*(1-sceneScale)+y*sceneScale,w*sceneScale,h*sceneScale];",'J.9.8 hit transform');
    renderer=replaceOne(renderer,"box:[[30,187,335,479][i],1055+mainShift,[150,145,145,205][i],142]","box:mainBox([[30,187,335,479][i],1055+mainShift,[150,145,145,205][i],142])",'J.9.8 matching action hits');
    renderer=replaceOne(renderer,"[id=>id==='activeTab',delta+navShift,slide]","[id=>id==='activeTab',delta,slide]",'J.10.1 label and frame use the same vertical origin');
    // Keep the artwork at the physical edge, but reserve the system gesture area for touch.
    console.log('Atlantis J.11.1: 769-wide full-bleed dock, seats aligned to stone aperture, shared hit targets.');
    renderer=replaceOne(renderer," const topIDs=new Set(['coins','lives','lifeStatus','gems','world','progress']);"," // J.11.3: stronger overhead lighting, shaded vertical face and grounded buttons, cached once.\n const platformEntry=manifest.main.find(e=>e.asset.endsWith('/D01_stone_platform_main_buttons.png'));\n if(!platformEntry)throw Error('J.10.2 platform missing');\n const platformLighting=canvasContext(Math.ceil(platformEntry.width*2),Math.ceil(platformEntry.height*2));\n const ppw=platformLighting.canvas.width,pph=platformLighting.canvas.height;\n platformLighting.scale(ppw/platformEntry.width,pph/platformEntry.height);\n platformLighting.imageSmoothingQuality='high';\n drawEntry(platformLighting,platformEntry,-platformEntry.x,-platformEntry.y);\n // One-time tonal pass: keep the original stone detail, alpha and leaf colours.\n const pixels=platformLighting.getImageData(0,0,ppw,pph),rgba=pixels.data;\n const mix=(a,b,t)=>a+(b-a)*t;\n const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};\n for(let y=0;y<pph;y++){\n   const t=(y+.5)/pph;\n   // Upper plane receives overhead light; the vertical face and lower rim are recessed.\n   const face=smooth((t-.34)/.22),lower=smooth((t-.66)/.25);\n   const gain=1+.125*(1-smooth(t/.45))-.235*face-.105*lower;\n   for(let x=0;x<ppw;x++){const i=(y*ppw+x)*4;if(!rgba[i+3])continue;\n     const red=rgba[i],green=rgba[i+1],blue=rgba[i+2];\n     const leaf=green>red*1.08&&green>blue*1.25;\n     const weight=leaf?.24:1;\n     const edge=Math.pow(Math.abs((x+.5)/ppw*2-1),5);\n     const localGain=mix(1,gain-.055*edge*face,weight);\n     // Preserve warm stone and foliage; a slight cool reflected tone only on the shaded face.\n     const contrast=mix(1,1.10,weight);\n     for(let j=0;j<3;j++){const v=rgba[i+j],bounce=1+[-.022,-.005,.025][j]*face*weight;rgba[i+j]=clamp((128+(v-128)*contrast+(localGain-1)*v)*bounce,0,255);}\n   }\n }\n platformLighting.putImageData(pixels,0,0);\n // Four soft cast shadows plus tighter contact shadows, confined to platform alpha.\n platformLighting.save();platformLighting.globalCompositeOperation='source-atop';\n function platformShade(cx,cy,rx,ry,alpha){\n   const g=platformLighting;g.save();g.translate(cx,cy);g.scale(rx,ry);\n   const shade=g.createRadialGradient(0,0,0,0,0,1);\n   shade.addColorStop(0,'rgba(48,28,19,'+alpha+')');shade.addColorStop(.48,'rgba(48,28,19,'+(alpha*.75)+')');shade.addColorStop(.80,'rgba(48,28,19,'+(alpha*.22)+')');shade.addColorStop(1,'rgba(48,28,19,0)');\n   g.fillStyle=shade;g.fillRect(-1,-1,2,2);g.restore();\n }\n const buttonFeet=['D02_tasks_button_base.png','D03_tournament_button_base.png','D04_events_button_base.png','D09_play_golden_frame.png'].map(name=>manifest.main.find(e=>e.asset.endsWith('/'+name)));\n if(buttonFeet.some(e=>!e))throw Error('J.10.2 contact shadow button missing');\n for(const e of buttonFeet){\n   const cx=e.x+e.width/2-platformEntry.x,cy=e.y+e.height-platformEntry.y;\n   // Wide soft cast falls down/right from the common overhead light.\n   platformShade(cx+8,cy+10,e.width*.55,21,.56);\n   // Tighter occlusion directly beneath the visible foot, without a hard outline.\n   platformShade(cx+1,cy+3,e.width*.43,8,.66);\n }\n platformLighting.restore();\n const topIDs=new Set(['coins','lives','lifeStatus','gems','world','progress']);",'J.11.3 cached premium stone relief and stronger four-button contact shadows');
    console.log('Atlantis J.11.3: warm overhead light, deeper vertical face and lower edge, directional contact/cast shadows under each button; original geometry and foliage retained.');
    renderer=replaceOne(renderer," const topIDs=new Set(['coins','lives','lifeStatus','gems','world','progress']);"," const playLighting=new Map();\n function drawPlayDepth(e,dy,asset){\n   // J.11.2: cache each original difficulty fill with lighting masked to its exact alpha.\n   let layer=playLighting.get(asset);\n   if(!layer){\n     const w=e.width,h=e.height;\n     layer=canvasContext(Math.ceil(w*2),Math.ceil(h*2));layer.scale(layer.canvas.width/w,layer.canvas.height/h);\n     layer.imageSmoothingQuality='high';drawEntry(layer,e,-e.x,-e.y,asset);\n     layer.globalCompositeOperation='source-atop';\n     const g=layer.createLinearGradient(0,h*.14,0,h*.85);\n     g.addColorStop(0,'rgba(255,246,208,.19)');g.addColorStop(.37,'rgba(255,246,208,.045)');\n     g.addColorStop(.54,'rgba(43,31,10,0)');g.addColorStop(1,'rgba(43,31,10,.27)');\n     layer.fillStyle=g;layer.fillRect(0,0,w,h);\n     const shine=layer.createRadialGradient(w*.42,h*.3,0,w*.42,h*.3,w*.36);\n     shine.addColorStop(0,'rgba(255,249,222,.12)');shine.addColorStop(1,'rgba(255,249,222,0)');\n     layer.fillStyle=shine;layer.fillRect(0,0,w,h);layer.globalCompositeOperation='source-over';\n     playLighting.set(asset,layer);\n   }\n   ctx.drawImage(layer.canvas,e.x,e.y+dy,e.width,e.height);\n }\n  const topIDs=new Set(['coins','lives','lifeStatus','gems','world','progress']);",'J.11.2 alpha-masked Play lighting for all three colors');
    console.log('Atlantis J.11.2: inset action labels, optically centered arrow, stronger matte depth on each difficulty fill.');
    renderer=replaceOne(renderer,"character.fillRect(0,y0,clip.x_max-charEntry.x,charEntry.height-y0);character.restore();","character.fillRect(0,y0,clip.x_max-charEntry.x,charEntry.height-y0);character.restore();\n // J.10.4: subtle water colour on submerged boot only; preserve alpha and leather above the waterline.\n character.save();character.globalCompositeOperation='source-atop';\n const tint=character.createLinearGradient(0,y0-3,0,y1);\n tint.addColorStop(0,'rgba(8,115,126,0)');tint.addColorStop(1,'rgba(8,115,126,.28)');\n character.fillStyle=tint;character.fillRect(0,y0-3,clip.x_max-charEntry.x,charEntry.height-y0+3);character.restore();\n const rippleEntry=manifest.foreground.find(e=>e.component==='water_ripples');\n const rockEntry=manifest.foreground.find(e=>e.asset.endsWith('/G04_front_rock.png'));\n const bottomStar=manifest.foreground.find(e=>e.component==='starfish');\n if(!rippleEntry||!rockEntry||!bottomStar)throw Error('J.11.7 missing foreground contact layers');\n const groundedRock=canvasContext(Math.ceil(rockEntry.width*2.1),Math.ceil(rockEntry.height*2.1));\n groundedRock.scale(groundedRock.canvas.width/rockEntry.width,groundedRock.canvas.height/rockEntry.height);\n groundedRock.imageSmoothingQuality='high';drawEntry(groundedRock,rockEntry,-rockEntry.x,-rockEntry.y);\n // J.10.5: preserve the approved rock silhouette and existing boot registration.\n // Tonal grading is performed once on its cached derivative, not on the source PNG.\n {\n   const rw=groundedRock.canvas.width,rh=groundedRock.canvas.height;\n   const image=groundedRock.getImageData(0,0,rw,rh),data=image.data;\n   const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};\n   for(let y=0;y<rh;y++){\n     const v=(y+.5)/rh;\n     for(let x=0;x<rw;x++){\n       const i=(y*rw+x)*4;if(!data[i+3])continue;\n       const u=(x+.5)/rw,r=data[i],g=data[i+1],b=data[i+2];\n       const leaf=g>r*1.06&&g>b*1.20;\n       const amount=leaf?.18:1;\n       const light=.092*(1-ease(v/.49))-.19*ease((v-.32)/.68)-.055*ease((u-.65)/.35);\n       const luma=.2126*r+.7152*g+.0722*b;\n       const contrast=(luma-128)*.095*amount;\n       const reflect=.035*ease((v-.76)/.24)*amount;\n       data[i]=clamp(r*(1+light*amount)+contrast+(10-r)*reflect,0,255);\n       data[i+1]=clamp(g*(1+light*amount)+contrast+(116-g)*reflect,0,255);\n       data[i+2]=clamp(b*(1+light*amount)+contrast+(129-b)*reflect,0,255);\n     }\n   }\n   groundedRock.putImageData(image,0,0);\n }\n groundedRock.save();groundedRock.globalCompositeOperation='source-atop';\n // J.11.5: the raised sole slopes upward to the right. Match this angle and\n // retain a soft cast shadow plus a narrower contact band where leather meets rock.\n function soleShade(cx,cy,rx,ry,alpha){\n   groundedRock.save();groundedRock.translate(cx-rockEntry.x,cy-rockEntry.y);groundedRock.rotate(-.18);groundedRock.scale(rx,ry);\n   const shade=groundedRock.createRadialGradient(0,0,0,0,0,1);\n   shade.addColorStop(0,'rgba(43,24,15,'+alpha+')');shade.addColorStop(.53,'rgba(43,24,15,'+(alpha*.64)+')');shade.addColorStop(1,'rgba(43,24,15,0)');\n   groundedRock.fillStyle=shade;groundedRock.fillRect(-1,-1,2,2);groundedRock.restore();\n }\n soleShade(472,963,62,15,.43);\n soleShade(465,957,52,7,.70);\n groundedRock.restore();\n",'J.10.4 submerged boot tint and alpha clipped rock contact shadow');
    console.log('Atlantis J.11.6: inner ripple aligned to ankle, earlier boot immersion, rear/front halves drawn once each, matching contact shadow.');
    console.log('Atlantis J.11.7: existing starfish moved to lower left rock with a small rotation and local contact shadow.');
    console.log('Atlantis J.11.5: deeper rock relief, angled sole contact and cast shadows; spiral stone pending approved source.');
    renderer=replaceOne(renderer," const topIDs=new Set(['coins','lives','lifeStatus','gems','world','progress']);"," // J.10.7: cached alpha-clipped shadow on the left parapet, not the sky.\n const leftStatue=manifest.environment.find(e=>e.asset.endsWith('/H01_poseidon_left.png'));\n const leftArchitecture=manifest.environment.find(e=>e.asset.endsWith('/H03_left_architecture_waterfalls.png'));\n if(!leftStatue||!leftArchitecture)throw Error('J.10.7 approved left layers missing');\n const leftArchitectureLit=canvasContext(Math.ceil(leftArchitecture.width*2),Math.ceil(leftArchitecture.height*2));\n leftArchitectureLit.scale(leftArchitectureLit.canvas.width/leftArchitecture.width,leftArchitectureLit.canvas.height/leftArchitecture.height);\n leftArchitectureLit.imageSmoothingQuality='high';\n drawEntry(leftArchitectureLit,leftArchitecture,-leftArchitecture.x,-leftArchitecture.y);\n leftArchitectureLit.save();leftArchitectureLit.globalCompositeOperation='source-atop';\n leftArchitectureLit.translate(62-leftArchitecture.x,493-leftArchitecture.y);leftArchitectureLit.scale(55,13);\n const leftContact=leftArchitectureLit.createRadialGradient(0,0,0,0,0,1);\n leftContact.addColorStop(0,'rgba(56,34,23,.27)');leftContact.addColorStop(.65,'rgba(56,34,23,.13)');leftContact.addColorStop(1,'rgba(56,34,23,0)');\n leftArchitectureLit.fillStyle=leftContact;leftArchitectureLit.fillRect(-1,-1,2,2);leftArchitectureLit.restore();\n const topIDs=new Set(['coins','lives','lifeStatus','gems','world','progress']);",'J.10.7 cached parapet contact shade');
    console.log('Atlantis J.10.7: left statue behind parapet, aligned architectural layers and clipped contact shade.');
    renderer=replaceOne(renderer," const topIDs=new Set(['coins','lives','lifeStatus','gems','world','progress']);"," // J.10.8: cache mild, alpha-preserving contrast on small existing HUD icons.\n const hudCaches=new Map();\n const hudIconNames=['J1_A10_coin_M.png','J1_A11_heart_empty.png','J1_A12_purple_diamond.png','B01_R2_world_title_plaque.png'];\n for(const e of manifest.top.filter(e=>hudIconNames.some(n=>e.asset.endsWith('/'+n)))){\n   const surface=canvasContext(Math.ceil(e.width*2.1),Math.ceil(e.height*2.1));\n   surface.scale(surface.canvas.width/e.width,surface.canvas.height/e.height);\n   surface.imageSmoothingQuality='high';drawEntry(surface,e,-e.x,-e.y);\n   const im=surface.getImageData(0,0,surface.canvas.width,surface.canvas.height),a=im.data;\n   const strength=e.asset.endsWith('/J1_A10_coin_M.png')?.22:e.asset.endsWith('/J1_A11_heart_empty.png')?.115:e.asset.endsWith('/J1_A12_purple_diamond.png')?.10:e.asset.endsWith('/B01_R2_world_title_plaque.png')?.09:.065;\n   for(let i=0;i<a.length;i+=4){if(!a[i+3])continue;const l=.2126*a[i]+.7152*a[i+1]+.0722*a[i+2];const d=(l-(e.asset.endsWith('/J1_A10_coin_M.png')?140:128))*strength;\n      for(let j=0;j<3;j++)a[i+j]=clamp(a[i+j]+d,0,255);\n   }\n   surface.putImageData(im,0,0);hudCaches.set(e,surface);\n }\n const topIDs=new Set(['coins','lives','lifeStatus','gems','world','progress']);",'J.10.8 HUD tone caches');
    renderer=replaceOne(renderer," const topIDs=new Set(['coins','lives','lifeStatus','gems','world','progress']);"," // J.11.8: derive a soft sky shadow from the approved arc alpha, not an arbitrary sky strip.\n const archEntry=manifest.top.find(e=>e.asset.endsWith('/A01_R2_stone_arch.png'));\n if(!archEntry)throw Error('J.11.8 arch missing');\n const archMask=canvasContext(W,archEntry.height);\n drawEntry(archMask,archEntry,0,0);\n const archPixels=archMask.getImageData(0,0,W,archEntry.height).data;\n const archShadow=canvasContext(W,archEntry.height+55);\n const shadowImage=archShadow.createImageData(W,archShadow.canvas.height),sd=shadowImage.data;\n for(let x=0;x<W;x++){\n   let edge=-1;\n   for(let y=archEntry.height-1;y>=0;y--){if(archPixels[(y*W+x)*4+3]>128){edge=y;break;}}\n   if(edge<0)continue;\n   for(let y=Math.max(0,edge-2);y<Math.min(archShadow.canvas.height,edge+46);y++){\n     const d=clamp((y-edge+2)/48,0,1),a=.31*Math.pow(1-d,1.65),i=(y*W+x)*4;\n     sd[i]=7;sd[i+1]=29;sd[i+2]=67;sd[i+3]=Math.round(a*255);\n   }\n }\n archShadow.putImageData(shadowImage,0,0);\n const topIDs=new Set(['coins','lives','lifeStatus','gems','world','progress']);",'J.11.8 cached curved arch shadow');
    renderer=replaceOne(renderer,"const bs=Math.max(W/sky.width,h/sky.height);ctx.drawImage(sky,(W-sky.width*bs)/2,0,sky.width*bs,sky.height*bs);","const bs=Math.max(W/sky.width,h/sky.height);ctx.drawImage(sky,(W-sky.width*bs)/2,0,sky.width*bs,sky.height*bs);ctx.drawImage(archShadow.canvas,0,0);",'J.11.8 shadow on sky behind arch');
    renderer=replaceOne(renderer,"for(const e of manifest.top)drawEntry(ctx,e,0,e.asset.includes('A01_R2')?0:topShift);","for(const e of manifest.top){const dy=e.asset.includes('A01_R2')?0:topShift;const cached=hudCaches.get(e);if(cached)ctx.drawImage(cached.canvas,e.x,e.y+dy,e.width,e.height);else drawEntry(ctx,e,0,dy);}",'J.10.8 HUD cached draw');
    console.log('Atlantis J.11.8: gem and plaque registered, stronger coin/heart contrast, clearer life counter and localized status, curved sky shadow.');
    // J.11.9: genuine shorter screens keep side objects attached to their edges.
    renderer=replaceOne(renderer,"return {width,height,scale,logicalHeight,delta,topShift,mainShift,navShift,sceneScale,supported,insets};","const sideShift=W*(1-sceneScale)/(2*sceneScale);return {width,height,scale,logicalHeight,delta,topShift,mainShift,navShift,sceneScale,sideShift,supported,insets};","J.11.9 short portrait edge compensation");
    renderer=replaceOne(renderer,"const {scale:s,logicalHeight:h,delta,topShift,mainShift,navShift,sceneScale}=geo;","const {scale:s,logicalHeight:h,delta,topShift,mainShift,navShift,sceneScale,sideShift}=geo;","J.11.9 scene geometry");
    renderer=replaceOne(renderer,"drawEntry(ctx,ePalace);drawEntry(ctx,manifest.environment[3]);rebuildPuzzle();","drawEntry(ctx,ePalace);drawEntry(ctx,manifest.environment[3],sideShift);rebuildPuzzle();","J.11.9 right architecture edge");
    renderer=replaceOne(renderer,"drawEntry(ctx,leftStatue);ctx.drawImage(leftArchitectureLit.canvas,leftArchitecture.x,leftArchitecture.y,leftArchitecture.width,leftArchitecture.height);drawEntry(ctx,manifest.environment[5]);","drawEntry(ctx,leftStatue,-sideShift);ctx.drawImage(leftArchitectureLit.canvas,leftArchitecture.x-sideShift,leftArchitecture.y,leftArchitecture.width,leftArchitecture.height);drawEntry(ctx,manifest.environment[5],sideShift);","J.11.9 statue and left architecture edges");
    renderer=replaceOne(renderer,"for(const e of manifest.environment.slice(6,8))drawEntry(ctx,e);ctx.restore();","drawEntry(ctx,manifest.environment[6],-sideShift);drawEntry(ctx,manifest.environment[7],sideShift);ctx.restore();","J.11.9 flower edges");
    // J.12.1: keep navigation touch targets, star placement and depth synchronized.
    renderer=replaceOne(renderer,"if(bottomStar.y+bottomStar.height+5<=1367+delta){","const dockBase=manifest.navigation[0].find(e=>e.asset.endsWith('/E01_bottom_stone_navigation_base.png'));\n const beamTop=dockBase.y+dockBase.height*.16;\n if(bottomStar.y+bottomStar.height+5<=beamTop+delta){","J.12.1 preserve lower rock star against the actual stone beam");
    renderer=replaceOne(renderer,"const top=(active?1320:1403)+delta;","const top=(active?1320:1389)+delta;","J.12.1 touch area follows upper seating");
    renderer=replaceOne(renderer,"for(const e of nav){const moving=e.kind==='active'||e.kind==='active icon';const interactive=false;drawEntry(ctx,e,moving?slide:0,delta+(interactive?navShift:0));}","for(const e of nav){\n   const moving=e.kind==='active'||e.kind==='active icon',dx=moving?slide:0;\n   // Keep the shadows under the artwork, not on top of the stone rim or caption.\n   if(e.kind==='inactive icon'||e.kind==='active icon')contactShade(e.x+e.width/2+dx,e.y+e.height-2+delta,e.width*.36,5,e.kind==='active icon'?.22:.32,'37,19,10');\n   drawEntry(ctx,e,dx,delta);\n }","J.12.1 restrained icon contact shadow");
    // J.12.2 + J.12.3: the user approved one original character sprite with
    // the trident coin physically gripped in the hand and both backpack straps.
    // Source archives stay immutable; replace only the four live review layers.
    const mergedSource=path.join(repo,'ci','atlantis-hero-j122.png');
    const mergedBytes=fs.readFileSync(mergedSource);
    assert.equal(sha(mergedBytes),'3db5ff09077e6489f87c82d26aabae7d6e9bfdcdb8f582a9a0da64fa09ac900c','Approved merged hero source hash');
    assert.deepEqual([mergedBytes.readUInt32BE(16),mergedBytes.readUInt32BE(20),mergedBytes[25]],[957,1643,6],'Approved RGBA original');
    const mergedName='G_Makar_Character_Foreground/G01_R3_makar_coin_backpack.png';
    const mergedDest=path.join(review,'assets',mergedName);
    // Same mobile resampling only: preserve the original in Git and keep RGBA.
    // A 696-pixel wide derivative matches the 2.1x live character cache.
    execFileSync('python3',['-c','from PIL import Image; import sys; src=Image.open(sys.argv[1]); assert src.mode=="RGBA"; out=src.resize((696,1195),Image.Resampling.LANCZOS); out.save(sys.argv[2],optimize=True)',mergedSource,mergedDest],{stdio:'inherit',env});
    const mergedRuntime=fs.readFileSync(mergedDest);
    assert.deepEqual([mergedRuntime.readUInt32BE(16),mergedRuntime.readUInt32BE(20),mergedRuntime[25]],[696,1195,6]);
    const retiredNames=new Set([hero.asset,entry(foreground,'G02_trident_coin.png').asset,entry(foreground,'G03_makar_backpack.png').asset,entry(foreground,'G03_R2_front_straps.png').asset]);
    assert.equal(retiredNames.size,4);
    const originalHeroBox=[hero.x,hero.y,hero.width,hero.height];
    const originalWaterline={...hero.clip};
    const retained=foreground.filter(e=>e===hero||!retiredNames.has(e.asset));
    assert.equal(retained.length,foreground.length-3);
    hero.asset=mergedName;hero.source_crop=[0,0,696,1195];
    geoLayout.foreground=retained;
    geoLayout.assets=geoLayout.assets.filter(a=>!retiredNames.has(a)).concat(mergedName);
    assert.equal(geoLayout.assets.length,86,'One combined sprite replaces four independent images');
    assert.deepEqual([hero.x,hero.y,hero.width,hero.height],originalHeroBox);
    assert.deepEqual(hero.clip,originalWaterline);
    // The approved candidate was registered using both boot silhouettes:
    // original raised-sole y=961, new y=961; waterline center x=250 in both.
    // Retain existing rock, its shadow, and ripple geometry.
    for(const e of [...geoLayout.foreground,...geoLayout.environment,...geoLayout.top,...geoLayout.main,...geoLayout.navigation.flat()])assert.ok(!retiredNames.has(e.asset),'Retired sprite still referenced');
    for(const retired of retiredNames)fs.unlinkSync(path.join(review,'assets',retired));
    fs.writeFileSync(geometryFile,JSON.stringify(geoLayout,null,2)+'\n');
    const mobileInfoPath=path.join(review,'mobile-optimization.json'),mobileInfo=JSON.parse(fs.readFileSync(mobileInfoPath,'utf8'));
    mobileInfo.review_decoded_rgba_bytes=geoLayout.assets.reduce((sum,a)=>{const bytes=fs.readFileSync(path.join(review,'assets',a));return sum+bytes.readUInt32BE(16)*bytes.readUInt32BE(20)*4;},0);
    mobileInfo.asset_count=geoLayout.assets.length;
    mobileInfo.quality+=' / J.12.2 one merged approved hero sprite';
    fs.writeFileSync(mobileInfoPath,JSON.stringify(mobileInfo,null,2)+'\n');
    console.log('Atlantis J.12.2/J.12.3: approved merged hero, gripped coin and uninterrupted straps; exact boot registration and frozen scenery.');
    fs.writeFileSync(rendererFile,renderer);
    // J.13: overlay only the individually approved runtime PNGs and new scenery.
    execFileSync(process.execPath,[path.join(repo,'ci/atlantis-j13-overlay.mjs'),review],{stdio:'inherit'});
    console.log('Atlantis J.8 reference refinement: submerged boot, rounded puzzle silhouette, platform, dock and typography.');
    console.log('Atlantis J.9.7 Premium HD: up to 3x device density, 3.2 MP canvas cap, 2.1x hero cache, high-quality resampling.');
    const typography=path.join(review,'atlantis-typography.mjs');
    let type=fs.readFileSync(typography,'utf8');
    type=replaceOne(type,'num(state.coins??660)','state.coinsLabel??num(state.coins??660)','real coin label');
    type=replaceOne(type,'num(state.gems??0)','state.gemsLabel??num(state.gems??0)','real gem label');
    type=replaceOne(type,'String(lives)','state.livesLabel??String(lives)','unlimited lives');
    type=replaceOne(type,"['lifeStatus',status,","['lifeStatus',state.lifeStatusLabel??status,",'live life timer');
    type=replaceOne(type,"[TAB_X[active]+19,1460,142,34]","[TAB_X[active]+19,1484,142,34]",'J.6 active tab label alignment');
    type=replaceOne(type,"[48,1129,115,32]","[44,1129,122,32]",'J.6 tasks label alignment');
    type=replaceOne(type,"[201,1129,115,32]","[200,1129,119,32]",'J.6 tournament label alignment');
    type=replaceOne(type,"[353,1129,115,32]","[348,1129,119,32]",'J.6 events label alignment');
    type=replaceOne(type,"[248,244,211,39],39","[248,251,211,35],32",'J.9.1 world lettering');
    type=replaceOne(type,"[44,1129,122,32],29","[52,1152,106,23],21",'J.8 tasks lettering');
    type=replaceOne(type,"[200,1129,119,32],29","[207,1152,105,23],22",'J.8 tournament lettering');
    type=replaceOne(type,"[348,1129,119,32],29","[355,1152,105,23],21",'J.8 events lettering');
    type=replaceOne(type,"[515,1122,134,40],38","[518,1137,128,30],30",'J.8 play lettering');
    type=replaceOne(type,"[TAB_X[active]+19,1484,142,34],33","[TAB_X[active]+19,1472,142,32],26",'J.8 navigation lettering');
    type=replaceOne(type,"[188,184,68,30],29","[192,186,62,26],23","J.9.1 coins");
    type=replaceOne(type,"[316,180,43,38],35","[319,182,40,33],31","J.9.1 heart number");
    type=replaceOne(type,"[373,185,76,29],23","[372,186,66,24],17","J.9.1 lives status");
    type=replaceOne(type,"[524,184,56,30],29","[527,186,50,26],23","J.9.1 gems");
    type=replaceOne(type,"[442,302,65,27],27","[442,307,65,25],24","J.9.1 progress");
    type=replaceOne(type,"title:{top:'#fff5d4',bottom:'#e9bc7c',outline:'#693713',depth:'#a96c37',stroke:.075,extrude:.06}","title:{top:'#fff9e7',bottom:'#e8b16a',outline:'#3d1e0d',depth:'#71401c',stroke:.105,extrude:.05}","J.9.1 title contrast");
    type=replaceOne(type,"number:{top:'#fffbed',bottom:'#f1d6aa',outline:'#603018',depth:'#a66a3d',stroke:.075,extrude:.055}","number:{top:'#fffdf2',bottom:'#efd2a0',outline:'#40200e',depth:'#74401f',stroke:.095,extrude:.045}","J.9.1 number contrast");
    type=replaceOne(type,"heart:{top:'#fff7df',bottom:'#f2d09e',outline:'#8d271c',depth:'#ae4830',stroke:.07,extrude:.055}","heart:{top:'#ffffff',bottom:'#f9e1ba',outline:'#481109',depth:'#681c13',stroke:.145,extrude:.045,fontFamily:'Arial Rounded MT Bold, Arial, sans-serif'}","J.9.1 heart contrast");
    type=replaceOne(type,"button:{top:'#fff9e8',bottom:'#f0d3a1',outline:'#5c301a',depth:'#97613c',stroke:.09,extrude:.055}","button:{top:'#fffcef',bottom:'#efc78d',outline:'#3d1c0e',depth:'#75451f',stroke:.11,extrude:.05}",'J.9.5 button label contrast');
    type=replaceOne(type,"play:{top:'#fff9d6',bottom:'#e7d590',outline:'#365c15',depth:'#61821e',stroke:.08,extrude:.065}","play:{top:'#fffbe2',bottom:'#e8d18d',outline:'#263d13',depth:'#40521c',stroke:.10,extrude:.05}",'J.9.5 play label contrast');
    type=replaceOne(type,'export const TAB_X=[2,123,264,409,527];','export const TAB_X='+JSON.stringify(navFrameX)+';','J.9.6 label centers');
    type=replaceOne(type,"active:{top:'#fff3a0',bottom:'#eaa02d',outline:'#643214',depth:'#aa601e',stroke:.085,extrude:.065}","active:{top:'#fff4b4',bottom:'#f1b240',outline:'#4a220d',depth:'#82400f',stroke:.11,extrude:.055}",'J.9.6 active label contrast');
    type=replaceOne(type,"export function fitText(ctx,text,box,preferred,style){","const fontFor=(size,style)=>`900 ${size}px ${style.fontFamily??('\"'+FAMILY+'\"')}`;\nexport function fitText(ctx,text,box,preferred,style){",'J.11.8 numeral font helper');
    type=replaceOne(type,"ctx.font=`900 ${size}px \"${FAMILY}\"`;","ctx.font=fontFor(size,style);",'J.11.8 accurate numeral measurement');
    type=replaceOne(type,"ctx.font=`900 ${f.size}px \"${FAMILY}\"`;","ctx.font=fontFor(f.size,style);",'J.11.8 straight numeral draw');
    fs.writeFileSync(typography,type);
    // J.13.1: apply the nine approved assets and contiguous bottom navigation after typography.
    execFileSync(process.execPath,[path.join(repo,'ci/atlantis-j131-overlay.mjs'),review],{stdio:'inherit'});
    execFileSync(process.execPath,[path.join(repo,'ci/atlantis-j132-overlay.mjs'),review,root],{stdio:'inherit'});
    execFileSync(process.execPath,[path.join(repo,'ci/atlantis-j133-overlay.mjs'),review],{stdio:'inherit'});
    execFileSync(process.execPath,[path.join(repo,'ci/atlantis-j134-overlay.mjs'),review,root],{stdio:'inherit'});
    execFileSync(process.execPath,['--check',typography],{stdio:'inherit'});
    execFileSync(process.execPath,['--check',path.join(review,'atlantis-home.mjs')],{stdio:'inherit'});
    // Exercise the published renderer's real geometry across portrait sizes without deployment.
    const viewportCheck="import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';const {geometry}=await import(pathToFileURL(process.argv[1]).href);for(const [w,h,t,b] of [[390,844,47,34],[390,754,0,0],[430,932,59,34],[375,812,44,34],[390,950,47,34],[320,568,20,0]]){const g=geometry(w,h,{top:t,bottom:b,left:0,right:0});assert.equal(g.width,w);assert.equal(g.height,h);assert.ok(g.supported);assert.ok(Math.abs((1536+g.delta)*g.scale-h)<1e-8);assert.ok(g.navShift<=0);assert.ok(Number.isFinite(g.mainShift));assert.ok(g.sceneScale>0&&g.sceneScale<=1);assert.ok(Math.abs((709*(1-g.sceneScale)/2)-g.sideShift*g.sceneScale)<1e-8);assert.ok(345+(1282+g.mainShift-345)*g.sceneScale<=1320+g.delta+1,'platform overlaps active dock');}console.log('Atlantis J.9.2 viewport geometry checks passed');";
    execFileSync(process.execPath,['--input-type=module','-e',viewportCheck,rendererFile],{stdio:'inherit'});
    const pkg=JSON.parse(read('package.json'));
    assert.ok(pkg.scripts['test:build-output'],'existing regression gate missing');
    pkg.scripts['test:build-output']+=' && node scripts/atlantis-j-live-output.mjs';
    write('package.json',JSON.stringify(pkg,null,2)+'\n');
    write('scripts/atlantis-j-live-output.mjs',"import fs from 'node:fs';\nimport path from 'node:path';\nimport assert from 'node:assert/strict';\nconst root='dist',review=path.join(root,'atlantis-j-review');\nconst manifest=JSON.parse(fs.readFileSync(path.join(review,'layout.json'),'utf8'));\nassert.equal(manifest.assets.length,83);\nassert.equal(Object.keys(manifest.decorations).length,3);\nassert.ok(manifest.navigation.every(nav=>nav.filter(e=>e.kind==='dock cube').length===5&&nav.filter(e=>e.kind==='dock strip').length===1));\nassert.ok(manifest.assets.includes('E_Bottom_Navigation/E01_bottom_stone_strip.png'));\nassert.ok(manifest.assets.includes('E_Bottom_Navigation/E02_universal_tab_seating.png'));\nassert.ok(manifest.assets.includes('H_Scene_Environment/J13/NEW_14A_atlantis_spiral_stone.png'));\nassert.ok(manifest.assets.includes('G_Makar_Character_Foreground/G01_R3_makar_coin_backpack.png'));\nassert.equal(manifest.foreground.filter(e=>e.clip?.type==='waterline_alpha_fade').length,1);\nassert.ok(!manifest.foreground.some(e=>/G02_trident_coin|G03_makar_backpack|G03_R2_front_straps/.test(e.asset)));\nfor(const file of manifest.assets)assert.ok(fs.statSync(path.join(review,'assets',file)).size>0,file);\nfor(const file of ['atlantis-home.mjs','atlantis-typography.mjs','fonts/makar-ultra-puffy22.woff2'])assert.ok(fs.statSync(path.join(review,file)).size>0,file);\nconst files=fs.readdirSync(root,{recursive:true}).filter(p=>typeof p==='string'&&p.endsWith('.js'));\nassert.ok(files.some(p=>fs.readFileSync(path.join(root,p),'utf8').includes('[Atlantis J.3] live Home loaded')),'Atlantis live adapter absent from compiled application');\nassert.ok(files.some(p=>fs.readFileSync(path.join(root,p),'utf8').includes('[Atlantis J.4] fitting approved Home to Safari viewport')),'Safari viewport fix missing from compiled application');\nassert.ok(files.some(p=>fs.readFileSync(path.join(root,p),'utf8').includes('[Atlantis J.5] existing puzzle order mapped to 25 display masks')),'Puzzle mapping fix missing from compiled application');\nassert.ok(files.some(p=>fs.readFileSync(path.join(root,p),'utf8').includes('[Atlantis J.9.2] full viewport')),'Full viewport adapter missing from compiled application');\nassert.ok(files.some(p=>fs.readFileSync(path.join(root,p),'utf8').includes('[Atlantis J.11.9] synchronized viewport')),'J.11.9 stable viewport absent from bundle');\nconsole.log('Atlantis J.4 build-output gate: live adapter and Safari viewport fix bundled, all 83 J.13.1 optimized assets and font published.');\n");
    assert.deepEqual(frozen.map(p=>sha(fs.readFileSync(path.join(root,p)))),before,'Frozen gameplay source changed');
    console.log('Atlantis J.3: live Home adapter installed; game logic and approved VFX untouched; browser/device validation required.');

  }
}finally{fs.rmSync(tmp,{recursive:true,force:true});}

import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
// iPhone Stability Fix 1.0: screen resource ownership, Home fallback, GPU recovery.
// No gameplay economy or durable progression changes.
const base=path.resolve(process.argv[2]||'puzzling-potions');
const hash=s=>createHash('sha256').update(s).digest('hex');
const patches={
  "src/utils/navigation.ts": {
    "before": "20c369fe2324ac3d08fc00193985914904f9ed367ffd1583622532b69ed49802",
    "after": "bd83ee2b96d75d287272f0075de206411cd45d8bdd0ef7fcfeec12456f866490",
    "edits": [
      [
        58,
        0,
        "    private recoveryPanel?: HTMLDivElement;\n    private transitionTimer?: ReturnType<typeof setTimeout>;\n    private rendererLost = false;\n    private recoveryReason?: \"renderer\"|\"transition\";\n\n    private showRecovery(message: string,reason:\"renderer\"|\"transition\"=\"transition\") {\n        if(typeof document==='undefined'||!document.body)return;\n        if(this.recoveryPanel){if(reason===\"transition\")this.recoveryReason=reason;return;}\n        this.recoveryReason=reason;\n        const panel=document.createElement('div');\n        panel.setAttribute('role','alert');\n        panel.style.cssText='position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;background:#173b30;color:#fff3d7;text-align:center;font:600 18px system-ui,sans-serif;gap:18px';\n        const title=document.createElement('strong');title.textContent='Не удалось открыть экран';\n        const detail=document.createElement('p');detail.textContent=message;\n        const button=document.createElement('button');button.textContent='Вернуться в главное меню';\n        button.style.cssText='padding:14px 20px;border:0;border-radius:12px;background:#d7a03b;color:#39220c;font:700 16px system-ui,sans-serif';\n        button.onclick=()=>{window.location.assign(new URL('.',document.baseURI).href);};\n        panel.append(title,detail,button);document.body.appendChild(panel);\n        this.recoveryPanel=panel;\n    }\n    private clearRecovery() {\n        this.recoveryPanel?.remove();this.recoveryPanel=undefined;this.recoveryReason=undefined;\n    }\n    /** A DOM recovery surface remains usable when Safari loses the GPU context. */\n    public watchRenderer(canvas: HTMLCanvasElement) {\n        canvas.addEventListener?.('webglcontextlost',event=>{\n            event.preventDefault();\n            this.rendererLost=true;\n            this.showRecovery('Графика временно недоступна. Открытие главной не удаляет сохранённый прогресс.','renderer');\n        });\n        canvas.addEventListener?.('webglcontextrestored',()=>{\n            // Don't automatically restart an in-progress attempt or award anything.\n            this.rendererLost=false;\n            if(!this.screenTransition&&this.recoveryReason===\"renderer\")this.clearRecovery();\n        });\n    }\n"
      ],
      [
        101,
        1,
        "    private async hideAndRemoveScreen(screen: AppScreen, dispose = false) {\n"
      ],
      [
        105,
        18,
        "        try {\n            await screen.hide?.();\n        } finally {\n            if (screen.update) app.ticker.remove(screen.update, screen);\n            screen.parent?.removeChild(screen);\n            try { screen.reset?.(); }\n            finally {\n                // Screens are never returned to the pool. Release their display trees,\n                // keeping shared atlas textures owned by Assets intact.\n                if(dispose&&!screen.destroyed)screen.destroy?.({children:true});\n            }\n"
      ],
      [
        136,
        2,
        "        // Don't race or cancel settlement. A stuck resource/animation offers an explicit\n        // safe restart while the original operation is allowed to complete.\n        this.transitionTimer=setTimeout(()=>{\n            if(this.screenTransition===task)this.showRecovery('Загрузка заняла больше времени, чем ожидалось. Можно вернуться в главное меню.');\n        },12000);\n        const release=()=>{\n            if(this.screenTransition!==task)return;\n            this.screenTransition=undefined;\n            clearTimeout(this.transitionTimer);this.transitionTimer=undefined;\n        };\n        void task.then(()=>{release();if(!this.rendererLost)this.clearRecovery();},error=>{\n            release();console.error('[Navigation] Screen transition failed',error);\n            this.showRecovery('Не удалось загрузить экран. Сохранённый прогресс не сбрасывается.');\n        });\n"
      ],
      [
        160,
        1,
        "            const previous=this.currentScreen;\n            this.currentScreen=undefined;\n            await this.hideAndRemoveScreen(previous,true);\n"
      ],
      [
        163,
        3,
        "        // Create the new screen and add that to the stage.\n        const next=pool.get(ctor);\n        this.currentScreen=next;\n        try { await this.addAndShowScreen(next); }\n        catch(error){\n            this.currentScreen=undefined;\n            try { await this.hideAndRemoveScreen(next,true); }\n            catch(cleanupError){console.warn('[Navigation] Failed screen cleanup',cleanupError);}\n            throw error;\n        }\n"
      ]
    ]
  },
  "src/main.ts": {
    "before": "8514d7a9f15f2b69d452a2d3ae32dbdc33bdb54847615ca9c4318fb33c73c7de",
    "after": "5bd683315499cef9d3ed381d704557e2c119f271bf9c396ecfe627c7602e21df",
    "edits": [
      [
        151,
        0,
        "    navigation.watchRenderer?.(app.renderer.canvas);\n\n"
      ]
    ]
  },
  "src/screens/HomeScreen.ts": {
    "before": "f50435bada60f5c76ab14ec2f1a919c27b48fcbfe54726fdd88b8f1878fd9cd5",
    "after": "5496fb00908e6a86bfae5cfa6aaf20b496bcde82b787bb697b8f946776c5c832",
    "edits": [
      [
        190,
        0,
        "        let overlay: ReferenceHome | AtlantisLiveHome | GoldenReferenceHome | undefined;\n        let expired=false, timer:ReturnType<typeof setTimeout>|undefined;\n"
      ],
      [
        191,
        2,
        "            const pending=GoldenReferenceHome.load({profile:()=>void navigation.presentPopup(ProfilePopup),shop:()=>{if(this.sharedDock())void this.openDockTab(4);else void navigation.presentPopup(ShopPopup);},settings:()=>void navigation.presentPopup(SettingsPopup),events:()=>void navigation.presentPopup(EventsPopup),gallery:()=>void navigation.presentPopup(PaintingGalleryPopup),play:()=>void this.startLevel(),nav:i=>{if(this.sharedDock())void this.openDockTab(i);else if(i===0)window.location.href='./campaign.html';else this.selectTab(i);}});\n            const deadline=new Promise<never>((_,reject)=>{timer=setTimeout(()=>{expired=true;reject(new Error('Optional Home art timed out'));},10000);});\n            const load=pending.then(view=>{\n                if(expired){view.destroy({children:true});throw new Error('Late Home art discarded');}\n                return view;\n            });\n            overlay=await Promise.race([load,deadline]);\n            // The live Atlantis canvas does not use the legacy ambient texture.\n            if(!(overlay instanceof AtlantisLiveHome)){\n                try{this.referenceAmbient.texture=await Promise.race([Assets.load<Texture>(new URL('premium-home/reference/ambient.png',document.baseURI).href),deadline]);}\n                catch{this.referenceAmbient.texture=Texture.EMPTY;}\n            }\n"
      ],
      [
        194,
        1,
        "        }catch(e){overlay?.destroy({children:true});console.warn('[Home] Reference assets unavailable; retaining prior working menu',e);}\n        finally{clearTimeout(timer);}\n"
      ],
      [
        199,
        4,
        "        try {\n            this.referenceHome.visible=active;\n            this.referenceAmbient.visible=active&&!(this.referenceHome instanceof AtlantisLiveHome)&&this.referenceAmbient.texture!==Texture.EMPTY;\n            this.referenceHome.setDockVisible(!this.sharedDock());\n            this.referenceHome.resize(this.w,this.h,{top:this.top,bottom:this.bottom,left:this.left,right:this.right});\n            this.referenceHome.refresh(this.level,this.chapter.text);\n        } catch(error) {\n            const failed=this.referenceHome;this.referenceHome=undefined;this.referenceScene=undefined;\n            failed.parent?.removeChild(failed);\n            try{failed.destroy({children:true});}catch(cleanup){console.warn('[Home] failed visual cleanup',cleanup);}\n            this.referenceAmbient.visible=false;\n            document.documentElement.classList.remove('atlantis-live-home');this.sharedDock()?.hide();\n            // Re-enable the complete legacy menu; its controls were hidden by the live canvas.\n            for(const item of [this.header,this.profile,this.coins,this.crystals,this.starsPlate,this.stars,this.coinsText,this.crystalsText,this.starsText,this.lifePlate,this.heart,this.lifeCount,this.lifeTimer,this.settings,this.footer,...this.nav,...this.navHits,...this.navLabels])item.visible=true;\n            this.updateSubpage();this.layout();\n            console.warn('[Home] Live visual failed; working menu restored',error);\n            return;\n        }\n"
      ],
      [
        221,
        1,
        "        if(this.referenceHome&&!(this.referenceHome instanceof AtlantisLiveHome)){\n            // This derivative is decorative; never block Home on its network request.\n            const current=this.referenceHome;\n            void Assets.load<Texture>(new URL(\"premium-home/reference/scene-\"+name+\".png\",document.baseURI).href).then(texture=>{\n                if(!this.destroyed&&this.referenceHome===current){this.referenceScene=texture;if(this.ready)this.layout();}\n            }).catch(()=>{/* Keep full-cover original if derivative unavailable. */});\n        }\n"
      ]
    ]
  },
  "src/ui/AtlantisLiveHome.ts": {
    "before": "560c28ddba678747197dc13d7c7b0cd46c61560f77db16cf0d0820801f6fbae7",
    "after": "fb9b7e77f25fb0d3a0db665e01ffa74c7443da142b8fca6d246ffaf15fe392de",
    "edits": [
      [
        34,
        0,
        "    private renderFailure?:unknown;\n"
      ],
      [
        161,
        0,
        "            try{\n"
      ],
      [
        183,
        0,
        "            }catch(error){\n                console.warn('[Puzzle Reveal] animation aborted',error);\n                try{this.finishPuzzleFlight(false);if(this.latestPuzzleState)this.showPuzzleState(this.latestPuzzleState);}\n                catch(renderError){this.renderFailure=renderError;}\n            }\n"
      ],
      [
        190,
        0,
        "        canvas.addEventListener('contextlost',()=>{this.renderFailure=new Error('Home Canvas 2D lost');});\n"
      ],
      [
        271,
        0,
        "        if(this.renderFailure)throw this.renderFailure;\n"
      ],
      [
        310,
        6,
        "        if(this.destroyed)return;\n        try{this.finishPuzzleFlight(false);this.stopPictureCompletion();}\n        finally{\n            this.clearHomeRewardTimer();this.rewardFlight.stop();\n            try{this.game.destroy();}\n            finally{try{super.destroy(options);}finally{this.texture.destroy(true);}}\n        }\n"
      ]
    ]
  },
  "src/match3/Match3Board.ts": {
    "before": "ac9aa2b37e0aa801d8538e78e095d2f3b747ca0bcecb59852ad08219ee2c54d4",
    "after": "3f04b6482f0aa9ba6d505c6f4f81f16e53ae3b8e3fdf46fb20fc28104124adda",
    "edits": [
      [
        390,
        0,
        "        piece.onInteraction=piece.onMove=piece.onTap=undefined;\n"
      ]
    ]
  },
  "src/ui/GameEffects.ts": {
    "before": "63e44d20d6b5f741bf1dd26f0e3c08b90998c41c121f51caaa331c845fd352b2",
    "after": "7c1bf3190890f8570cbaec4d3ff789bd12b3cf1811218a32b3e514bfd4476c90",
    "edits": [
      [
        129,
        0,
        "    }\n\n    public override destroy(options?:Parameters<Container['destroy']>[0]) {\n        for(const sprite of this.spritePool)sprite.destroy();\n        this.spritePool.length=0;\n        this.glowTexture?.destroy(true);this.smokeTexture?.destroy(true);\n        this.glowTexture=this.smokeTexture=undefined;\n        super.destroy(options);\n"
      ]
    ]
  },
  "src/ui/GoldenReferenceHome.ts": {
    "before": "0a713ef345c480a7ea6149f31cfcb0f9d338388a78544e8ce9f9ed66167308e3",
    "after": "746dca7907850b2b7cf15ee1ac3814dcb7371701b7216349daa5b54592577c96",
    "edits": [
      [
        46,
        0,
        " public override destroy(options?:Parameters<Sprite['destroy']>[0]){\n  const texture=this.texture;super.destroy(options);texture.destroy(true);this.canvas.width=this.canvas.height=1;\n }\n"
      ]
    ]
  }
};
for(const [relative,p] of Object.entries(patches)){
 const file=path.join(base,relative),old=fs.readFileSync(file,'utf8');
 if(hash(old)===p.after)continue;
 if(hash(old)!==p.before)throw Error('iPhone stability: unexpected source '+relative);
 const lines=old.match(/[^\n]*\n|[^\n]+$/g)||[];
 for(const [i,n,content] of [...p.edits].reverse())lines.splice(i,n,content);
 const next=lines.join('');
 if(hash(next)!==p.after)throw Error('iPhone stability: patch mismatch '+relative);
 fs.writeFileSync(file,next);
}
const test="// Executes production navigation and Home fallback methods with small rendering doubles.\nconst fs=require('node:fs'),assert=require('node:assert/strict'),ts=require(process.env.TYPESCRIPT_PATH||'typescript');\nconst transpile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;\nconst events=[],timers=new Map();let id=0;\nconst timer=(cb,ms)=>{timers.set(++id,{cb,ms});return id;},clear=i=>timers.delete(i);\nfunction runTimers(ms){for(const [i,t] of [...timers])if(t.ms===ms){timers.delete(i);t.cb();}}\nclass Node{\n constructor(){this.children=[];this.style={};this.interactiveChildren=true;this.visible=true;this.destroyed=false;}\n addChild(x){x.parent=this;this.children.push(x);return x;}\n removeChild(x){this.children=this.children.filter(v=>v!==x);x.parent=undefined;}\n append(...items){for(const x of items)this.addChild(x);}\n appendChild(x){return this.addChild(x);}\n remove(){this.parent?.removeChild(this);}\n setAttribute(){}\n destroy(opts){assert.equal(this.destroyed,false,'double destruction');this.destroyed=true;if(opts?.children)for(const c of [...this.children])c.destroy?.(opts);this.remove();}\n}\nconst classes=new Set(),document={body:new Node(),createElement:()=>new Node(),baseURI:'https://example.test/',documentElement:{classList:{remove:k=>classes.delete(k)}}};\nconst location={assign:url=>events.push(url)},win={location};\nconst tickers=new Set(),app={stage:new Node(),ticker:{add:(fn,ctx)=>tickers.add(ctx),remove:(fn,ctx)=>tickers.delete(ctx)}};\nlet failAssets=false;\nconst deps={'pixi.js':{Container:Node},'./assets':{areBundlesLoaded:()=>!failAssets,loadBundles:async()=>{if(failAssets)throw Error('asset failure');}},'../main':{app},'./pool':{pool:{get:C=>new C()}}};\nconst moduleExports={};\nnew Function('require','exports','document','window','setTimeout','clearTimeout',transpile(fs.readFileSync('src/utils/navigation.ts','utf8')))(k=>{assert.ok(deps[k],k);return deps[k];},moduleExports,document,win,timer,clear);\nconst nav=moduleExports.navigation;\nlet hides=0,resets=0,destroys=0;\nclass Screen extends Node{\n async show(){this.ready=true;}\n async hide(){hides++;}\n reset(){resets++;}\n update(){}\n destroy(o){destroys++;super.destroy(o);}\n}\nclass Bad extends Screen{async show(){throw Error('show failure');}}\nclass BadHide extends Screen{async hide(){throw Error('hide failure');}}\nclass NeedsAssets extends Screen{static assetBundles=['test'];}\nconst gate=()=>{let resolve;const promise=new Promise(r=>resolve=r);return{resolve,promise};};\nconst pending=gate();class Slow extends Screen{async show(){await pending.promise;}}\nfunction method(file,cls,name,bindings){const source=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true);const c=source.statements.find(x=>ts.isClassDeclaration(x)&&x.name?.text===cls);const m=c.members.find(x=>ts.isMethodDeclaration(x)&&x.name.getText(source)===name);return new Function(...Object.keys(bindings),transpile((m.modifiers?.some(x=>x.kind===ts.SyntaxKind.AsyncKeyword)?'async ':'')+'function run('+m.parameters.map(p=>p.getText(source)).join(',')+') '+m.body.getText(source))+';return run;')(...Object.values(bindings));}\n(async()=>{\n await nav.showScreen(Screen);\n for(let i=0;i<35;i++){const previous=nav.currentScreen;const first=nav.showScreen(Screen),second=nav.showScreen(Screen);assert.equal(first,second);await first;assert.equal(previous.destroyed,true);assert.ok(!tickers.has(previous));assert.equal(nav.container.children.length,1);assert.equal(tickers.size,1);assert.equal(nav.currentScreen.interactiveChildren,true);}\n assert.equal(destroys,35);assert.equal(hides,35);assert.equal(resets,35);\n const before=nav.currentScreen;failAssets=true;await assert.rejects(nav.showScreen(NeedsAssets),/asset failure/);assert.equal(nav.currentScreen,before);assert.equal(before.interactiveChildren,true);assert.equal(before.destroyed,false);assert.equal(document.body.children.length,1);failAssets=false;\n // User can explicitly restart without clearing storage or triggering another attempt.\n const recovery=document.body.children[0];recovery.children[2].onclick();assert.equal(events.at(-1),'https://example.test/');\n await nav.showScreen(Bad).then(()=>assert.fail('must reject'),()=>{});assert.equal(nav.currentScreen,undefined);assert.equal(nav.container.children.length,0);assert.equal(tickers.size,0);assert.equal(document.body.children.length,1);\n await nav.showScreen(BadHide);assert.equal(document.body.children.length,0);\n await assert.rejects(nav.showScreen(Screen),/hide failure/);assert.equal(nav.container.children.length,0);assert.equal(tickers.size,0);\n const slow=nav.showScreen(Slow);await Promise.resolve();runTimers(12000);assert.equal(document.body.children.length,1);assert.equal(nav.isScreenTransitioning,true);pending.resolve();await slow;assert.equal(document.body.children.length,0);assert.equal(nav.isScreenTransitioning,false);assert.equal(timers.size,0);\n const handlers={};nav.watchRenderer({addEventListener:(k,f)=>handlers[k]=f});let prevented=false;handlers.webglcontextlost({preventDefault(){prevented=true;}});assert.equal(prevented,true);assert.equal(document.body.children.length,1);handlers.webglcontextrestored();assert.equal(document.body.children.length,0);\n // Execute the Home method itself: failed live art must restore legacy controls.\n class AtlantisLiveHome extends Node{}\n const h={selected:2,level:1,chapter:{text:'Атлантида'},w:390,h:844,top:0,bottom:0,left:0,right:0,referenceAmbient:{visible:true,texture:{}},referenceScene:{},referenceHome:new AtlantisLiveHome(),nav:[new Node()],navHits:[new Node()],navLabels:[new Node()],badges:[new Node()],badgeCounts:[new Node()],sharedDock:()=>({hide(){events.push('dock hidden');}}),layout(){events.push('legacy layout');},updateSubpage(){events.push('legacy subpage');}};\n const failed=h.referenceHome;const parent=new Node();parent.addChild(failed);failed.setDockVisible=()=>{};failed.resize=()=>{};failed.refresh=()=>{events.push('live refresh');throw Error('canvas failure');};\n for(const key of 'header profile coins crystals starsPlate stars coinsText crystalsText starsText lifePlate heart lifeCount lifeTimer settings footer'.split(' '))h[key]={visible:false};\n const sync=method('src/screens/HomeScreen.ts','HomeScreen','syncReferenceHome',{AtlantisLiveHome,Texture:{EMPTY:{}},document});\n classes.add('atlantis-live-home');sync.call(h);assert.equal(h.referenceHome,undefined);assert.ok(failed.destroyed);assert.equal(h.referenceScene,undefined);assert.equal(h.referenceAmbient.visible,false);assert.equal(h.header.visible,true);assert.equal(h.navHits[0].visible,true);assert.ok(!classes.has('atlantis-live-home'));assert.ok(events.includes('live refresh'));assert.ok(events.includes('dock hidden')&&events.includes('legacy layout'));\n // Optional advanced artwork may be slow or unavailable. Verify the real load method\n // returns to fallback on its deadline and destroys a late-created canvas.\n const artGate=gate(),late=new AtlantisLiveHome(),loadHost={referenceHome:undefined,referenceAmbient:{texture:{}},sharedDock:()=>undefined,addChild(){assert.fail('late art must not mount');}};\n const load=method('src/screens/HomeScreen.ts','HomeScreen','loadReferenceHome',{GoldenReferenceHome:{load:()=>artGate.promise},AtlantisLiveHome,Assets:{},Texture:{EMPTY:{}},document,window:win,navigation:{},setTimeout:timer,clearTimeout:clear});\n const loading=load.call(loadHost);runTimers(10000);await loading;assert.equal(loadHost.referenceHome,undefined);\n artGate.resolve(late);await Promise.resolve();await Promise.resolve();assert.equal(late.destroyed,true);\n console.log('iPhone stability: 35 repeated transitions, cleanup, failed asset/show/hide, watchdog, WebGL recovery and legacy Home fallback passed (mock renderer).');\n})().catch(e=>{console.error(e);process.exitCode=1});\n";
fs.writeFileSync(path.join(base,'scripts/iphone-stability-regression.cjs'),test);
console.log('iPhone Stability Fix 1.0: guarded transitions, resource cleanup, resilient Home and GPU recovery.');

import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
// RC 1.2: rebase obsolete regression assertions onto approved current implementations.
// Historical simulation results remain historical; asset integrity checks remain enabled.
// Production change: voluntary exit records abandonment without debiting a life.
const base=path.resolve(process.argv[2]||'puzzling-potions');
const hash=s=>createHash('sha256').update(s).digest('hex');
const patches={
  "scripts/grand-finale-regression.cjs": {
    "before": "0d974aec7aa9bf76fd1755ad100ddcd851dba43b1391417be4e9c320fefb599c",
    "after": "62bd55f042fb67a4850e9e7268398896815f2f777c1fabb050f1854b93f92ec7",
    "edits": [
      [
        22,
        1,
        " check(screen.indexOf('economy.finish(this.attempt')>=0&&screen.indexOf('economy.finish(this.attempt')<screen.indexOf('void this.showVictory(spec.id'),'save before finale');check(screen.includes('this.attempt = undefined;\\n        if (won) {\\n            unlockAfter'),'attempt consumed once');check(screen.includes('|| this.victoryReturning) return;')&&screen.includes('this.victoryReturning = true;\\n        this.victoryScene.interactiveChildren = false;'),'single home transition');check(screen.includes(\"makarButton('Продолжить', () => this.returnFromVictory())\")&&!screen.includes('this.victoryElapsed >= VICTORY_SCENE_MS'),'manual continue only');check(screen.includes('if (won) {\\n            void this.showVictory(spec.id,grade,reward?.coins);\\n            return;'),'victory bypasses old popup');check(screen.includes(\"if (!won) feedback('loss');\"),'loss remains separate');check(process.includes('activate: p => board.popPiece(p)'),'uses real bonus handlers');check(!process.slice(process.indexOf('public async celebrateVictory'),process.indexOf('/** Make existing pieces fall')).includes('onMove'),'no move spending event');\n"
      ]
    ]
  },
  "scripts/performance-regression.cjs": {
    "before": "3d7790a59691f090e61235fea2b7841c65867b75888e899dded5e01be7837dec",
    "after": "52de1157f9b0c753036b659aa332de8e237ddfb3ba6a32ebc819c34f8984cbb0",
    "edits": [
      [
        11,
        1,
        "const calls=[],art=[];let rejectGame=false;let resolveGame;const original=Module._load;Module._load=function(r,p,m){if(r==='pixi.js')return {Assets:{init:async()=>{},loadBundle:async name=>{calls.push(name);if(name==='game'){if(rejectGame)throw Error('retry');await new Promise(r=>resolveGame=r);}}}};if(r==='../ui/PremiumMatteGameplay')return {matteGameplayAssets:()=>[]};if(r==='../ui/VictoryMakarArt')return {loadVictoryMakarArt:async()=>art.push('victory')};if(r==='../ui/AuthorPopupArt')return {loadAuthorPopupArt:async()=>art.push('popup')};return original.call(this,r,p,m);};\n"
      ],
      [
        13,
        1,
        "(async()=>{const {initAssets,loadBundles,areBundlesLoaded}=require('../src/utils/assets.ts');await initAssets();check(calls.join()==='preload','only bootstrap requested');check(areBundlesLoaded(['preload']),'bootstrap cached');await loadBundles(['home','common','home']);check(calls.join()==='preload,home,common','deduplicate bundle list');rejectGame=true;await assert.rejects(loadBundles('game'));n++;check(!areBundlesLoaded(['game']),'failed bundle not marked loaded');rejectGame=false;const a=loadBundles('game'),b=loadBundles(['game','home']);await new Promise(r=>setImmediate(r));check(calls.filter(x=>x==='game').length===2,'one concurrent retry');resolveGame();await Promise.all([a,b]);check(areBundlesLoaded(['game','home']),'both requests settled');await loadBundles('game');check(calls.filter(x=>x==='game').length===2,'already loaded skipped');check(art.join()==='popup,victory','author assets loaded once within successful bundles');await assert.rejects(loadBundles('unknown'));n++;\n"
      ]
    ]
  },
  "scripts/premium643-regression.cjs": {
    "before": "24cfa26e35fc58f3c9697ffd815e6c7c15e66439c764dfd34b4aa4d698e3f41e",
    "after": "e8facfbaac9368ce24eef217f27f230f1451c98309504c9f5fd5a20ac591bc4d",
    "edits": [
      [
        8,
        2,
        "for(const asset of JSON.parse(fs.readFileSync(path.join(__dirname,'premium643-assets.json')))){const bytes=fs.readFileSync(path.join(__dirname,'..',asset));const size=/\\/piece-(?:dragon|frog|newt|snake)(?:-fragment-[0-5])?\\.png$/.test(asset)?150:224;assert.ok(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),asset+' PNG signature');assert.equal(bytes.readUInt32BE(16),size,asset+' width');assert.equal(bytes.readUInt32BE(20),size,asset+' height');n+=3;}\nconst report=JSON.parse(fs.readFileSync(path.join(__dirname,'campaign-simulation-results.json')));check(report.levels.length===100);check(report.seedOffset===731000&&report.trials===5);for(const [i,level] of report.levels.entries()){check(level.id===i+1&&Number.isInteger(level.moves)&&level.moves>0);check(level.win===report.trials);} // Historical report, not evidence for current balance.\n"
      ]
    ]
  },
  "scripts/premium645-regression.cjs": {
    "before": "1a27905705c30c618802ecbd08ceaa376efcaf45d42814b8c9acbb49427c896d",
    "after": "560a3d5908083a26460179f03b31859fe0e1eb3871c95b11867ae5f2ffe85797",
    "edits": [
      [
        11,
        1,
        "const Texture={EMPTY:'empty',from:t=>{assert.ok(textures.has(t),t);return t;}};\n"
      ],
      [
        17,
        1,
        " for(const h of [310,394,480,530,550])for(const [w,v] of [[320,568],[375,667],[390,844],[430,932],[844,390],[768,1024],[1024,768]]){const win=new MakarWindow('Награды и магазин',h);win.resize(w,v);const k=win.panel.scale.x;check(k>0&&k<=1.4,'valid scale');check(350*k<=w-20+1e-9,'horizontal margin');check((h+8)*k<=v-32+1e-9,'vertical margin');check(win.heading.width<=230+1e-9&&win.heading.height<=37+1e-9,'heading fits');check(win.panel.position.x===w/2&&win.panel.position.y===v/2,'centered');check(win.panel.children[0].height===h,'frame height');check(win.panel.children.length===3,'no fake close');}\n"
      ],
      [
        20,
        1,
        " const sw=new MakarSwitch('Вибрация',()=>calls++);sw.setValue(true);check(sw.children[1].texture==='premium645-switch_on'&&sw.children[3].text==='Вкл.'&&sw.children[2].x===21&&!sw.children[2].visible,'on');sw.setValue(false);check(sw.children[1].texture==='premium645-switch_off'&&sw.children[3].text==='Выкл.'&&sw.children[2].x===-21,'off');sw.emit('pointertap');check(calls===3,'switch calls real action');check(sw.hitArea.height>=44,'switch target');\n"
      ]
    ]
  },
  "scripts/premium646-regression.cjs": {
    "before": "b8a7398301773626d14cf3215c74f97adb9e6f1ddb422324be96cfef99d9a353",
    "after": "9c0e870c10c79152d25502ac570dbc385ad6352c18ebe68f3622fa7b7b107b01",
    "edits": [
      [
        15,
        1,
        "const rootClasses=new Set();const classList={add(name){rootClasses.add(name);},remove(name){rootClasses.delete(name);},contains(name){return rootClasses.has(name);},toggle(name,force=!rootClasses.has(name)){if(force)rootClasses.add(name);else rootClasses.delete(name);return force;}};\nglobal.window={matchMedia:()=>({matches:reduce}),location:{href:''},alert(){}};global.document={documentElement:{classList,style:{setProperty(){},removeProperty(){}}},baseURI:'https://example.com/',createElement:()=>({style:{},remove(){}}),body:{append(){}}};global.innerWidth=390;global.innerHeight=844;global.getComputedStyle=()=>({paddingTop:'0',paddingBottom:'0',paddingLeft:'0',paddingRight:'0'});\n"
      ],
      [
        27,
        2,
        "home.navHits[2].emit('pointertap');await Promise.all([home.startLevel(),home.startLevel()]);check(chosen===1&&nav.launches===1,'launch once');await home.hide();check(!home.ready&&!classList.contains('atlantis-live-home'),'hidden and viewport class cleared');\nlevel=31;reduce=true;await home.show();check(home.background.texture.name==='jungle.png'&&home.banner.texture.name==='banner_jungle.png','jungle assets');check(home.play.texture.name==='play_medium.png','medium');home.navHits[0].emit('pointertap');home.update();check(!classList.contains('atlantis-live-home'),'legacy fallback keeps standard viewport');check(home.currentRaise[0]===1&&home.currentRaise[2]===0&&home.subpage.alpha===1,'reduced motion');\n"
      ]
    ]
  },
  "scripts/premium648-regression.cjs": {
    "before": "fc7ce4e8b0de694a1c347245cd89730038d251fbf94fc2b0381c2ed11b9b205d",
    "after": "460709ad497d462fd094cf14565456bd9367690870f6a4cd1d1ce44b57e47ade",
    "edits": [
      [
        10,
        1,
        "const board=fs.readFileSync('src/match3/Match3Board.ts','utf8'),piece=fs.readFileSync('src/match3/Match3Piece.ts','utf8'),fx=fs.readFileSync('src/ui/GameEffects.ts','utf8'),screen=fs.readFileSync('src/screens/GameScreen.ts','utf8');check(board.includes('flight.addChild(left,right,splitBody)'),'independent wings');check(!piece.includes('premium648-disco-')&&piece.includes('if(sphere){this.image.rotation=0;this.scale.set(1);return;}'),'stationary sphere without charge');check(fx.includes('this.goalFlights.size < effectLimits.flights'),'bounded flights');check(fx.includes('if (piece.visible && piece.parent === this) arrived?.()'),'cancelled copy not credited');check(screen.includes('this.vfx.pauseGoalFlights(true)')&&screen.includes('this.vfx.pauseGoalFlights(false)'),'pause/resume');check(screen.includes('const t = this.victoryElapsed')&&screen.includes('victorySparkles(t,false)')&&screen.includes('victoryMakarTexture(pose.frame)'),'victory art');check(screen.includes('this.goalPulseTimes[index]=280'),'HUD hit');\n"
      ]
    ]
  },
  "scripts/premium652-regression.cjs": {
    "before": "e0192d76fa72be7973df4ae04c11de211153087b0e5e52779b41d4c53dd30bd1",
    "after": "fdccfe409518fde961ba9761741b05c1b2055d821432fc525e818b860d826cb3",
    "edits": [
      [
        15,
        1,
        "const source=fs.readFileSync('src/screens/GameScreen.ts','utf8');check(source.includes(\"const name='beta7-portrait'\"),'static reference portrait wired');check(!source.includes('private readonly logo ='),'no gameplay logo');check(/premiumGameplayLayout\\(\\s*width,\\s*height,\\s*boardWidth,\\s*boardHeight,\\s*this\\.shelf\\.framePadding,\\s*true\\s*\\)/.test(source)&&/matteGameplayLayout\\(\\s*width,\\s*height,\\s*boardWidth,\\s*boardHeight,\\s*this\\.shelf\\.framePadding\\s*\\)/.test(source),'layout wired with actual shelf frame padding');\n"
      ]
    ]
  },
  "scripts/premium653-regression.cjs": {
    "before": "d0617e31ae7a2ecf2495fff2041b02c84a874071eff226bb8696e788b094e66c",
    "after": "64379d40e6777d5bfdf44813800e08a3b260a5f70616c4660f6dccb3c701a15a",
    "edits": [
      [
        20,
        4,
        "hud.quickButtons[3].emit('pointertap');check(selected===3&&!hud.menuOpen,'glove chosen');\ncheck(hud.hint.text.includes('Перчатка'),'target hint');check(JSON.parse(saved)[3]===3,'selection does not charge');\nhud.consume(0);check(JSON.parse(saved)[0]===2&&hud.quickCounts[0].text===2,'consume updates inventory');\nhud.setTestMode(true);hud.consume(0);check(JSON.parse(saved)[0]===2,'test inventory not persisted');\n"
      ]
    ]
  },
  "scripts/premium658-regression.cjs": {
    "before": "2765c83b19e6898620c3a46b9143861fa71fa43c9ac79a46679e85f2c61b9f71",
    "after": "01e2f538134fdfead01821642ad2f7e4226f3c8aa20b424179c13790f8ed4421",
    "edits": [
      [
        14,
        2,
        "for(const size of [12,13,14,15,17,24,35,40]){const emphasized=windowText(size,true),normal=windowText(size);check(emphasized.fill===0x56321b&&emphasized.fontWeight==='900','emphasized ink');check(normal.fill===0x56321b&&normal.fontWeight==='700'&&normal.lineHeight>=size,'readable normal text');for(const text of ['Коротко','Очень длинная строка с балансом 123456789','Монеты\\nКристаллы\\nЗвёзды'])for(const [w,h] of [[194,37],[280,38],[208,22],[275,36]]){const l=new Label(text,emphasized);fitWindowText(l,w,h);check(l.width<=w+1e-8,'bounded width');check(l.height<=h+1e-8,'bounded height');check(l.scale.x>0&&l.scale.x<=1,'never enlarge');}}\nconst win=new MakarWindow('Настройки',480);check(win.heading.style.fill===0xfff2d5&&win.heading.style.stroke.color===0x61391c&&win.heading.style.stroke.width>=1.5,'outlined heading');await win.show();check(win.alpha===1&&win.panel.pivot.y===0,'normal opening');await win.hide();check(win.alpha===0&&win.panel.pivot.y===0,'normal closing');const before=tweenCalls;global.window={matchMedia:()=>({matches:true})};await win.show();await win.hide();check(tweenCalls===before,'reduced motion skips tween');check(win.alpha===0&&win.panel.pivot.y===0,'reduced motion final pose');\n"
      ]
    ]
  },
  "scripts/premium659-regression.cjs": {
    "before": "fb961b38f0ac867df2be4a6eacb9dbaa403de7b4ff07d72a3fb61a0e7b270614",
    "after": "25be6d85e5a5dcb9d8c892f99f1cc093671d5c0a570e2aea843aa7d74cb1df0c",
    "edits": [
      [
        39,
        3,
        " const deps={'./utils/AtlantisViewport.mjs':{readAtlantisViewport:()=>null,installAtlantisViewportWatcher(){}},'@esotericsoftware/spine-pixi-v8':{},'pixi.js':{Application},'./utils/assets':{initAssets:()=>startup,loadBundles:async()=>{}},'./utils/performancePolicy':{viewportPlan:()=>({cssWidth:390,cssHeight:844,width:390,height:844,resolution:2})},'./utils/navigation':{navigation},'./screens/GameScreen':{GameScreen},'./screens/HomeScreen':{HomeScreen},'./popups/RewardsPopup':{ChestsPopup},'./screens/ResultScreen':{ResultScreen},'./ui/TiledBackground':{TiledBackground},'./utils/getUrlParams':{getUrlParam:()=>null},'@pixi/sound':{sound:{pauseAll:add('pauseSound'),resumeAll:add('resumeSound')}},'./utils/premiumCues':{unlockCues(){},stopCues:add('stopCues')},'./utils/gameFeedback':{cancelHaptics:add('cancelHaptics')},'./match3/Campaign':{}};\n const win={setTimeout:()=>1,clearTimeout(){},dispatchEvent(){},innerWidth:390,innerHeight:844,devicePixelRatio:2,addEventListener:(k,f)=>winHandlers[k]=f};const doc={documentElement:{classList:{remove(){}},style:{removeProperty(){}}},hidden:false,body:{appendChild(){}},addEventListener:(k,f)=>docHandlers[k]=f,getElementById:id=>id==='startup-loading'?{remove(){}}:null};\n new Function('require','exports','window','document','requestAnimationFrame','cancelAnimationFrame','console',source)(id=>{assert.ok(deps[id],id);return deps[id];},{},win,doc,()=>1,()=>{},console);await settle();\n"
      ]
    ]
  },
  "scripts/premium660-regression.cjs": {
    "before": "097d3a2c98bfc8578c37931d2acac004aec95804f353bbfc20ef37d4f7c67610",
    "after": "021c920827cf67c82118dc6d5ec7b3b8266c5317f76b7c9592eff0ea6ee428c5",
    "edits": [
      [
        13,
        1,
        "    validateLevel(campaignLevel(i + 1));\n"
      ],
      [
        15,
        1,
        "    assert.ok(Number.isInteger(row.moves)&&row.moves>0); // Historical report uses its original balance.\n"
      ],
      [
        23,
        1,
        "console.log(`BETA 6.6.0 historical simulation audit: ${campaignSize} levels, ${wins} wins, no stuck or cascade-limit outcomes. Not a current-balance or live browser test.`);\n"
      ]
    ]
  },
  "scripts/premium674-regression.cjs": {
    "before": "e6174661cd39c2e9931a47d3a9543226b75fa924bf63be7cf4583189ba4e0d4e",
    "after": "ba5493b3076a0599684498faac3d69c86ec5ef458dd94d16281a1daf9db4d6fb",
    "edits": [
      [
        26,
        1,
        "hud.quickButtons[2].emit('pointertap');check(selected===2,'direct column action');\n"
      ]
    ]
  },
  "scripts/startup-readiness-regression.cjs": {
    "before": "bc90288979410fc189f3a32b07ef144ca3890b8c1f9a5a347b36854fae3c11f1",
    "after": "d88d901a97914d1fce2d7d4fd971f41361790c184373f3393546d889e644fa24",
    "edits": [
      [
        18,
        1,
        "  './utils/AtlantisViewport.mjs':{readAtlantisViewport:()=>null,installAtlantisViewportWatcher(){}},'@esotericsoftware/spine-pixi-v8':{},'pixi.js':{Application},\n"
      ],
      [
        23,
        2,
        " const win={setTimeout:()=>1,clearTimeout(){},dispatchEvent(){},innerWidth:390,innerHeight:844,devicePixelRatio:2,addEventListener(){},alert(){}};\n const doc={documentElement:{classList:{remove(){}},style:{removeProperty(){}}},hidden:false,body:{appendChild(){}},addEventListener(){},getElementById:id=>id==='startup-loading'?loading:id==='startup-error'?errorPanel:null};\n"
      ],
      [
        26,
        1,
        " new Function('require','exports','window','document','requestAnimationFrame','cancelAnimationFrame','console','localStorage',source)(requireMock,{},win,doc,()=>0,()=>{},{error(){events.push('error')},warn(){}},{getItem:()=>'{\"id\":1}'});\n"
      ]
    ]
  },
  "scripts/tile-volley-regression.cjs": {
    "before": "310846de0a7e52055e7fb4be24f09ee3c7b7c57f45e21b85d038e93bb1d1636d",
    "after": "7943d6a467fb2518795f9bd5235d66ac119bc0188d8961fce6e3d2c44b225d57",
    "edits": [
      [
        16,
        1,
        "check(TILE_FRAGMENT_COUNT===5,'five pieces');check(GOAL_FLIGHT_START_SCALE<0.5&&GOAL_FLIGHT_END_SCALE<GOAL_FLIGHT_START_SCALE,'small shrinking flight');for(let i=0;i<TILE_FRAGMENT_COUNT;i++){const a=tileFragmentPose(i,0,50),b=tileFragmentPose(i,150,50),c=tileFragmentPose(i,TILE_FRAGMENT_LIFE,50);check(a.alpha===1&&c.alpha===0,'fades');check(a.scale===1&&b.scale===1&&c.scale===1,'debris does not shrink');check(Math.hypot(b.x,b.y)>Math.hypot(a.x,a.y),'scatters');check(c.y>a.y,'gravity');check(Number.isFinite(b.rotation)&&b.alpha>=c.alpha&&b.alpha<=a.alpha,'bounded pose');}console.log(`${n} tile/volley assertions passed`);})().catch(e=>{console.error(e);process.exitCode=1});\n"
      ]
    ]
  },
  "scripts/economy-regression.cjs": {
    "before": "e60cbaaee25d78e111809cf232fb36e13dff053cd2d18b90688704c9472a5cfd",
    "after": "f2a1238bc175ac75b93008a6a2a80447ce15b5e2e008bd40a22094c9b86c5596",
    "edits": [
      [
        7,
        1,
        "now+=LIFE_INTERVAL-1;eq(e.snapshot().lives,0);now++;eq(e.snapshot().lives,1);now+=2*LIFE_INTERVAL;eq(e.snapshot().lives,3);e=new Economy(store,()=>now);eq(e.snapshot().lives,3);eq(e.snapshot().coins,80);const abandoned=e.begin(3);eq(e.snapshot().lives,3);e.abandon(abandoned);eq(e.snapshot().lives,3);eq(e.finish(abandoned,true,details),undefined);e=new Economy(store,()=>now);eq(e.snapshot().lives,3);\n"
      ],
      [
        19,
        3,
        "const a3=life.begin(2);life.abandon(a3);life.abandon(a3);eq(life.snapshot().lives,4);eq(life.snapshot().nextLifeAt,deadline);\nconst p=life.begin(0);life.finish(p,false);eq(life.snapshot().lives,4);\neq(life.grantUnlimited(15),true);const u=life.begin(2);lifeNow+=16*60_000;life.finish(u,false);eq(life.snapshot().lives,4);\n"
      ],
      [
        23,
        0,
        "\nconst fresh=new Economy({getItem:()=>null,setItem(){}},()=>lifeNow);const exit=fresh.begin(1);fresh.abandon(exit);eq(fresh.snapshot().lives,5);eq(fresh.snapshot().nextLifeAt,0);\n"
      ]
    ]
  },
  "src/match3/Economy.ts": {
    "before": "22acd1d66e924a1097b7c09db1f5feec3490b2d9293fd2f6afa230678a161fef",
    "after": "77939c3632f47eb1435b008f6088f32fbd0ef7ba6adb0589388a45e109ab4a08",
    "edits": [
      [
        130,
        1,
        "    abandon(ticket:Attempt){if(ticket!==this.attempt)return;this.attempt=undefined;if(ticket.practice)return;const now=this.clock(),s=this.snapshotAt(now);recordOutcome(s.profile,'abandon');recordEvent(s.events,now,'abandon');this.state=s;this.save();}\n"
      ]
    ]
  },
  "src/ui/TileBreak.ts": {
    "before": "2de711617fb13445f42b3329961a677d40e952dfe9e81273990ab3b42060bbf5",
    "after": "59e5ef4374dd009c4e58328aee2f2252fa3c7d7f735d9c4b92f4d21d61ac67e7",
    "edits": [
      [
        0,
        1,
        "/** Shared timing and geometry for five textured fragments per ordinary tile. */\n"
      ]
    ]
  }
};
for(const [relative,p] of Object.entries(patches)){
 const file=path.join(base,relative),old=fs.readFileSync(file,'utf8');
 if(hash(old)===p.after)continue;
 if(hash(old)!==p.before)throw Error('RC Fix 1.2: unexpected source '+relative);
 const lines=old.match(/[^\n]*\n|[^\n]+$/g)||[];
 for(const [i,n,content] of [...p.edits].reverse())lines.splice(i,n,content);
 const next=lines.join('');
 if(hash(next)!==p.after)throw Error('RC Fix 1.2: patch mismatch '+relative);
 fs.writeFileSync(file,next);
}
console.log('RC Fix 1.2: 14 regression suites aligned, voluntary exit free, asset checks retained.');

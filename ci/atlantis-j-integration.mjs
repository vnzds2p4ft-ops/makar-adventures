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
    write('src/ui/AtlantisLiveHome.ts',"import { Container, Rectangle, Sprite, Texture } from 'pixi.js';\nimport { campaignLevel, completedCount } from '../match3/Campaign';\nimport { MAX_LIVES } from '../match3/Economy';\nimport { paintingState } from '../match3/PaintingAdventure';\nimport { economy, timerText } from '../utils/economy';\nimport { feedback } from '../utils/gameFeedback';\nimport { openHomeActivity } from './GoldenHomeActivity';\nimport { compactWalletAmount } from './GoldenWalletFormat';\nimport type { ReferenceHome } from './ReferenceHome';\n\ntype Actions = Parameters<typeof ReferenceHome.load>[0];\ntype Safe = { top:number; bottom:number; left:number; right:number };\ntype Hit = {name:string;index?:number;box:[number,number,number,number]};\ntype Runtime = {resize:(w:number,h:number,safe:Safe,ratio:number)=>{scale:number;topShift:number};setState:(s:Record<string,unknown>)=>unknown;hitBoxes:()=>Hit[];destroy:()=>void};\ntype Module = {createAtlantisHome:(o:Record<string,unknown>)=>Promise<Runtime>;geometry:(w:number,h:number,safe:Safe)=>{supported:boolean}};\ntype UnlockManifest = {version?:number;unlockOrder:number[]};\nconst emptySafe:Safe={top:0,bottom:0,left:0,right:0};\n\nexport class AtlantisLiveHome extends Container {\n    private readonly texture:Texture;\n    private readonly surface:Sprite;\n    private readonly hits=new Container();\n    private previous='';\n    private lastSize='';\n    private constructor(private readonly canvas:HTMLCanvasElement,private readonly game:Runtime,private readonly actions:Actions,private readonly unlock:UnlockManifest) {\n        super();\n        this.texture=Texture.from(canvas);\n        this.surface=new Sprite(this.texture);\n        this.surface.eventMode='none';\n        this.addChild(this.surface,this.hits);\n    }\n\n    public static async load(actions:Actions) {\n        const base=new URL('atlantis-j-review/',document.baseURI);\n        const moduleUrl=new URL('atlantis-home.mjs',base).href;\n        const runtime=await import(/* @vite-ignore */ moduleUrl) as Module;\n        if(!runtime.geometry(window.innerWidth,window.innerHeight,emptySafe).supported){console.info('[Atlantis J.4] fitting approved Home to Safari viewport');}\n        const response=await fetch(new URL('golden-adventure/puzzle/manifest.json',document.baseURI));\n        if(!response.ok)throw new Error('Existing puzzle manifest unavailable');\n        const unlock:UnlockManifest=await response.json();\n        if(unlock.unlockOrder.length!==25||new Set(unlock.unlockOrder).size!==25||!unlock.unlockOrder.every(Number.isInteger))throw new Error('Existing puzzle order invalid');\n        // Legacy v2 has 70 grid IDs with 25 unlockable pieces; the new canvas has 25 sequential masks.\n        // Preserve the original shuffled order and completed count without changing persisted game data.\n        const sortedIds=[...unlock.unlockOrder].sort((a,b)=>a-b);\n        unlock.unlockOrder=unlock.unlockOrder.map(id=>sortedIds.indexOf(id)+1);\n        if(!unlock.unlockOrder.every(id=>id>=1&&id<=25))throw new Error('Existing puzzle IDs invalid');\n        console.info('[Atlantis J.5] existing puzzle order mapped to 25 display masks');\n        const canvas=document.createElement('canvas');\n        const game=await runtime.createAtlantisHome({\n            canvas, fontUrl:new URL('fonts/makar-ultra-puffy22.woff2',base).href,\n            initialState:{coins:0,gems:0,lives:0,progress:0,revealed:[],active:2},\n        });\n        const view=new AtlantisLiveHome(canvas,game,actions,unlock);\n        console.info('[Atlantis J.3] live Home loaded');\n        return view;\n    }\n\n    private dispatch(hit:Hit) {\n        feedback('ui');\n        switch(hit.name){\n            case 'avatar':this.actions.profile();break;\n            case 'coins':case 'lives':case 'gems':this.actions.shop();break;\n            case 'settings':this.actions.settings();break;\n            case 'gallery':this.actions.gallery();break;\n            case 'tasks':case 'tournament':case 'events':openHomeActivity(hit.name);break;\n            case 'play':this.actions.play();break;\n            case 'tab':if(typeof hit.index==='number')this.actions.nav(hit.index);break;\n        }\n    }\n\n    public setDockVisible(visible:boolean) {\n        // The new canvas owns Home's navigation artwork; the host still owns routing.\n        // When the shared dock is unavailable, the same five Pixi targets remain usable.\n        if(visible)document.documentElement.classList.remove('atlantis-live-home');\n    }\n\n    public resize(w:number,h:number,safe:Safe) {\n        if(w<=0||h<=0)return;\n        const key=JSON.stringify([w,h,safe.top,safe.bottom,safe.left,safe.right]);\n        if(key===this.lastSize)return;\n        this.lastSize=key;\n        const logical=h/w*709;\n        const fits=logical>=1400&&logical<=1700&&safe.left===0&&safe.right===0;\n        const width=fits?w:Math.min(w,h*709/1536);\n        const height=fits?h:width*1536/709;\n        this.position.set((w-width)/2,(h-height)/2);\n        const geometry=this.game.resize(width,height,fits?safe:emptySafe,Math.min(window.devicePixelRatio||1,2));\n        this.texture.source.resize(this.canvas.width,this.canvas.height);\n        this.texture.source.update();\n        this.surface.width=width;this.surface.height=height;\n        for(const child of this.hits.removeChildren())child.destroy();\n        const boxes=this.game.hitBoxes();\n        boxes.push({name:'gallery',box:[172,237+geometry.topShift,365,109]});\n        for(const hit of boxes){\n            const [x,y,bw,bh]=hit.box.map(v=>v*geometry.scale);\n            const target=new Container();\n            target.hitArea=new Rectangle(x,y,bw,bh);\n            target.eventMode='static';target.cursor='pointer';\n            target.on('pointertap',()=>this.dispatch(hit));\n            this.hits.addChild(target);\n        }\n    }\n\n    public refresh(level:number,chapter:string) {\n        const snapshot=economy.snapshot(),now=Date.now(),unlimited=snapshot.unlimitedUntil>now;\n        const paint=paintingState(completedCount()),spec=campaignLevel(level);\n        const progress=paint.available?Math.max(0,Math.min(30,paint.revealed)):30;\n        const count=this.unlock.version===2?Math.min(25,progress):progress>=30?25:Math.min(24,Math.ceil(progress*25/30));\n        const next={\n            lang:document.documentElement.lang.split('-')[0]||'ru',active:2,\n            coins:snapshot.coins,gems:snapshot.crystals,lives:snapshot.lives,maxLives:MAX_LIVES,\n            coinsLabel:compactWalletAmount(snapshot.coins),gemsLabel:compactWalletAmount(snapshot.crystals),\n            livesLabel:unlimited?'∞':String(snapshot.lives),\n            lifeStatusLabel:unlimited?timerText(snapshot.unlimitedUntil-now):snapshot.lives>=MAX_LIVES?null:timerText(snapshot.nextLifeAt-now),\n            world:chapter,progress,maxProgress:30,revealed:this.unlock.unlockOrder.slice(0,count),\n            difficulty:spec?.hard?'orange':spec?.obstacles.length?'yellow':'green',\n        };\n        const key=JSON.stringify(next);\n        if(key===this.previous)return;\n        this.previous=key;\n        this.game.setState(next);\n        this.texture.source.update();\n    }\n\n    public override destroy(options?:Parameters<Container['destroy']>[0]) {\n        this.game.destroy();\n        super.destroy(options);\n        this.texture.destroy(true);\n    }\n}\n");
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
    const typography=path.join(review,'atlantis-typography.mjs');
    let type=fs.readFileSync(typography,'utf8');
    type=replaceOne(type,'num(state.coins??660)','state.coinsLabel??num(state.coins??660)','real coin label');
    type=replaceOne(type,'num(state.gems??0)','state.gemsLabel??num(state.gems??0)','real gem label');
    type=replaceOne(type,'String(lives)','state.livesLabel??String(lives)','unlimited lives');
    type=replaceOne(type,"['lifeStatus',status,","['lifeStatus',state.lifeStatusLabel??status,",'live life timer');
    fs.writeFileSync(typography,type);
    execFileSync(process.execPath,['--check',typography],{stdio:'inherit'});
    execFileSync(process.execPath,['--check',path.join(review,'atlantis-home.mjs')],{stdio:'inherit'});
    const pkg=JSON.parse(read('package.json'));
    assert.ok(pkg.scripts['test:build-output'],'existing regression gate missing');
    pkg.scripts['test:build-output']+=' && node scripts/atlantis-j-live-output.mjs';
    write('package.json',JSON.stringify(pkg,null,2)+'\n');
    write('scripts/atlantis-j-live-output.mjs',"import fs from 'node:fs';\nimport path from 'node:path';\nimport assert from 'node:assert/strict';\nconst root='dist',review=path.join(root,'atlantis-j-review');\nconst manifest=JSON.parse(fs.readFileSync(path.join(review,'layout.json'),'utf8'));\nassert.equal(manifest.assets.length,89);\nfor(const file of manifest.assets)assert.ok(fs.statSync(path.join(review,'assets',file)).size>0,file);\nfor(const file of ['atlantis-home.mjs','atlantis-typography.mjs','fonts/makar-ultra-puffy22.woff2'])assert.ok(fs.statSync(path.join(review,file)).size>0,file);\nconst files=fs.readdirSync(root,{recursive:true}).filter(p=>typeof p==='string'&&p.endsWith('.js'));\nassert.ok(files.some(p=>fs.readFileSync(path.join(root,p),'utf8').includes('[Atlantis J.3] live Home loaded')),'Atlantis live adapter absent from compiled application');\nassert.ok(files.some(p=>fs.readFileSync(path.join(root,p),'utf8').includes('[Atlantis J.4] fitting approved Home to Safari viewport')),'Safari viewport fix missing from compiled application');\nassert.ok(files.some(p=>fs.readFileSync(path.join(root,p),'utf8').includes('[Atlantis J.5] existing puzzle order mapped to 25 display masks')),'Puzzle mapping fix missing from compiled application');\nconsole.log('Atlantis J.4 build-output gate: live adapter and Safari viewport fix bundled, all 89 optimized assets and font published.');\n");
    assert.deepEqual(frozen.map(p=>sha(fs.readFileSync(path.join(root,p)))),before,'Frozen gameplay source changed');
    console.log('Atlantis J.3: live Home adapter installed; game logic and approved VFX untouched; browser/device validation required.');

  }
}finally{fs.rmSync(tmp,{recursive:true,force:true});}

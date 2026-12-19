// Performance & Stability 3.0: visual resources, single-flight navigation, background work.
// Campaign, wallet, board, bonus rules and all approved graphics remain unchanged.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {fileURLToPath} from 'node:url';
const root=path.resolve(process.argv[2]||'puzzling-potions'),rt=process.env.PERFORMANCE_V3_RUNTIME||fileURLToPath(new URL('./performance-v3/',import.meta.url));
const marker='MAKAR_PERFORMANCE_V3',read=f=>fs.readFileSync(path.join(rt,f),'utf8');
const once=(s,a,b,label)=>{assert.equal(s.split(a).length,2,'Performance V3 anchor: '+label);return s.replace(a,()=>b);};
function navigation(s){
 if(s.includes(marker))return s;
 s='// '+marker+'\n'+s;
 s=once(s,'    private popupTransition = false;','    private popupTransition = false;\n    private screenTransition?: Promise<void>;\n    public get isScreenTransitioning(){return this.screenTransition!==undefined;}','route state');
 s=once(s,'    public async showScreen(ctor: AppScreenConstructor) {',`    public showScreen(ctor: AppScreenConstructor): Promise<void> {
        // First accepted navigation wins until its transition completes.
        // Coalesce rapid taps/reentrant callbacks instead of constructing two games.
        if(this.screenTransition)return this.screenTransition;
        const task=Promise.resolve().then(()=>this.performScreenTransition(ctor));
        this.screenTransition=task;
        const release=()=>{if(this.screenTransition===task)this.screenTransition=undefined;};
        void task.then(release,release);
        return task;
    }
    private async performScreenTransition(ctor: AppScreenConstructor) {`,'single route flight');
 s=once(s,'        if (this.popupTransition || this.currentPopup) return;','        if (this.screenTransition || this.popupTransition || this.currentPopup) return;','no popup during route');
 // If a popup fails during its show/hide, always detach its ticker.
 // Normal successful popup lifecycles and existing pause/resume calls are preserved.
 s=once(s,'            if (popup.parent) {\n                if (popup.update) app.ticker.remove(popup.update, popup);\n                popup.parent.removeChild(popup);\n            }','            if (popup.update) app.ticker.remove(popup.update, popup);\n            popup.parent?.removeChild(popup);','failed popup ticker cleanup');
 return s;
}
function main(s){
 if(s.includes(marker))return s;
 assert.ok(s.includes('AUTHOR_SOUND_HAPTICS_V2'));
 s='// '+marker+'\n'+s;
 s=once(s,'let startupReady = false;','let startupReady = false;\n'+read('warmup.txt').trimEnd(),'deferred prefetch');
 s=once(s,'    if (hidden) {\n        sound.pauseAll();','    if (hidden) {\n        cancelGameWarmup();\n        if(resizeFrame!==undefined){cancelAnimationFrame(resizeFrame);resizeFrame=undefined;}\n        sound.pauseAll();','cancel queued work while hidden');
 s=once(s,'        if (startupReady) navigation.focus();','        if (startupReady) {navigation.focus();scheduleGameWarmup();}','resume idle prefetch');
 const old=`    // Warm only gameplay after the menu can paint. Deep-linked result assets stay on demand.
    if (navigation.currentScreen instanceof HomeScreen) {
        requestAnimationFrame(() => requestAnimationFrame(() => {
            if (!document.hidden && !pageHidden) void loadBundles('game').catch(error => console.warn('[Assets] Game warmup failed; will retry on demand', error));
        }));
    }`;
 return once(s,old,'    // Do not compete with initial Home painting, navigation or hidden-page work.\n    scheduleGameWarmup();','schedule idle warmup');
}
function typography(s){
 if(s.includes(marker))return s;
 s='// '+marker+'\n'+s;
 const font='export async function loadOriginalFont(url){ready=false;const face=new FontFace(FAMILY,`url(${JSON.stringify(url)})`,{weight:\'900\',style:\'normal\'});await face.load();document.fonts.add(face);await document.fonts.ready;if(face.status!==\'loaded\')throw Error(\'Ultra Puffy 2.2 failed to load\');ready=true;return face;}';
 s=once(s,font,read('font.txt').trimEnd(),'deduplicated font load');
 s=once(s,'export function fitText(ctx,text,box,preferred,style){','function measureFit(ctx,text,box,preferred,style){','original exact measurements');
 s=once(s,'export function drawTypography(ctx,state={},filter=()=>true){',read('fit-cache.txt').trimEnd()+'\nexport function drawTypography(ctx,state={},filter=()=>true){','bounded per-canvas fit cache');
 return s;
}
function home(s){
 if(s.includes(marker))return s;
 assert.ok(s.includes('AUTHOR_SOUND_HAPTICS_V2'));
 s='// '+marker+'\n'+s;
 s=once(s,'texture:Texture;target:PieceTarget;start:number;raf:number;placed:boolean','texture:Texture;canvas:HTMLCanvasElement;target:PieceTarget;start:number;raf:number;placed:boolean','puzzle canvas ownership');
 s=once(s,'badgeTexture:Texture;glowTexture:Texture;raf:number','badgeTexture:Texture;glowTexture:Texture;canvases:HTMLCanvasElement[];raf:number','picture canvas ownership');
 s=once(s,'        f.badgeTexture.destroy(true);f.glowTexture.destroy(true);','        f.badgeTexture.destroy(true);f.glowTexture.destroy(true);\n        for(const c of f.canvases){c.width=1;c.height=1;}','release celebration backing stores');
 s=once(s,'const f={root,badgeTexture,glowTexture,raf:0};','const f={root,badgeTexture,glowTexture,canvases:[art.badge,art.glow],raf:0};','retain owned canvas refs');
 s=once(s,'        f.texture.destroy(true);','        f.texture.destroy(true);\n        f.canvas.width=1;f.canvas.height=1;','release puzzle backing store');
 s=once(s,'sprite,sparkles,texture,target,start:performance.now()+180','sprite,sparkles,texture,canvas:art.canvas,target,start:performance.now()+180','retain owned puzzle canvas');
 return s;
}
const frozen=['src/match3/Economy.ts','src/match3/Campaign.ts','src/match3/Match3Board.ts','src/match3/Match3Actions.ts','src/match3/Match3Special.ts','src/match3/Match3Piece.ts','src/screens/GameScreen.ts','src/ui/GameEffects.ts','src/utils/gameFeedback.ts','src/utils/premiumCues.ts','src/utils/audio.ts','src/ui/RewardFlight.ts','public/atlantis-j-review/layout.json'].filter(f=>fs.existsSync(path.join(root,f)));
const hash=f=>createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex'),before=frozen.map(hash);
const files=[['src/main.ts',main],['src/utils/navigation.ts',navigation],['src/ui/AtlantisLiveHome.ts',home],['public/atlantis-j-review/atlantis-typography.mjs',typography]].map(([f,patch])=>{const p=path.join(root,f),s=patch(fs.readFileSync(p,'utf8'));assert.equal(patch(s),s);return [p,s]});
const pkgPath=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath,'utf8'));assert.ok(pkg.scripts['test:build-output'].includes('author-sound-haptics-v2-live-output.mjs'));
for(const [p,s] of files)fs.writeFileSync(p,s);
if(!pkg.scripts['test:build-output'].includes('performance-v3-live-output.mjs')){pkg.scripts['test:build-output']+=' && node scripts/performance-v3-live-output.mjs';fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');}
fs.writeFileSync(path.join(root,'scripts/performance-v3-live-output.mjs'),read('live-output.mjs'));
assert.deepEqual(frozen.map(hash),before);
console.log('Performance & Stability 3.0: font reuse, exact fit cache, route single-flight, deferred prefetch and transient canvas release.');

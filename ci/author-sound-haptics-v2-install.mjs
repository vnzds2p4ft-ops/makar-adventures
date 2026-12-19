// Sound & Haptics 2.0, presentation-only. Original music and game authority untouched.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';import {createHash} from 'node:crypto';
const root=path.resolve(process.argv[2]||'puzzling-potions'),runtime=process.env.SOUND_HAPTICS_RUNTIME||fileURLToPath(new URL('./author-sound-haptics-v2/',import.meta.url));
const marker='AUTHOR_SOUND_HAPTICS_V2',read=f=>fs.readFileSync(path.join(runtime,f),'utf8');
const once=(s,a,b,label)=>{assert.equal(s.split(a).length,2,'Sound & Haptics anchor '+label);return s.replace(a,()=>b);};
function patchMain(s){
 if(s.includes(marker))return s;
 s='// '+marker+'\n'+s;
 return once(s,"    document.addEventListener('pointerdown', unlockCues, {passive:true});","    document.addEventListener('pointerdown', unlockCues, {passive:true,capture:true});\n    document.addEventListener('pointerup', unlockCues, {passive:true,capture:true});\n    document.addEventListener('touchend', unlockCues, {passive:true,capture:true});",'Safari touch activation');
}
function patchEffects(s){
 if(s.includes(marker))return s;
 assert.ok(s.includes('AUTHOR_GAME_FEEL_V2'),'prior effects layer required');
 s='// '+marker+'\nimport { enhancedFeedbackAvailable } from "../utils/gameFeedback";\n'+s;
 // These original samples correspond to the already-dispatched move, match
 // and bonus cues. Preserve them when the new sound engine is off/unavailable.
 const aliases=['makar-special-vfx','makar-colour-hit','makar-match-vfx'];
 for(const alias of aliases){
    const pattern=new RegExp("throttle\\('"+alias+"',","g"),count=(s.match(pattern)||[]).length;
    assert.ok(count>=1,'existing legacy cue '+alias);
    s=s.replace(pattern,m=>'if(!enhancedFeedbackAvailable()) '+m);
 }
 s=once(s,'    public async onMove(data: Match3OnMoveData) {','    public async onMove(data: Match3OnMoveData) {\n        if(enhancedFeedbackAvailable())return;','single move sound');
 return s;
}
function patchSettings(s){
 if(s.includes(marker))return s;
 s='// '+marker+'\nimport { hapticsAvailable } from "../utils/gameFeedback";\n'+s;
 return once(s,'this.hapticSwitch.setValue(hapticsEnabled());this.cuesSwitch.setValue(extraCuesEnabled());','if(hapticsAvailable())this.hapticSwitch.setValue(hapticsEnabled());else this.hapticSwitch.setUnavailable();this.cuesSwitch.setValue(extraCuesEnabled());','unsupported iOS feedback');
}
function patchWindow(s){
 if(s.includes(marker))return s;
 s='// '+marker+'\n'+s;
 const i=s.indexOf('export class MakarSwitch');assert.ok(i>=0);
 const prefix=s.slice(0,i),body=s.slice(i);
 return prefix+once(body,'    public setValue(value: boolean) {','    public setUnavailable(){this.setValue(false);this.status.text="Недоступно";fitWindowText(this.status,108,20);this.eventMode="none";this.cursor="default";this.alpha=.68;}\n    public setValue(value: boolean) {','disabled native capability control');
}
function patchRewards(s){
 if(s.includes(marker))return s;
 s='// '+marker+'\nimport { feedback } from "../utils/gameFeedback";\n'+s;
 return once(s,'        host.append(root);this.root=root;','        host.append(root);this.root=root;\n        feedback("reward");','actual reward flight cue');
}
function patchHome(s){
 if(s.includes(marker))return s;
 assert.ok(s.includes('AUTHOR_REWARD_MOTION_V2'));
 s='// '+marker+'\n'+s;
 s=once(s,'            if(p.placed&&!f.placed){\n                f.placed=true;','            if(p.placed&&!f.placed){\n                f.placed=true;feedback("puzzle");','actual puzzle placement');
 return once(s,'            this.pictureCelebration=f;','            this.pictureCelebration=f;feedback("picture");','one completed picture cue');
}
function patchWorld(s){
 if(s.includes(marker))return s;
 s='// '+marker+'\nimport { feedback } from "../utils/gameFeedback";\n'+s;
 return once(s,'        this.drawPose();\n        void this.loadPainting','        this.drawPose();feedback("world");\n        void this.loadPainting','transition cue');
}
const frozen=['src/match3/Economy.ts','src/match3/Campaign.ts','src/match3/Match3Board.ts','src/match3/Match3Piece.ts','src/match3/Match3Special.ts','src/match3/Match3Actions.ts','src/screens/GameScreen.ts','src/utils/routeMusic.ts','src/utils/audio.ts','src/utils/userSettings.ts','src/ui/RewardMotionModel.ts','src/ui/GameFeel.ts'].filter(f=>fs.existsSync(path.join(root,f)));
const hash=f=>createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex'),before=frozen.map(hash);
const values=[['src/main.ts',patchMain],['src/ui/GameEffects.ts',patchEffects],['src/popups/SettingsPopup.ts',patchSettings],['src/ui/MakarWindow.ts',patchWindow],['src/ui/RewardFlight.ts',patchRewards],['src/ui/AtlantisLiveHome.ts',patchHome],['src/ui/WorldTransitionView.ts',patchWorld]].map(([f,patch])=>{const p=path.join(root,f),s=patch(fs.readFileSync(p,'utf8'));assert.equal(patch(s),s);return [p,s];});
for(const f of ['premiumCues.ts','gameFeedback.ts'])assert.ok(fs.readFileSync(path.join(root,'src/utils',f),'utf8').includes(f==='premiumCues.ts'?'unlockCues':'hapticsEnabled'));
const pkgPath=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath,'utf8'));assert.ok(pkg.scripts['test:build-output'].includes('author-game-feel-v2-live-output.mjs'));
for(const [p,s] of values)fs.writeFileSync(p,s);
for(const f of ['SoundDesign.ts','HapticDesign.ts','premiumCues.ts','gameFeedback.ts'])fs.writeFileSync(path.join(root,'src/utils',f),read(f));
if(!pkg.scripts['test:build-output'].includes('author-sound-haptics-v2-live-output.mjs')){pkg.scripts['test:build-output']+=' && node scripts/author-sound-haptics-v2-live-output.mjs';fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');}
fs.writeFileSync(path.join(root,'scripts/author-sound-haptics-v2-live-output.mjs'),read('live-output.mjs'));
assert.deepEqual(frozen.map(hash),before,'game mechanics, settlements, settings keys, authored music and timing untouched');
console.log('Sound & Haptics 2.0: original PCM cue kit, single sound routing, priority vibration, gesture unlock and unsupported-device state.');

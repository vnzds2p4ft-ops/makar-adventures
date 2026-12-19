// Game Feel 2.0. Last visual overlay; never modify board rules/bonus handlers.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {fileURLToPath} from 'node:url';
const root=path.resolve(process.argv[2]||'puzzling-potions'),runtime=process.env.GAME_FEEL_RUNTIME||fileURLToPath(new URL('./author-game-feel-v2/',import.meta.url));
const marker='AUTHOR_GAME_FEEL_V2',read=f=>fs.readFileSync(path.join(runtime,f),'utf8'),hash=b=>createHash('sha256').update(b).digest('hex');
const once=(s,a,b,label)=>{assert.equal(s.split(a).length,2,'Game Feel anchor '+label);return s.replace(a,()=>b);};
function patchPiece(s){
 if(s.includes(marker))return s;
 s='// '+marker+'\nimport { LANDING_MS, pieceFeelPose, pressProgress, type FeelKind } from "../ui/GameFeel";\n'+s;
 s=once(s,'    private readonly image: Sprite;','    private readonly image: Sprite;\n'+read('piece-methods.txt'),'local feel container');
 s=once(s,'        this.addChild(this.image);','        this.feelArt.addChild(this.image);\n        this.addChild(this.feelArt);','illustration-only layer');
 s=once(s,'        const duration = swapDuration(reducedEffects());','        const duration = swapDuration(reducedEffects());\n        const feelToken=this.beginFeel("swap",duration*1000,Math.abs(x-this.x)>=Math.abs(y-this.y)?"x":"y");','swap visual');
 s=once(s,"        await gsap.to(this, { x, y, duration, ease: 'sine.inOut' });\n        if (version === this.animationVersion) this.unlock();","        await gsap.to(this, { x, y, duration, ease: 'sine.inOut' });\n        this.finishFeel(feelToken);\n        if (version === this.animationVersion) this.unlock();",'swap settlement unchanged');
 s=once(s,'        const duration = fallDuration(y - this.y, this.shadowSize, reduced);','        const duration = fallDuration(y - this.y, this.shadowSize, reduced);\n        const falling=Math.abs(y-this.y)>.5;\n        const feelToken=this.beginFeel("fall",falling?duration*1000:0);','fall visual');
 s=once(s,'        if (version !== this.animationVersion || fallId !== this.fallAnimationId) return;','        if (version !== this.animationVersion || fallId !== this.fallAnimationId) return;\n        this.finishFeel(feelToken,falling);','landing after actual fall');
 for(const name of ['animateCharge','animatePop','animateSpawn']){
  // Production pop/spawn methods may carry optional timing arguments. Preserve
  // the actual signature and only insert the visual reset inside the method.
  const r=new RegExp('^([ \\t]*public async '+name+'\\([^{}\\n]*\\)(?:\\s*:\\s*Promise<void>)?\\s*\\{)','m');
  const matches=s.match(new RegExp(r.source,'gm'));assert.equal(matches?.length,1,name+' unique cosmetic reset');
  s=s.replace(r,m=>m+'\n        this.resetFeel();');
 }
 for(const name of ['cancelAnimations','pause'])s=once(s,'    public '+name+'() {','    public '+name+'() {\n        this.resetFeel();',name+' lifecycle cleanup');
 s=once(s,'    public renderUpdate() {\n        if (this.paused) return;','    public renderUpdate() {\n        if (this.paused) return;\n        this.tickFeel(app.ticker.deltaMS);','one existing render update');
 return s;
}
function patchEffects(s){
 if(s.includes(marker))return s;
 s='// '+marker+'\nimport { feelCascade } from "./GameFeel";\n'+s;
 const anchor='    public async onMatch(data: Match3OnMatchData) {',start=s.indexOf(anchor);
 assert.ok(start>=0,'real match hook');
 let depth=0,end=-1;for(let i=s.indexOf('{',start);i<s.length;i++){if(s[i]==='{')depth++;else if(s[i]==='}'&&--depth===0){end=i+1;break;}}
 assert.ok(end>start&&s.slice(start,end).includes('cascadeProfile(data.combo)')&&s.slice(start,end).includes('matchCentres')&&s.slice(start,end).includes('sfx-match.wav'),'prior match logic');
 s=s.slice(0,start)+read('match-method.txt').trimEnd()+s.slice(end);
 // Existing authored bomb, spear, sphere, coloured target marks and wing flights remain byte-for-byte.
 if((s.match(/\bcascadeProfile\b/g)||[]).length===1)s=s.replace(/cascadeProfile,\s*/,'');
 return s;
}
function patchGame(s){
 if(s.includes(marker))return s;
 assert.ok(s.includes('AUTHOR_WORLD_TRANSITION_V1'),'prior world transition');
 s='// '+marker+'\nimport { feelCascade } from "../ui/GameFeel";\n'+s;
 s=once(s,'    private comboLabelTime = 0;','    private comboLabelTime = 0;\n    private comboLabelDuration=560;','label timeline');
 s=once(s,'        this.comboLabelTime = data.combo > 1 ? cascadeProfile(data.combo).labelLife : 0;','        this.comboLabelDuration=feelCascade(data.combo,reducedEffects()).labelLife;\n        this.comboLabelTime = data.combo > 1 ? this.comboLabelDuration : 0;','match label duration');
 // Preserve native scale/net layout; no delayed game actions.
 s=s.replaceAll('comboLabelScale(this.comboLabelTime)','comboLabelScale(this.comboLabelTime,this.comboLabelDuration)');
 s=once(s,'            this.comboLabelTime = Math.max(0, this.comboLabelTime - dt);','            this.comboLabelTime = Math.max(0, this.comboLabelTime - dt);\n            if(!this.comboLabelTime)this.comboLabel.text="";','remove finished label');
 s=once(s,'    private onMove(data: Match3OnMoveData) {','    private onMove(data: Match3OnMoveData) {\n        this.comboLabel.text="";this.comboLabelTime=0;this.comboLabel.scale.set(this.comboBaseScale);','clear before next move');
 const old="        this.comboLabel.text = '';\n        this.comboLabelTime = 0;\n        this.comboLabel.scale.set(this.comboBaseScale);\n        const outcome = this.level.outcome();";
 const next="        const outcome = this.level.outcome();\n        if(outcome!=='playing'){this.comboLabel.text='';this.comboLabelTime=0;this.comboLabel.scale.set(this.comboBaseScale);}";
 s=once(s,old,next,'last playing cascade stays briefly readable');
 if((s.match(/\bcascadeProfile\b/g)||[]).length===1)s=s.replace(/cascadeProfile,\s*/,'');
 return s;
}
const frozen=['src/match3/GameplayMotion.ts','src/match3/Match3Board.ts','src/match3/Match3Actions.ts','src/match3/Match3Special.ts','src/match3/Match3Process.ts','src/match3/Campaign.ts','src/match3/Economy.ts','src/ui/BonusMotion.ts','src/ui/PremiumImpact.ts','src/ui/TileBreak.ts','src/ui/RewardMotionModel.ts'].filter(f=>fs.existsSync(path.join(root,f)));
const before=frozen.map(f=>hash(fs.readFileSync(path.join(root,f))));
const files=[['src/match3/Match3Piece.ts',patchPiece],['src/ui/GameEffects.ts',patchEffects],['src/screens/GameScreen.ts',patchGame]].map(([file,patch])=>{const p=path.join(root,file),s=patch(fs.readFileSync(p,'utf8'));assert.equal(patch(s),s);return [p,s];});
const raw=path.join(root,'raw-assets'),find=(dir,name)=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(d=>d.isDirectory()?find(path.join(dir,d.name),name):d.name===name?[path.join(dir,d.name)]:[]);
const cuts=[];
for(const name of ['piece-dragon','piece-frog','piece-newt','piece-snake']){
 const entry=JSON.parse(read(name+'-fragments.json')),matches=find(raw,name+'.png');assert.equal(entry.name,name);assert.equal(matches.length,1,'approved atlas source '+name);
 assert.equal(hash(fs.readFileSync(matches[0])),entry.sourceSha256,'approved tile art must match '+name);assert.equal(entry.parts.length,6);
 for(const [i,part] of entry.parts.entries()){
  assert.equal(part.file,name+'-fragment-'+i+'.png');const b=Buffer.from(part.png,'base64');assert.equal(hash(b),part.sha256);
  assert.equal(b.toString('hex',0,8),'89504e470d0a1a0a');assert.equal(b.readUInt32BE(16),150);assert.equal(b.readUInt32BE(20),150);assert.equal(b[25],6);
  const old=find(raw,part.file);assert.ok(old.length<=1,'unique atlas part '+part.file);
  cuts.push([old[0]??path.join(path.dirname(matches[0]),part.file),b]);
 }
}
const pkgPath=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath,'utf8'));assert.ok(pkg.scripts['test:build-output'].includes('author-reward-motion-v2-live-output.mjs'));
for(const [p,s] of files)fs.writeFileSync(p,s);for(const [p,b] of cuts)fs.writeFileSync(p,b);
fs.writeFileSync(path.join(root,'src/ui/GameFeel.ts'),read('GameFeel.ts'));
if(!pkg.scripts['test:build-output'].includes('author-game-feel-v2-live-output.mjs')){pkg.scripts['test:build-output']+=' && node scripts/author-game-feel-v2-live-output.mjs';fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');}
fs.writeFileSync(path.join(root,'scripts/author-game-feel-v2-live-output.mjs'),read('live-output.mjs'));
assert.deepEqual(frozen.map(f=>hash(fs.readFileSync(path.join(root,f)))),before,'rules, awaited timing, and existing bonus motion untouched');
console.log('Game Feel 2.0: illustration-only press/swap/landing; clear cascade feedback; 24 matched fragments.');

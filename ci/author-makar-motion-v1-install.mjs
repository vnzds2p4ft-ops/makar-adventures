// Author Makar Motion 1.0 — portrait only, after Author Game Field 2.0.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {fileURLToPath} from 'node:url';
const root=path.resolve(process.argv[2]||'puzzling-potions');
const runtime=process.env.MAKAR_MOTION_RUNTIME||fileURLToPath(new URL('./author-makar-motion-v1/',import.meta.url));
const source=process.env.MAKAR_MOTION_SOURCE||fileURLToPath(new URL('./assets/author-makar-motion-v1/',import.meta.url));
const marker='AUTHOR_MAKAR_MOTION_V1';
const sha=b=>createHash('sha256').update(b).digest('hex');
const frames=['observe','blink-half','blink-closed','look-down','look-right','joy','worry'];
function once(s,a,b,label){assert.equal(s.split(a).length,2,'Makar motion anchor: '+label);return s.replace(a,b);}
function oneRegex(s,r,b,label){const hits=s.match(new RegExp(r.source,'g'));assert.equal(hits?.length,1,label);return s.replace(r,b);}
export function patchPortrait(s){
 if(s.includes(marker))return s;
 assert.ok(s.includes('AUTHOR_GAME_FIELD_V2'),'new game field required');
 s='// '+marker+'\n'+s;
 s=once(s,"import { matteBorderRatio, matteContours, matteDirections } from './PremiumMatteGeometry';","import { matteBorderRatio, matteContours, matteDirections } from './PremiumMatteGeometry';\nimport { MakarPortraitMotion } from './MakarPortraitMotion';\nimport type { PortraitFrame } from './MakarPortraitMotion';",'motion import');
 s=once(s,'export const matteGameplayAssets = () => [',`const motionFrames: PortraitFrame[] = ${JSON.stringify(frames)};
const motionKey = (frame:PortraitFrame) => 'author-makar-motion:'+frame;
export const matteGameplayAssets = () => [
    ...motionFrames.map(frame=>({alias:motionKey(frame),src:new URL('author-makar-motion-v1/portrait/'+frame+'.webp',document.baseURI).href})),`,'preload seven textures');
 s=once(s,"public readonly character=authorFieldSprite('portrait/makar-observe.webp');",`private readonly motion = new MakarPortraitMotion();
    private displayed:PortraitFrame='observe';
    public readonly character=Sprite.from(motionKey('observe'));
    public resetMotion(){this.motion.reset();this.applyMotion();}
    public advanceMotion(ms:number,target:number,clip:string,active:boolean,reduced:boolean){
        this.motion.tick(ms,target,clip,active,reduced);this.applyMotion();
    }
    private applyMotion(){
        const frame=this.motion.frame;
        if(frame!==this.displayed){this.character.texture=Texture.from(motionKey(frame));this.displayed=frame;}
        this.character.y=-4+this.motion.y;
        this.character.rotation=this.motion.rotation;
    }`,'separate animated portrait');
 return s;
}
export function patchGame(s){
 if(s.includes(marker))return s;
 assert.ok(s.includes('AUTHOR_GAME_FIELD_V2'),'new game field required');
 s='// '+marker+'\n'+s;
 s=oneRegex(s,/this\.living\.reset\(\);/,m=>m+'\n        this.mattePortrait?.resetMotion();','reset on level start');
 s=oneRegex(s,/this\.living\.tick\(dt,\s*!this\.finished\s*&&\s*!this\.match3\.process\.isProcessing\(\)(?:\s*&&\s*!reducedEffects\(\))?\);/,m=>m+'\n            this.mattePortrait?.advanceMotion(dt,this.lookTarget,this.living.clip,this.living.active,reducedEffects());','existing living clock and gaze');
 // Keep the previous lookTarget property for sound and reaction timing, but
 // calculate its range from actual level columns, not an assumed 7-column board.
 s=oneRegex(s,/this\.lookTarget\s*=\s*Math\.max\(-1,\s*Math\.min\(1,\s*\(data\.to\.column\s*-\s*3\)\s*\/\s*3\)\);/,'this.lookTarget = Math.max(-1,Math.min(1,2*data.to.column/Math.max(1,this.match3.config.columns-1)-1));','mask-aware gaze target');
 return s;
}
const manifest=JSON.parse(fs.readFileSync(path.join(source,'manifest.json'),'utf8'));
assert.deepEqual(manifest.assets.map(a=>a.role),frames);
const buffers=manifest.assets.map(a=>{const b=fs.readFileSync(path.join(source,a.file));assert.equal(sha(b),a.sha256);assert.equal(b.length,a.bytes);assert.equal(a.width,384);assert.equal(a.height,552);return [a,b]});
const p=path.join(root,'src/ui/PremiumMatteGameplay.ts'),g=path.join(root,'src/screens/GameScreen.ts'),pkgPath=path.join(root,'package.json');
const next=patchPortrait(fs.readFileSync(p,'utf8')),game=patchGame(fs.readFileSync(g,'utf8'));
assert.equal(patchPortrait(next),next);assert.equal(patchGame(game),game);
const motion=fs.readFileSync(path.join(runtime,'MakarPortraitMotion.ts'),'utf8'),audit=fs.readFileSync(path.join(runtime,'live-output.mjs'),'utf8');
const pkg=JSON.parse(fs.readFileSync(pkgPath,'utf8'));assert.ok(pkg.scripts['test:build-output'].includes('author-game-field-live-output.mjs'));
const frozen=['src/match3/Campaign.ts','src/match3/Economy.ts','src/match3/Match3Board.ts','src/match3/Match3Actions.ts','src/match3/Match3Piece.ts'].filter(f=>fs.existsSync(path.join(root,f)));
const old=frozen.map(f=>sha(fs.readFileSync(path.join(root,f))));
for(const [a,b] of buffers){const to=path.join(root,'public/author-makar-motion-v1',a.file);fs.mkdirSync(path.dirname(to),{recursive:true});fs.writeFileSync(to,b)}
fs.writeFileSync(path.join(root,'public/author-makar-motion-v1/manifest.json'),JSON.stringify(manifest,null,2)+'\n');
fs.writeFileSync(path.join(root,'src/ui/MakarPortraitMotion.ts'),motion);fs.writeFileSync(p,next);fs.writeFileSync(g,game);
if(!pkg.scripts['test:build-output'].includes('author-makar-motion-live-output.mjs')){pkg.scripts['test:build-output']+=' && node scripts/author-makar-motion-live-output.mjs';fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n')}
fs.mkdirSync(path.join(root,'scripts'),{recursive:true});fs.writeFileSync(path.join(root,'scripts/author-makar-motion-live-output.mjs'),audit);
assert.deepEqual(frozen.map(f=>sha(fs.readFileSync(path.join(root,f)))),old,'rules unchanged');
console.log('Author Makar Motion 1.0: seven aligned textures, existing gameplay events, blink and gaze, motion preference respected.');

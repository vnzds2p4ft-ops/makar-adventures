// Author Victory Motion 2.0 — runs after approved portal/portrait overlays.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {fileURLToPath} from 'node:url';
const root=path.resolve(process.argv[2]||'puzzling-potions');
const runtime=process.env.VICTORY_MOTION_RUNTIME||fileURLToPath(new URL('./author-victory-motion-v1/',import.meta.url));
const source=process.env.VICTORY_MOTION_SOURCE||fileURLToPath(new URL('./assets/author-victory-motion-v1/',import.meta.url));
const marker='AUTHOR_VICTORY_MOTION_V1';
const sha=b=>createHash('sha256').update(b).digest('hex');
function once(s,a,b,label){assert.equal(s.split(a).length,2,'Victory motion anchor: '+label);return s.replace(a,b);}
export function patchGame(s){
    if(s.includes(marker))return s;
    assert.ok(s.includes('AUTHOR_MAKAR_MOTION_V1'),'portrait integration required');
    s='// '+marker+'\nimport { victoryMakarPose } from "../ui/VictoryMakarMotion";\nimport { victoryMakarTexture } from "../ui/VictoryMakarArt";\n'+s;
    // Narrowly replace only the pose update, retaining all star/reward/modal logic.
    const before=`        const texture = this.victoryFace.texture;
        const base = Math.min(188/texture.width,218/texture.height);
        const pop = reduce ? 1 : 1 + .035*Math.sin(Math.min(1,t/380)*Math.PI);
        this.victoryFace.scale.set(base*pop);
        this.victoryFace.position.set(0,-22);`;
    const after=`        const pose = victoryMakarPose(t, reduce);
        const motionTexture = victoryMakarTexture(pose.frame);
        if (motionTexture) {
            if (this.victoryFace.texture !== motionTexture) this.victoryFace.texture = motionTexture;
            const base = Math.min(188 / motionTexture.width, 208 / motionTexture.height);
            this.victoryFace.scale.set(base * pose.scale);
            this.victoryFace.position.set(pose.x, -22 + pose.y);
            this.victoryFace.alpha = pose.alpha;
        } else {
            const texture = this.victoryFace.texture;
            const base = Math.min(188 / texture.width, 218 / texture.height);
            const pop = reduce ? 1 : 1 + .035 * Math.sin(Math.min(1,t/380) * Math.PI);
            this.victoryFace.scale.set(base * pop);
            this.victoryFace.position.set(0,-22);
            this.victoryFace.alpha = 1;
        }`;
    s=once(s,before,after,'exact existing victory pose');
    s=once(s,`        this.victorySparks.clear();
        if (!reduce && t < 1800)`,`        this.victorySparks.clear();
        if (motionTexture) this.victorySparks.ellipse(pose.x, pose.shadowY, 25 * pose.shadow, 3.4 * pose.shadow).fill({color:0x77512a,alpha:.15 * pose.alpha * pose.shadowAlpha});
        if (!reduce && t < 1800)`,'soft registered contact shadow behind hero');
    // The existing generation/epoch guards, continue action and reward accounting
    // are intentionally untouched. Existing elapsed resets replay on each win.
    return s;
}
export function patchAssets(s){
    if(s.includes(marker))return s;
    s='// '+marker+'\nimport { loadVictoryMakarArt } from "../ui/VictoryMakarArt";\n'+s;
    return once(s,'await Assets.loadBundle(name);','await Assets.loadBundle(name);\n            if (name === "game") await loadVictoryMakarArt();','optional game bundle preload');
}
const manifest=JSON.parse(fs.readFileSync(path.join(source,'manifest.json'),'utf8'));
assert.equal(manifest.frames.length,9);assert.equal(manifest.frameWidth,300);assert.equal(manifest.frameHeight,392);
assert.equal(manifest.art.width,900);assert.equal(manifest.art.height,1176);
assert.deepEqual(manifest.frames.map(f=>[f.x,f.y]),Array.from({length:9},(_,i)=>[(i%3)*300,Math.floor(i/3)*392]));
const b=fs.readFileSync(path.join(source,manifest.art.file));assert.equal(b.length,manifest.art.bytes);assert.equal(sha(b),manifest.art.sha256);
const g=path.join(root,'src/screens/GameScreen.ts'),a=path.join(root,'src/utils/assets.ts'),p=path.join(root,'package.json');
const game=patchGame(fs.readFileSync(g,'utf8')),assets=patchAssets(fs.readFileSync(a,'utf8'));
assert.equal(patchGame(game),game);assert.equal(patchAssets(assets),assets);
const modules=['VictoryMakarMotion.ts','VictoryMakarArt.ts'].map(name=>[name,fs.readFileSync(path.join(runtime,name),'utf8')]);
const audit=fs.readFileSync(path.join(runtime,'live-output.mjs'),'utf8');
const pkg=JSON.parse(fs.readFileSync(p,'utf8'));assert.ok(pkg.scripts['test:build-output'].includes('author-makar-motion-live-output.mjs'),'earlier motion installer required');
const frozen=['src/match3/Match3Board.ts','src/match3/Match3Actions.ts','src/match3/Campaign.ts','src/match3/Economy.ts','src/screens/HomeScreen.ts'].filter(x=>fs.existsSync(path.join(root,x)));
const before=frozen.map(x=>sha(fs.readFileSync(path.join(root,x))));
const pub=path.join(root,'public/author-victory-motion-v1');fs.mkdirSync(pub,{recursive:true});fs.writeFileSync(path.join(pub,manifest.art.file),b);fs.writeFileSync(path.join(pub,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
for(const [name,code] of modules)fs.writeFileSync(path.join(root,'src/ui',name),code);
fs.writeFileSync(g,game);fs.writeFileSync(a,assets);
if(!pkg.scripts['test:build-output'].includes('author-victory-motion-live-output.mjs')){pkg.scripts['test:build-output']+=' && node scripts/author-victory-motion-live-output.mjs';fs.writeFileSync(p,JSON.stringify(pkg,null,2)+'\n')}
fs.mkdirSync(path.join(root,'scripts'),{recursive:true});fs.writeFileSync(path.join(root,'scripts/author-victory-motion-live-output.mjs'),audit);
assert.deepEqual(frozen.map(x=>sha(fs.readFileSync(path.join(root,x)))),before,'mechanics/home unchanged');
console.log('Author Victory Motion: nine camera-facing frames, airborne freeze, one optional atlas, retained modal/reward/continue lifecycle.');

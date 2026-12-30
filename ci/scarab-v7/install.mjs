// Scarab V7 late overlay. Legacy internal bonus IDs and all gameplay callbacks remain unchanged.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const dir=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(process.argv[2]??path.join(dir,'../../puzzling-potions'));
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const pending=new Map();
const stage=(f,b)=>pending.set(f,b);
const once=(s,a,b,label)=>{if(s.includes(b))return s;assert.equal(s.split(a).length,2,'Scarab V7 anchor: '+label);return s.replace(a,()=>b)};
const manifest=JSON.parse(fs.readFileSync(path.join(dir,'assets/scarab-v7.json'),'utf8'));
assert.equal(manifest.release,'scarab-v12');
for(const c of ['coral','aqua'])for(const kind of ['orbit','flight']){
 const m=manifest.variants[c][kind],b=fs.readFileSync(path.join(dir,'assets',m.file));
 assert.equal(b.length,m.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),m.sha256);
 assert.equal(b.toString('ascii',8,12),'WEBP');assert.equal(b.toString('ascii',12,16),'VP8X');assert.ok(b[20]&0x10);
 assert.equal(b.readUIntLE(24,3)+1,m.width);assert.equal(b.readUIntLE(27,3)+1,m.height);
 assert.equal(m.frames,kind==='orbit'?96:125);assert.equal(m.bounds.length,m.frames);
 assert.ok(m.bounds.every(([a,b,c,d])=>a>=1&&b>=1&&c<m.frameWidth&&d<m.frameHeight));
 stage('public/adventure-crafted/bonuses/'+m.file,b);
}
stage('public/adventure-crafted/bonuses/scarab-v7.json',JSON.stringify(manifest)+'\n');
for(const f of ['ScarabV7Art.ts','ScarabV7Flight.ts','ScarabV7Motion.ts'])stage('src/ui/'+f,fs.readFileSync(path.join(dir,'src',f)));
const art='src/ui/BonusArt214.ts';
let a=read(art).replaceAll('scarab-v7-orbit-','scarab-v12-orbit-').replaceAll('scarab-v11-orbit-','scarab-v12-orbit-');
a=once(a,"const modelFile = 'rigid-' + model + (model === 'spear-horizontal' || model === 'spear-vertical' ? '-preview-2.webp' : '-preview-1.webp');",
"const modelFile = isPhoenix ? 'scarab-v12-orbit-' + (model === 'phoenix-coral' ? 'coral' : 'aqua') + '.webp' : 'rigid-' + model + (model === 'spear-horizontal' || model === 'spear-vertical' ? '-preview-2.webp' : '-preview-1.webp');",'exact rig atlas');
a=once(a,'loadPreferredPhoenixB185(loadPhoenixHunter)','loadPreferredScarabV7(() => loadPreferredPhoenixB185(loadPhoenixHunter))','scarab flight preloading instead of B18.5');
if(!a.includes("import { loadPreferredScarabV7 }"))a="import { loadPreferredScarabV7 } from './ScarabV7Art';\n"+a;
stage(art,a);
const board='src/match3/Match3Board.ts';
let b=read(board);
const launch="        if (!reducedEffects() && getPhoenixB185(name)) {";
const scarab=`        // V7: use the already selected target; existing combos, hit and gravity own the clock.
        if (getScarabV7(name)) {
            return playScarabV7({
                parent: this.match3, tile: this.tileSize, width: this.getWidth(), height: this.getHeight(),
                start: a, target: b, name, carry, extra: extraTravel, reduced: reducedEffects(),
                active: () => epoch === this.animationEpoch && !this.match3.destroyed,
                wait: () => this.waitForSpecial(1, epoch),
                delta: () => this.getSpecialFrameDelta(),
                launch: () => feedback('flight', 1, Math.max(-1, Math.min(1, (from.column - 3) / 3))),
                land: () => {
                    this.specialVisual(name + '-land', to, []);
                    feedback('land', 1, Math.max(-1, Math.min(1, (to.column - 3) / 3)));
                },
            });
        }
`;
b=once(b,launch,scarab+launch,'flight entry before legacy fallback');
if(!b.includes("import { playScarabV7 }"))b="import { playScarabV7 } from '../ui/ScarabV7Flight';\nimport { getScarabV7 } from '../ui/ScarabV7Art';\n"+b;
stage(board,b);
// Keep the historical source and binary checks. Only update the registered
// live model fixture for the two replaced skins and preserve the fallback test.
const modelTest='scripts/models-preview-1-regression.cjs';
let t=read(modelTest).replaceAll('scarab-v7-orbit-','scarab-v12-orbit-').replaceAll('scarab-v11-orbit-','scarab-v12-orbit-');
t=once(t,"const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'models-preview-1-manifest.json'),'utf8'));",
"const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'models-preview-1-manifest.json'),'utf8'));\nconst scarab=JSON.parse(fs.readFileSync(path.join(root,'public/adventure-crafted/bonuses/scarab-v7.json'),'utf8'));\nObject.assign(manifest.models,scarab.legacyModelEntries);",'live regression model manifest');
t=once(t,"r.src.endsWith('rigid-phoenix-aqua-preview-1.webp')","r.src.endsWith('scarab-v12-orbit-aqua.webp')",'isolated fallback test');
stage(modelTest,t);
for(const f of ['src/match3/Campaign.ts','src/match3/LiveTutorial.ts']){
 if(!fs.existsSync(path.join(root,f)))continue;
 let s=read(f);
 // Only user-visible words, never enums, IDs, variable names or save schema.
 for(const [from,to] of [['Пожиратель фениксов','Пожиратель скарабеев'],['Поглощает фениксов','Поглощает скарабеев'],['все фениксы','все скарабеи'],['освободить фениксов','освободить скарабеев']])s=s.replaceAll(from,to);
 stage(f,s);
}
stage('scripts/scarab-v7-regression.cjs',fs.readFileSync(path.join(dir,'regression.cjs')));
stage('scripts/scarab-v7-output.mjs',fs.readFileSync(path.join(dir,'output.mjs')));
const pkg=JSON.parse(read('package.json'));
for(const [key,cmd] of [['prebuild','node scripts/scarab-v7-regression.cjs'],['test:build-output','node scripts/scarab-v7-output.mjs']]){
 assert.equal(typeof pkg.scripts[key],'string');
 if(!pkg.scripts[key].includes(cmd))pkg.scripts[key]+=' && '+cmd;
}
stage('package.json',JSON.stringify(pkg,null,2)+'\n');
for(const [f,data] of pending){const dest=path.join(root,f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,data);}
console.log('[Scarab V7] exact 96-view rotation atlases and 125 V12 flight frames per colour; native target and combo mechanics preserved.');


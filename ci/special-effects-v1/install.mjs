import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const dir=path.dirname(fileURLToPath(import.meta.url)), root=path.resolve(process.argv[2]??path.join(dir,'../../puzzling-potions'));
const pending=new Map();
const read=f=>pending.get(f)??fs.readFileSync(path.join(root,f),'utf8');
const stage=(f,b)=>pending.set(f,b);
// All edits are atomic, checked, and accept whitespace differences from earlier overlays.
function change(s,a,b,label){
 if(s.includes(b))return s;
 const token = /'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|[A-Za-z_$][\w$]*|(?:\d+\.\d+|\.\d+|\d+)|[^\s]/g;
 const esc=x=>x.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g,'\\$&');
 const pattern=(a.match(token)??[]).map(x=>{
    if(/^0?\.\d+$/.test(x))return '0?'+esc(x.replace(/^0/,''));
    return esc(x);
 }).join('\\s*');
 const re=new RegExp(pattern,'g');
 assert.equal([...s.matchAll(re)].length,1,'VFX V1 anchor: '+label);
 return s.replace(re,()=>b);
}
function edit(f,fn){const s=read(f);if(s.includes('SPECIAL_EFFECTS_V1'))return;stage(f,fn(s)+'\n// SPECIAL_EFFECTS_V1\n');}
const m=JSON.parse(fs.readFileSync(path.join(dir,'assets/effects-v1-atlas.json'),'utf8'));
const b=fs.readFileSync(path.join(dir,'assets',m.file));
assert.equal(m.release,'special-effects-1.0');
assert.equal(b.length,m.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),m.sha256);
assert.equal(b.toString('ascii',8,16),'WEBPVP8X');assert.ok(b[20]&0x10);
assert.equal(b.readUIntLE(24,3)+1,1184);assert.equal(b.readUIntLE(27,3)+1,1036);
assert.equal(m.bounds.length,52);assert.ok(m.bounds.every(([x,y,r,d])=>x>=1&&y>=1&&r<144&&d<144));
stage('public/adventure-crafted/bonuses/'+m.file,b);
stage('public/adventure-crafted/bonuses/effects-v1-atlas.json',JSON.stringify(m)+'\n');
stage('src/ui/SpecialEffectsV1Motion.ts',fs.readFileSync(path.join(dir,'src/SpecialEffectsV1Motion.ts')));
edit('src/ui/BonusEnergyVfx.ts',s=>{
 s=change(s,"import { Cache, Container, Graphics, Sprite, Texture } from 'pixi.js';",`import { Assets, Cache, Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js';
import { specialFrameIndex, specialBurstPose, type SpecialFrameKind, type SpecialBurstStyle } from './SpecialEffectsV1Motion';
const specialFrames: Texture[] = [];
let specialPending: Promise<boolean> | undefined;
export function loadSpecialEffectsV1Art() {
    return specialPending ??= (async () => {
        try {
            const alias = 'makar-special-effects-v1';
            await Assets.load({ alias, src: new URL('adventure-crafted/bonuses/effects-v1-atlas.webp', document.baseURI).href });
            const source = Texture.from(alias).source;
            if (source.width !== 1184 || source.height !== 1036) return false;
            const frames = Array.from({ length: 52 }, (_, i) => new Texture({
                source, frame: new Rectangle((i % 8) * 148 + 2, Math.floor(i / 8) * 148 + 2, 144, 144),
            }));
            specialFrames.push(...frames);
            return true;
        } catch { return false; }
    })();
}
export function energyFrame(kind: SpecialFrameKind, progress: number): Texture | undefined {
    return specialFrames[specialFrameIndex(kind, progress)];
}`,'atlas');
 s=change(s,'power: number; reduced: boolean;','power: number; style: SpecialBurstStyle; reduced: boolean;','burst style');
 s=change(s,'get atmosphereWeight() {','get hasArt() { return specialFrames.length === 52; }\n    get atmosphereWeight() {','ready');
 s=change(s,'life = 290) {',"life = 290, style: SpecialBurstStyle = 'impact', accent = colour) {",'burst args');
 s=change(s,'power, reduced: false,','power, style, reduced: false,','new pooled state');
 s=change(s,'item.glow.tint = item.ring.tint = colour;','item.glow.tint = colour; item.ring.tint = accent; item.style = style;','pool reset');
 s=change(s,`const t = clamp(age / life),
            wave = 1 - (1 - t) ** 2.7,
            fade = (1 - t) ** 1.6;
        glow.width = glow.height = tile * power * (0.82 + 0.94 * wave);
        glow.alpha = 0.96 * (1 - t) ** 3.5;
        ring.width = ring.height = tile * power * (0.45 + 2.1 * wave);
        ring.alpha = (reduced ? 0.22 : 0.57) * fade;
        vapour.width = vapour.height = tile * power * (0.82 + 1.75 * wave);`,`const t = clamp(age / life);
        const style = this.hasArt ? b.style : 'impact';
        const p = specialBurstPose(style, t, power, reduced);
        const { fade } = p;
        const texture = energyFrame('ion', style === 'formation' ? 1 - t : t);
        if (texture && !reduced) glow.texture = texture;
        else glow.texture = energyTexture('glow');
        glow.width = glow.height = tile * p.glowSize;
        glow.alpha = p.glowAlpha;
        ring.width = ring.height = tile * p.ringSize;
        ring.alpha = p.ringAlpha;
        vapour.width = vapour.height = tile * p.airSize;`,'pose');
 s=change(s,"atmosphereAlpha(0.36 * fade * Math.min(1, t * 8), 'air',","atmosphereAlpha(p.airAlpha, 'air',",'air');
 s=change(s,`dist = tile * power * (0.18 + wave * k),
                x = direction.x * dist,
                y = direction.y * dist;`,`dist = tile * power * (p.sparkOffset + p.sparkRadius * k),
                x = (direction.x * Math.cos(p.sparkRotation) - direction.y * Math.sin(p.sparkRotation)) * dist,
                y = (direction.x * Math.sin(p.sparkRotation) + direction.y * Math.cos(p.sparkRotation)) * dist;`,'spark pose');
 return s;
});
edit('src/ui/BonusArt214.ts',s=>{
 s=change(s,"import { energyKey, energyNames } from './BonusEnergyVfx';","import { energyKey, energyNames, loadSpecialEffectsV1Art } from './BonusEnergyVfx';",'load import');
 return change(s,'energyRegistered = true;','await loadSpecialEffectsV1Art?.();\n    energyRegistered = true;','load optional');
});
edit('src/match3/MatteBombVfx.ts',s=>{
 s=change(s,"import { energySprite } from '../ui/BonusEnergyVfx';","import { energySprite, energyFrame } from '../ui/BonusEnergyVfx';",'bomb import');
 s=change(s,'const t = Math.min(1, ms / duration);',`const t = Math.min(1, ms / duration);
        const fire = reduced ? undefined : energyFrame?.('fire', Math.min(1, t * 1.28));
        if (fire) for (const flame of flames) flame.texture = fire;`,'animated fire');
 return change(s,'lobe.alpha = p.alpha;','lobe.alpha = p.alpha * (fire ? 0.62 : 1);','secondary fire');
});
edit('src/match3/MatteSpearVfx.ts',s=>{
 s=change(s,"import { energySprite } from '../ui/BonusEnergyVfx';","import { energySprite, energyFrame } from '../ui/BonusEnergyVfx';",'spear import');
 s=change(s,'sprite.anchor.set(0.22, 0.5);',`const jet = energyFrame?.('jet', phase * 0.8);
    if (jet) sprite.texture = jet;
    sprite.anchor.set(0.22, 0.5);`,'animated jet');
 return change(s,'burst.width = burst.height = tile * (0.48 + 1.48 * (1 - (1 - t) ** 2));',`const fire = reduced ? undefined : energyFrame?.('fire', t);
            if (fire) burst.texture = fire;
            burst.width = burst.height = tile * (0.48 + 1.48 * (1 - (1 - t) ** 2));`,'impact fire');
});
edit('src/ui/SphereComboVfx.ts',s=>{
 s=change(s,"import { energySprite } from './BonusEnergyVfx';","import { energySprite, energyFrame, energyTexture } from './BonusEnergyVfx';",'sphere import');
 return change(s,'w.core.width = w.core.height = p.coreScale;',`const ion = w.reduced ? undefined : energyFrame?.('ion', Math.min(1, w.age / 170));
        if (ion) w.core.texture = ion;
        else if (w.reduced && energyTexture) w.core.texture = energyTexture('plasma');
        w.core.width = w.core.height = p.coreScale;`,'sphere core');
});
edit('src/ui/ScarabV7Flight.ts',s=>{
 s=change(s,"import { Container, Sprite, Texture } from 'pixi.js';",`import { Container, Sprite, Texture } from 'pixi.js';
import { energyFrame, bonusEnergyColour } from './BonusEnergyVfx';
import { scarabTrailSample } from './SpecialEffectsV1Motion';
let activeTrailFlights = 0;`,'scarab import');
 s=s.replace('// Only two/three lightweight sprites per flight. No per-frame image allocation,','// Two/three base sprites plus four optional trail sprites (six concurrent trails maximum). No per-frame image allocation,');
 s=change(s,'root.addChild(shadow, model);',`const art = !h.reduced && activeTrailFlights < 6 ? energyFrame('ion', 9 / 16) : undefined;
    const trail = art ? Array.from({ length: 4 }, () => {
        const sprite = new Sprite(art);
        sprite.anchor.set(0.5);
        sprite.eventMode = 'none';
        sprite.tint = bonusEnergyColour(h.name);
        sprite.alpha = 0;
        return sprite;
    }) : [];
    if (trail.length) activeTrailFlights++;
    root.addChild(shadow, ...trail, model);`,'scarab trail');
 s=change(s,s.includes('path.sample(age/duration*path.contactTime)') ? 'const p=path.sample(age/duration*path.contactTime);' : 'const p = path.sample((age / duration) * path.contactTime);',`const time = (age / duration) * path.contactTime;
        const p = path.sample(time);
        if (trail.length) {
            for (const [i, sprite] of trail.entries()) {
                const sample = scarabTrailSample(time, path.attackAt, path.contactTime, i);
                sprite.alpha = sample.alpha;
                if (sample.alpha === 0) continue;
                const behind = path.sample(sample.time);
                sprite.position.set(behind.x, behind.y);
                sprite.width = sprite.height = tile * sample.size;
                sprite.rotation = p.heading;
            }
        }`,'real attack trail');
 return change(s,'if (!root.destroyed) root.destroy({ children: true });','if (trail.length) activeTrailFlights--;\n        if (!root.destroyed) root.destroy({ children: true });','trail cleanup');
});
edit('src/ui/GameEffects.ts',s=>{
 s=change(s,"if (!reducedEffects()) this.phoenixVfx.impact(source, tile, board.getAnimationEpoch(), colour);","if (!reducedEffects() && !this.bonusEnergy.hasArt) this.phoenixVfx.impact(source, tile, board.getAnimationEpoch(), colour);",'scarab land legacy');
 s=change(s,'this.bonusEnergy.burst(source, tile, colour, board.getAnimationEpoch(), 0.38, 0, 245);',"this.bonusEnergy.burst(source, tile, colour, board.getAnimationEpoch(), this.bonusEnergy.hasArt ? 0.64 : 0.38, 0, 245, 'land');",'scarab land');
 s=change(s,'if (!reducedEffects()) this.phoenixVfx.launch(source, points, tile, board.getAnimationEpoch());',`if (!reducedEffects() && !this.bonusEnergy.hasArt) this.phoenixVfx.launch(source, points, tile, board.getAnimationEpoch());
            if (this.bonusEnergy.hasArt)
                for (const point of points.slice(0, 8))
                    this.bonusEnergy.burst(point, tile, bonusEnergyColour(name), board.getAnimationEpoch(), 0.40, 0, 165, 'conversion');`,'scarab launch');
 s=change(s,'this.bonusEnergy.burst(source, tile, bonusEnergyColour(name), board.getAnimationEpoch(), 0.42, 0, 165);',"this.bonusEnergy.burst(source, tile, bonusEnergyColour(name), board.getAnimationEpoch(), 0.42, 0, 165, 'launch');",'scarab lift');
 s=change(s,"this.soft(source, cue.colour, tile * 1.08, 120, 0.48, false, 30, 0, 0, energyKey('glow'));",`if (this.bonusEnergy.hasArt) this.bonusEnergy.burst(source, tile, cue.colour, board.getAnimationEpoch(), 0.85, 0, 185, 'formation');
                else this.soft(source, cue.colour, tile * 1.08, 120, 0.48, false, 30, 0, 0, energyKey('glow'));`,'formation');
 s=change(s,"this.soft(source, combo.colour, tile * 1.12, 145, reduced ? 0.28 : 0.64, false, 0, 0, 0, energyKey('glow')); if (!reduced && combo.accent !== combo.colour) this.soft(source, combo.accent, tile * 0.86, 125, 0.38, false, 8, 0, 0, energyKey('glow'));",`if (this.bonusEnergy.hasArt)
                this.bonusEnergy.burst(source, tile, combo.colour, board.getAnimationEpoch(), 0.82, 0, 190, 'merge', combo.accent);
            else {
                this.soft(source, combo.colour, tile * 1.12, 145, reduced ? 0.28 : 0.64, false, 0, 0, 0, energyKey('glow'));
                if (!reduced && combo.accent !== combo.colour)
                    this.soft(source, combo.accent, tile * 0.86, 125, 0.38, false, 8, 0, 0, energyKey('glow'));
            }`,'merge');
 s=change(s,'this.bonusEnergy.burst(source, tile, bonusEnergyColour(name), board.getAnimationEpoch(), 0.9);',"this.bonusEnergy.burst(source, tile, bonusEnergyColour(name), board.getAnimationEpoch(), 0.9, 0, 290, 'spear');",'spear burst');
 s=change(s,"if (!arc) this.soft(point, colour, tile * 0.68, 120, 0.6, false, travel, 0, 0, energyKey('glow'));",`if (!arc) this.soft(point, colour, tile * 0.68, 120, 0.6, false, travel, 0, 0, energyKey('glow'));
                else if (this.bonusEnergy.hasArt) this.bonusEnergy.burst(point, tile, colour, board.getAnimationEpoch(), 0.52, travel, 145, 'conversion');`,'sphere contact');
 return change(s,'this.bonusEnergy.burst(point, tile, colour, board.getAnimationEpoch(), 0.9, travel, 230);',"this.bonusEnergy.burst(point, tile, colour, board.getAnimationEpoch(), 0.9, travel, 230, 'conversion');",'sphere conversion');
});
edit('scripts/ac2104-vertical-spear-regression.cjs',s=>change(s,"const flamePose=get(file,'flame'),","const flamePose=get(file,'flame',{energyFrame:()=>undefined}),",'spear fallback mock'));
edit('scripts/ac2407-combo-wave-regression.cjs',s=>change(s,'energySprite:()=>new Sprite()});','energySprite:()=>new Sprite(),energyFrame:()=>undefined,energyTexture:()=>undefined});','wave fallback mock'));
stage('scripts/special-effects-v1-regression.cjs',fs.readFileSync(path.join(dir,'regression.cjs')));
const pkg=JSON.parse(read('package.json'));
for(const [key,cmd] of [['prebuild','node scripts/special-effects-v1-regression.cjs'],['test:build-output','node scripts/special-effects-v1-regression.cjs --dist']]){
 assert.equal(typeof pkg.scripts[key],'string');if(!pkg.scripts[key].includes(cmd))pkg.scripts[key]+=' && '+cmd;
}
stage('package.json',JSON.stringify(pkg,null,2)+'\n');
for(const [file,data] of pending){const dest=path.join(root,file);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,data);}
console.log('[Special Effects V1] 52 frames, optional fallback, real attack trail, bounded contact cues.');

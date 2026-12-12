// BETA 9.10 — living portrait lighting, stationary cosmic sphere and inward effects.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/ui/PremiumGameplayLayout.ts','src/ui/PremiumHudComposition.ts','src/ui/PremiumHud.ts','src/ui/Shelf.ts','src/ui/SapphireReferenceFrame.ts','src/match3/ColourVolley.ts','src/match3/Match3Board.ts','src/match3/Match3Process.ts','src/match3/Campaign.ts','src/match3/Economy.ts'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex');
const before=frozen.map(hash);
function edit(file,a,b){const p=root+file,s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Living patch mismatch: '+file+' / '+a);fs.writeFileSync(p,s.replace(a,b));}
fs.copyFileSync(new URL('./beta910-motion.ts.txt',import.meta.url),root+'src/ui/LivingPremiumMotion.ts');
const screen='src/screens/GameScreen.ts';
edit(screen,"import { LivingMakarClock, visualWorld, frameName, clips, type LivingEvent } from '../ui/LivingMakar';","import { LivingMakarClock, visualWorld, frameName, clips, type LivingEvent } from '../ui/LivingMakar';\nimport { portraitLight } from '../ui/LivingPremiumMotion';");
edit(screen,'this.living.reset();','this.living.reset();\n        this.portraitArt.tint=0xffffff;');
edit(screen,'if (this.world === \'atlantis\') {\n            this.living.tick(dt,!this.finished&&!this.match3.process.isProcessing());\n            this.refreshPortrait();\n        }','this.living.tick(dt,!this.finished&&!this.match3.process.isProcessing()&&!reducedEffects());\n        this.refreshPortrait();\n        const tint=portraitLight(this.living.clip,this.living.elapsed,this.living.active,reducedEffects());\n        if(this.portraitArt.tint!==tint)this.portraitArt.tint=tint;');
// Keep original exact portrait texture and footprint; no old costume overlaid.
const piece='src/match3/Match3Piece.ts';
edit(piece,"import { discoFrame, reducedEffects } from '../ui/PremiumEffects';","import { reducedEffects } from '../ui/PremiumEffects';");
edit(piece,"import { DISCO_ROTATION_RAD_PER_MS } from '../ui/BonusMotion';\n","");
edit(piece,"    private spinning = false;\n    private discoPhase = 0;\n    private lastDiscoFrame = -1;\n","");
edit(piece,"        this.spinning = false;\n        this.image.rotation = 0;\n        this.discoPhase = 0;\n        this.lastDiscoFrame = -1;","        this.image.rotation = 0;");
edit(piece,"        this.spinning = sphere;\n        this.lastDiscoFrame = -1;\n        const size = bomb ? 1.27 : sphere ? 1.12 : 1.16;\n        await gsap.to(this.scale, { x: size, y: size, duration: bomb ? 0.12 : sphere ? 0.22 : 0.10, ease: 'sine.inOut' });","        if(sphere){this.image.rotation=0;this.scale.set(1);return;}\n        const size = bomb ? 1.27 : 1.16;\n        await gsap.to(this.scale, { x: size, y: size, duration: bomb ? 0.12 : 0.10, ease: 'sine.inOut' });");
edit(piece,"        if (this.spinning) this.image.texture = Texture.from('special-colour');\n        this.spinning = false;\n","");
const pp=root+piece;let ps=fs.readFileSync(pp,'utf8');
const start=ps.indexOf('            if (!this.spinning) this.image.rotation');const end=ps.indexOf('\n    }',start);assert.ok(start>=0&&end>start);
ps=ps.slice(0,start)+"            this.image.rotation=this.name==='special-colour'?0:Math.sin(app.ticker.lastTime*0.006)*0.065;\n        }else this.image.rotation=0;"+ps.slice(end);
fs.writeFileSync(pp,ps);
// Reverse the ordinary sphere trail; preserve existing targets, impacts, rewards and combo beams.
const fx='src/ui/GameEffects.ts';
edit(fx,"import { bonusCreationCue, bonusComboCue, comboLaneTargets } from './PremiumBonusArt';","import { bonusCreationCue, bonusComboCue, comboLaneTargets } from './PremiumBonusArt';\nimport { absorptionPose } from './LivingPremiumMotion';");
edit(fx,"kind: 'rocket' | 'rainbow' | 'gather'","kind: 'rocket' | 'rainbow' | 'gather' | 'absorb'");
edit(fx,"            this.pulse(source, 0xf9dcff, tile * 1.2, 0.9, 330);\n            this.soft(source, 0xe7b3ff, tile * 2.2, 320, 0.75);\n            if (!reducedEffects()) this.pulse(source, 0x9df7ff, tile * 0.86, 0.7, 290, 45);","            // No charging flash; the first inward trail starts immediately.");
edit(fx,"            this.pulse(source, 0xfff0a8, tile * 1.4, 1.0, 320);","            this.pulse(source, 0xfff0a8, tile * .56, .55, 180);");
edit(fx,"            this.beam(source, point, colour, 'rainbow', travel + 35);\n            this.soft(point, colour, tile * 1.35, 240, 0.8, false, travel);\n            this.pulse(point, colour, tile * 0.6, 0.65, 240, travel);","            if(name==='special-colour-strike'){\n                this.beam(point,source,colour,'absorb',travel+35);\n                if(!reducedEffects())this.soft(source,colour,tile*.62,120,.35,false,travel);\n            }else{\n                this.beam(source,point,colour,'rainbow',travel+35);\n                this.soft(point,colour,tile*1.35,240,.8,false,travel);\n                this.pulse(point,colour,tile*.6,.65,240,travel);\n            }");
edit(fx,"b.kind === 'rainbow' ? b.life - 35 : b.life / 1.2","b.kind === 'rainbow' || b.kind === 'absorb' ? b.life - 35 : b.life / 1.2");
edit(fx,"const progress = Math.min(1, b.age / Math.max(1, travel));","const rawProgress = Math.min(1, b.age / Math.max(1, travel));\n                const absorption=absorptionPose(rawProgress);\n                const progress=b.kind==='absorb'?absorption.travel:rawProgress;");
edit(fx,"const tail = b.kind === 'rocket'","const tail = b.kind==='absorb'?absorption.tail:b.kind === 'rocket'");
edit(fx,"const width = b.kind === 'rocket' ? 7 : b.kind === 'rainbow' ? 3 : 2;","const width=b.kind==='absorb'?5*absorption.size:b.kind==='rocket'?7:b.kind==='rainbow'?3:2;");
const cues='src/utils/premiumCues.ts';
edit(cues,"if(!ctx||ctx.state!=='running'||document.hidden||gameplayPaused&&cue!=='ui'||!Number.isFinite(volume)||volume<=0)return;","if(!ctx||ctx.state!=='running'||document.hidden||gameplayPaused&&cue!=='ui'||!Number.isFinite(volume)||volume<=0)return;\n pan=Number.isFinite(pan)?Math.max(-1,Math.min(1,pan)):0;\n pitch=Number.isFinite(pitch)?Math.max(.5,Math.min(2,pitch)):1;");
// Legacy test asserted the superseded animated sphere; preserve all other art and bounds checks.
edit('scripts/premium648-regression.cjs',"check(piece.includes('premium648-disco-${discoFrame(this.discoPhase)}'),'animated ball');","check(!piece.includes('premium648-disco-')&&piece.includes('if(sphere){this.image.rotation=0;this.scale.set(1);return;}'),'stationary sphere without charge');");
fs.copyFileSync(new URL('./beta910-regression.cjs.txt',import.meta.url),root+'scripts/living910-regression.cjs');
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i],'Frozen gameplay changed: '+frozen[i]);
console.log('BETA 9.10: stable portrait light reactions, stationary sphere and inward cosmetic trails; gameplay rules preserved');

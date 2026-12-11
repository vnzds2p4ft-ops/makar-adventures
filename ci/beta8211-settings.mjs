// BETA 8.2.11 — settings interaction polish, no geometry or artwork change.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='puzzling-potions/';
function edit(file,a,b){const p=root+file,s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Settings patch mismatch: '+file+' / '+a);fs.writeFileSync(p,s.replace(a,b));}
const hud='src/ui/PremiumHud.ts';
edit(hud,"import gsap from 'gsap';","import gsap from 'gsap';\nimport { hapticsEnabled } from '../utils/gameFeedback';");
edit(hud,'this.bindCircle(this.gear, () => this.toggleSettings());',[
'this.bindCircle(this.gear, () => {',
'            if (!this.interactiveChildren || this.canOpen?.() === false) return;',
'            if (this.settings.visible && !this.settings.interactiveChildren) return;',
'            this.settingsTapFeedback();',
'            this.toggleSettings();',
'        });'].join('\n'));
edit(hud,'    private toggleSettings() {',[
'    private settingsTapFeedback() {',
'        // Browser vibration is optional; respect the existing user preference.',
'        try { if (hapticsEnabled() && typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate(8); } catch { /* optional hardware */ }',
'        // Animate backing opacity, not layout scale or the touch area.',
'        const backing=this.gear.children[0];',
'        gsap.killTweensOf(backing);',
'        backing.alpha=1;',
'        if (!reducedEffects()) gsap.fromTo(backing,{alpha:.74},{alpha:1,duration:.15,ease:"power2.out"});',
'    }',
'    private toggleSettings() {'].join('\n'));
edit(hud,'else { shown.alpha = .25; gsap.to(shown, {alpha:1, duration:.16, ease:\'power2.out\'}); }',[
'else {',
'            shown.alpha = .25;',
'            shown.rotation = active ? -.24 : .24;',
'            gsap.to(shown, {alpha:1, rotation:0, duration:.20, ease:"power2.out"});',
'        }'].join('\n'));
edit(hud,'if (reducedEffects()) shown.alpha = 1;','if (reducedEffects()) { shown.alpha = 1; shown.rotation = 0; }');
edit(hud,'duration:.22, ease:"back.out(1.15)", delay:i*.018','duration:.24, ease:"power2.out", delay:i*.018');
edit(hud,"duration:.16, ease:'power2.in', delay:(last-i)*.012","duration:.18, ease:'power2.inOut', delay:(last-i)*.012");
// Existing regression suite already tests blocked input, settings state, and reduced motion.
fs.appendFileSync(root+'scripts/premium681-regression.cjs',[
'',
'// BETA 8.2.11: preserve the gear footprint and settle all transitions.',
'const gearFootprint=[hud.gearArt.width,hud.gearArt.height,hud.gear.hitArea.width,hud.gear.hitArea.height];',
'hud.closeTools();complete();',
'for(let cycle=0;cycle<12;cycle++){',
' hud.gear.emit("pointertap");complete();',
' check(hud.menuOpen&&hud.gearCancel.visible&&hud.gearCancel.rotation===0,"open transition settles");',
' hud.gear.emit("pointertap");hud.gear.emit("pointertap");complete();complete();',
' check(!hud.menuOpen&&hud.gearArt.visible&&hud.gearArt.rotation===0,"repeated close safely settles");',
' check(hud.gear.children[0].alpha===1,"backing opacity restored");',
' check(hud.gearArt.width===gearFootprint[0]&&hud.gearArt.height===gearFootprint[1]&&hud.gear.hitArea.width===gearFootprint[2]&&hud.gear.hitArea.height===gearFootprint[3],"approved gear geometry intact");',
'}',
'global.window={matchMedia(){return {matches:true};}};',
'hud.gear.emit("pointertap");check(hud.gearCancel.rotation===0&&hud.gearCancel.alpha===1,"reduced motion no rotation");hud.closeTools();delete global.window;',
'console.log("BETA 8.2.11 settings transition checks passed (mock UI)");',
''
].join('\n'));
console.log('BETA 8.2.11 premium settings interactions installed; artwork unchanged');

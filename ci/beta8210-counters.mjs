// BETA 8.2.10 — live counters only; preserve all approved art and geometry.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='puzzling-potions/';
function edit(file,a,b){const p=root+file,s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Counter patch mismatch: '+file+' / '+a);fs.writeFileSync(p,s.replace(a,b));}
const hud='src/ui/PremiumHud.ts';
edit(hud,"import { gameTypography, premiumText, badgeTextScale } from './GameTypography';","import { gameTypography, premiumText } from './GameTypography';");
edit(hud,"const activeTools = [4, 5, 6, 7] as const;","const activeTools = [4, 5, 6, 7] as const;\n\n// Keep even three-digit numbers inside the existing red circle.\nexport function abilityCounterScale(value: number) {\n    const digits=String(Math.max(0,Math.floor(value))).length;\n    return digits===1 ? 1 : digits===2 ? .86 : 1.89/digits;\n}");
edit(hud,'const count=new Label(this.inventory[kind],premiumText("badge",15,0xffffff,0x631126));\n            count.scale.set(badgeTextScale(this.inventory[kind]));','const count=new Label(this.inventory[kind],{...premiumText("badge",16,0xffffff,0x681329),\n                stroke:{color:0x681329,width:1.75,join:"round"},\n                dropShadow:{color:0x3e1020,alpha:.65,angle:Math.PI/2,distance:1.15,blur:.6}});\n            count.scale.set(abilityCounterScale(this.inventory[kind]));');
edit(hud,'this.quickButtons[i].alpha = this.inventory[kind] > 0 ? 1 : .55;\n            this.quickCounts[i].text = this.inventory[kind];\n            this.quickCounts[i].scale.set(badgeTextScale(this.inventory[kind]));','this.refreshAbilityCounter(i);');
edit(hud,'this.quickCounts[slot].text = this.inventory[index];\n            this.quickCounts[slot].scale.set(badgeTextScale(this.inventory[index]));\n            this.quickButtons[slot].alpha = this.inventory[index] > 0 ? 1 : .55;','this.refreshAbilityCounter(slot);');
edit(hud,'    public setTestMode(value: boolean) {',[
'    private refreshAbilityCounter(slot: number) {',
'        const value=this.inventory[activeTools[slot]];',
'        const label=this.quickCounts[slot];',
'        const button=this.quickButtons[slot];',
'        // The backing includes the approved badge; keep the white live text bright at zero.',
'        button.alpha=1;',
'        (button.children[0] as Sprite).tint=value>0 ? 0xffffff : 0xa6b3c7;',
'        if(Number(label.text)===value) return;',
'        const base=abilityCounterScale(value);',
'        gsap.killTweensOf(label.scale);',
'        label.text=value;',
'        label.scale.set(base);',
'        if(!reducedEffects()) gsap.fromTo(label.scale,{x:base*(value===0?1.06:1.10),y:base*(value===0?1.06:1.10)},{x:base,y:base,duration:.18,ease:"power2.out"});',
'    }',
'',
'    public setTestMode(value: boolean) {'].join('\n'));
const test=root+'scripts/premium681-regression.cjs';
fs.appendFileSync(test,[
 '',
 '// BETA 8.2.10: all supported inventory counts, zero state and reduced motion.',
 "const {abilityCounterScale}=require('../src/ui/PremiumHud.ts');",
 "const originalInventory=[...hud.inventory];",
 "for(let v=0;v<=999;v++){",
 " hud.inventory[4]=v;hud.select(-1);complete();",
 " const label=hud.quickCounts[0],button=hud.quickButtons[0];",
 " check(Number(label.text)===v,'live inventory exact '+v);",
 " check(Math.abs(label.scale.x-abilityCounterScale(v))<1e-7,'stable digit fitting '+v);",
 " check(label.width<=23&&label.height<=19,'counter fits existing badge '+v);",
 " check(button.alpha===1&&label.alpha===1,'white count remains readable');",
 " check(button.children[0].tint===(v===0?0xa6b3c7:0xffffff),'zero backing dim only');",
 "}",
 "hud.inventory[4]=0;hud.select(-1);hud.quickButtons[0].emit('pointertap');check(selected===-1,'empty ability blocked');",
 "hud.inventory[4]=100;hud.select(-1);hud.consume(4);check(Number(hud.quickCounts[0].text)===99,'three to two digits');",
 "hud.inventory[4]=10;hud.select(-1);hud.consume(4);check(Number(hud.quickCounts[0].text)===9,'two to one digit');",
 "global.window={matchMedia(){return {matches:true};}};hud.inventory[4]=999;hud.select(-1);check(hud.quickCounts[0].scale.x===abilityCounterScale(999),'reduced motion uses final scale');delete global.window;",
 "hud.inventory=originalInventory;hud.select(-1);complete();",
 "console.log(n+' cumulative HUD assertions including 5000 counter checks (mock UI, not device rendering)');",
 ''
].join('\n'));
console.log('BETA 8.2.10 premium live counters installed; no asset or geometry changes');

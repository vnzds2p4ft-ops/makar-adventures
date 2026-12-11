// BETA 8.2.9.1: calmer sapphire toolbar, larger ability art, smaller gear.
// Retain original approved textures, counters, layout and all input behavior.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='puzzling-potions/';
function edit(file,a,b){const p=root+file,s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Toolbar patch mismatch: '+file+' / '+a);fs.writeFileSync(p,s.replace(a,b));}
const hud='src/ui/PremiumHud.ts';
edit(hud,'gearArt.width = gearArt.height = 53;','gearArt.width = gearArt.height = 44;');
edit(hud,'this.gear.addChild(gearBase, gearArt, this.gearCancel);','gearBase.scale.set(.83);\n        this.gearCancel.scale.set(.83);\n        this.gear.addChild(gearBase, gearArt, this.gearCancel);');
edit(hud,'base.anchor.set(.5); base.width=66; base.height=64;','base.anchor.set(.5); base.width=66; base.height=64;\n            // Darken only the backing; no tint on the ability art or counter.\n            base.tint=0xb8c4d6;');
edit(hud,'Math.min(53/art.width,53/art.height)','Math.min(57/art.width,57/art.height)');
const test=root+'scripts/premium681-regression.cjs';
fs.appendFileSync(test,[
 '',
 '// BETA 8.2.9.1: exercise actual HUD construction with the existing UI doubles.',
 "check(hud.gearArt.width===44&&hud.gearArt.height===44,'compact gear art');",
 "check(hud.gear.hitArea.width===48&&hud.gear.hitArea.height===48,'gear touch area preserved');",
 "check(hud.gear.children[0].scale.x===.83&&hud.gearCancel.scale.x===.83,'gear backing and cancel mark scaled together');",
 "for(const [i,button] of hud.quickButtons.entries()){",
 " const [base,art,plate,badge,count]=button.children;",
 " check(base.tint===0xb8c4d6&&base.width===66&&base.height===64,'calmer full size backing');",
 " check(Math.abs(Math.max(art.width,art.height)-57)<1e-7,'enlarged proportional ability icon');",
 " check(badge.width===25&&badge.height===25&&badge.position.x===21&&badge.position.y===21,'counter geometry unchanged');",
 " check(count.position.x===21&&count.position.y===21&&button.position.x===-122+i*65,'toolbar alignment unchanged');",
 " check(button.hitArea.width===60&&button.hitArea.height===60,'ability hit target unchanged');",
 "}",
 "console.log('BETA 8.2.9.1 toolbar size, contrast and touch geometry verified');",
 ''
].join('\n'));
console.log('BETA 8.2.9.1 calm toolbar applied');

// BETA 8.2.9.2 — approved unified footer. Only PremiumHud and its footer tests change.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const manifest=JSON.parse(fs.readFileSync(root+'BETA8292-TOOLBAR-MANIFEST.json','utf8'));
for(const [name,sha] of Object.entries(manifest.assets)){
 const path=root+'raw-assets/game{m}/game-atlas{tps}/'+name;
 assert.equal(createHash('sha256').update(fs.readFileSync(path)).digest('hex'),sha,'approved reference art '+name);
}
function edit(file,a,b){const p=root+file,s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Toolbar mismatch: '+file+' / '+a);fs.writeFileSync(p,s.replace(a,b));}
const hud='src/ui/PremiumHud.ts';
edit(hud,"const textures = ['hammer','crossbow','cannon','glove','hourglass','compass','freeze_trap','super_glove'].map(n=>'premium64-tool-'+n);\n","");
edit(hud,"private readonly gearArt = Sprite.from('beta7-settings');","private readonly gearArt = Sprite.from('beta8292-gear');");
edit(hud,"gearArt.width = gearArt.height = 44;","gearArt.width = 41.36; gearArt.height = 41.8;");
{
 const p=root+hud,s=fs.readFileSync(p,'utf8');
 const re=/const gearBase = new Graphics\(\);\s*this\.paintCircle\(gearBase, 0x7420ad\);\s*gearBase\.scale\.set\(\.83\);/g;
 assert.equal([...s.matchAll(re)].length,1,'gear backing');
 fs.writeFileSync(p,s.replace(re,"const gearBase = Sprite.from('beta8292-gear-base');\n        gearBase.anchor.set(.5); gearBase.width=41.36; gearBase.height=41.8;"));
}
edit(hud,"        activeTools.forEach((kind, i) => {", "        const tray=Sprite.from('beta8292-tray');\n        tray.anchor.set(.5); tray.width=344.08; tray.height=84.48;\n        tray.position.set(1.1,.44); tray.eventMode='none';\n        this.quickTools.addChild(tray);\n        const slotX=[-127.38,-56.54,14.74,86.02];\n        activeTools.forEach((kind, i) => {");
{
 const p=root+hud,s=fs.readFileSync(p,'utf8');
 const start=s.indexOf("            const base=Sprite.from('sapphire-booster-button');");
 const end=s.indexOf("            const count=new Label(",start);
 assert.ok(start>=0&&end>start&&s.slice(start,end).includes("Math.min(57/art.width,57/art.height)"),'existing toolbar source');
 fs.writeFileSync(p,s.slice(0,start)+"            const base=Sprite.from('beta8292-slot-'+i);\n            base.anchor.set(.5); base.width=70.84; base.height=69.08; base.position.set(1.1,1.54);\n            const plate=new Graphics();\n"+s.slice(end));
}
edit(hud,'count.position.set(21,21);','count.position.set(i===3?22.44:22.88,22);');
edit(hud,'button.addChild(base,art,plate,badge,count);','button.addChild(base,plate,count);');
edit(hud,'button.position.set(-122+i*65,0);','button.position.set(slotX[i],0);');
edit(hud,'const right = Math.min(width - 26 * scale, x + 134 * scale);','const boardBottom = boardHeight > 0 ? boardY + boardHeight/2 + 12*boardScale : height - 84*scale;\n        const horizontalFit=Math.max(.1,(Math.min(x,width-x)-3*scale)/174);\n        const footerScale=Math.min(scale,horizontalFit, Math.max(.1,(height-boardBottom-8*scale)/86));\n        const footerY=Math.min(height-43*footerScale-3*scale,Math.max(boardBottom+43*footerScale+3*scale,height-69*scale));\n        const right = x + 145.4 * footerScale;');
edit(hud,'this.quickTools.scale.set(scale);','this.quickTools.scale.set(footerScale);\n        this.quickTools.pivot.set(0,(toolsY-footerY)/footerScale);');
edit(hud,'this.gear.position.set(right, toolsY);','this.gear.position.set(right, footerY);');
edit(hud,'this.gear.scale.set(scale);','this.gear.scale.set(footerScale);');
edit(hud,'this.settings.position.set(right, toolsY);','this.settings.position.set(right, footerY);');
edit(hud,'if (index === kind) plate.roundRect(-30,-30,58,58,14)','if (index === kind) plate.roundRect(-32,-30,64,62,17)');
// The geometry of the board, top HUD, background, and character is untouched.
const test='scripts/premium681-regression.cjs';
edit(test,"check(hud.quickTools.position.x+(-122-30)*p.hudScale>=0,'left touch target fits');check(hud.quickTools.position.y+32*p.hudScale<=height,'bottom touch targets fit');","check(hud.quickTools.position.x-172*hud.quickTools.scale.x>=0,'left footer fits');check(hud.gear.position.y+43*hud.quickTools.scale.y<=height,'footer fits bottom');");
edit(test,"check(hud.quickTools.position.x+(73+30)*p.hudScale<hud.gear.position.x-24*p.hudScale,'tools do not collide with gear');","check(hud.quickTools.position.x+(86.02+30)*hud.quickTools.scale.x<hud.gear.position.x-24*hud.gear.scale.x,'tools do not collide with gear');check(hud.gear.position.y-43*hud.quickTools.scale.y>=p.boardY+rows*50*p.boardScale/2+12*p.boardScale-1e-6,'footer clear of board');");
{
 const p=root+test,s=fs.readFileSync(p,'utf8'),i=s.indexOf('// BETA 8.2.9.1: exercise actual HUD construction');
 assert.ok(i>=0,'replace old appearance assertions only');
 fs.writeFileSync(p,s.slice(0,i)+[
 "// BETA 8.2.9.2: approved reference footer with independent live counts.",
 "check(hud.gearArt.width===41.36&&hud.gearArt.height===41.8,'small reference gear');",
 "check(hud.gear.hitArea.width===48&&hud.gear.hitArea.height===48,'gear touch area preserved');",
 "check(hud.quickTools.children[0].texture.name==='beta8292-tray','unified reference tray');",
 "for(const [i,button] of hud.quickButtons.entries()){",
 " const [base,plate,count]=button.children;",
 " check(base.texture.name==='beta8292-slot-'+i&&Math.abs(base.width-70.84)<1e-7,'exact reference slot');",
 " check(count===hud.quickCounts[i]&&count.position.y===22,'live count not baked into texture');",
 " check(button.hitArea.width===60&&button.hitArea.height===60,'ability hit target unchanged');",
 "}",
 "console.log('BETA 8.2.9.2 approved footer composition verified');",
 ""
 ].join('\n'));
}
console.log('BETA 8.2.9.2 approved unified toolbar installed');

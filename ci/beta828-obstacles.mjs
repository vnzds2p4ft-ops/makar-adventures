// BETA 8.2.8: use original approved Sapphire obstacles. Visual-only patch.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const dir=root+'raw-assets/game{m}/game-atlas{tps}/';
function edit(path,a,b){const p=root+path,s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Obstacle polish mismatch: '+path+' / '+a);fs.writeFileSync(p,s.replace(a,b));}
const manifest=JSON.parse(fs.readFileSync(root+'BETA8-SAPPHIRE-MANIFEST.json','utf8'));
for(const name of ['beta7-flowers','beta7-stone','beta7-gate','beta7-device']){
 const path=dir+name+'.png',entry=manifest.files.find(x=>x.path===path);
 assert.ok(entry,'approved archive entry '+name);
 assert.equal(createHash('sha256').update(fs.readFileSync(path)).digest('hex'),entry.sha256,'original approved asset unchanged: '+name);
}
// The existing campaign's vine-kind cells already use the approved purple flower art.
// Match its HUD goal to that exact art without changing the underlying obstacle kind.
edit('src/ui/PremiumObstacleArt.ts',"return kind === 'ice' ? 'premium65-obstacle-ice' : premiumObstacleTextures[kind];","return kind === 'ice' ? 'premium65-obstacle-ice' : obstacleBoardTexture(kind);");
edit('src/ui/PremiumObstacleArt.ts',"kind === 'ice' ? [0.46, 0.66, 0.86]","kind === 'ice' ? [0.58, 0.76, 0.93]");
edit('src/ui/PremiumObstacleArt.ts',"return { ...layout, stage, alpha, tint, persistent, showHp: !persistent };","const sapphire = ['ice','vine','stone','flower','vegetation','lock','colorLock','generator'].includes(kind);\n    return { ...layout, stage, alpha, tint, persistent, showHp: !persistent && (!sapphire || stage > 1 || kind === 'colorLock') };");
edit('src/ui/ObstacleLayer.ts',"        icon.width = icon.height = s * layout.size;","        if (['stone','flower','vegetation','lock','colorLock','generator','vine'].includes(o.kind)) {\n            const scale = s * layout.size / Math.max(icon.texture.orig.width, icon.texture.orig.height);\n            icon.scale.set(scale);\n        } else {\n            icon.width = icon.height = s * layout.size;\n        }");
edit('src/ui/ObstacleLayer.ts',"        if(layout.family==='device'){","        if(layout.family==='device' && o.kind !== 'generator'){");
edit('src/ui/ObstacleLayer.ts',"        if(layout.showHp){","        if(layout.showHp || (o.color && !layout.persistent)){");
edit('src/ui/ObstacleLayer.ts',"const width=s*(colorMark ? .34 : .25),height=s*.25;","const width=s*(colorMark ? .32 : .23),height=s*.23;");
edit('src/ui/ObstacleLayer.ts',"const x=-s*.46+width/2,y=-s*.46+height/2;","const x=-s*.44+width/2,y=-s*.44+height/2;");
edit('src/ui/ObstacleLayer.ts',"Math.max(3,s*.055)","height/2");
edit('src/ui/ObstacleLayer.ts',".fill({color:0x152635,alpha:.9}).stroke({color:a.color,width:Math.max(.8,s*.015)});",".fill({color:0x103165,alpha:.94}).stroke({color:o.color ? a.color : 0x85c5ff,width:Math.max(.7,s*.012)});");
edit('src/ui/ObstacleLayer.ts',"gameTypography(Math.max(10,s*.17))","gameTypography(Math.max(10,s*.16))");
edit('scripts/premium-obstacle-art-regression.cjs',"assert.notEqual(obstacleBoardTexture('vine'), obstacleGoalTexture('vine'));","assert.equal(obstacleBoardTexture('vine'), obstacleGoalTexture('vine'));");
edit('scripts/premium655-regression.cjs',"check(p.showHp===!permanent,'persistent device label');","check(p.showHp===(!permanent && (!['ice','vine','stone','flower','vegetation','lock','colorLock','generator'].includes(kind) || hp>1 || kind==='colorLock')),'compact durability label');");
const test=root+'scripts/premium-obstacle-art-regression.cjs';
fs.appendFileSync(test,"\nfor(const [kind,texture] of [['lock','beta7-gate'],['generator','beta7-device'],['stone','beta7-stone'],['flower','beta7-flowers'],['vine','beta7-flowers']]){assert.equal(obstacleBoardTexture(kind),texture);assert.equal(obstacleGoalTexture(kind),texture);}\nconsole.log('Sapphire approved obstacle texture aliases and goal parity verified');\n");
console.log('BETA 8.2.8: original archive assets verified, visual obstacle polish installed.');

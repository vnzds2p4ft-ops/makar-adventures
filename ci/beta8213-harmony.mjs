// BETA 8.2.13 — Perfect Harmony Pack, stages 13–15.
// Only responsive composition and soft contact lighting; no regenerated assets.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
function edit(file,a,b){const p=root+file,s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Harmony patch mismatch: '+file+' / '+a);fs.writeFileSync(p,s.replace(a,b));}
const frozen=['src/ui/PremiumHudComposition.ts','src/ui/SapphireReferenceFrame.ts','src/match3/Match3Piece.ts','src/ui/PremiumBonusArt.ts','src/ui/PremiumObstacleArt.ts'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex');
const before=frozen.map(hash);
fs.appendFileSync(root+'src/ui/PremiumGameplayLayout.ts',"\n// BETA 8.2.13: shared footer geometry, preserving the approved reference at normal sizes.\nexport function premiumFooterLayout(x: number, width: number, height: number, scale: number, boardBottom: number, hasBoard: boolean) {\n    const horizontalFit = Math.max(.1,(Math.min(x,width-x)-3*scale)/174);\n    const reserve = hasBoard ? 17 : 8;\n    const footerScale = Math.min(scale,horizontalFit,Math.max(.1,(height-boardBottom-reserve*scale)/86));\n    const footerY = Math.min(height-43*footerScale-3*scale,Math.max(boardBottom+43*footerScale+(hasBoard?14:3)*scale,height-69*scale));\n    const footerTop = footerY-43*footerScale;\n    const gap = Math.max(0,footerTop-boardBottom);\n    return {footerScale,footerY,footerTop,right:x+145.4*footerScale,\n        hintY:(boardBottom+footerTop)/2,hintScale:Math.min(scale,gap/16)};\n}\n");
const hud='src/ui/PremiumHud.ts';
edit(hud,"import { gameTypography, premiumText } from './GameTypography';","import { gameTypography, premiumText } from './GameTypography';\nimport { premiumFooterLayout } from './PremiumGameplayLayout';");
edit(hud,'const horizontalFit=Math.max(.1,(Math.min(x,width-x)-3*scale)/174);\n        const footerScale=Math.min(scale,horizontalFit, Math.max(.1,(height-boardBottom-8*scale)/86));\n        const footerY=Math.min(height-43*footerScale-3*scale,Math.max(boardBottom+43*footerScale+3*scale,height-69*scale));\n        const right = x + 145.4 * footerScale;',
'const {footerScale,footerY,right,hintY,hintScale}=premiumFooterLayout(x,width,height,scale,boardBottom,boardHeight>0);');
edit(hud,'this.hint.position.set(x, Math.min(height-46*scale, toolsY-43*scale));\n        this.hint.scale.set(scale);','this.hint.position.set(x, hintY);\n        this.hint.scale.set(hintScale);');
edit(hud,'this.settings.scale.set(columnScale);','this.settings.scale.set(Math.min(columnScale,Math.max(.1,(footerY-8*scale)/200)));');
const shelf='src/ui/Shelf.ts';
edit(shelf,'function drawContour(contour: Graphics, runs: FrameRun[], x: number, y: number, size: number) {\n    const loops = closedLoops(runs);\n    for (const layer of layers) {',
'export const sapphireContactShadows = [\n    {color:0x05182f,width:.34,offset:.055,alpha:.10},\n    {color:0x061a35,width:.30,offset:.065,alpha:.13},\n    {color:0x071e3b,width:.26,offset:.075,alpha:.16},\n];\nfunction drawContour(contour: Graphics, runs: FrameRun[], x: number, y: number, size: number, material = layers) {\n    const loops = closedLoops(runs);\n    for (const layer of material) {');
edit(shelf,'this.base.addChild(cells, cellArt);\n        const { runs } = frameLayout(rows, columns, mask);',
'const { runs } = frameLayout(rows, columns, mask);\n        const shadow = new Graphics();\n        drawContour(shadow,runs,x,y,size,sapphireContactShadows);\n        shadow.eventMode="none";\n        this.base.addChild(shadow,cells,cellArt);');
const test='scripts/sapphire81-contour-regression.cjs';
edit(test,'const [cells,art,contour]=shelf.children[0].children;','const [shadow,cells,art,contour]=shelf.children[0].children;\n    assert.equal(shadow.eventMode,"none");\n    assert.ok(shadow.paths.every(p=>p.style.alpha<=.16&&p.style.width<=size*.34),"soft contact shadow under original mask");');
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i],'Approved source changed: '+frozen[i]);
const checks=String.raw`const assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module');
const ts=require(process.env.TYPESCRIPT_PATH||'typescript');
Module._extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {premiumGameplayLayout,premiumFooterLayout}=require('../src/ui/PremiumGameplayLayout.ts');
let n=0;const check=(ok,msg)=>{assert.ok(ok,msg);n++;};
for(const [w,h] of [[240,320],[280,480],[320,568],[375,620],[390,645],[390,844],[430,932],[440,956],[600,320],[700,390],[768,1024],[1024,768],[1366,768],[1920,1080]])for(let rows=5;rows<=10;rows++)for(let cols=5;cols<=10;cols++){
 const p=premiumGameplayLayout(w,h,cols*50,rows*50,{horizontal:19,vertical:22.5});
 const s=p.hudScale,bs=p.boardScale,edge=p.boardY+rows*25*bs+12*bs,f=premiumFooterLayout(w/2,w,h,s,edge,true);
 check(p.centerX===w/2,'center alignment');
 check(p.boardY-(rows*50+22.5)*bs/2>=p.top-1e-6,'board top');
 check(p.boardY+(rows*50+22.5)*bs/2<=p.bottom+1e-6,'board bottom');
 check((cols*50+19)*bs<=p.sceneWidth-26*s+1e-6,'board width');
 check(f.footerScale>0&&f.footerScale<=s,'uniform footer scale');
 check(f.footerTop>=edge-1e-6,'footer does not overlap board');
 check(f.footerY+43*f.footerScale<=h-3*s+1e-6,'bottom margin');
 check(w/2-172*f.footerScale>=0&&w/2+172*f.footerScale<=w,'footer horizontal fit');
 check(f.hintY-8*f.hintScale>=edge-1e-6&&f.hintY+8*f.hintScale<=f.footerTop+1e-6,'hint in clear gap');
 check(w/2+116.02*f.footerScale<f.right-24*f.footerScale,'gear and ability touch targets do not overlap');
}
console.log(n+' Harmony layout assertions passed (pure geometry, not device rendering).');
`;
fs.writeFileSync(root+'scripts/harmony8213-regression.cjs',checks);
console.log('BETA 8.2.13 Harmony Pack installed; approved foreground source hashes unchanged');

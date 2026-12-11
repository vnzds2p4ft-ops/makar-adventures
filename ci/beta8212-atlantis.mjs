// BETA 8.2.12 — restrained Atlantis background treatment.
// Original illustration and all foreground geometry remain unchanged.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root='puzzling-potions/';
function edit(file,a,b){const p=root+file,s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Atlantis patch mismatch: '+file+' / '+a);fs.writeFileSync(p,s.replace(a,b));}
const screen='src/screens/GameScreen.ts';
const model='src/ui/SceneAtmosphere.ts';
edit(model,'export const atmosphereCount = 8;',[
'/** A restrained, static depth veil. The original background remains fully recognizable. */',
'export function atlantisDepth(y: number) {',
'    const t=Math.max(0,Math.min(1,y));',
'    const middle=Math.sin(Math.PI*t)**2;',
'    return {color:0x092d52,alpha:.035+.045*middle};',
'}',
'export const atmosphereCount = 8;'].join('\n'));
edit(screen,"import { atmosphereCount, bubblePose, sceneLighting } from '../ui/SceneAtmosphere';","import { atmosphereCount, bubblePose, sceneLighting, atlantisDepth } from '../ui/SceneAtmosphere';");
edit(screen,'const lighting = sceneLighting(this.world, (i + .5) / 32);','const lighting = this.world === "atlantis" ? atlantisDepth((i + .5) / 32) : sceneLighting(this.world, (i + .5) / 32);');
edit(screen,'const strip = sceneWidth * .012, alpha = .11 * (1 - i / 12) ** 2;','const strip = sceneWidth * .012, alpha = .055 * (1 - i / 12) ** 2;');
edit(screen,'this.sceneShade.visible=false;','this.sceneShade.visible=this.world === "atlantis";');
edit(model,'alpha: .36 * Math.min(1, phase * 8, (1 - phase) * 8)','alpha: .23 * Math.min(1, phase * 8, (1 - phase) * 8)');
edit(model,'elapsed / (10500 + (index % 4) * 1700)','elapsed / (14500 + (index % 4) * 2200)');
fs.writeFileSync(root+'scripts/atlantis8212-regression.cjs',[
"const assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module');",
"const ts=require('typescript');",
"Module._extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);",
"const {atlantisDepth,bubblePose,atmosphereCount}=require('../src/ui/SceneAtmosphere.ts');",
"let n=0;const check=(ok,msg)=>{assert.ok(ok,msg);n++;};",
"for(let y=-10;y<=110;y++){const a=atlantisDepth(y/100);check(a.alpha>=.035-1e-9&&a.alpha<=.08+1e-9,'bounded depth');check(a.color===0x092d52,'consistent tint');}",
"check(atlantisDepth(.5).alpha>atlantisDepth(0).alpha,'central depth');",
"check(atlantisDepth(0).alpha===atlantisDepth(1).alpha,'top bottom light preservation');",
"for(let i=0;i<atmosphereCount;i++)for(let t=0;t<60000;t+=251){const b=bubblePose(i,t);check(b.alpha>=0&&b.alpha<=.23,'restrained bubbles');check(b.x<.06||b.x>.94,'edge particles only');}",
"const screen=fs.readFileSync('src/screens/GameScreen.ts','utf8');",
"check(screen.includes('this.sceneShade.visible=this.world === \"atlantis\"'),'Atlantis-only veil');",
"check(screen.includes('this.world === \\'atlantis\\' && !reducedEffects() && !this.finished'),'existing motion and finish guards');",
"console.log(n+' Atlantis depth and particle checks passed (model and integration, not GPU rendering).');"
].join('\n'));
console.log('BETA 8.2.12 Atlantis depth treatment installed; original art preserved');

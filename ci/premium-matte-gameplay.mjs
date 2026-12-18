// Makar's Adventures — staged Premium Matte gameplay overlay.
// Runs strictly AFTER existing build overlays. No Match3 engine, Home, economy or save edits.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
const root=path.resolve('puzzling-potions'), source=path.join(root,'src');
const support=path.resolve('ci/premium-matte-gameplay');
const art=path.join(root,'public/premium-matte-gameplay');
const manifest=JSON.parse(fs.readFileSync(path.join(art,'manifest.json'),'utf8'));
const hash=b=>createHash('sha256').update(b).digest('hex');
assert.equal(manifest.assets.length,26,'complete approved asset set');
for(const a of manifest.assets) assert.equal(hash(fs.readFileSync(path.join(art,a.file))),a.sha256,'runtime sprite '+a.file);
const files=new Map();
function load(f){return fs.readFileSync(path.join(source,f),'utf8');}
function one(s,a,b,label){
 if(typeof a==='string'){assert.equal(s.split(a).length,2,'Matte source mismatch: '+label);return s.replace(a,()=>b);}
 const hits=[...s.matchAll(new RegExp(a.source,a.flags.replace('g','')+'g'))];
 assert.equal(hits.length,1,'Matte source mismatch: '+label+' ('+hits.length+')');
 return s.replace(a,b);
}
const edit=(f,fn)=>{const prev=load(f);assert.ok(!prev.includes('PREMIUM_MATTE_GAMEPLAY_V1'),'already installed: '+f);files.set(f,fn(prev));};
const mark=(s,imp)=>'// PREMIUM_MATTE_GAMEPLAY_V1\n'+imp+'\n'+s;
edit('utils/assets.ts',s=>{
 s=mark(s,"import { matteGameplayAssets } from '../ui/PremiumMatteGameplay';");
 return one(s,/await Assets\.loadBundle\(name\);/,m=>m+"\n            if(name==='game' && typeof document!=='undefined' && typeof document.baseURI==='string' && typeof Assets.load==='function') await Assets.load(matteGameplayAssets());",'game bundle preloading');
});
edit('ui/Shelf.ts',s=>{
 s=mark(s,"import { matteGameplayEnabled, setupMatteShelf } from './PremiumMatteGameplay';");
 return one(s,/public setup\(options:[\s\S]*?\{\s*this\.reset\(\);/,m=>m+"\n        if (matteGameplayEnabled()) { this.framePadding = setupMatteShelf(this.base, options); return; }",'shelf setup');
});
edit('ui/PremiumHud.ts',s=>{
 assert.match(s,/const activeTools = \[0, 1, 2, 3\] as const;/,'existing action and inventory IDs 0–3');
 s=mark(s,"import { MatteToolArt, matteFit, matteGameplayEnabled, matteKey, matteSprite } from './PremiumMatteGameplay';\nimport { matteFooterLayout } from './PremiumMatteGeometry';");
 s=one(s,/class PremiumHud extends Container\s*\{/,m=>m+["","    private readonly matteTools: MatteToolArt[] = [];","    public layoutMatteFooter(x:number,width:number,height:number,scale:number,boardHeight:number,boardY:number,boardScale:number) {","        if(!matteGameplayEnabled()) return;","        const {footerScale,footerY,hintY}=matteFooterLayout(x,width,height,scale,boardHeight,boardY,boardScale);","        this.quickTools.pivot.set(0,0);this.quickTools.position.set(x,footerY);this.quickTools.scale.set(footerScale);","        const right=x+145.4*footerScale;this.gear.position.set(right,footerY);this.gear.scale.set(footerScale);","        this.settings.position.set(right,footerY);this.hint.position.set(x,hintY);","    }"].join('\n'),'independent ability artwork and footer layout');
 s=one(s,/this\.gear\.addChild\(gearBase,\s*gearArt,\s*this\.gearCancel\);/,m=>m+[
  '',
  '        if(matteGameplayEnabled()) {',
  '            if(gearBase instanceof Sprite) { gearBase.texture=Texture.from(matteKey(18)); matteFit(gearBase,45,45); }',
  '            gearArt.texture=Texture.from(matteKey(19)); matteFit(gearArt,26,26);',
  '        }'
 ].join('\n'),'gear');
 s=one(s,/this\.quickTools\.addChild\(tray\);/,m=>m+[
  '',
  '        if(matteGameplayEnabled()) {',
  '            tray.visible=false;',
  '            const matte=matteSprite(16); matte.anchor.set(.5);matte.width=344.08;matte.height=92.5;matte.position.set(1.1,.44);matte.eventMode="none";this.quickTools.addChild(matte);',
  '        }'
 ].join('\n'),'tray');
 s=one(s,/button\.addChild\(base,\s*art,\s*plate,\s*badge,\s*count\);/,m=>m+[
  '',
  '            if(matteGameplayEnabled()) {',
  '                base.visible=false;art.visible=false;plate.visible=false;badge.visible=false;',
  '                const matteArt=new MatteToolArt(i);matteArt.position.set(0,0);',
  '                button.addChild(matteArt,count);this.matteTools.push(matteArt);',
  '            }'
 ].join('\n'),'slot');
 s=one(s,/private refreshAbilityCounter\(slot: number\)\s*\{\s*const value\s*=\s*this\.inventory\[activeTools\[slot\]\];/,m=>m+"\n        this.matteTools[slot]?.sync(value<=0,this.selected===activeTools[slot]);",'locked and selected states');
 s=one(s,/this\.hint\.text\s*=\s*index < 0 \? ''[^;]+;/,m=>m+[
  '',
  '        if(matteGameplayEnabled()) {',
  "            this.hint.text = index===0 ? 'Кирка: выбери клетку' : index===1 ? 'Духовая трубка: выбери ряд' : index===2 ? 'Обелиск энергии: выбери столбец' : index===3 ? 'Порталы: выбери две соседние фишки' : '';",
  '        }'
 ].join('\n'),'new tool instructions');
 return s;
});
edit('screens/GameScreen.ts',s=>{
 s=mark(s,"import { MattePortrait, MatteSceneLayers, matteFit, matteGameplayEnabled, matteKey, matteSprite, matteTexture } from '../ui/PremiumMatteGameplay';\nimport { matteGameplayLayout } from '../ui/PremiumMatteGeometry';");
 s=one(s,/class GameScreen extends Container\s*\{/,m=>m+"\n    private matteScene?: MatteSceneLayers;\n    private mattePortrait?: MattePortrait;\n    private matteCrest?: Sprite;",'new scene fields');
 s=one(s,/this\.addChild\(this\.sceneBackground,\s*this\.shade,\s*this\.scene,\s*this\.sceneMask,\s*this\.sceneShade,\s*this\.atmosphere\);/,m=>m+"\n        if(matteGameplayEnabled()) {this.matteScene=new MatteSceneLayers();this.addChild(this.matteScene);}",'foreground layers');
 s=one(s,/this\.hud\.addChild\(this\.portrait\);/,m=>m+[
  '',
  '        if(matteGameplayEnabled()) {',
  '            this.mattePortrait=new MattePortrait();this.portrait.addChild(this.mattePortrait);',
  '            this.matteCrest=matteSprite(5);this.matteCrest.anchor.set(.5);this.matteCrest.eventMode="none";this.hud.addChildAt(this.matteCrest,0);',
  '        }'
 ].join('\n'),'portrait frame and world crest');
 s=one(s,/const texture = this\.sceneBackground\.texture;/,m=>[
  "        if(matteGameplayEnabled()) {this.sceneBackground.texture=Texture.from(this.world==='atlantis'?matteKey(6):'premium64-world-'+this.world);this.scene.texture=this.sceneBackground.texture;}",
  '        '+m
 ].join('\n'),'use world backdrop after existing temporary skin');
 s=one(s,/premiumGameplayLayout\(width,\s*height,\s*boardWidth,\s*boardHeight,\s*this\.shelf\.framePadding(?:,\s*true)?\)/,m=>'matteGameplayEnabled() ? matteGameplayLayout(width,height,boardWidth,boardHeight,this.shelf.framePadding) : '+m,'responsive game board allocation');
 s=one(s,/this\.premium\.layout\(centerX,\s*meterY,\s*toolsY,\s*hudScale,\s*width,\s*height,\s*boardWidth\s*\*\s*boardScale,\s*boardHeight\s*\*\s*boardScale,\s*boardY,\s*boardScale\);/,m=>[
 '        if(matteGameplayEnabled()) this.layoutMatte(width,height,sceneWidth,hudScale);',
 '        '+m,
 '        if(matteGameplayEnabled()) this.premium.layoutMatteFooter(centerX,width,height,hudScale,boardHeight*boardScale,boardY,boardScale);'
 ].join('\n'),'live HUD registration');
 s=one(s,/public (?:async )?show\(\)\s*\{/,m=>[
 'private layoutMatte(width:number,height:number,sceneWidth:number,hudScale:number) {',
 '        const atlantis=this.world==="atlantis";',
 '        this.sceneBackground.tint=0xffffff;this.scene.tint=0xffffff;',
 '        this.shade.visible=!atlantis;this.sceneShade.visible=!atlantis;this.atmosphere.visible=!atlantis;',
 '        if(this.matteScene){this.matteScene.visible=atlantis;if(atlantis)this.matteScene.layout(width,height,sceneWidth);}',
 '        this.hud.position.set(width/2,0);this.hud.scale.set(hudScale);',
 '        this.brand.visible=false;this.levelTitle.visible=false;',
 '        this.movesPanel.texture=Texture.from(matteKey(1));this.goalsPanel.texture=matteTexture(2);',
 '        matteFit(this.movesPanel,86,86);this.movesPanel.position.set(-137,123);',
 '        matteFit(this.goalsPanel,177,83);this.goalsPanel.position.set(-14,123);',
 '        if(this.matteCrest){this.matteCrest.visible=atlantis;matteFit(this.matteCrest,169,44);this.matteCrest.position.set(-14,73);}',
 '        this.movesTitle.position.set(-137,99);this.movesTitle.style.fontSize=16;',
 '        this.movesLabel.position.set(-137,131);this.movesLabel.style.fontSize=36;',
 '        this.goalsTitle.position.set(-14,99);this.goalsTitle.style.fontSize=16;',
 '        for(const label of [this.movesTitle,this.movesLabel,this.goalsTitle,...this.goalLabels]) {label.style.stroke={color:0x4d2815,width:2.2,join:"round"};label.style.fill=0xffedbd;} this.movesLabel.style.fill=this.level.moves<=5?0xff8b82:0xffedbd;',
 '        const n=Math.max(1,this.level.spec.goals.length),step=Math.min(57,154/n),size=Math.min(42,step-3);',
 '        this.goalIcons.forEach((icon,i)=>{const a=-14+(i-(n-1)/2)*step;icon.position.set(a-3,133);matteFit(icon,size,size);});',
 '        this.goalMarks.forEach((mark,i)=>mark.position.set(-17+(i-(n-1)/2)*step,133));',
 '        this.goalLabels.forEach((label,i)=>{label.position.set(-14+(i-(n-1)/2)*step+17,146);label.anchor.set(1,.5);label.style.fontSize=19;});',
 '        this.portrait.position.set(122,119);this.portrait.scale.set(1);',
 '        this.portrait.hitArea=new Rectangle(-57,-64,114,128);',
 '        this.portraitArt.visible=false;if(this.mattePortrait)this.mattePortrait.visible=true;',
 '    }',
 '',
 '    '+m
 ].join('\n'),'matte HUD layout helper');
 return s;
});
// Validate all sources before writing. Preserve exact hashes of current game logic.
const frozen=['match3/Match3Actions.ts','match3/Match3Board.ts','match3/Economy.ts','match3/Campaign.ts'].filter(f=>fs.existsSync(path.join(source,f)));
const hashes=frozen.map(f=>hash(fs.readFileSync(path.join(source,f))));
for(const f of ['PremiumMatteGameplay.ts','PremiumMatteGeometry.ts']) fs.copyFileSync(path.join(support,f),path.join(source,'ui',f));
for(const [f,s] of files) fs.writeFileSync(path.join(source,f),s);
for(let i=0;i<frozen.length;i++)assert.equal(hash(fs.readFileSync(path.join(source,frozen[i]))),hashes[i],'game logic unchanged '+frozen[i]);
console.log('Premium Matte gameplay polish 3: unchanged geometry and 26 verified textures; sand-toned goals, deeper stone relief and tool contact shadows; existing game logic preserved.');

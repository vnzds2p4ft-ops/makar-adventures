// Author Game Field 2.0 and shared dock — strictly after all existing overlays.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=path.resolve(process.argv[2]||'puzzling-potions');
const runtime=process.env.AUTHOR_FIELD_RUNTIME||fileURLToPath(new URL('./author-game-field-v2/',import.meta.url));
const approved=process.env.AUTHOR_FIELD_SOURCE||fileURLToPath(new URL('./assets/author-game-field-v2/',import.meta.url));
const marker='AUTHOR_GAME_FIELD_V2';
const hash=b=>createHash('sha256').update(b).digest('hex');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const one=(s,a,b,label)=>{assert.equal(s.split(a).length,2,'Author Game Field source mismatch: '+label);return s.replace(a,b)};
const manifest=JSON.parse(fs.readFileSync(path.join(approved,'manifest.json'),'utf8'));
assert.equal(manifest.assets.length,24);
const assets=manifest.assets.map(a=>{
    const b=fs.readFileSync(path.join(approved,a.file));assert.equal(hash(b),a.sha256,a.file);assert.equal(b.length,a.bytes,a.file);return [a,b];
});
export function patchGame(s){
    if(s.includes(marker))return s;
    s='// '+marker+'\n'+s;
    s=one(s,'matteGameplayEnabled, matteKey, matteSprite, matteTexture','matteGameplayEnabled, matteSprite, matteTexture, authorFieldSprite','game imports');
    s=one(s,'private matteCrest?: Sprite;','private matteCrest?: Sprite;\n    private authorTrident?: Sprite;\n    private authorGoalChecks: Sprite[] = [];','game fields');
    s=one(s,'this.hud.addChildAt(this.matteCrest,0);','this.hud.addChildAt(this.matteCrest,this.hud.getChildIndex(this.goalsTitle));\n            this.authorTrident=authorFieldSprite("ui/trident-crest.webp");this.authorTrident.anchor.set(.5);this.authorTrident.eventMode="none";this.hud.addChildAt(this.authorTrident,0);\n            this.authorGoalChecks=this.goalLabels.map(()=>{const check=authorFieldSprite("ui/goal-complete.webp");check.anchor.set(1,.5);matteFit(check,21,21);check.visible=false;check.eventMode="none";this.hud.addChild(check);return check;});','goals layers');
    s=one(s,"Texture.from(this.world==='atlantis'?matteKey(6):'premium64-world-'+this.world)","(this.world==='atlantis'?matteTexture(6):Texture.from('premium64-world-'+this.world))",'scene texture');
    s=one(s,'this.matteScene.visible=atlantis;if(atlantis)this.matteScene.layout(width,height,sceneWidth);','this.matteScene.visible=false;this.matteScene.layout(width,height,sceneWidth);','disable former Atlantis foreground overlay');
    s=one(s,'this.movesPanel.texture=Texture.from(matteKey(1));','this.movesPanel.texture=matteTexture(1);','move plaque');
    s=one(s,'matteFit(this.goalsPanel,177,83);this.goalsPanel.position.set(-14,123);','matteFit(this.goalsPanel,177,83);this.goalsPanel.position.set(-14,128);','goal panel');
    s=one(s,'this.matteCrest.visible=atlantis;matteFit(this.matteCrest,169,44);this.matteCrest.position.set(-14,73);','this.matteCrest.visible=true;matteFit(this.matteCrest,116,33);this.matteCrest.position.set(-14,87);','wood title');
    s=one(s,'this.goalsTitle.position.set(-14,99);','if(this.authorTrident){this.authorTrident.visible=atlantis;matteFit(this.authorTrident,27,30);this.authorTrident.position.set(-14,64);}\n        this.goalsTitle.position.set(-14,87);','crest position');
    s=one(s,'this.portrait.position.set(122,119);','this.authorGoalChecks.forEach((check,i)=>check.position.set(-14+(i-(n-1)/2)*step+17,146));\n        this.portrait.position.set(122,119);','completion mark layout');
    s=one(s,'private updateHud() {','private updateHud() {\n        for(let i=0;i<this.authorGoalChecks.length;i++){const done=this.level.remaining[i]===0;this.authorGoalChecks[i].visible=done;this.goalLabels[i].visible=!done;}','complete icon from existing level progress');
    return s;
}
export function patchHud(s){
    if(s.includes(marker))return s;
    s='// '+marker+'\n'+s;
    s=one(s,'matteGameplayEnabled, matteKey, matteSprite','matteGameplayEnabled, matteTexture, matteSprite','tool imports');
    s=one(s,'if(gearBase instanceof Sprite) { gearBase.texture=Texture.from(matteKey(18)); matteFit(gearBase,45,45); }','const authorGearBase: Container = gearBase; if(authorGearBase instanceof Sprite) { authorGearBase.texture=matteTexture(20); matteFit(authorGearBase,45,45); } else if(authorGearBase instanceof Graphics) { authorGearBase.clear().circle(0,0,22).fill(0x593019).stroke({width:2,color:0xe2a143}); }','gear cancel base');
    s=one(s,'gearArt.texture=Texture.from(matteKey(19)); matteFit(gearArt,26,26);','gearArt.texture=matteTexture(18); matteFit(gearArt,45,45);','gear face');
    // The old gear anchors could be the only Texture references in this build.
    if((s.match(/\bTexture\b/g)||[]).length===1) s=s.replace(/,\s*Texture(?=\s*[,}])/,'').replace(/\bTexture,\s*(?=[A-Za-z])/,'');
    return s;
}
const frozen=['src/match3/Match3Actions.ts','src/match3/Match3Board.ts','src/match3/Match3Piece.ts','src/match3/Campaign.ts','src/match3/Economy.ts','src/screens/HomeScreen.ts','public/shared-dock.js'].filter(f=>fs.existsSync(path.join(root,f)));
const before=frozen.map(f=>hash(fs.readFileSync(path.join(root,f))));
const support=read('src/ui/PremiumMatteGameplay.ts');
assert.ok(support.includes('matteContours')&&support.includes('class MattePortrait'),'earlier gameplay installer required');
const game=patchGame(read('src/screens/GameScreen.ts')),hud=patchHud(read('src/ui/PremiumHud.ts'));
assert.equal(patchGame(game),game);assert.equal(patchHud(hud),hud);
const cssPath='public/golden-home-polish.css',css=read(cssPath),dock=fs.readFileSync(path.join(runtime,'dock-unification.css'),'utf8'),dockMarker='Author UI 2.8 — apply';
assert.ok(dock.includes(dockMarker));
const pkgPath='package.json',pkg=JSON.parse(read(pkgPath));
assert.ok(pkg.scripts['test:build-output'].includes('author-popups-live-output.mjs'),'earlier popups installer required');
// Atlas inputs: these exact four internal names stay unchanged. Find actual
// current input paths after archives have been unpacked, not historical paths.
const find=(dir,name)=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(d=>d.isDirectory()?find(path.join(dir,d.name),name):d.name===name?[path.join(dir,d.name)]:[]);
const tileHashes={"piece-newt": "90e49176c060234e36b8e42bc1eb891f1abbee5736d7d66335cad5978e194e10", "piece-snake": "8b8de20b6b8fb131aaa4561cd8b8105cd3bac9a5455128c6dfe0078bbeb8f1ba", "piece-dragon": "f9ad485b908decfebffa983e9a45f2481e1f5cf6d74cf44f34749681c13f8511", "piece-frog": "817aedb9f60680b84ed32c45bb8b351e824e3ff6e0ad7c55916f7cd6a6a50852"};
const pieces=['piece-dragon','piece-frog','piece-newt','piece-snake'].map(name=>{
    const matches=find(path.join(root,'raw-assets'),name+'.png');
    assert.equal(matches.length,1,'exactly one atlas input '+name);
    const p=matches[0],b=fs.readFileSync(path.join(runtime,'tiles',name+'.png'));
    assert.equal(hash(b),tileHashes[name],name);assert.equal(b.readUInt32BE(16),150);assert.equal(b.readUInt32BE(20),150);
    return [p,b];
});
const nextSupport=fs.readFileSync(path.join(runtime,'PremiumMatteGameplay.ts'),'utf8');
assert.ok(nextSupport.includes(marker)&&nextSupport.includes('matteContours'));
const checks=fs.readFileSync(path.join(runtime,'live-output.mjs'),'utf8');
// All validations above complete before modifying any file.
for(const [a,b] of assets){const p=path.join(root,'public/author-game-field-v2',a.file);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,b);}
fs.writeFileSync(path.join(root,'public/author-game-field-v2/manifest.json'),JSON.stringify(manifest,null,2)+'\n');
for(const [p,b] of pieces)fs.writeFileSync(p,b);
fs.writeFileSync(path.join(root,'src/ui/PremiumMatteGameplay.ts'),nextSupport);
fs.writeFileSync(path.join(root,'src/screens/GameScreen.ts'),game);
fs.writeFileSync(path.join(root,'src/ui/PremiumHud.ts'),hud);
if(!css.includes(dockMarker))fs.writeFileSync(path.join(root,cssPath),css+'\n'+dock+'\n');
if(!pkg.scripts['test:build-output'].includes('author-game-field-live-output.mjs')){pkg.scripts['test:build-output']+=' && node scripts/author-game-field-live-output.mjs';fs.writeFileSync(path.join(root,pkgPath),JSON.stringify(pkg,null,2)+'\n');}
fs.mkdirSync(path.join(root,'scripts'),{recursive:true});
fs.writeFileSync(path.join(root,'scripts/author-game-field-live-output.mjs'),checks);
assert.deepEqual(frozen.map(f=>hash(fs.readFileSync(path.join(root,f)))),before,'game rules and home/dock actions unchanged');
console.log('Author Game Field 2.0: 24 verified textures, four stable atlas identities, responsive contours, layered Makar, compact shared dock.');

const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const artSrc=fs.readFileSync('src/ui/SapphireGameplayArt.ts','utf8');
 let art;
 try{const ts=require('typescript');const js=ts.transpileModule(artSrc,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;art=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));}
 catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;art=await import(pathToFileURL(path.resolve('src/ui/SapphireGameplayArt.ts')));}
 const a=art.sapphireGameplay;
 assert.equal(a.gearDiameter,40);
 assert.equal(a.settingsDiameter,46);
 assert(a.settingsDiameter<54&&a.settingsRailWidth>=a.settingsDiameter);
 assert(145.4+a.settingsRailWidth/2<176,'rail fits existing footer footprint');
 assert(-2.5*57-a.settingsRailHeight/2>=-4*57-27,'rail fits existing hit area envelope');
 assert.deepEqual([0,1,2,3].map(art.sapphireSettingKind),['music','sound','vibration','exit']);
 const hud=fs.readFileSync('src/ui/PremiumHud.ts','utf8').replace(/\s+/g,'');
 assert(hud.includes('newRectangle(-27,-27,54,54)'));
 assert(hud.includes('this.addChildAt(rail,this.getChildIndex(this.settings))'));
 assert(hud.includes('rail.visible=this.menuOpen'));
 assert(hud.includes('rail.position.copyFrom(this.settings.position)'));
 assert(hud.includes('sapphireSettingsTexture(sapphireSettingKind(index),enabled,art.texture)'));
 assert(hud.includes("sapphireSettingsTexture('cancel',true,this.craftedCancel.texture)"));
 let createCanvas;try{({createCanvas}=require('@napi-rs/canvas'));}catch{}
 if(createCanvas){
     const rail=art.sapphireSettingsRailCanvas(createCanvas);
     assert.equal(rail.width,168);assert.equal(rail.height,672);
     for(const kind of ['music','sound','vibration','exit','cancel']){
         const icon=art.sapphireSettingCanvas(createCanvas,kind,true),off=art.sapphireSettingCanvas(createCanvas,kind,false);
         assert.equal(icon.width,144);assert.equal(icon.height,144);
         if(kind!=='exit')assert.notDeepEqual(icon.toBuffer('image/png'),off.toBuffer('image/png'));
     }
 }
 console.log('Sapphire settings: compact geometry, rail lifecycle, real state, button order and hit targets verified.');
})().catch(e=>{console.error(e);process.exitCode=1;});

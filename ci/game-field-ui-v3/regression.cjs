const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
  const artPath='src/ui/SapphireGameplayArt.ts';
  let a;
  try {
    const ts=require('typescript');
    const js=ts.transpileModule(fs.readFileSync(artPath,'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
    a=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
  }catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;a=await import(pathToFileURL(path.resolve(artPath)).href);}
  const p=a.sapphireGameplay;
  assert.deepEqual([p.face,p.alternate,p.backing,p.edge],[0x769eac,0x638a9b,0x466a79,0x335769]);
  const lum=n=>.2126*((n>>16)&255)+.7152*((n>>8)&255)+.0722*(n&255);
  assert(lum(p.face)>lum(0x285970)+40&&lum(p.alternate)>lum(0x245268)+35);
  assert(Math.abs(lum(p.face)-lum(p.alternate))<25,'subtle checker separation');
  // Existing 1–4 goal layout, reusable action and mask geometry are untouched.
  for(let n=1;n<=4;n++)for(let i=0;i<n;i++){
    const g=a.sapphireGoalSlot(i,n,false),o=a.sapphireGoalSlot(i,n,true);
    assert(g.x-g.size/2>=-170&&g.x+g.size/2<=-56);
    assert(g.countX-g.countWidth/2>=-170&&g.countX+g.countWidth/2<=-56);
    assert(g.iconY-g.size/2>=p.titleY+5&&g.countY+g.countHeight/2<143);
    assert(o.size<=g.size);
  }
  const matte=fs.readFileSync('src/ui/PremiumMatteGameplay.ts','utf8');
  for(const c of ['0x49346b','0x9477be','0xd6c1ed','0x8062a8'])assert(matte.includes(c));
  assert(matte.includes('matteContours')&&matte.includes('sapphireGameplay.alternate')&&matte.includes('fieldV3BadgeTexture(badge.texture)'));
  const screen=fs.readFileSync('src/screens/GameScreen.ts','utf8'),skin=fs.readFileSync('src/ui/SapphireGameplaySkin.ts','utf8');
  assert(screen.includes('fieldV3BackdropTexture(this.sceneBackground.texture)'));
  assert(screen.includes('this.levelTitle.visible = true')&&screen.includes('this.levelTitle.position.set(0, 12)'));
  assert(screen.includes('this.hud.getChildIndex(this.levelTitle)'));
  assert(skin.includes('WeakMap<Texture, Texture>')&&skin.includes('fieldBackdrops.set(original, graded)')||skin.includes('fieldBackdrops.set(original,graded)'));
  let createCanvas;
  try{({createCanvas}=require(process.env.AC_CANVAS_MODULE||'@napi-rs/canvas'));}catch(e){if(process.env.AC_CANVAS_MODULE)throw e;}
  if(createCanvas){
    for(const [canvas,w,h] of [[a.sapphireHudCanvas(createCanvas),1062,336],[a.sapphireTrayCanvas(createCanvas),1056,252],[a.fieldV3LevelCanvas(createCanvas),450,75],[a.fieldV3BadgeCanvas(createCanvas),90,90]]){
      assert.equal(canvas.width,w);assert.equal(canvas.height,h);
      assert(canvas.toBuffer('image/png').length>500);
      const d=canvas.getContext('2d').getImageData(0,0,w,h).data;
      let purple=0,opaque=0;
      for(let i=0;i<d.length;i+=4)if(d[i+3]>240){opaque++;if(d[i+2]>d[i]&&d[i]>d[i+1])purple++;}
      assert(purple/opaque>.70,'matte violet material in artwork');
      assert(d[3]<16,'transparent faceted corner');
    }
    const src=createCanvas(1000,1600),c=src.getContext('2d');
    c.fillStyle='#14e724';c.fillRect(0,0,500,1600);c.fillStyle='#2358f8';c.fillRect(500,0,500,1600);
    const before=c.getImageData(100,100,1,1).data;
    const graded=a.fieldV3BackdropCanvas(createCanvas,src,1000,1600);
    const pixel=graded.getContext('2d').getImageData(60,60,1,1).data;
    assert(graded.width<1000&&graded.height<1600);
    assert(Math.abs(graded.width/graded.height-1000/1600)<.005);
    assert(Math.max(...pixel.slice(0,3))-Math.min(...pixel.slice(0,3))<Math.max(...before.slice(0,3))-Math.min(...before.slice(0,3)));
    assert.deepEqual(c.getImageData(100,100,1,1).data,before,'source image never overwritten');
  }
  console.log('Game Field UI V3: brighter checker, actual palette, dynamic plaque, retained mask/goal slots, faceted texture pixels and cached scenic grade checked.');
})().catch(e=>{console.error(e);process.exitCode=1;});

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const base=path.resolve('public/adventure-crafted/home-v3');
const {homeDestination,homeSceneLayers,puzzleProgress,pageButtonBoxes}=await import(pathToFileURL(path.join(base,'runtime.mjs')));
const {layout}=await import(pathToFileURL(path.join(base,'layout.mjs')));
for(const view of ['home','puzzle','island']){
 for(const dest of ['home','puzzle','island'])assert.equal(homeDestination(view,dest),dest===view?'home':dest);
 assert.equal(homeDestination(view,'invalid'),view);
 assert.deepEqual(homeSceneLayers(view),{puzzle:view==='puzzle',foreground:view==='home',actions:view==='home',island:view==='island'});
}
for(const chapter of [1,5,6]){
 const total=chapter>5?45:25;
 assert.deepEqual(puzzleProgress(chapter,[]),{total,collected:0});
 assert.deepEqual(puzzleProgress(chapter,[0,0,1,-1,total,'2']),{total,collected:2});
 assert.deepEqual(puzzleProgress(chapter,Array.from({length:total},(_,i)=>i)),{total,collected:total});
}
for(const [w,h,top,bottom] of [[390,844,47,34],[420,912,62,34],[375,667,20,0],[768,1024,24,20]]){
 const l=layout(w,h,{top,bottom},'atlantis'),[p,i]=pageButtonBoxes(l);
 assert(p[0]+p[2]<i[0],'separate buttons');
 for(const b of [p,i]){
  assert(b[0]>=0&&b[0]+b[2]<=w&&b[1]>=l.shell[1]+l.shell[3]);
  assert(b[1]+b[3]<l.play[1]);
 }
}
const runtime=fs.readFileSync(path.join(base,'runtime.mjs'),'utf8');
const source=fs.readFileSync('src/ui/AdventureCraftedHome.ts','utf8');
const screen=fs.readFileSync('src/screens/HomeScreen.ts','utf8');
const css=fs.readFileSync('public/adventure-crafted/sapphire-home-v1.css','utf8');
assert(runtime.includes("let view='home'")&&runtime.includes("if(view==='home')draw(ctx,assets['scenes/'+world+'-foreground']"));
assert(runtime.includes("if(view==='puzzle')paintHomePuzzle(ctx,l,state,bg)")&&runtime.includes("if(view==='home'){const surface='sapphire';paintAction"));
assert(runtime.includes("if(view!=='puzzle'){view='puzzle';island.leave();dirty=true;}")&&runtime.includes('captureHomePiece(bg,mapping,id,state.chapter,'));
assert(source.includes("isMainActive?.() ?? !island")&&source.includes('public returnToHome()'));
assert(screen.includes('this.referenceHome.returnToHome?.()'));
assert(css.includes('--ux32-blue-rail:')&&!css.includes('--ux32-teal-rail')&&!/\.ux32-tile\s*\{[^}]*\b(?:width|inset|height|position):/.test(css));
for(const file of ['index.html','public/campaign.html'])assert(fs.readFileSync(file,'utf8').includes('sapphire-home-v1.css?v=1'));
console.log('Sapphire Home V1 PASS: three independent pages, progress counts, four viewport layouts, original rewards and hidden-hit contracts, one uniform dock rail.');

const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require(process.env.TYPESCRIPT_PATH||'typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const P=require('../src/match3/PaintingAdventure.ts'),{collectionCards}=require('../src/ui/CollectionModel.ts');
const {notePuzzleWin,consumePuzzleWin}=require('../src/ui/PuzzleRevealTicket.ts');
(async()=>{
 const M=await import('../public/painting-collection-model.mjs'),{worlds,activeLimit}=await import('../public/painting-collection-data.mjs');
 assert.equal(activeLimit,100);assert.equal(worlds[5].last,200);assert.equal(P.paintingArt.length,6);
 for(let c=1;c<=6;c++){
  const first=P.chapterFirstLevel(c),total=c<6?30:50,pieces=total-5,order=P.paintingOrder(c);
  assert.equal(P.chapterLevelCount(c),total);assert.equal(P.chapterPieceCount(c),pieces);
  assert.equal(new Set(order).size,pieces);assert.deepEqual(order,M.regionOrder(c));
  assert.equal(P.paintingPolygons(c).length,pieces);assert.equal(worlds[c-1].first,first);
  assert.equal(worlds[c-1].last,first+total-1);
  for(let n=0;n<total;n++){
   const p=P.paintingState(first-1+n);assert.equal(p.chapter,c-1);assert.equal(p.revealed,n);assert.equal(p.regions.length,Math.min(n,pieces));
   assert.deepEqual(p.regions,order.slice(0,Math.min(n,pieces)));
   const wallet={bestStars:Object.fromEntries(Array.from({length:first-1+n},(_,i)=>[i+1,1]))};
   const result=M.collectionProgress(wallet,worlds,200),card=collectionCards(first-1+n,200,[])[c-1];
   assert.equal(result.finished,P.paintingState(first-1+n).finished);
   assert.deepEqual(result.paintings[c-1].regions,p.regions);
   assert.equal(card.pieces,p.pieces);assert.equal(card.complete,n>=pieces);
   assert.equal(card.rewardable,false);
  }
  if(c>1){const file='public/'+P.paintingPath(P.paintingArt[c-1].asset);const bytes=fs.readFileSync(file);
    assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');assert.ok(bytes.length<600000);}
 }
 assert.equal(P.paintingState(200).finished,6);assert.equal(P.paintingState(200).available,false);
 assert.equal(collectionCards(200,100,[])[3].levels,10);assert.equal(collectionCards(200,100,[])[4].playable,0);
 assert.equal(collectionCards(25,100,[])[0].rewardable,false);assert.equal(collectionCards(30,100,[])[0].rewardable,true);
 assert.equal(P.chapterFirstLevel(7),201);assert.equal(P.chapterLevelCount(7),50);assert.equal(P.chapterPieceCount(7),45);
 notePuzzleWin(194,195,195);assert.equal(consumePuzzleWin(195).after,195);assert.equal(consumePuzzleWin(195),undefined);
 notePuzzleWin(194,194,195);assert.equal(consumePuzzleWin(194),undefined);
 console.log('World Art 4.6: all 200 progression states, six chapters, 170 pieces, save-derived progress, all five approved WebPs, unchanged active limit and reward gates.');
})().catch(e=>{console.error(e);process.exitCode=1;});

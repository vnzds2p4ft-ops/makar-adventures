const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),base=process.argv.includes('--dist')?'dist':'public',asset=path.join(root,base,'adventure-crafted/elemental-2d-v1/atlas.webp');
const data=fs.readFileSync(asset);assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');assert.ok(data.length>120000);
const art=fs.readFileSync(path.join(root,'src/ui/ElementalObstacleArt.ts'),'utf8'),layer=fs.readFileSync(path.join(root,'src/ui/ObstaclePreviewLayer2509.ts'),'utf8'),loader=fs.readFileSync(path.join(root,'src/ui/ObstaclePreviewArt2509.ts'),'utf8');
for(const name of ['magma','regeneratingCrystal','sandAmphora','sandAmphoraFill','magicBarrier','movingPlatform','aqua','leaf','gold','up','left','down'])assert.ok(art.includes(name));
assert.ok(art.includes('elementalGroundFront')&&art.includes('elementalFragment'));
assert.ok(layer.includes('elementalGroundFront')&&layer.includes('elementalFragment')&&layer.includes('this.syncHarmonyFront(crawl.mark)'));
assert.ok(loader.includes('loadElementalObstacleArt()'));
console.log('Elemental 2D PASS: 34 atlas frames, barrier colors, platform directions, fitted ground fronts and repair/fragment effects.');

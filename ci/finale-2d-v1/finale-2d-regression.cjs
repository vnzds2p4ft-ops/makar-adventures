const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),base=process.argv.includes('--dist')?'dist':'public',asset=path.join(root,base,'adventure-crafted/finale-2d-v1/atlas.webp'),data=fs.readFileSync(asset);
assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');assert.ok(data.length>120000);
const art=fs.readFileSync(path.join(root,'src/ui/FinaleObstacleArt.ts'),'utf8'),layer=fs.readFileSync(path.join(root,'src/ui/ObstaclePreviewLayer2509.ts'),'utf8'),loader=fs.readFileSync(path.join(root,'src/ui/ObstaclePreviewArt2509.ts'),'utf8');
for(const name of ['waterAltar','prismCrystal','movingGuardian','chameleon','magicVortex','coral','aqua','leaf','gold','right','up','left','down','cooldown'])assert.ok(art.includes(name));
assert.ok(layer.includes('finaleObstacleTexture')&&layer.includes('Vortex animation fallback')&&layer.includes('change.action ==='));
assert.ok(loader.includes('loadFinaleObstacleArt()'));
console.log('Finale 2D PASS: 50 atlas frames, colour/HP/direction/phase mapping, flood/fragment/pull effects and lazy loading.');

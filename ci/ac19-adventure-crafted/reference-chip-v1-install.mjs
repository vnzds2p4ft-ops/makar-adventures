// Final board-art overlay. Installs after all gameplay/obstacle patches.
// Keeps stable color IDs, frame dimensions, physics and all bonus assets.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,'../../puzzling-potions');
const source=path.join(here,'reference-chip-v1-source');
const field=path.join(root,'public/adventure-crafted/field');
const metadata=JSON.parse(fs.readFileSync(path.join(source,'reference-chip-v1.json'),'utf8'));
const hash=b=>createHash('sha256').update(b).digest('hex');
if(metadata.release!=='REFERENCE-CHIPS-1'||metadata.poseCount!==140||metadata.cutViewCount!==160||Object.keys(metadata.assets).length!==6)throw Error('Reference chip package invalid');
// Stage every source and asset before writing anything. Fail closed if a new
// gameplay revision has changed one of the exact integration contracts.
const pending=new Map(),read=p=>fs.readFileSync(p,'utf8');
const queue=(p,data)=>pending.set(p,Buffer.isBuffer(data)?data:Buffer.from(data));
const assetNames=['chip-poses-2502.webp','chip-fragments-2502.webp','tile-strawberry.webp','tile-diamond.webp','tile-leaf.webp','tile-banana.webp'];
for(const name of assetNames){
 const src=fs.readFileSync(path.join(source,name)),dest=path.join(field,name),item=metadata.assets[name];
 if(hash(src)!==item.sha256||src.length!==item.bytes)throw Error('Corrupt reference chip '+name);
 const before=hash(fs.readFileSync(dest));
 if(before!==item.beforeSha256&&before!==item.sha256)throw Error('Unknown prior field art '+name);
 queue(dest,src);
}
const fieldManifest=path.join(field,'manifest.json'),md=JSON.parse(read(fieldManifest));
for(const name of assetNames.filter(n=>n.startsWith('tile-'))){
 const item=metadata.assets[name],entry=md.assets.find(a=>a.file===name);
 if(!entry||![item.beforeSha256,item.sha256].includes(entry.sha256))throw Error('Unknown field manifest entry '+name);
 entry.sha256=item.sha256;
 if(typeof entry.bytes==='number')entry.bytes=item.bytes;
 if(typeof entry.size==='number')entry.size=item.bytes;
}
queue(fieldManifest,JSON.stringify(md,null,2)+'\n');
queue(path.join(field,'reference-chip-v1.json'),JSON.stringify(metadata,null,2)+'\n');
const legacyMetrics=path.join(field,'visual-weight-2504.json'),metrics=JSON.parse(read(legacyMetrics));
// The old banana-width criterion is superseded by the square. Keep prior
// spear records/tests intact; update with real measured new silhouette data.
const legacyNames={'piece-dragon':'strawberry','piece-frog':'diamond','piece-newt':'leaf','piece-snake':'banana'};
for(const [id,legacy] of Object.entries(legacyNames)){
 const m=metadata.models[id];const record=metrics.models[legacy];
 record.after={width:m.width,height:m.height,area:m.area};record.ratio=m.area/record.before.area;record.referenceModel=m.model;
}
for(const name of assetNames){
 const item=metadata.assets[name],key='field/'+name;
 if(![item.beforeSha256,item.sha256].includes(metrics.assets[key]))throw Error('Unknown historical field metric '+name);
 metrics.assets[key]=item.sha256;
}
metrics.referenceRelease=metadata.release;queue(legacyMetrics,JSON.stringify(metrics,null,2)+'\n');
const edit=(relative,fn)=>{const p=path.join(root,relative);queue(p,fn(read(p)));};
function replaceOnce(text,old,next,tag){
 if(text.includes(next))return text;
 if(text.split(old).length!==2)throw Error('Reference chip anchor mismatch '+tag);
 return text.replace(old,()=>next);
}
edit('src/ui/RigidChipArt.ts',text=>{
 const start=text.indexOf('const cutOrigins: Record<string, readonly (readonly [number, number])[]> =');
 const end=text.indexOf('export function rigidChipCutOrigin',start);
 if(start<0||end<0)throw Error('Reference chip cut anchor table absent');
 const map=Object.fromEntries(Object.entries(metadata.models).map(([id,m])=>[id,metadata.cutOrigins[m.model].map(c=>[Number(c.x.toFixed(5)),Number(c.y.toFixed(5))])]));
 const table='const cutOrigins: Record<string, readonly (readonly [number, number])[]> = '+JSON.stringify(map,null,4)+';\n';
 text=text.slice(0,start)+table+text.slice(end);
 // Same cache aliases/frame indices; versioned URLs prevent an old atlas
 // in Safari's cache from showing old chips after the visual update.
 for(const name of ['chip-poses-2502.webp','chip-fragments-2502.webp']){
  text=replaceOnce(text,"field/"+name+"'", "field/"+name+"?v=reference-chips-1'",name);
 }
 return text;
});
edit('src/ui/SurfaceLighting44.ts',text=>{
 // Earlier overlays can combine or reformat the BonusArt214 import; the
 // rigid-chip registration is independent of that import's spelling.
 const rigidImport="import { rigidChipAlias } from './RigidChipArt';";
 if(!text.includes(rigidImport)){
  if(/from\s*['"]\.\/RigidChipArt['"]/.test(text))throw Error('Unexpected existing rigid chip import');
  const imports=[...text.matchAll(/^import[\s\S]*?from\s*['"][^'"]+['"];[ \t]*$/gm)];
  if(!imports.length)throw Error('Shared model art imports absent');
  const last=imports.at(-1),pos=last.index+last[0].length;
  text=text.slice(0,pos)+'\n'+rigidImport+text.slice(pos);
 }
 text=replaceOnce(text,"export function surfaceTile44(name: string) {","export function surfaceTile44(name: string) {\n    // Goals, collected chips and the board share the identical baked 3D front.\n    const rigid = rigidChipAlias(name);\n    if (rigid) return rigid;",'shared model front');
 return text;
});
edit('src/ui/TilePolish.ts',text=>{
 const next={
  'piece-dragon':{width:0.64,height:0.15,y:0.418,alpha:0.52},
  'piece-frog':{width:0.61,height:0.14,y:0.385,alpha:0.52},
  'piece-newt':{width:0.62,height:0.15,y:0.449,alpha:0.52},
  'piece-snake':{width:0.67,height:0.14,y:0.376,alpha:0.52},
 };
 for(const [id,p] of Object.entries(next)){
  const re=new RegExp("    '"+id+"': \\{[^\\n]+\\},");
  if((text.match(re)||[]).length!==1)throw Error('Reference chip contact shadow '+id);
  const val=Object.entries(p).map(([k,v])=>k+': '+v).join(', ');
  text=text.replace(re,"    '"+id+"': { "+val+" },");
 }
 return text;
});
edit('src/match3/Match3Piece.ts',text=>replaceOnce(text,
 '        if (this.rigidChipFront) this.image.texture = this.rigidChipFront;',
 '        if (this.rigidChipFront) {\n            this.image.texture = this.rigidChipFront;\n            // Reference lighting is already authored in the 3D render.\n            this.image.tint = 0xffffff;\n        }',
 'exact untinted model'));
edit('scripts/ac2504-visual-harmony-regression.cjs',text=>replaceOnce(text,
 " if(item==='banana')check(a.area/b.area>=1.20&&a.width===b.width,'more banana mass without widening across cells');",
 " if(item==='banana'){ if(info.referenceModel==='square')check(Math.abs(a.width-a.height)<=2&&a.area/(a.width*a.height)>.85,'new soft square occupies its measured cell silhouette');else check(a.area/b.area>=1.20&&a.width===b.width,'more banana mass without widening across cells'); }",
 'previous banana-specific test'));
queue(path.join(root,'scripts/reference-chip-v1-regression.cjs'),fs.readFileSync(path.join(source,'reference-chip-v1-regression.cjs')));
const pkg=path.join(root,'package.json'),p=JSON.parse(read(pkg)),cmd='node scripts/reference-chip-v1-regression.cjs';
if(typeof p.scripts?.prebuild!=='string')throw Error('Reference-chip build regression anchor');
if(!p.scripts.prebuild.includes(cmd))p.scripts.prebuild=cmd+' && '+p.scripts.prebuild;
queue(pkg,JSON.stringify(p,null,2)+'\n');
for(const [file,data] of pending){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,data);if(hash(fs.readFileSync(file))!==hash(data))throw Error('Reference chip write failed '+file);}
console.log('REFERENCE-CHIPS-1: six art replacements, two atlases, 140 true poses and 160 sealed cut views; unchanged color identities and other gameplay art.');

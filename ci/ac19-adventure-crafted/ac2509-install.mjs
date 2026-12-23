// AC.25.09: playable isolated obstacle preview, original 3D-derived assets.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const here=path.dirname(fileURLToPath(import.meta.url)), base=path.resolve(here,'../../puzzling-potions');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const assets=[["ac2509-source/ObstaclePreview2509.ts", "src/match3/ObstaclePreview2509.ts", "aee8957e977bc445dde3d2547c024972abe20f60e117fbd86780e2de55875bf8"], ["ac2509-source/ObstaclePreviewArt2509.ts", "src/ui/ObstaclePreviewArt2509.ts", "34c147bed895a6971d41df6e05c0b546677affc4df7d38fb1ade93805ccec7a2"], ["ac2509-source/ObstaclePreviewLayer2509.ts", "src/ui/ObstaclePreviewLayer2509.ts", "e701926dcf4f7c03d47c797465eb6f49e6da188514d329014a555132619f960d"], ["ac2509-source/ac2509-obstacle-preview-regression.cjs", "scripts/ac2509-obstacle-preview-regression.cjs", "06c90dec0a6c8dd89863cdb7a4ef2b17dbba36c2a9c8e7bcce497549f102b01d"], ["ac2509-art/ancientAltar-0.webp", "public/adventure-crafted/obstacles2509/ancientAltar-0.webp", "e940eb111e6b54e2ae25601b57491e85b347ba09ea0c5a0478a6ff4585d5e9f3"], ["ac2509-art/ancientAltar-1.webp", "public/adventure-crafted/obstacles2509/ancientAltar-1.webp", "b7476e5da0593f59a24ff77a512766e939c3b306f4ef0972215f9b389d0f80c0"], ["ac2509-art/ancientAltar-2.webp", "public/adventure-crafted/obstacles2509/ancientAltar-2.webp", "7ecc2f737e0894bd5fa00fb9ee113468ca27aaaf53d5bf4329acef88ac5ab1d0"], ["ac2509-art/ancientAltar-3.webp", "public/adventure-crafted/obstacles2509/ancientAltar-3.webp", "2051ee1d9d51fe49cbf78a48b3c08c18ad242113f167194bb4e376f9c4eb01a1"], ["ac2509-art/crate-1.webp", "public/adventure-crafted/obstacles2509/crate-1.webp", "0097e531ac0e2cb5ac54e999f46e68ed12a33dd5e2123262e6252d566a25bc19"], ["ac2509-art/crate-2.webp", "public/adventure-crafted/obstacles2509/crate-2.webp", "4596befc10d21b0eecfefb2e063be519d0f51b174c167f6c8de8f53001416cb1"], ["ac2509-art/crate-3.webp", "public/adventure-crafted/obstacles2509/crate-3.webp", "b02e366ed0b97d9edb03b9ca87871a0d4b490198fbb166810accec085babba57"], ["ac2509-art/iceV2-1.webp", "public/adventure-crafted/obstacles2509/iceV2-1.webp", "7fe6ce7471475ad25353b4ef076f3da9b4df4df6e31eb8350dc321b1830ca54f"], ["ac2509-art/iceV2-2.webp", "public/adventure-crafted/obstacles2509/iceV2-2.webp", "91914af806585fdfb73faa84a5c43626e2d05a0f716d872b049a98c89c5e58b5"], ["ac2509-art/magicWater-1.webp", "public/adventure-crafted/obstacles2509/magicWater-1.webp", "473003dade5d80980c55109e077b80532d76af21cf9f8946e71545561731a293"], ["ac2509-art/moss-1.webp", "public/adventure-crafted/obstacles2509/moss-1.webp", "0ce597acce3fad6018ce42835dafbb7533626e5672f4e2bc9b02586a712cea5a"], ["ac2509-art/moss-2.webp", "public/adventure-crafted/obstacles2509/moss-2.webp", "bdf0a7c5a7b0b74280c46dd316571008ea98dcc1438c137c365bec03b1a1b368"], ["ac2509-art/relic-1.webp", "public/adventure-crafted/obstacles2509/relic-1.webp", "0c3b06297995f970e657ecc12b318125dae2e878c2729b6014bcf02ca7701ae7"]];
const patchBytes=fs.readFileSync(path.join(here,'ac2509-source/patches.json'));
if(digest(patchBytes)!=="236eeb3496f641f23704d3ea53b84aa3a027f6c20e0f4a0311be4a6f0d89351c")throw Error('AC.25.09 corrupt patch manifest');
const patches=JSON.parse(patchBytes.toString('utf8'));
const writes=new Map();
for(const [source,dest,hash] of assets){
    if(source.includes('..')||dest.includes('..')||path.isAbsolute(dest))throw Error('AC.25.09 unsafe asset path');
    const bytes=fs.readFileSync(path.join(here,source)),target=path.join(base,dest);
    if(digest(bytes)!==hash)throw Error('AC.25.09 damaged '+source);
    if(fs.existsSync(target)&&digest(fs.readFileSync(target))!==hash)throw Error('AC.25.09 unexpected asset '+dest);
    writes.set(target,bytes);
}
for(const [file,from,to] of patches){
    if(!file.startsWith('src/')||file.includes('..'))throw Error('AC.25.09 patch path');
    const target=path.join(base,file);
    const text=writes.has(target)?writes.get(target).toString('utf8'):fs.readFileSync(target,'utf8');
    if(text.includes(to))continue;
    if(text.split(from).length!==2)throw Error('AC.25.09 source mismatch '+file+' / '+from.slice(0,130));
    writes.set(target,Buffer.from(text.replace(from,()=>to),'utf8'));
}
const manifest=path.join(base,'package.json'),pkg=JSON.parse(fs.readFileSync(manifest,'utf8'));
for(const [name,cmd] of [['prebuild','node scripts/ac2509-obstacle-preview-regression.cjs'],['test:build-output','node scripts/ac2509-obstacle-preview-regression.cjs --dist']]){
    if(typeof pkg.scripts?.[name]!=='string')throw Error('AC.25.09 script contract '+name);
    if(!pkg.scripts[name].includes(cmd))pkg.scripts[name]=cmd+' && '+pkg.scripts[name];
}
writes.set(manifest,Buffer.from(JSON.stringify(pkg,null,2)+'\n'));
for(const [target,bytes] of writes){fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes);if(!fs.readFileSync(target).equals(bytes))throw Error('AC.25.09 write mismatch '+target);}
console.log('AC.25.09: 6 isolated test boards; 13 original 3D-derived sprites; existing campaign unchanged.');

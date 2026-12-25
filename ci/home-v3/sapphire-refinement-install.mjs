// Final scoped presentation refinement. Do not change the live game routes or art.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../../puzzling-potions');
const publicDir=path.join(root,'public/adventure-crafted');
for(const f of ['icons/team.webp','icons/settings.webp','scenes/atlantis-landscape.webp','actions/sapphire-lock.webp']){
 const b=fs.readFileSync(path.join(publicDir,'home-v3/assets',f));
 if(b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WEBP')throw Error('Sapphire refinement artwork invalid: '+f);
}
for(const name of ['featured-chest','standard-chest','category-chest','coin-stack','crystal-cluster','gift','super-chest','epic-chest','legendary-chest']){
 const b=fs.readFileSync(path.join(root,'public/premium-shop/author-v1/ui',name+'.webp'));
 if(b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WEBP')throw Error('Shop alpha artwork invalid: '+name);
}
for(const f of ['sapphire-refinement.css','sapphire-refinement.js'])fs.copyFileSync(path.join(here,'source',f),path.join(publicDir,f));
fs.copyFileSync(path.join(here,'source/sapphire-refinement-regression.mjs'),path.join(root,'scripts/sapphire-refinement-regression.mjs'));
const htmlFile=path.join(root,'index.html'),html=fs.readFileSync(htmlFile,'utf8');
const anchor='<link rel="stylesheet" href="./adventure-crafted/sapphire-modals.css?v=8">';
const tags='<link rel="stylesheet" href="./adventure-crafted/sapphire-refinement.css?v=2"><script defer src="./adventure-crafted/sapphire-refinement.js?v=2"></script>';
if(!html.includes(tags)){
 if(html.split(anchor).length!==2)throw Error('Sapphire refinement stylesheet order is not guaranteed');
 fs.writeFileSync(htmlFile,html.replace(anchor,anchor+tags));
}
const pkgFile=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgFile,'utf8'));
const hook='node scripts/sapphire-refinement-regression.mjs';
if(!pkg.scripts.prebuild.includes(hook)){pkg.scripts.prebuild=hook+' && '+pkg.scripts.prebuild;fs.writeFileSync(pkgFile,JSON.stringify(pkg,null,2)+'\n');}
console.log('Sapphire refinement: team, shop and compact settings; existing mechanics preserved.');

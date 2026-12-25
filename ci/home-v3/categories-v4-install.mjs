// Main categories V4, installed last. No authority, campaign rules, economy,
// gameplay or backend files are modified.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../../puzzling-potions');
const source=name=>path.join(here,'source',name);
function replace(file,old,next){
 const dst=path.join(root,file),s=fs.readFileSync(dst,'utf8');
 if(s.includes(next))return;
 if(s.split(old).length!==2)throw Error('Categories V4 integration anchor missing: '+file);
 fs.writeFileSync(dst,s.replace(old,()=>next));
}
for(const name of ['categories-v4.css','categories-v4.js'])fs.copyFileSync(source(name),path.join(root,'public/adventure-crafted',name));
fs.copyFileSync(source('chapter-gallery.mjs'),path.join(root,'public/adventure-crafted/map/chapter-gallery.mjs'));
const map='public/adventure-crafted/map/live-map.mjs';
replace(map,"import {activeLimit} from '../../painting-collection-data.mjs';", "import {activeLimit} from '../../painting-collection-data.mjs';\nimport {mountChapterGallery} from './chapter-gallery.mjs?v=7';");
replace(map,'return mountCraftedMap({getSnapshot,mapDifficulty:defaultDifficulty,mapResourceSummary:defaultResources,storage,providedHost:host,onAction,signal,qa});','return mountCraftedMap({getSnapshot,mapDifficulty:defaultDifficulty,mapResourceSummary:defaultResources,storage,providedHost:host,onAction,signal,qa,chapterGallery:true});');
replace(map,'export async function mountCraftedMap({getSnapshot,mapDifficulty,mapResourceSummary,storage,providedHost,onAction,signal,qa}){','export async function mountCraftedMap({getSnapshot,mapDifficulty,mapResourceSummary,storage,providedHost,onAction,signal,qa,chapterGallery=globalThis.document?.body?.dataset?.chapterGallery===\'true\'}){\n if(chapterGallery)return mountChapterGallery({getSnapshot,providedHost,onAction,signal,qa,levelFor:(n,progress,wallet)=>fullMapLevel(n,progress,wallet.bestStars,mapDifficulty(n))});');
// Preserve the stable production entry-point signature. The opt-in is a
// document marker, so legacy route regression fixtures still exercise the
// unchanged road renderer while standalone campaign visits use the gallery.
replace('public/campaign.html','<body class="adventure-page premium-map-page">','<body class="adventure-page premium-map-page" data-chapter-gallery="true">');
for(const html of ['index.html','public/campaign.html']){
 const tags='<link rel="stylesheet" href="./adventure-crafted/categories-v4.css?v=8"><script defer src="./adventure-crafted/categories-v4.js"></script>';
 replace(html,'</head>',tags+'</head>');
}
fs.copyFileSync(source('categories-v4-regression.mjs'),path.join(root,'scripts/categories-v4-regression.mjs'));
const pkgFile=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgFile,'utf8'));
if(!pkg.scripts.prebuild.includes('node scripts/categories-v4-regression.mjs')){
 pkg.scripts.prebuild='node scripts/categories-v4-regression.mjs && '+pkg.scripts.prebuild;fs.writeFileSync(pkgFile,JSON.stringify(pkg,null,2)+'\n');
}
console.log('Main Categories V4: chapter gallery, sapphire rating/team/shop, real campaign and existing controls preserved.');

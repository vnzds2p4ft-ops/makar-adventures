import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const here=path.dirname(fileURLToPath(import.meta.url));
const dist=path.resolve(process.argv[2]||'puzzling-potions/dist'),out=path.resolve(process.argv[3]||'UI_Experience_3.1B_Preview.html');
const names=[
 ...['puzzle','coin','events','shop','settings','tasks','map','home','heart','ranking','team','island'].map(x=>'icons/'+x+'.webp'),
 ...['atlantis','jungle','safari','dinosaurs','egypt','ice'].map(x=>'scenes/'+x+'-landscape.webp'),
 'scenes/atlantis-foreground.webp',
 ...['papa','mimi','makar','mama','marsya','emma'].map(x=>'avatars/'+x+'.webp'),
 ...['sapphire-level','sapphire-tasks','sapphire-events','sapphire-lock'].map(x=>'actions/'+x+'.webp'),
 'banners/atlantis.webp',
 ...[1,2,3,4].map(i=>'team/crest-'+i+'.webp'),
 ...['gold','silver','bronze'].map(x=>'premium-rating/author-v1/ui/medal-'+x+'.webp'),
 'premium-rating/ui43/trophy.webp',
 'premium-team/ui43/camp.webp',
 ...['duel-emblem','rewards-emblem'].map(x=>'premium-team/author-v1/ui/'+x+'.webp'),
 ...['featured-chest','standard-chest','super-chest','epic-chest','legendary-chest','gift','coin-stack','crystal-cluster','category-chest'].map(x=>'premium-shop/author-v1/ui/'+x+'.webp'),
 'atlantis-j-review/assets/Author_UI_2_1/J1_A12_purple_diamond.webp',
 'atlantis-j-review/assets/Author_UI_2_1/B05_progress_gold_star.webp',
];
const data={};
for(const key of names){
 const p=(key.startsWith('premium-')||key.startsWith('atlantis-j-review/'))?path.join(dist,key):key.startsWith('team/')?path.join(dist,'adventure-crafted',key):path.join(dist,'adventure-crafted/home-v3/assets',key);
 const b=await fs.readFile(p);assert.equal(b.subarray(8,12).toString(),'WEBP',p);
 data[key]='data:image/webp;base64,'+b.toString('base64');
}
const read=n=>fs.readFile(path.join(here,n),'utf8');
const font='data:font/woff2;base64,'+(await fs.readFile(path.join(dist,'fonts/makar-sapphire-soft.woff2'))).toString('base64');
// Use the project's own exact irregular puzzle geometry in the review only.
// Sample progress is never read from or written to the real game.
let puzzle=await fs.readFile(path.join(dist,'adventure-crafted/home-v3/home-puzzle.mjs'),'utf8');
assert(puzzle.includes("import {scenePieceCount} from '../scene/scene.mjs';"));
puzzle=puzzle.replace("import {scenePieceCount} from '../scene/scene.mjs';",'const scenePieceCount=chapter=>chapter>=6?45:25;').replace(/\bexport\s+/g,'');
const tokens=await read('design-tokens.css'),style=(await read('review.css')).replace('@@FONT@@',font)+'\n'+await read('shaped-plates.css')+'\n'+await read('two-tone-plates.css')+'\n'+await read('atlas-frames.css')+'\n'+await read('finishing-plates.css')+'\n'+await read('smooth-enamel.css')+'\n'+await read('puzzle-navigation.css')+'\n'+await read('fit-and-motion.css')+'\n'+await read('precision-polish.css')+'\n'+await read('panorama-crest.css')+'\n'+await read('suite-tabs.css'),script=(await read('review.js'))+'\n'+await read('suite-tabs.js');
let html=await read('review.html');for(const [key,value] of Object.entries({TOKENS:tokens,STYLE:style,ASSETS:JSON.stringify(data),PUZZLE:puzzle,SCRIPT:script}))html=html.replace('@@'+key+'@@',()=>value);
assert(!html.includes('@@'));assert(!html.includes('fetch('));assert(!html.includes('localStorage'));assert(!html.includes('sessionStorage'));
await fs.mkdir(path.dirname(out),{recursive:true});await fs.writeFile(out,html);console.log('UI Experience 3.1N isolated review: '+names.length+' original visual assets; '+Buffer.byteLength(html)+' bytes; offline/self-contained.');

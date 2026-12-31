import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(dir,'../../puzzling-potions'),pub=path.join(root,'public'),home=path.join(pub,'adventure-crafted/home-v3');
const r=p=>fs.readFileSync(p,'utf8'),w=(p,s)=>fs.writeFileSync(p,s);
const replace=(s,a,b)=>{assert.equal(s.split(a).length,2,'C04.01 anchor: '+a.slice(0,120));return s.replace(a,b);};
const cssDir=path.join(pub,'adventure-crafted/dock-c0401');fs.mkdirSync(cssDir,{recursive:true});
fs.copyFileSync(path.join(dir,'dock.css'),path.join(cssDir,'dock.css'));
fs.copyFileSync(path.join(dir,'geometry.mjs'),path.join(home,'dock-c0401.mjs'));
const file=path.join(home,'runtime.mjs');let s=r(file);
s=replace(s,'worldFile,coverRect,layout,toggleParts','worldFile,coverRect,layout as baseLayout,toggleParts');
s=replace(s,'const REF_W=941,REF_H=1672;', "import {dockC0401Metrics,dockC0401Layout} from './dock-c0401.mjs?v=1';\nconst layout=(...args)=>dockC0401Layout(baseLayout(...args));\nconst REF_W=941,REF_H=1672;");
const start=s.indexOf('function paintDock('),end=s.indexOf('export async function createAdventureCraftedHome',start);
assert(start>0&&end>start);w(file,s.slice(0,start)+r(path.join(dir,'fallback.txt'))+s.slice(end));
for(const entry of ['index.html','public/campaign.html']){
 const f=path.join(root,entry);s=r(f);
 w(f,replace(s,'</head>','<link rel="stylesheet" href="./adventure-crafted/dock-c0401/dock.css?v=1">\n</head>'));
}
const host=path.join(root,'src/ui/AdventureCraftedHome.ts');
w(host,replace(r(host),'home-v3/runtime.mjs?v=39','home-v3/runtime.mjs?v=40'));
const pkgPath=path.join(root,'package.json'),pkg=JSON.parse(r(pkgPath));
for(const k of ['prebuild','test:build-output'])pkg.scripts[k]='node ../ci/dock-c0401/regression.mjs && '+pkg.scripts[k];
w(pkgPath,JSON.stringify(pkg,null,2)+'\n');
console.log('[Dock C04.01] invariant matte rail, softer divisions, supported safe area; five original sprites and native routes unchanged.');

// Last overlay: preserve authored artwork, gameplay, records and five-tab shell.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {patchRuntime,patchHome,patchScreen,replaceOne} from './patch.mjs';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,'../../puzzling-potions');
const edit=(name,patch)=>{const p=path.join(root,name);fs.writeFileSync(p,patch(fs.readFileSync(p,'utf8')));};
edit('public/adventure-crafted/home-v3/runtime.mjs',patchRuntime);
edit('src/ui/AdventureCraftedHome.ts',patchHome);
edit('src/screens/HomeScreen.ts',patchScreen);
fs.copyFileSync(path.join(here,'sapphire-home-v1.css'),path.join(root,'public/adventure-crafted/sapphire-home-v1.css'));
for(const page of ['index.html','public/campaign.html']){
 edit(page,s=>replaceOne(s,'</head>','<link rel="stylesheet" href="./adventure-crafted/sapphire-home-v1.css?v=1">\n</head>','late sapphire material '+page));
}
edit('scripts/home-v3-regression.mjs',s=>replaceOne(s,'paintHomeSwitch(c,l.toggle,view)','paintPageButtons(c,l,state,view)'));
edit('scripts/island-regression.mjs',s=>{
 s=replaceOne(s,"if(view!=='island'){const surface='sapphire';paintAction","if(view==='home'){const surface='sapphire';paintAction");
 return replaceOne(s,"node.eventMode = island ? 'none' : 'static'","node.eventMode = (this.runtime.isMainActive?.() ?? !island) ? 'static' : 'none'");
});
const pkgPath=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath,'utf8'));
for(const k of ['prebuild','test:build-output']){
 const step='node ../ci/sapphire-home-v1/regression.mjs && ';
 if(!pkg.scripts[k].includes(step))pkg.scripts[k]=step+pkg.scripts[k];
}
fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');
console.log('[Sapphire Home V1] 3 independent pages; original home art, rewards, dock geometry; satin blue HUD and layered modals.');

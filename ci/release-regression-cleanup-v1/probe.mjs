// Temporary source diagnostics for the failing release regression suite.
// Only checked-in application source/test excerpts; no environment or player data.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../puzzling-potions');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
function lines(name,from=1,to=Infinity){const s=read(name).split('\n');console.log('CLEANUP_PROBE_BEGIN '+name+' '+from+'-'+to);for(let i=from-1;i<Math.min(s.length,to);i++)console.log((i+1)+': '+s[i]);console.log('CLEANUP_PROBE_END '+name);}
function around(name,patterns,n=8){const s=read(name).split('\n'),indices=new Set();for(let i=0;i<s.length;i++)if(patterns.some(p=>p.test(s[i])))for(let j=Math.max(0,i-n);j<=Math.min(s.length-1,i+n);j++)indices.add(j);
 console.log('CLEANUP_PROBE_BEGIN '+name);for(const i of [...indices].sort((x,y)=>x-y))console.log((i+1)+': '+s[i]);console.log('CLEANUP_PROBE_END '+name);}
for(const name of ['scripts/gameplay-vfx-23-regression.cjs','scripts/premium658-regression.cjs','scripts/premium649-regression.mjs','scripts/adventure-crafted-064-live-regression.mjs','scripts/phoenix-v80-regression.mjs'])lines(name);
around('src/screens/GameScreen.ts',[/public async hide\(/,/private onProcessComplete\(/,/const reward = this\.attempt/,/const won = outcome/,/private offerExtraMoves/],16);
around('src/utils/navigation.ts',[/disposeOverlay/,/status\.textContent/,/beforeShow/,/overlayDisposed/],5);
for(const name of ['src/ui/GameTypography.ts','src/match3/PremiumProfile.ts','src/ui/AdventureCraftedProfileView.ts','public/adventure-crafted/map/live-map.mjs','public/campaign-regions.mjs','src/ui/BonusArt214.ts']){
 if(!fs.existsSync(path.join(root,name)))continue;
 around(name, name.endsWith('live-map.mjs')?[/readMapAvatar/,/mountCraftedMap/,/world-option/,/renderSegment/,/getSnapshot/]:name.endsWith('BonusArt214.ts')?[/async function loadRigidModels/,/modelPreviewReady/,/const modelFile/,/const sourceKey/]:[/name\b/,/fontFamily/,/fontWeight/,/stroke/,/emphasis/,/emphasized/],3);
}

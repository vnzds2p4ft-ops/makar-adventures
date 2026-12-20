import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const base=path.resolve(process.argv[2]||'puzzling-potions'),here=path.dirname(fileURLToPath(import.meta.url)),marker='AUTHOR_UI_RATING_43';
function put(p,b){const f=path.join(base,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,b);}
function replace(s,a,b){if(s.split(a).length!==2)throw Error('Rating43 anchor not unique: '+a.slice(0,100));return s.replace(a,()=>b);}
function edit(p,fn){const f=path.join(base,p),s=fs.readFileSync(f,'utf8');if(!s.includes(marker)){const t=fn(s);if(t===s)throw Error('No change '+p);fs.writeFileSync(f,t+'\n/* '+marker+' */\n');}}
const records=JSON.parse(fs.readFileSync(path.join(here,'rating43-assets.json'),'utf8'));
for(const item of records){
 const bytes=fs.readFileSync(path.join(here,'art',item.name));
 if(bytes.length!==item.size||createHash('sha256').update(bytes).digest('hex')!==item.sha)throw Error('Rating43 artwork corrupted: '+item.name);
 put('public/premium-rating/ui43/'+item.name,bytes);
}
edit('public/golden-home-polish.css',s=>replace(s,'/* Home only:',fs.readFileSync(path.join(here,'rating-43.css'),'utf8')+'\n'+fs.readFileSync(path.join(here,'rating-43-dock.css'),'utf8')+'\n/* Home only:'));
edit('src/utils/socialAccount.ts',s=>{
 const start=s.indexOf('export function openPremiumRankings('),end=s.indexOf('interface PremiumTeamMember',start);
 if(start<0||end<=start||s.indexOf('export function openPremiumRankings(',start+1)>=0)throw Error('Rating function anchor missing');
 const old=s.slice(start,end);
 for(const anchor of ["'/rankings/pilot/'","'/rankings/v1/'","'/rankings/participation'","'verified-first-clears'","'verified-pilot-wins'","if(!cloudBetaEnabled())","if(!token)"])if(!old.includes(anchor))throw Error('Rating server contract changed: '+anchor);
 return s.slice(0,start)+fs.readFileSync(path.join(here,'rating-43.ts.txt'),'utf8')+'\n\n'+s.slice(end);
});
put('scripts/ui-rating-43-regression.cjs',fs.readFileSync(path.join(here,'rating-43-regression.cjs')));
put('scripts/rating43-assets.json',fs.readFileSync(path.join(here,'rating43-assets.json')));
const pkgPath=path.join(base,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath,'utf8'));
pkg.scripts['test:ui-rating-43']='node scripts/ui-rating-43-regression.cjs';
const gate='node scripts/ui-rating-43-regression.cjs && ';if(!pkg.scripts.prebuild.includes(gate))pkg.scripts.prebuild=gate+pkg.scripts.prebuild;
fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');
console.log('Rating Final Polish 4.3: reference art and real server standings; no demo players.');

await import('../ui43-team/ui-team-43.mjs');

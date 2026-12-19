import fs from 'node:fs';
import path from 'node:path';
const pkgPath=path.resolve(process.argv[2]||'puzzling-potions','package.json');
const pkg=JSON.parse(fs.readFileSync(pkgPath,'utf8'));
const gate='run-s clean format:check lint assets types';
const fix='prettier --write src/ui/AtlantisLiveHome.ts && '+gate;
if (!pkg.scripts.prebuild.includes(gate)) throw Error('RC audit: strict prebuild gate missing');
if (!pkg.scripts.prebuild.includes(fix)) pkg.scripts.prebuild=pkg.scripts.prebuild.replace(gate,fix);
fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');
console.log('RC audit: generated Home normalization before unchanged strict build checks');

/* RC Fix 1.1: the continue flow defers debit until terminal defeat.
 * Keep all swap, ice, wallet and purchase assertions; strengthen the life checks.
 * Runs after the production life-on-loss patch and before model regressions.
 */
const defeatPath=path.join(path.dirname(pkgPath),'scripts','defeat-live-swap-regression.cjs');
let defeat=fs.readFileSync(defeatPath,'utf8');
const replaceChecked=(before,after,label)=>{
    if(defeat.split(after).length===2 && !defeat.includes(before))return;
    if(defeat.split(before).length!==2)throw Error('RC Fix 1.1: unexpected defeat regression anchor: '+label);
    defeat=defeat.replace(before,()=>after);
};
replaceChecked(
    "check(economy.snapshot().lives===4,'one reserved life');",
    "check(ticket.reserved===true,'paid attempt admitted');check(economy.snapshot().lives===5,'entry does not debit life');check(economy.snapshot().nextLifeAt===0,'entry does not start regeneration');",
    'admission');
replaceChecked(
    "check(economy.snapshot().lives===4,'no second life consumed');",
    "check(economy.snapshot().lives===5,'continue does not debit a life');check(economy.snapshot().nextLifeAt===0,'continue does not start regeneration');",
    'first continue');
replaceChecked(
    "economy.finish(ticket,false);check(!economy.buyContinue(ticket,3),'closed attempt');check(economy.snapshot().lives===4,'loss has no extra debit');",
    "check(economy.snapshot().lives===5,'second continue and rejected offer do not debit life');economy.finish(ticket,false);check(!economy.buyContinue(ticket,3),'closed attempt');check(economy.snapshot().lives===4,'terminal loss debits exactly one life');const deadline=economy.snapshot().nextLifeAt;check(deadline===now+30*60_000,'terminal loss starts regeneration');economy.finish(ticket,false);economy.abandon(ticket);check(economy.snapshot().lives===4&&economy.snapshot().nextLifeAt===deadline,'duplicate terminal actions cannot charge again');check(new Economy(store,()=>now).snapshot().lives===4,'terminal debit persists');",
    'terminal loss');
fs.writeFileSync(defeatPath,defeat);
console.log('RC Fix 1.1: defeat regression now verifies deferred debit, continues, persistence and idempotency.');

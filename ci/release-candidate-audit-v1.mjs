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

/* The old sphere test predates immediate per-beam bonus conversion.
 * Double sphere still marks/unmarks; mixed sphere converts per beam and
 * releases a single batch after all conversions. Cancellation may retain
 * conversions that completed before the epoch change, but cannot release them.
 */
const discoPath=path.join(path.dirname(pkgPath),'scripts','disco-combo-regression.cjs');
let disco=fs.readFileSync(discoPath,'utf8');
const discoReplace=(before,after,label)=>{
    if(disco.split(after).length===2&&!disco.includes(before))return;
    if(disco.split(before).length!==2)throw Error('RC Fix 1.1: unexpected sphere regression anchor: '+label);
    disco=disco.replace(before,()=>after);
};
discoReplace(
    "  check(names.lastIndexOf('special-colour-mark')<names.indexOf('batch'),'marks before batch');\n  check(f.events.find(e=>e[0]==='batch')[1].length===hits,'all marked targets released');\n  check(names.at(-1)==='special-colour-unmark','cleanup');\n  if(b<11){check(names.indexOf('spawn')>names.lastIndexOf('special-colour-mark'),'no premature transform');check(names.lastIndexOf('spawn')<names.indexOf('batch'),'all transforms before release');}\n  else check(!names.includes('spawn'),'double sphere clears without transformation');",
    "  check(f.events.find(e=>e[0]==='batch')[1].length===hits,'all selected targets released');\n  check(names.indexOf('special-colour-release')<names.indexOf('batch')&&names.includes('special-colour-release'),'release visual precedes batch');\n  if(b<11){\n    check(!names.includes('special-colour-mark')&&!names.includes('special-colour-unmark'),'mixed sphere uses no temporary marker');\n    const beamIndices=names.map((name,i)=>name==='special-colour-hit'?i:-1).filter(i=>i>=0);\n    const spawnIndices=names.map((name,i)=>name==='spawn'?i:-1).filter(i=>i>=0);\n    check(spawnIndices.length===hits,'one conversion per beam');\n    for(let i=0;i<hits;i++)check(beamIndices[i]<spawnIndices[i]&&spawnIndices[i]<(beamIndices[i+1]??names.indexOf('special-colour-release')),'bonus appears immediately before next beam');\n    check(names.lastIndexOf('spawn')<names.indexOf('batch'),'all transforms before release');\n  }else{\n    check(names.filter(x=>x==='special-colour-mark').length===hits,'double sphere marks every target');\n    check(names.lastIndexOf('special-colour-mark')<names.indexOf('batch'),'marks before batch');\n    check(names.at(-1)==='special-colour-unmark','double sphere cleanup');\n    check(!names.includes('spawn'),'double sphere clears without transformation');\n  }",
    'sphere visual sequence');
discoReplace(
    "check(!f.events.some(e=>['spawn','batch'].includes(e[0])),'cancel prevents mutations');",
    "check(!f.events.some(e=>e[0]==='batch'||e[0]==='special-colour-release'),'cancel prevents release');check(f.events.filter(e=>e[0]==='spawn').length===(b===11?0:1),'cancel prevents any subsequent conversion');",
    'epoch cancellation');
fs.writeFileSync(discoPath,disco);
console.log('RC Fix 1.1: sphere regression verifies immediate transforms, double-sphere cleanup and epoch cancellation.');

await import('./release-candidate-fix-v1-2.mjs');

await import('./iphone-stability-fix-v1.mjs');

await import('./bonus-merge-engine-v1.mjs');

await import('./bonus-birth-v1.mjs');

await import('./tile-flow-v2.mjs');

await import('./gameplay-tempo-v1.mjs');

await import('./spear-flow-v1.mjs');

await import('./radial-regression-v1.mjs');

await import('./sphere-phoenix-v1.mjs');

await import('./phoenix-v4.mjs');

await import('./iphone-feedback-v1.mjs');

await import('./phoenix-hunt-v1.mjs');

await import('./bonus-harmony-v1.mjs');

await import('./vfx-harmony-v2.mjs');
await import('./gameplay-vfx-21.mjs');
await import('./gameplay-vfx-22.mjs');

/* Gameplay VFX 2.3 and continuous Atlantis map seams. */
await import('./gameplay-vfx-23.mjs');

await import('./gameplay-vfx-24.mjs');

await import('./visual-harmony-30.mjs');

await import('./map-continuous-25.mjs');

await import('./ui-harmony-40.mjs');

await import('./gameplay-visual-40.mjs');

await import('./ui-harmony-41.mjs');

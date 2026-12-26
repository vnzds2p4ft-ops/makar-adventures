// Economy & Progression Stress 1.0: read-only verification overlay, no gameplay/economy changes.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=process.env.LEVEL_BALANCE_ROOT||path.resolve(here,'../../puzzling-potions');
const test='economy-stress-v1-regression.cjs';
assert.ok(fs.existsSync(path.join(here,'trials.json')));
assert.ok(fs.existsSync(path.join(here,'report.json')));
fs.copyFileSync(path.join(here,test),path.join(root,'scripts',test));
const pkg=path.join(root,'package.json'),s=fs.readFileSync(pkg,'utf8');
const cmd='node scripts/'+test+' && ';
if(!JSON.parse(s).scripts.prebuild.includes(cmd)){
 const matches=s.match(/"prebuild"\s*:\s*"/g);
 assert.equal(matches?.length,1,'prebuild contract');
 fs.writeFileSync(pkg,s.replace(/("prebuild"\s*:\s*")/,'$1'+cmd));
}
console.log('Economy & Progression Stress 1.0: portable 8-profile verification, wallet accounting and existing reward receipts; no gameplay changes.');

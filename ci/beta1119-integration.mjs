// BETA 11.1.9 — integrate private stored-state verification and readiness report.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/match3/Match3Actions.ts','src/match3/Match3Process.ts','src/match3/Match3Board.ts','src/match3/Match3Combo.ts','src/match3/Match3Special.ts','src/screens/GameScreen.ts','src/ui/PremiumHud.ts','src/match3/Economy.ts','server/cloud_beta.py','server/cloud_wallet.py'];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
const file=root+'server/campaign_shadow_attempts.py';let s=fs.readFileSync(file,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,'Integration anchor '+a);s=s.replace(a,b);}
edit("        actions=[json.loads(x['action']) for x in stored]\n        state=replay_internal(row['level'],row['seed'],actions+[action])", "        actions=[json.loads(x['action']) for x in stored]\n        # Recompute the committed prefix before accepting another action.\n        # The stored board, rules and terminal state must agree with the stored trace.\n        prefix=replay_internal(row['level'],row['seed'],actions)\n        validate_result(prefix,row['level'],seq,row['revision'])\n        if encode(prefix)!=row['state'] or prefix['outcome']!=row['status']:\n            raise SocialError(409,'shadow committed state mismatch')\n        state=replay_internal(row['level'],row['seed'],actions+[action])");
fs.writeFileSync(file,s);
for(const [a,b] of [['beta1119-readiness.cjs.txt','scripts/campaign1119-readiness-regression.cjs'],['beta1119-test.py.txt','server/test_campaign_shadow_integrity.py']])fs.copyFileSync(new URL('./'+a,import.meta.url),root+b);
for(let i=0;i<frozen.length;i++)assert.equal(hash(frozen[i]),before[i]);
console.log('BETA 11.1.9 committed prefix verification and integrated readiness regression installed; public game unchanged.');

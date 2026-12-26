// Last production overlay: no economy price, level, reward amount or art changes.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=process.env.LEVEL_BALANCE_ROOT||path.resolve(here,'../../puzzling-potions');
const at=n=>path.join(root,n);
const treasureFile=at('src/match3/TreasureModel.ts');
let treasure=fs.readFileSync(treasureFile,'utf8');
const marker='// MAKAR_ECONOMY_FINAL_AUDIT_V1';
if(!treasure.includes(marker)){
 const re=/export function realTreasureCompletion\(level:number,store\?:Pick<Storage,'getItem'>\):boolean\s*\{[\s\S]*?\n\}/;
 assert.equal([...treasure.matchAll(new RegExp(re.source,'g'))].length,1,'treasure completion contract');
 treasure=treasure.replace(re,marker+`
export function realTreasureCompletion(level:number,store?:Pick<Storage,'getItem'>):boolean {
    if(!treasureReward(level))return false;
    // One malformed or inaccessible legacy record must not hide the other valid receipt.
    for(const key of ['makar.campaign.completed.v2','makar.chapter1.completed']){
        try {
            const actual=store??globalThis.localStorage;
            const completed=JSON.parse(actual.getItem(key)||'[]');
            if(Array.isArray(completed)&&completed.includes(level))return true;
        } catch { /* independently check the alternate record */ }
    }
    return false;
}`);
 fs.writeFileSync(treasureFile,treasure);
}
// Reconcile the historical DOM fixture, not the approved profile implementation.
// Keep both selection and persistence checks and explicitly pin both approved catalogs.
const profileFile=at('scripts/adventure-crafted-132-profile-regression.cjs');
let profile=fs.readFileSync(profileFile,'utf8');
if(!profile.includes(marker)){
 for(const [old,current] of [
  ["{avatarId:'atlantis',bannerId:'atlantis'}","{avatarId:'makar',bannerId:'atlantis'}"],
  [".avatarId,'atlantis'",".avatarId,'makar'"],
  ["{avatarId:'buddy',bannerId:'ice'}","{avatarId:'mimi',bannerId:'ice'}"],
  ["assert.equal(choices.length,9);","assert.equal(choices.length,6);"],
  ["choices[6].handlers.click();assert.equal(P.readCraftedProfileAppearance().avatarId,'buddy');assert.equal(choices[6].attrs['aria-pressed'],'true');","choices[5].handlers.click();assert.equal(P.readCraftedProfileAppearance().avatarId,'mimi');assert.equal(choices[5].attrs['aria-pressed'],'true');"],
  ["54 cosmetic combinations","36 cosmetic combinations"],["15 assets","12 assets"],
 ])profile=profile.replace(old,current);
 assert.ok(profile.includes("assert.equal(choices.length,6);")&&profile.includes("P.readCraftedProfileAppearance().avatarId,'mimi'"),'updated profile fixture still checks selection');
 const load="const P=require('../src/match3/AdventureCraftedProfile.ts');";
 assert.ok(profile.includes(load));
 profile=profile.replace(load,load+`\nassert.deepEqual([...P.AVATARS],['papa','mama','marsya','emma','makar','mimi']);\nassert.deepEqual([...P.BANNERS],['atlantis','jungle','safari','egypt','dinosaurs','ice']);`);
 fs.writeFileSync(profileFile,marker+'\n'+profile);
}
fs.copyFileSync(path.join(here,'economy-final-audit-v1-regression.cjs'),at('scripts/economy-final-audit-v1-regression.cjs'));
const pkg=at('package.json'),p=fs.readFileSync(pkg,'utf8'),gate='node scripts/economy-final-audit-v1-regression.cjs && ';
if(!JSON.parse(p).scripts.prebuild.includes(gate)){
 assert.match(p,/"prebuild"\s*:\s*"/);
 fs.writeFileSync(pkg,p.replace(/("prebuild"\s*:\s*")/,'$1'+gate));
}
console.log('Economy & Progression Final Audit 1.0 installed: integrated 200-level receipts, independent treasure recovery, exact approved profile fixture.');

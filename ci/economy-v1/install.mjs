// Economy 1.0 — final overlay; no save migration or deployment.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,'../../puzzling-potions');
const MARK='MAKAR_ECONOMY_V1';
function one(text,re,change,label) {
    const matches=[...text.matchAll(new RegExp(re.source,re.flags.includes('g')?re.flags:re.flags+'g'))];
    assert.equal(matches.length,1,'Economy 1.0: '+label);
    return text.replace(re,change);
}
export function patchEconomy(text) {
    if(text.includes(MARK))return text;
    text=one(text,/\b(CONTINUE_PRICE\s*=\s*)100\b/,(_,prefix)=>prefix+'250','first offer price');
    // Keep the first-offer export for the initial label and existing integrations.
    text=one(text,/(export\s+const\s+CONTINUE_PRICE\s*=\s*250\s*,\s*CONTINUE_MOVES\s*=\s*5\s*;)/,'$1\n/** Shared price for the current paid offer. Third and later offers cap at 450. */\nexport function continuePrice(offer: number): number {\n    return offer <= 1 ? CONTINUE_PRICE : offer === 2 ? 350 : 450;\n}','shared continue price');
    text=one(text,/\bDAILY_REWARDS\s*=\s*\[\s*50\s*,\s*75\s*,\s*100\s*,\s*125\s*,\s*150\s*,\s*200\s*,\s*250\s*\]/,'DAILY_REWARDS = [50, 55, 60, 65, 70, 80, 120]','500 coins per seven-day gift cycle');
    text=one(text,/(\bunlimited15\s*:\s*\{\s*currency\s*:\s*['"]coins['"]\s*,\s*price\s*:\s*)250\b/,(_,prefix)=>prefix+'400','15-minute unlimited price');
    text=one(text,/(\bfirst\s*\?[\s\S]{0,120}?\[difficulty\]\s*\)?\s*:\s*)10\b/,(_,prefix)=>prefix+'0','remove replay base coins; retain best-star improvement');
    text=one(text,/(\bs\.coins\s*<\s*)CONTINUE_PRICE\b/,'$1continuePrice(offer)','continue affordability');
    text=one(text,/(\bs\.coins\s*-=\s*)CONTINUE_PRICE\b/,'$1continuePrice(offer)','continue debit');
    return '// '+MARK+'\n'+text;
}
export function patchGame(text) {
    if(text.includes(MARK))return text;
    text=one(text,/(import\s*\{[^{}]*\bCONTINUE_PRICE\b[^{}]*)\}(\s*from\s*['"]\.\.\/match3\/Economy['"]\s*;)/,
        (_,names,from)=>names.trimEnd().replace(/,\s*$/,'')+', continuePrice }'+from,'shared price import');
    // The current offer number is incremented before refreshContinueOffer is called.
    text=one(text,/(\bcoins\s*>=\s*)CONTINUE_PRICE\b/,'$1continuePrice(this.lossOffer)','visible affordability');
    text=one(text,/(\bthis\.continueBuy\.setText\([\s\S]{0,400}?)\bCONTINUE_PRICE\b(?=[\s\S]{0,160}?\);)/,
        '$1continuePrice(this.lossOffer)','visible offer price');
    return '// '+MARK+'\n'+text;
}
export function patchTests(name, text) {
    switch(name) {
        case 'economy-regression.cjs':
            text=one(text,/coins:\s*20\s*,\s*stars:\s*3\s*,\s*newStars:\s*1/,'coins:10,stars:3,newStars:1','improved replay regression');
            text=one(text,/coins:\s*10\s*,\s*stars:\s*1\s*,\s*newStars:\s*0/,'coins:0,stars:1,newStars:0','lower replay regression');
            text=one(text,/coins:\s*10\s*,\s*stars:\s*3\s*,\s*newStars:\s*0/,'coins:0,stars:3,newStars:0','equal replay regression');
            break;
        case 'economy-integrity-regression.cjs':
            text=one(text,/coins:\s*10\s*,\s*stars:\s*3\s*,\s*newStars:\s*0/,'coins:0,stars:3,newStars:0','reloaded replay regression');
            text=one(text,/eq\(e\.snapshot\(\)\.coins,\s*90\)/,'eq(e.snapshot().coins,80)','reloaded wallet regression');
            text=one(text,/coins:\s*40\s*,\s*stars:\s*3\s*,\s*newStars:\s*3/,'coins:30,stars:3,newStars:3','legacy replay regression');
            break;
        case 'rewards-regression.cjs':
            text=one(text,/before\.coins\s*-\s*250\b/,'before.coins-400','unlimited shop debit regression');
            break;
        case 'defeat-live-swap-regression.cjs':
            text=one(text,/\{Economy,CONTINUE_PRICE,CONTINUE_MOVES,ECONOMY_KEY\}/,'{Economy,continuePrice,CONTINUE_MOVES,ECONOMY_KEY}','price regression import');
            assert.equal((text.match(/CONTINUE_PRICE\s*\*\s*2\b/g)||[]).length,2,'old two-offer fixture');
            text=text.replace(/CONTINUE_PRICE\s*\*\s*2\b/g,'(continuePrice(1)+continuePrice(2))');
            text=one(text,/(\.coins\s*===\s*)CONTINUE_PRICE\b/,'$1continuePrice(2)','remaining funds after first offer');
            break;
        case 'adventure-crafted-207-regression.cjs':
            // Repeat wins of an already three-starred level no longer pay base coins.
            text=one(text,/assert\.equal\(e\.finish\(t, true, win\)\.coins,\s*10\);/,'assert.equal(e.finish(t, true, win).coins, 0);','no repeated win reward');
            break;
        case 'playtest-522-regression.cjs':
            text=one(text,/assert\.equal\(wallet\.snapshot\(\)\.coins,\s*6070\)/,'assert.equal(wallet.snapshot().coins,5920)','isolated wallet: exact 400 coin shop debit');
            break;
        case 'shop95-regression.cjs':
            text=one(text,/eq\(e\.snapshot\(\)\.coins,\s*750\)/,'eq(e.snapshot().coins,600)','purchase: exact 400 coin debit');
            text=one(text,/eq\(new Economy\(store,\(\)=>1700000000000\)\.snapshot\(\)\.coins,\s*750\)/,'eq(new Economy(store,()=>1700000000000).snapshot().coins,600)','reload: exact 400 coin debit');
            break;
        case 'ui-shop-43-regression.cjs':
            text=one(text,/(\bunlimited15\s*:\s*\{\s*currency\s*:\s*['"]coins['"]\s*,\s*price\s*:\s*)250\b/,(_,prefix)=>prefix+'400','shop UI price contract');
            break;
        default: throw Error('Unknown Economy 1.0 regression '+name);
    }
    return text;
}
// This file is imported last by the existing archive-based build pipeline.
// Build sources are generated; never edit archived asset files or the real saved wallet.
if(!process.argv.includes('--self-test')){
    const econ=path.join(root,'src/match3/Economy.ts');
    const game=path.join(root,'src/screens/GameScreen.ts');
    const before=fs.readFileSync(econ,'utf8');
    if(!before.includes(MARK)){
        const outputs=new Map([[econ,patchEconomy(before)],[game,patchGame(fs.readFileSync(game,'utf8'))]]);
        for(const name of ['economy-regression.cjs','economy-integrity-regression.cjs','rewards-regression.cjs','defeat-live-swap-regression.cjs','ui-shop-43-regression.cjs','adventure-crafted-207-regression.cjs','playtest-522-regression.cjs','shop95-regression.cjs']){
            const file=path.join(root,'scripts',name);
            outputs.set(file,patchTests(name,fs.readFileSync(file,'utf8')));
        }
        for(const [file,data] of outputs)fs.writeFileSync(file,data);
    }
    fs.copyFileSync(path.join(here,'economy-v1-regression.cjs'),path.join(root,'scripts/economy-v1-regression.cjs'));
    console.log('Economy 1.0 installed: dynamic continue prices; replay star upgrades only; 500 weekly gift coins; 400 coin unlimited 15m. Wallet schema unchanged.');
}

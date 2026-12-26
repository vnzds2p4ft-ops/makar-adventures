// Real Economy settlement, fake storage and clock only. No player's localStorage.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require(process.env.TYPESCRIPT_PATH || 'typescript');
require.extensions['.ts'] = (m, filename) => m._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
}).outputText,filename);
const {Economy, ECONOMY_KEY, CONTINUE_PRICE, CONTINUE_MOVES, continuePrice, DAILY_REWARDS, SHOP, LIFE_INTERVAL, rewardFor} = require('../src/match3/Economy.ts');
const {EVENTS} = require('../src/match3/Events.ts');
const DAY=86400000;
let checks=0;
const eq=(actual,expected,message)=>{assert.deepEqual(actual,expected,message);checks++;};
function fixture(initial={}) {
    let now=Date.UTC(2026,11,26,12), failure=false;
    const data=new Map([[ECONOMY_KEY,JSON.stringify(initial)]]);
    const store={getItem:key=>data.get(key)??null,setItem:(key,v)=>{if(failure)throw Error('storage unavailable');data.set(key,v);}};
    return {store,data,now:()=>now,advance:ms=>now+=ms,fail:v=>failure=v,open:()=>new Economy(store,()=>now)};
}
const win=(stars=3,first=true,difficulty='easy',chapter=false)=>({stars,first,difficulty,chapter});
eq(CONTINUE_PRICE,250);
eq(CONTINUE_MOVES,5);
eq([1,2,3,4,100].map(continuePrice),[250,350,450,450,450]);
eq(DAILY_REWARDS.reduce((a,b)=>a+b,0),500);
eq([...DAILY_REWARDS],[50,55,60,65,70,80,120]);
eq(SHOP,{refill:{currency:'coins',price:300},unlimited15:{currency:'coins',price:400},unlimited30:{currency:'crystals',price:10},unlimited60:{currency:'crystals',price:18}});
eq(LIFE_INTERVAL,30*60000);
eq(rewardFor('easy',true,3,0,false),{coins:80,stars:3,newStars:3});
eq(rewardFor('medium',true,2,0,false),{coins:120,stars:2,newStars:2});
eq(rewardFor('hard',true,3,0,true),{coins:730,stars:3,newStars:3});
eq(rewardFor('hard',false,3,2,true),{coins:10,stars:3,newStars:1});
eq(rewardFor('hard',false,3,3,true),{coins:0,stars:3,newStars:0});
eq(rewardFor('easy',false,1,3,false),{coins:0,stars:1,newStars:0});

{
    const f=fixture({coins:1500,crystals:12,lives:5,bestStars:{'7':2},rewards:{claimed:['chest15']}});
    let e=f.open(), a=e.begin(8);
    eq(e.snapshot().coins,1500);eq(e.snapshot().lives,5);eq(e.snapshot().crystals,12);
    eq(e.snapshot().bestStars,{'7':2});eq(e.snapshot().rewards.claimed,['chest15']);
    eq(e.buyContinue(a,2),false,'cannot skip offer');
    f.fail(true);eq(e.buyContinue(a,1),false);eq(e.snapshot().coins,1500);f.fail(false);
    eq(e.buyContinue(a,1),true);eq(e.snapshot().coins,1250);
    eq(e.buyContinue(a,1),false,'duplicate click');eq(e.snapshot().coins,1250);
    eq(e.buyContinue(a,2),true);eq(e.snapshot().coins,900);
    eq(e.buyContinue(a,3),true);eq(e.snapshot().coins,450);
    eq(e.buyContinue(a,4),true);eq(e.snapshot().coins,0);
    eq(e.buyContinue(a,5),false,'insufficient funds');
    eq(e.snapshot().lives,5,'extra moves do not cost lives');
    e.finish(a,false);eq(e.snapshot().lives,4);
    eq(e.buyContinue(a,5),false,'closed attempt');eq(e.snapshot().coins,0);
    e=f.open();eq(e.snapshot().coins,0);eq(e.snapshot().lives,4);eq(e.snapshot().crystals,12);
    const practice=e.begin(0);eq(e.buyContinue(practice,1),true);eq(e.snapshot().coins,0);e.finish(practice,true,win());
    eq(e.snapshot().lives,4);eq(e.snapshot().coins,0);
}
{
    const f=fixture({coins:1170,crystals:8,lives:3,bestStars:{12:2},rewards:{claimed:['chest15','painting1']}});
    let e=f.open();
    eq(e.snapshot().coins,1170);eq(e.snapshot().crystals,8);eq(e.snapshot().lives,3);eq(e.snapshot().bestStars,{'12':2});
    const receipts=e.snapshot().rewards.claimed;eq(receipts.includes('chest15'),true);
    eq(e.finish(e.begin(12),true,win(3,false)),{coins:10,stars:3,newStars:1});
    eq(e.snapshot().coins,1180);eq(e.snapshot().bestStars['12'],3);
    e=f.open();const receipt=e.finish(e.begin(12),true,win(3,true));eq(receipt,{coins:0,stars:3,newStars:0});
    eq(e.finish(e.begin(12),true,win(1,false)),{coins:0,stars:1,newStars:0});
    eq(e.snapshot().coins,1180);eq(e.snapshot().bestStars['12'],3);
    eq(e.snapshot().rewards.claimed,receipts);
    eq(e.finish(e.begin(13),true,win()),{coins:80,stars:3,newStars:3});eq(e.snapshot().coins,1260);
}
{
    const f=fixture();let e=f.open(), total=0;
    for(const reward of DAILY_REWARDS){
        eq(e.claimDaily(),true);total+=reward;eq(e.snapshot().coins,total);
        eq(e.claimDaily(),false);e=f.open();eq(e.claimDaily(),false);
        f.advance(DAY);
    }
    eq(e.snapshot().coins,500);eq(e.snapshot().crystals,3);eq(e.snapshot().rewards.streak,7);
    eq(e.claimDaily(),true);eq(e.snapshot().coins,550);eq(e.snapshot().rewards.streak,1);
}
{
    const f=fixture({coins:900,crystals:20,lives:2});
    let e=f.open();const start=e.snapshot();
    eq(e.buy('refill'),true);eq(e.snapshot().coins,600);eq(e.snapshot().lives,5);
    eq(e.buy('unlimited15'),true);eq(e.snapshot().coins,200);eq(e.snapshot().unlimitedUntil,f.now()+15*60000);
    eq(e.buy('unlimited15'),false);eq(e.snapshot().coins,200);
    eq(e.buy('unlimited30'),true);eq(e.snapshot().crystals,10);
    eq(e.snapshot().unlimitedUntil,f.now()+45*60000);e=f.open();
    eq(e.snapshot().coins,200);eq(e.snapshot().crystals,10);eq(start.coins,900);
    const low=fixture({coins:399}).open();eq(low.buy('unlimited15'),false);eq(low.snapshot().coins,399);
}
{
    // Already earned event rewards keep their previous amounts and receipt semantics.
    const f=fixture(), e=f.open(), old=e.snapshot();
    old.events.counts.race=EVENTS.race.target;
    f.data.set(ECONOMY_KEY,JSON.stringify(old));
    const ready=f.open();eq(ready.claimEvent('race'),true);eq(ready.snapshot().coins,250);
    eq(ready.snapshot().crystals,2);eq(ready.claimEvent('race'),false);
    eq(f.open().snapshot().coins,250);
}
{
    // Ready-but-unclaimed rewards from an earlier day/week retain their old amounts.
    const f=fixture(), e=f.open(), old=e.snapshot();
    old.pendingRewards=[{id:'quest',period:old.rewards.day-1},{id:'race',period:old.events.week-1}];
    f.data.set(ECONOMY_KEY,JSON.stringify(old));
    const ready=f.open();
    eq(ready.snapshot().pendingRewards.length,2);
    eq(ready.claimPendingReward('quest',old.rewards.day-1),true);
    eq(ready.snapshot().coins,100);
    eq(ready.claimPendingReward('quest',old.rewards.day-1),false);
    eq(ready.claimPendingReward('race',old.events.week-1),true);
    eq(ready.snapshot().coins,350);eq(ready.snapshot().crystals,2);
    eq(ready.claimPendingReward('race',old.events.week-1),false);
    eq(f.open().snapshot().coins,350);
}
const screen=fs.readFileSync('src/screens/GameScreen.ts','utf8');
assert.match(screen,/coins\s*>=\s*continuePrice\(this\.lossOffer\)/);
assert.match(screen,/this\.continueBuy\.setText\([\s\S]{0,400}?continuePrice\(this\.lossOffer\)/);
assert.match(screen,/economy\.buyContinue\(this\.attempt,\s*this\.lossOffer\)/);
console.log('Economy 1.0: '+checks+' model assertions and three UI/settlement bindings passed.');

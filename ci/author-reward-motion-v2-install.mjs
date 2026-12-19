// Reward Animation 2.0: read-only actual settlement deltas and approved resource art.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';import {createHash} from 'node:crypto';
const root=path.resolve(process.argv[2]||'puzzling-potions'),runtime=process.env.REWARD_MOTION_RUNTIME||fileURLToPath(new URL('./author-reward-motion-v2/',import.meta.url));
const marker='AUTHOR_REWARD_MOTION_V2',read=f=>fs.readFileSync(path.join(runtime,f),'utf8');
const once=(s,a,b,label)=>{assert.equal(s.split(a).length,2,'Reward motion: '+label);return s.replace(a,b)};
function patchWallet(s){
 if(s.includes(marker))return s;
 s='// '+marker+'\nimport { observeRewardMethods } from "../ui/RewardMotionModel";\n'+s;
 return once(s,'export const economy=new Economy(store);','export const economy=new Economy(store);\nobserveRewardMethods(economy,()=>typeof document!=="undefined"&&document.querySelector("#makar-premium-shop[open]")?"shop":"home");','singleton presentation observer');
}
function patchHome(s){
 if(s.includes(marker))return s;
 assert.ok(s.includes('AUTHOR_PICTURE_COMPLETE_V1'),'after picture completion');
 s='// '+marker+'\nimport { RewardFlight } from "./RewardFlight";\nimport { rewardQueue } from "./RewardMotionModel";\nimport { navigation as rewardNavigation } from "../utils/navigation";\n'+s;
 s=once(s,'    private pictureCelebration?:',read('home-methods.txt').replace('!navigation.currentPopup','!rewardNavigation.currentPopup')+'\n    private pictureCelebration?:','home lifecycle');
 s=once(s,'        this.lastSize=key;','        this.lastSize=key;\n        this.clearHomeRewardTimer();this.rewardFlight.stop();','resize cleanup');
 s=once(s,'        console.info(\'[Atlantis J.9.2] full viewport\',width,height);','        this.rewardHud={scale:geometry.scale,topShift:geometry.topShift};\n        console.info(\'[Atlantis J.9.2] full viewport\',width,height);','exact HUD geometry');
 s=once(s,'        if(key===this.previous)return;','        this.scheduleHomeReward();\n        if(key===this.previous)return;','wait until wallet is painted and puzzle presentation ends');
 s=once(s,'        this.game.destroy();','        this.clearHomeRewardTimer();this.rewardFlight.stop();\n        this.game.destroy();','destroy cleanup');
 return s;
}
function patchShop(s){
 if(s.includes(marker))return s;
 assert.ok(s.includes('Author Shop 1.0 artwork'),'approved shop art');
 s='// '+marker+'\nimport { RewardFlight } from "./RewardFlight";\nimport { rewardQueue } from "./RewardMotionModel";\n'+s;
 s=once(s,'b.onclick=fn;parent.append(b);','b.onclick=()=>{const r=b.getBoundingClientRect();rewardOrigin={x:r.left+r.width/2,y:r.top+r.height/2};fn();};parent.append(b);','actual claim button origin');
 s=once(s,'    const confirm=new ShopConfirmation();','    const confirm=new ShopConfirmation();\n'+read('shop-methods.txt'),'shop presentation');
 s=once(s,"setNotice(ok?'Награда получена!':'Сейчас недоступно');if(ok)feedback('ui');render();}","setNotice(ok?'Награда получена!':'Сейчас недоступно');if(ok)feedback('ui');render();if(ok)playShopRewards();}",'daily, quest and chest settlement');
 s=once(s,'if(ok)feedback(\'ui\');render();},\'shop-button shop-buy\');','if(ok)feedback(\'ui\');render();if(ok)playShopRewards();},\'shop-button shop-buy\');','successful purchase settlement');
 s=once(s,'disposed=true;confirm.clear();','disposed=true;rewardFlight.stop();rewardQueue.clear("shop");confirm.clear();','shop cleanup');
 return s;
}
const frozen=['src/match3/Economy.ts','src/match3/Campaign.ts','src/match3/CampaignProgress.ts','src/screens/GameScreen.ts','src/ui/PuzzleRevealTicket.ts','public/atlantis-j-review/layout.json','src/popups/PaintingGalleryPopup.ts'].filter(f=>fs.existsSync(path.join(root,f)));
const hash=f=>createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex'),before=frozen.map(hash);
const outputs=[['src/utils/economy.ts',patchWallet],['src/ui/AtlantisLiveHome.ts',patchHome],['src/ui/PremiumShop.ts',patchShop]].map(([file,patch])=>{const p=path.join(root,file),s=patch(fs.readFileSync(p,'utf8'));assert.equal(patch(s),s);return [p,s]});
for(const name of ['J1_A10_coin_M','J1_A12_purple_diamond','B05_progress_gold_star','J1_A11_heart_empty'])assert.ok(fs.existsSync(path.join(root,'public/atlantis-j-review/assets/Author_UI_2_1',name+'.webp')),'approved resource '+name);
for(const [p,s] of outputs)fs.writeFileSync(p,s);
for(const f of ['RewardMotionModel.ts','RewardFlight.ts'])fs.writeFileSync(path.join(root,'src/ui',f),read(f));
const pkgPath=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgPath,'utf8'));assert.ok(pkg.scripts['test:build-output'].includes('author-collection-v2-live-output.mjs'));
if(!pkg.scripts['test:build-output'].includes('author-reward-motion-v2-live-output.mjs')){pkg.scripts['test:build-output']+=' && node scripts/author-reward-motion-v2-live-output.mjs';fs.writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');}
fs.writeFileSync(path.join(root,'scripts/author-reward-motion-v2-live-output.mjs'),read('live-output.mjs'));
assert.deepEqual(frozen.map(hash),before,'authoritative game, reward rules and painting untouched');
console.log('Reward Animation 2.0: positive actual deltas, single-use visual queue, approved resource flights in Home and Shop.');

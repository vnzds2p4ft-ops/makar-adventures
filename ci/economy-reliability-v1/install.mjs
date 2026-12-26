// Economy Reliability 1.0: durable live victory before progression, visible event tiers.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=process.env.LEVEL_BALANCE_ROOT||path.resolve(here,'../../puzzling-potions');
const mark='// MAKAR_ECONOMY_RELIABILITY_V1';
const at=n=>path.join(root,n);
function once(s,re,replacement,label){
 const count=typeof re==='string'?s.split(re).length-1:[...s.matchAll(new RegExp(re.source,re.flags.replace('g','')+'g'))].length;
 assert.equal(count,1,'Economy Reliability source contract: '+label);
 return s.replace(re,replacement);
}
function patchEconomy(s){
 if(s.includes(mark))return s;
 s=once(s,/export interface Reward\s*\{/,`type VictoryDetails = { difficulty: Difficulty; first: boolean; stars: number; chapter: boolean; campaignReward?: boolean; settlementVersion?: 2 };
export interface Reward {`,'versioned live settlement');
 s=once(s,/private attempt\?: Attempt;/,`private attempt?: Attempt;
    private pendingVictory?: { ticket: Attempt; details: VictoryDetails };`,'pending attempt');
 s=once(s,/details\?:\s*\{\s*difficulty:\s*Difficulty;\s*first:\s*boolean;\s*stars:\s*number;\s*chapter:\s*boolean;\s*campaignReward\?:\s*boolean\s*;?\s*\}/,'details?: VictoryDetails','finish details');
 s=once(s,/if \(ticket !== this\.attempt\) return;\s*(?=\/\/ A malformed win)/,`if (ticket !== this.attempt) return;
        // A rejected storage write leaves the exact earned victory pending. Only
        // a retry of this same ticket can settle it; no extra moves or loss.
        if (this.pendingVictory?.ticket === ticket) {
            if (!won) return;
            details = this.pendingVictory.details;
        }
        `,'retry same package');
 s=once(s,/\(details\.campaignReward !== undefined && typeof details\.campaignReward !== 'boolean'\)\)/,`(details.campaignReward !== undefined && typeof details.campaignReward !== 'boolean') ||
                (details.settlementVersion !== undefined &&
                    (details.settlementVersion !== 2 || details.campaignReward !== true || campaignRewardTier11(ticket.id) === undefined)))`,'validate live tier');
 s=once(s,/this\.attempt = undefined;\s*if \(ticket\.practice\) return;\s*const now = this\.clock\(\),\s*s = this\.snapshotAt\(now\);\s*if \(!won\)/,`const durableVictory = won && !ticket.practice && details?.settlementVersion === 2;
        if (!durableVictory) this.attempt = undefined;
        if (ticket.practice) return;
        const now = this.clock(), s = this.snapshotAt(now);
        if (!won)`,'retain attempt only until durable victory');
 s=once(s,'// Keep historical event eligibility separate from the displayed payout tier.',`// Legacy evidence stays reproducible; live V2 uses the displayed difficulty for secret-event eligibility.`,'event policy comment');
 s=once(s,/hard:\s*details\.difficulty === 'hard',/,`hard: details.settlementVersion === 2 ? payoutTier !== 'easy' : details.difficulty === 'hard',`,'displayed hard or expert qualifies');
 s=once(s,/s\.coins \+= reward\.coins;\s*this\.state = s;\s*this\.save\(\);\s*return reward;/,`s.coins += reward.coins;
        if (durableVictory) {
            this.pendingVictory ??= { ticket, details: { ...details } };
            if (!this.commitWallet(s)) return;
            this.pendingVictory = undefined;
            this.attempt = undefined;
            return reward;
        }
        this.state = s;
        this.save();
        return reward;`,'commit before acknowledging campaign victory');
 s=once(s,/if \(ticket !== this\.attempt \|\| !Number\.isSafeInteger\(offer\)/,'if (ticket !== this.attempt || this.pendingVictory || !Number.isSafeInteger(offer)','no continue during pending win');
 s=once(s,/if \(ticket === this\.attempt\) this\.attempt = undefined;/,`if (ticket === this.attempt) {
            this.attempt = undefined;
            this.pendingVictory = undefined;
        }`,'cancel pending without life loss');
 s=once(s,/if \(ticket !== this\.attempt \|\| !ticket\.reserved \|\| ticket\.practice\) return false;/,'if (ticket !== this.attempt || this.pendingVictory || !ticket.reserved || ticket.practice) return false;','no reserved life charge for won board');
 s=once(s,/abandon\(ticket: Attempt\)\s*\{\s*if \(ticket !== this\.attempt\) return;/,`abandon(ticket: Attempt) {
        if (ticket !== this.attempt) return;
        if (this.pendingVictory?.ticket === ticket) {
            this.cancel(ticket);
            return;
        }`,'explicit discard does not charge life');
 return mark+'\n'+s;
}
function patchGame(s){
 if(s.includes(mark))return s;
 s=once(s,/private attempt\?: Attempt;/,`private attempt?: Attempt;
    private victorySavePending = false;
    private victorySaveExitArmed = false;
    private readonly victorySaveWindow = new MakarWindow('Сохранение победы', 320, true);
    private readonly victorySaveMessage = new Label('Не закрывай игру', windowText(18, true));
    private readonly victorySaveDetail = new Label('Победа ещё не записана', windowText(16));
    private readonly victorySaveRetry = makarButton('Повторить сохранение', () => this.retryVictorySave(), false, true);
    private readonly victorySaveExit = makarButton('Выйти без награды', () => this.exitVictorySave(), true, true);`,'save recovery UI fields');
 s=once(s,/this\.addChild\(this\.result\);/,`this.addChild(this.result);
        this.victorySaveMessage.y = -42;
        this.victorySaveDetail.y = -10;
        this.victorySaveRetry.y = 53;
        this.victorySaveExit.y = 112;
        this.victorySaveRetry.setSize(265, 52);
        this.victorySaveExit.setSize(265, 52);
        this.victorySaveWindow.panel.addChild(this.victorySaveMessage, this.victorySaveDetail, this.victorySaveRetry, this.victorySaveExit);
        this.victorySaveWindow.visible = false;
        this.addChild(this.victorySaveWindow);`,'recovery uses existing styled modal');
 s=once(s,/this\.result\.resize\(width, height\);/,'this.result.resize(width, height);\n        this.victorySaveWindow.resize(width, height);','mobile resize');
 s=once(s,/public prepare\(\) \{/,`public prepare() {
        if (this.victorySavePending && this.attempt) economy.cancel(this.attempt);
        this.clearVictorySaveRecovery();`,'reset stale recovery state');
 s=once(s,/if \(this\.attempt\) economy\.abandon\(this\.attempt\);/,`if (this.attempt) {
            if (this.victorySavePending) economy.cancel(this.attempt);
            else economy.abandon(this.attempt);
        }
        this.clearVictorySaveRecovery();`,'navigation cleanup');
 // Extract only the committed-result path, so re-saving never re-runs board settlement.
 s=once(s,/const won = outcome === 'win';/,`this.finishCompletedLevel(outcome === 'win');
    }

    private finishCompletedLevel(won: boolean) {`,'retry does not repeat a board move');
 s=once(s,/campaignReward:\s*true,/,m=>m+'\n                  settlementVersion: 2,','live settlement opt-in');
 s=once(s,/(const reward = this\.attempt[\s\S]*?\}\)\s*:\s*undefined;)\s*this\.attempt = undefined;/,m=>{
  const end=m.lastIndexOf('this.attempt = undefined;');
  return m.slice(0,end)+`if (won && !playtestActive() && reward === undefined) {
            this.showVictorySaveRecovery();
            return;
        }
        this.clearVictorySaveRecovery();
        this.attempt = undefined;`;
 },'do not unlock or celebrate before durable wallet receipt');
 s=once(s,/    private offerExtraMoves\(\) \{/,`    private clearVictorySaveRecovery() {
        this.victorySavePending = false;
        this.victorySaveExitArmed = false;
        this.victorySaveWindow.visible = false;
        this.victorySaveWindow.interactiveChildren = false;
        this.victorySaveExit.setText('Выйти без награды');
    }

    private showVictorySaveRecovery() {
        this.victorySavePending = true;
        this.victorySaveExitArmed = false;
        this.victorySaveMessage.text = 'Не закрывай игру';
        this.victorySaveDetail.text = 'Победа ещё не записана';
        fitWindowText(this.victorySaveMessage, 280, 35);
        fitWindowText(this.victorySaveDetail, 280, 35);
        this.victorySaveExit.setText('Выйти без награды');
        this.premium.closeTools();
        this.premium.interactiveChildren = false;
        this.selectedTool = -1;
        this.premium.select(-1);
        this.toolHighlight.clear();
        this.match3.stopPlaying();
        this.gameContainer.interactiveChildren = false;
        if (this.victorySaveWindow.visible) {
            this.victorySaveWindow.interactiveChildren = true;
            return;
        }
        this.addChild(this.victorySaveWindow);
        this.victorySaveWindow.resize(navigation.width, navigation.height);
        this.victorySaveWindow.visible = true;
        this.victorySaveWindow.interactiveChildren = false;
        const epoch = this.match3.board.getAnimationEpoch();
        void this.victorySaveWindow.show().then(() => {
            if (this.victorySavePending && this.victorySaveWindow.visible && epoch === this.match3.board.getAnimationEpoch())
                this.victorySaveWindow.interactiveChildren = true;
        });
    }

    private retryVictorySave() {
        if (!this.victorySavePending || !this.victorySaveWindow.interactiveChildren) return;
        this.victorySaveWindow.interactiveChildren = false;
        this.finishCompletedLevel(true);
    }

    private exitVictorySave() {
        if (!this.victorySavePending || !this.victorySaveWindow.interactiveChildren) return;
        if (!this.victorySaveExitArmed) {
            this.victorySaveExitArmed = true;
            this.victorySaveDetail.text = 'Награда будет потеряна';
            fitWindowText(this.victorySaveDetail, 280, 35);
            this.victorySaveExit.setText('Подтвердить выход');
            return;
        }
        if (this.attempt) economy.cancel(this.attempt);
        this.attempt = undefined;
        this.clearVictorySaveRecovery();
        void navigation.showScreen(HomeScreen);
    }

    private offerExtraMoves() {`,'recoverable result UI');
 return mark+'\n'+s;
}
const targets=[['src/match3/Economy.ts',patchEconomy],['src/screens/GameScreen.ts',patchGame]];
for(const [name,fn] of targets){
 const file=at(name),out=fn(fs.readFileSync(file,'utf8'));
 assert.equal(fn(out),out,'idempotent '+name);
 fs.writeFileSync(file,out);
}
// Run the latest integrated audit against the live V2 settlement, while the
// historical 1.x stress reports continue checking their original rules.
const audit=at('scripts/economy-final-audit-v1-regression.cjs');
let a=fs.readFileSync(audit,'utf8');
if(!a.includes('settlementVersion:2')){
 a=once(a,'campaignReward:true','campaignReward:true,settlementVersion:2','full current policy audit');
 fs.writeFileSync(audit,a);
}
fs.copyFileSync(path.join(here,'economy-reliability-v1-regression.cjs'),at('scripts/economy-reliability-v1-regression.cjs'));
const pkg=at('package.json'),p=fs.readFileSync(pkg,'utf8'),gate='node scripts/economy-reliability-v1-regression.cjs && ';
if(!JSON.parse(p).scripts.prebuild.includes(gate))fs.writeFileSync(pkg,once(p,/("prebuild"\s*:\s*")/,'$1'+gate,'prebuild gate'));
console.log('Economy Reliability 1.0 installed: durable live campaign victory, retry modal, protected life, displayed difficulty events.');

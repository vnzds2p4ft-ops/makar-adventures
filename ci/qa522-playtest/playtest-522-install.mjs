import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const base=path.resolve(process.argv[2]||'puzzling-potions'),here=path.dirname(fileURLToPath(import.meta.url)),marker='/* AUTHOR_DEVELOPMENT_PLAYTEST_522 */';
const read=f=>fs.readFileSync(path.join(base,f),'utf8'),write=(f,s)=>fs.writeFileSync(path.join(base,f),s);
function rep(s,a,b){if(!s.includes(a))throw Error('Playtest 5.2.2: missing '+a.slice(0,150));return s.replace(a,b);}
function edit(f,fn){const s=read(f);if(s.includes(marker))return;const n=fn(s);if(n===s)throw Error('Playtest: no edits '+f);write(f,n+'\n'+marker+'\n');}
fs.copyFileSync(path.join(here,'DevelopmentPlaytest.ts'),path.join(base,'src/match3/DevelopmentPlaytest.ts'));
edit('src/match3/Campaign.ts',s=>{
 s="import { playtestActive, playtestLevel, playtestTemplate, validPlaytestLevel } from './DevelopmentPlaytest';\n"+s;
 s=rep(s,'export function unlockAfter(id: number) {','export function unlockAfter(id: number) {\n    if(playtestActive())return;');
 s=rep(s,'function persistProgress(state: CampaignProgress) {','function persistProgress(state: CampaignProgress) {\n    if(playtestActive())return;');
 s=rep(s,"export function chooseLevel(id: number) { custom = undefined; selection = Math.max(1, Math.min(unlockedLevel(), Number.isFinite(id) ? Math.trunc(id) : 1)); }","export function chooseLevel(id: number) { custom = undefined; selection = playtestActive() ? (validPlaytestLevel(id) ?? playtestLevel()) : Math.max(1, Math.min(unlockedLevel(), Number.isFinite(id) ? Math.trunc(id) : 1)); }");
 return rep(s,"export function selectedLevel() { return custom ?? campaignLevel(selection ?? unlockedLevel()); }","export function previewCampaignLevel(id:number) { if(!playtestActive())return campaignLevel(id);const selected=validPlaytestLevel(id)??playtestLevel()??1;return {...campaignLevel(playtestTemplate(selected,campaignSize)),id:selected}; }\nexport function selectedLevel() { return custom ?? previewCampaignLevel(selection ?? playtestLevel() ?? unlockedLevel()); }");
});
edit('src/utils/economy.ts',s=>{
 s="import { isolatedWallet, playtestActive } from '../match3/DevelopmentPlaytest';\n"+s;
 s=rep(s,"import { Economy } from '../match3/Economy';","import { Economy, ECONOMY_KEY } from '../match3/Economy';");
 return rep(s,"export const economy=new Economy(store);","export const economy=new Economy(playtestActive()?isolatedWallet(store,ECONOMY_KEY):store);");
});
edit('src/screens/HomeScreen.ts',s=>{
 s="import { playtestLevel, playtestActive, previewCompletedCount, showPlaytestPicker } from '../match3/DevelopmentPlaytest';\n"+s;
 s=rep(s,"import { campaignLevel, chooseLevel, completedCount, unlockedLevel }","import { previewCampaignLevel, campaignSize, chooseLevel, completedCount, unlockedLevel }");
 s=s.replaceAll('paintingState(completedCount())','paintingState(previewCompletedCount(completedCount()))');
 s=rep(s,'const spec=campaignLevel(this.level);','const spec=previewCampaignLevel(this.level);');
 s=rep(s,'this.level=unlockedLevel();','this.level=playtestLevel()??unlockedLevel();');
 s=rep(s,'const count=completedCount();if(count===this.paintCount)return;','const count=previewCompletedCount(completedCount());if(count===this.paintCount)return;');
 s=rep(s,'try{const raw=localStorage.getItem("makar.painting.seen.v1");','try{if(!playtestActive()){const raw=localStorage.getItem("makar.painting.seen.v1");');
 s=rep(s,'String(count));}catch{/* visual receipt only */}','String(count));}}catch{/* visual receipt only */}');
 s=rep(s,'homeChapterProgress(completedCount())','homeChapterProgress(previewCompletedCount(completedCount()))');
 s=rep(s,"this.chapter.text=adventureWorldFor(this.level)?.title??'Экспедиция'","this.chapter.text=paintingArt[painting.chapter]?.name??adventureWorldFor(this.level)?.title??'Экспедиция'");
 s=rep(s,'private async openDockTab(i:number){','private async openDockTab(i:number){\n        if(playtestActive()&&i===0){showPlaytestPicker(this.level,campaignSize);return;}\n        if(playtestActive()&&(i===1||i===3)){window.alert("Рейтинг и команды: выйди из тестового режима для работы с реальными данными.");return;}');
 s=rep(s,'private openInitialDockTab(){const dock=this.sharedDock();if(!dock||!this.referenceHome)return;this.syncSharedDock();','private openInitialDockTab(){const dock=this.sharedDock();if(!dock||!this.referenceHome)return;this.syncSharedDock();if(playtestActive()){dock.setActive(2);return;}');
 s=rep(s,'private openTabAction(){','private openTabAction(){\n        if(playtestActive()){if(this.selected===0){showPlaytestPicker(this.level,campaignSize);return;}if(this.selected===1||this.selected===3){window.alert("Выйди из тестового режима для работы с реальными данными.");return;}}');
 return s;
});
for(const f of ['src/ui/AtlantisLiveHome.ts','src/ui/GoldenReferenceHome.ts'])edit(f,s=>{
 s="import { previewCompletedCount } from '../match3/DevelopmentPlaytest';\n"+s;
 s=rep(s,"import { campaignLevel, completedCount }","import { previewCampaignLevel, completedCount }");
 s=s.replaceAll('paintingState(completedCount())','paintingState(previewCompletedCount(completedCount()))').replaceAll('campaignLevel(level)','previewCampaignLevel(level)').replaceAll('consumePuzzleWin(completedCount())','consumePuzzleWin(previewCompletedCount(completedCount()))');
 return s;
});
edit('src/screens/GameScreen.ts',s=>{
 s="import { advancePlaytest, playtestActive, playtestMax, previewCompletedCount } from '../match3/DevelopmentPlaytest';\n"+s;
 s=rep(s,'this.premium.setTestMode(spec.id === 0);','this.premium.setTestMode(spec.id === 0 || playtestActive());');
 s=rep(s,'this.attempt = economy.begin(this.level.spec.id);','this.attempt = economy.begin(playtestActive()?0:this.level.spec.id);');
 s=rep(s,'const puzzleCountBefore = puzzleCompletedCount();','const puzzleCountBefore = previewCompletedCount(puzzleCompletedCount());');
 s=rep(s,'unlockAfter(spec.id);\n            notePuzzleWin(puzzleCountBefore,puzzleCompletedCount(),spec.id);\n            this.opensJungle=isAtlantisCompletion(puzzleCountBefore,puzzleCompletedCount(),spec.id);','if(playtestActive())advancePlaytest(spec.id);else unlockAfter(spec.id);\n            const puzzleCountAfter=previewCompletedCount(puzzleCompletedCount());\n            notePuzzleWin(puzzleCountBefore,puzzleCountAfter,spec.id);\n            this.opensJungle=isAtlantisCompletion(puzzleCountBefore,puzzleCountAfter,spec.id);');
 s=rep(s,"this.level.spec.id < campaignSize","this.level.spec.id < (playtestActive()?playtestMax:campaignSize)");
 s=rep(s,"let reward='Награда доступна в коллекции';\n            try{","let reward=playtestActive()?'Тестовый переход · без награды':'Награда доступна в коллекции';\n            try{if(!playtestActive()){");
 s=rep(s,"reward='Награда получена';\n            }catch(error){console.warn('[World Transition]","reward='Награда получена';}\n            }catch(error){console.warn('[World Transition]");
 return s;
});
edit('src/popups/SettingsPopup.ts',s=>{
 s="import { playtestAvailable, playtestLevel, showPlaytestPicker } from '../match3/DevelopmentPlaytest';\nimport { campaignSize, unlockedLevel } from '../match3/Campaign';\n"+s;
 s=rep(s,"new MakarWindow('Настройки', 480)","new MakarWindow('Настройки', playtestAvailable()?552:480)");
 s=rep(s,"done.y = 182;","done.y = playtestAvailable()?218:182;");
 s=rep(s,"this.window.panel.addChild(...sliders, this.hapticSwitch, this.cuesSwitch, done);","this.window.panel.addChild(...sliders, this.hapticSwitch, this.cuesSwitch, done);\n        if(playtestAvailable()){const test=makarButton(playtestLevel()?'Тест · уровень '+playtestLevel():'Тестовый режим',()=>showPlaytestPicker(unlockedLevel(),campaignSize));test.y=158;this.window.panel.addChild(test);}");
 return s;
});
edit('src/utils/socialAccount.ts',s=>{
 s="import { playtestActive } from '../match3/DevelopmentPlaytest';\n"+s;
 return rep(s,"export function socialAccountAvailable() { return ","export function socialAccountAvailable() { if(playtestActive())return false;return ");
});
edit('src/main.ts',s=>{
 s="import { consumePlaytestStart, installPlaytestBadge, playtestLevel } from './match3/DevelopmentPlaytest';\n"+s;
 s=rep(s,"if (getUrlParam('game') !== null) {","if (playtestLevel()!==undefined) {\n        const selected=playtestLevel()!;\n        if(consumePlaytestStart()){chooseLevel(selected);await navigation.showScreen(GameScreen);}\n        else await navigation.showScreen(HomeScreen);\n        installPlaytestBadge(campaignSize);\n    } else if (getUrlParam('game') !== null) {");
 return s;
});
edit('scripts/startup-readiness-regression.cjs',s=>rep(s,"const deps={","const deps={\n  './match3/DevelopmentPlaytest':{playtestLevel:()=>undefined,consumePlaytestStart:()=>false,installPlaytestBadge(){}},"));
fs.copyFileSync(path.join(here,'playtest-522-regression.cjs'),path.join(base,'scripts/playtest-522-regression.cjs'));
const f='package.json',p=JSON.parse(read(f)),gate='node scripts/playtest-522-regression.cjs';
p.scripts['test:playtest-522']=gate;
if(!p.scripts.prebuild.includes(gate))p.scripts.prebuild=gate+' && '+p.scripts.prebuild;
if(!p.scripts.prebuild.includes('prettier --write src/match3/DevelopmentPlaytest.ts'))p.scripts.prebuild=p.scripts.prebuild.replace(' && run-s clean format:check lint assets types',' && prettier --write src/match3/DevelopmentPlaytest.ts src/match3/Campaign.ts src/utils/economy.ts src/popups/SettingsPopup.ts src/utils/socialAccount.ts src/main.ts && run-s clean format:check lint assets types');
write(f,JSON.stringify(p,null,2)+'\n');
console.log('Development playtest: six chapters, 200 test addresses, real campaign unchanged, isolated test economy and practice attempts.');

await import('./ac19-regression-compat.mjs');

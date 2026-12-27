/* Level Onboarding 1.0: presentation and optional legal first-move guidance. */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=process.env.LEVEL_ONBOARDING_ROOT||path.resolve(here,'../../puzzling-potions'),marker='// MAKAR_LEVEL_ONBOARDING_V1',pending=[];
function once(s,re,to){assert.equal([...s.matchAll(new RegExp(re.source,re.flags.includes('g')?re.flags:re.flags+'g'))].length,1,String(re));return s.replace(re,to);}
function edit(file,fn){const p=path.join(root,file),s=fs.readFileSync(p,'utf8');if(!s.includes(marker))pending.push([p,marker+'\n'+fn(s)]);}
edit('src/match3/LiveTutorial.ts',s=>once(s,/    13:\s*\{/,
"    11: { id: 'tnt', title: 'TNT', text: 'Пересекающиеся линии из шести и более фишек создают TNT.', recipe: ['0100', '1111', '0100'], bonus: 'special-tnt' },\n    13: {"));
edit('src/match3/SmartHints.ts',s=>{
 s=once(s,/blocked:\s*\(p:\s*Match3Position\)\s*=>\s*boolean\s*=\s*\(p\)\s*=>\s*!movable\(p\),\s*\): SmartHint/,
 'blocked: (p: Match3Position) => boolean = (p) => !movable(p),\n    preferredBonuses?: readonly Match3BonusName[],\n): SmartHint');
 return once(s,/offer\(\{ from, to, pieces, score, kind: g.bonus \? 'create' : 'match', bonus: g.bonus \}\);/,
 "offer({ from, to, pieces, score: score + (g.bonus && preferredBonuses?.includes(g.bonus) ? 20000 : 0), kind: g.bonus ? 'create' : 'match', bonus: g.bonus });");
});
edit('src/screens/GameScreen.ts',s=>{
 s=once(s,/import\s*\{\s*campaignObstacleEncounter,\s*campaignObstacleLesson,\s*markCampaignObstacleLesson,?\s*\}\s*from ['"]\.\.\/match3\/ObstacleCampaign['"];/,
 "import { campaignObstacleEncounter } from '../match3/ObstacleCampaign';");
 s=once(s,/^    campaignLevel,\s*$/m,'');
 s=once(s,/import\s*\{\s*liveTutorialForLevel,\s*loadLiveTutorial,\s*markLiveTutorial,\s*type LiveLesson\s*\}\s*from ['"]\.\.\/match3\/LiveTutorial['"];/,
 "import { selectOnboardingLesson, acknowledgeOnboardingLesson, type OnboardingLesson } from '../match3/LevelOnboardingV1';");
 s=once(s,/private tutorialLesson\?: LiveLesson;/,'private tutorialLesson?: OnboardingLesson;\n    private onboardingBonuses?: OnboardingLesson[\'preferredBonuses\'];');
 s=once(s,/if \(!playtestActive\(\) && spec.id > 0\)\s*this.tutorialLesson\s*=\s*\(?campaignObstacleLesson\([\s\S]*?\?\?\s*liveTutorialForLevel\([\s\S]*?\);/,
 'this.onboardingBonuses = undefined;\n        this.tutorialLesson = selectOnboardingLesson(spec, encounter, this.tutorialStore(), playtestActive(), isCompleted(spec.id));');
 s=once(s,/this\.guideFirstMove,\s*\(p\)\s*=>\s*!!board\.isFrozen\?\.\(p\)\s*&&\s*!board\.iceMatchable\?\.\(p\),\s*\);/,
 'this.guideFirstMove,\n                (p) => !!board.isFrozen?.(p) && !board.iceMatchable?.(p),\n                this.onboardingBonuses,\n            );');
 s=once(s,/this\.tutorial\.setLesson\(this\.tutorialLesson\);/,
 "this.tutorial.setLesson(this.tutorialLesson, (art) => { const name = art.v2 ? v2Goal(art.v2) : 'obstacle-' + art.legacy; const index = this.level.spec.goals.findIndex(g=>g.name===name); return this.goalIcons[index]?.texture; }, this.obstaclesV2.adapter.field.snapshot());");
 s=once(s,/await this\.tutorial\.show\(\);\s*this\.tutorial\.interactiveChildren = true;/,
 'const tutorialTicket = this.attempt;\n            await this.tutorial.show();\n            if (tutorialTicket !== this.attempt || this.finished || !this.tutorial.visible) return;\n            this.tutorial.interactiveChildren = true;');
 s=once(s,/if \(!markCampaignObstacleLesson\(this\.tutorialStore\(\), lesson.id\)\)\s*markLiveTutorial\(this\.tutorialStore\(\), lesson.id\);/,
 'acknowledgeOnboardingLesson(this.tutorialStore(), lesson);');
 s=once(s,/this\.guideFirstMove = !skip && !!lesson.guideFirstMove;/,
 'this.guideFirstMove = !skip && !!lesson.guideFirstMove;\n        this.onboardingBonuses = this.guideFirstMove ? lesson.preferredBonuses : undefined;');
 s=once(s,/if \(data\.valid\) \{\s*this\.guideFirstMove = false;/,'if (data.valid) {\n            this.guideFirstMove = false;\n            this.onboardingBonuses = undefined;');
 s=once(s,/this\.guideFirstMove = false;\s*document\.documentElement\.classList\.remove\('ac-game-active'\);/,
 "this.guideFirstMove = false;\n        this.onboardingBonuses = undefined;\n        document.documentElement.classList.remove('ac-game-active');");
 return s;
});
// Update source-wiring expectations to the new selector/acknowledgement.
// All prior behavior and balance assertions remain in place.
edit('scripts/adventure-crafted-208-regression.cjs',s=>{
 s=once(s,/assert\.match\(game,\/this\\\.tutorialLesson[\s\S]*?campaignObstacleLesson[\s\S]*?\);\s*assert\.match\(game,\/\\\?\\\?[\s\S]*?liveTutorialForLevel[\s\S]*?\);/,
 "assert.match(game,/this\\.tutorialLesson\\s*=\\s*selectOnboardingLesson\\(/);");
 s=once(s,/assert\.match\(game,\/markCampaignObstacleLesson[^\n]+\);/,
 "assert.match(game,/acknowledgeOnboardingLesson\\(\\s*this\\.tutorialStore\\(\\),\\s*lesson\\s*\\)/);");
 return once(s,/assert\.match\(game,\/markLiveTutorial[^\n]+\);/,
 "assert.match(game,/this\\.onboardingBonuses = this\\.guideFirstMove \\? lesson\\.preferredBonuses : undefined/);");
});
for(const [file,source] of pending)fs.writeFileSync(file,source);
for(const [from,to] of [['LevelOnboardingV1.ts','src/match3/LevelOnboardingV1.ts'],['LiveTutorialWindow.ts','src/ui/LiveTutorialWindow.ts'],['level-onboarding-regression.cjs','scripts/level-onboarding-regression.cjs']])fs.copyFileSync(path.join(here,from),path.join(root,to));
const configPath=path.join(root,'package.json'),config=JSON.parse(fs.readFileSync(configPath,'utf8'));
for(const name of ['prebuild','test:build-output'])if(!config.scripts[name].includes('level-onboarding-regression'))config.scripts[name]='node scripts/level-onboarding-regression.cjs && '+config.scripts[name];
fs.writeFileSync(configPath,JSON.stringify(config,null,2)+'\n');
console.log('Level Onboarding 1.0: original visual instructions for actual introductions, TNT and optional legal recipe hints.');

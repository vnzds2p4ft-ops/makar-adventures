// Production campaign integration, applied after every existing art/gameplay overlay.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(dir,'../../puzzling-potions');
const marker='// Obstacle Campaign V1: production schedule';
function once(s,re,replacement,label) {
    const matches=[...s.matchAll(new RegExp(re.source,re.flags.includes('g')?re.flags:re.flags+'g'))];
    assert.equal(matches.length,1,'Obstacle campaign source mismatch: '+label);
    return s.replace(re,replacement);
}
function game(s) {
    if (s.includes(marker)) return s;
    s=once(s,/const modeV2 = playtestObstaclePreview\(\);\s*const preview = modeV2 \? obstaclePreview\(modeV2\) : undefined;\s*const spec = preview \? \{\s*\.\.\.selected,\s*mask: undefined,\s*hard: false,\s*moves: preview.moves,\s*obstacles: \[\],\s*goals: preview.goals\s*\} : selected;/,
       `const qaMode = playtestObstaclePreview();
        const encounter = !qaMode && selected.id > 0 ? campaignObstacleEncounter(selected.id, selected.hard) : undefined;
        const modeV2 = qaMode ?? encounter?.mode;
        const preview = qaMode ? obstaclePreview(qaMode) : undefined;
        const spec = preview
            ? { ...selected, mask: undefined, hard: false, moves: preview.moves, obstacles: [], goals: preview.goals }
            : encounter
              ? { ...selected, mask: undefined, moves: encounter.moves, obstacles: [], goals: encounter.goals }
              : selected;`,'production level instead of QA');
    s=once(s,/this\.obstaclesV2\.reset\(modeV2\);/,'this.obstaclesV2.reset(modeV2, encounter?.items);','actual campaign layout');
    s=once(s,/board\.onV2SetupGrid\s*=\s*hazards\s*\?\s*\(\)\s*=>\s*this\.obstaclesV2\.seedHazardBonuses\(\)\s*:\s*undefined;/,
      'board.onV2SetupGrid = hazards && qaMode ? () => this.obstaclesV2.seedHazardBonuses() : undefined;','no QA starter bonuses');
    // Existing tutorial modal and normal level-clear tracking remain in place.
    s=once(s,/this\.tutorialLesson\s*=\s*([\w$]+)\(\s*spec,\s*campaignLevel,\s*([\w$]+)\(this\.tutorialStore\(\)\),\s*false,\s*([\w$]+)\(spec\.id\)\s*,?\s*\);/,
      (_m,lesson,seen,cleared)=>`this.tutorialLesson =
                campaignObstacleLesson(encounter, this.tutorialStore(), ${cleared}(spec.id)) as LiveLesson | undefined
                ?? ${lesson}(spec, campaignLevel, ${seen}(this.tutorialStore()), false, ${cleared}(spec.id));`,'first encounter tutorial');
    s=once(s,/([\w$]+)\(this\.tutorialStore\(\),\s*([\w$]+)\.id\);/,
      (_m,save,v)=>`if (!markCampaignObstacleLesson(this.tutorialStore(), ${v}.id)) ${save}(this.tutorialStore(), ${v}.id);`,'tutorial seen tracking');
    s=once(s,/difficulty:\s*spec\.hard\s*\?\s*['"]hard['"]\s*:\s*spec\.obstacles\.length\s*\?\s*['"]medium['"]\s*:\s*['"]easy['"]/,
       "difficulty: spec.hard ? 'hard' : (spec.obstacles.length || this.obstaclesV2.active) ? 'medium' : 'easy'",'production difficulty metadata');
    return marker+'\nimport { campaignObstacleEncounter, campaignObstacleLesson, markCampaignObstacleLesson } from "../match3/ObstacleCampaign";\n'+s;
}
function adapter(s) {
    if(s.includes(marker))return s;
    s=once(s,/public reset\(mode\?: ObstaclePreviewMode\)/,'public reset(mode?: ObstaclePreviewMode, items?: readonly FieldObstacle[])','adapter custom field');
    s=once(s,/this\.field\.reset\(mode \? obstaclePreview\(mode\)\.items : \[\]\);/,'this.field.reset(mode ? (items ?? obstaclePreview(mode).items) : []);','adapter field reset');
    return marker+'\n'+s;
}
function layer(s) {
    if(s.includes(marker))return s;
    s=once(s,/public reset\(mode\?: ObstaclePreviewMode\)/,'public reset(mode?: ObstaclePreviewMode, items?: readonly FieldObstacle[])','layer custom field');
    s=once(s,/this\.adapter\.reset\(mode\);/,'this.adapter.reset(mode, items);','layer forwards production field');
    return marker+'\n'+s;
}
function homeState(s) {
    if(s.includes(marker))return s;
    s=once(s,/difficulty:\s*spec\.hard\s*\?\s*['"]orange['"]\s*:\s*spec\.obstacles\.length\s*\?\s*['"]yellow['"]\s*:\s*['"]green['"]/,
       "difficulty: spec.hard ? 'orange' : (spec.obstacles.length || hasCampaignObstacleEncounter(level)) ? 'yellow' : 'green'",'home difficulty glow');
    return marker+'\nimport { hasCampaignObstacleEncounter } from "../match3/ObstacleCampaign";\n'+s;
}
function legacyAudit(s) {
    if(s.includes(marker))return s;
    // The previous audit explicitly required a QA-only selector. Keep the check,
    // extending its contract to include the production fallback.
    s=once(s,/ok\(screen\.includes\('const modeV2 = playtestObstaclePreview\(\);'\)\);/,
       "ok(screen.includes('const qaMode = playtestObstaclePreview();') && screen.includes('const modeV2 = qaMode ?? encounter?.mode;'));",'legacy preview audit selector');
    return marker+'\n'+s;
}
function legacyTutorialAudit(s) {
    if(s.includes(marker))return s;
    // The AC.20.8 regression asserted the old direct assignment. The campaign
    // first-encounter lesson now takes precedence and must preserve the native
    // tutorial as the fallback, with the same seen-state tracking.
    const before=String.raw`assert.match(game,/this\.tutorialLesson = liveTutorialForLevel\(/);`;
    const after=String.raw`assert.match(game,/this\.tutorialLesson\s*=\s*\(?\s*campaignObstacleLesson\(/);
    assert.match(game,/\?\?\s*liveTutorialForLevel\(/);
    assert.match(game,/markCampaignObstacleLesson\(\s*this\.tutorialStore\(\),\s*lesson\.id\s*\)/);`;
    assert.equal(s.split(before).length,2,'Obstacle campaign legacy tutorial audit');
    return marker+'\n'+s.replace(before,after);
}
function edit(p,transform) {
    const target=path.join(root,p),before=fs.readFileSync(target,'utf8'),after=transform(before);
    assert.equal(transform(after),after,'idempotence: '+p);
    fs.writeFileSync(target,after);
}
if(process.argv.includes('--self-test')){
    const sample=`const modeV2 = playtestObstaclePreview();
        const preview = modeV2 ? obstaclePreview(modeV2) : undefined;
        const spec = preview ? { ...selected, mask: undefined, hard: false, moves: preview.moves, obstacles: [], goals: preview.goals } : selected;
        this.obstaclesV2.reset(modeV2);
        board.onV2SetupGrid = hazards ? () => this.obstaclesV2.seedHazardBonuses() : undefined;
        this.tutorialLesson = liveTutorialForLevel(
            spec,
            campaignLevel,
            loadLiveTutorial(this.tutorialStore()),
            false,
            isCompleted(spec.id),
        );
        markTutorialSeen(this.tutorialStore(), lesson.id);
        const event = {difficulty: spec.hard ? 'hard' : spec.obstacles.length ? 'medium' : 'easy'};`;
    const out=game(sample);
    assert.match(out,/qaMode \? obstaclePreview/);
    assert.match(out,/hazards && qaMode/);
    assert.match(out,/encounter\?\.items/);
    assert.equal(game(out),out);
    const legacy=legacyTutorialAudit(String.raw`assert.match(game,/this\.tutorialLesson = liveTutorialForLevel\(/);`);
    assert.match(legacy,/campaignObstacleLesson/);
    assert.match(legacy,/liveTutorialForLevel/);
    assert.match(legacy,/markCampaignObstacleLesson/);
    assert.equal(legacyTutorialAudit(legacy),legacy);
    const check=new Function('assert','game',legacy);
    check(assert,out);
    assert.throws(()=>check(assert,out.replace('?? liveTutorialForLevel','|| liveTutorialForLevel')));
    assert.throws(()=>check(assert,out.replace('markCampaignObstacleLesson(this.tutorialStore(), lesson.id)','false')));
    console.log('Obstacle campaign patch anchors: OK');
}else{
    fs.copyFileSync(path.join(dir,'ObstacleCampaign.ts'),path.join(root,'src/match3/ObstacleCampaign.ts'));
    edit('src/match3/ObstaclePreview2509.ts',adapter);
    edit('src/ui/ObstaclePreviewLayer2509.ts',layer);
    edit('src/screens/GameScreen.ts',game);
    edit('src/ui/AdventureCraftedHomeState.ts',homeState);
    edit('scripts/ac2509-obstacle-preview-regression.cjs',legacyAudit);
    edit('scripts/adventure-crafted-208-regression.cjs',legacyTutorialAudit);
    const regression='scripts/obstacle-campaign-regression.cjs';
    fs.copyFileSync(path.join(dir,'obstacle-campaign-regression.cjs'),path.join(root,regression));
    const pkg=path.join(root,'package.json'),packageText=fs.readFileSync(pkg,'utf8'),prefix='node '+regression+' && ';
    if(!JSON.parse(packageText).scripts.prebuild.includes(prefix))
        fs.writeFileSync(pkg,once(packageText,/("prebuild"\s*:\s*")/,(_m,anchor)=>anchor+prefix,'prebuild regression'));
    console.log('Obstacle Campaign V1 installed: normal levels, independent introductions, original QA unchanged.');
}


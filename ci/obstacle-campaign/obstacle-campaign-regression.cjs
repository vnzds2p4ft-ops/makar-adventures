const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict'), ts=require('typescript');
const root=path.resolve(__dirname,'..');
const old=require.extensions['.ts'];
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {campaignObstacleEncounter, campaignObstacleLesson, markCampaignObstacleLesson}=require(path.join(root,'src/match3/ObstacleCampaign.ts'));
const {ObstacleField2508,fieldColorForChip}=require(path.join(root,'src/match3/ObstacleField2508.ts'));
const {ObstaclePreviewAdapter,obstaclePreview,obstaclePreviewModes,v2GoalKind}=require(path.join(root,'src/match3/ObstaclePreview2509.ts'));
if(old)require.extensions['.ts']=old;else delete require.extensions['.ts'];
const intro=new Map(),mixed=new Set();let encounters=0;
for(let id=1;id<=200;id++){
    const e=campaignObstacleEncounter(id);if(!e)continue;encounters++;
    assert.ok(id>=18 && e.items.length && e.moves>=17 && e.moves<=25);
    assert.ok(e.goals.length<=4 && e.goals.length>0 && e.goals.every(g=>g.count>0 && (v2GoalKind(g.name)||fieldColorForChip(g.name))));
    assert.equal(new Set(e.goals.map(g=>g.name)).size,e.goals.length);
    assert.deepEqual(e,campaignObstacleEncounter(id));
    assert.notEqual(e.items,campaignObstacleEncounter(id).items);
    const field=new ObstacleField2508(p=>p.row>=0&&p.row<9&&p.column>=0&&p.column<7);
    field.reset(e.items);
    const adapter=new ObstaclePreviewAdapter(()=>{});
    adapter.reset(e.mode,e.items);
    const normalized=e.items.map(o=>[o.kind,o.row,o.column,o.value]).sort();
    assert.deepEqual(adapter.field.snapshot().map(o=>[o.kind,o.row,o.column,o.value]).sort(),normalized);
    adapter.reset();
    assert.equal(adapter.field.snapshot().length,0);
    if(e.intro) {
        assert.ok(!intro.has(e.mode));intro.set(e.mode,id);
        assert.ok(campaignObstacleLesson(e)?.text);
        assert.equal(campaignObstacleLesson(e,undefined,true),undefined);
    } else if(e.mixed) {
        mixed.add(e.mode);
        // Every introduced single mode has appeared before its combination.
        const kinds=new Set(e.items.map(o=>o.kind));
        for(const [mode,level] of intro)if(obstaclePreview(mode).items.some(o=>kinds.has(o.kind)))assert.ok(level<id);
        assert.equal(campaignObstacleLesson(e),undefined);
    } else assert.ok(intro.get(e.mode)<id);
    if(id===198) assert.equal(e.items.length,4);
}
assert.equal(intro.size,47);
assert.equal(mixed.size,12);
assert.equal(intro.get('magicvortex'),167);
assert.equal(encounters,105);
assert.equal(campaignObstacleEncounter(17),undefined);
assert.ok(campaignObstacleEncounter(198).mixed);
assert.deepEqual([...new Set([...intro.keys(),...mixed])].sort(),[...obstaclePreviewModes].sort());
const first=campaignObstacleEncounter(18), store=new Map();
const storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
const lesson=campaignObstacleLesson(first,storage);
assert.equal(markCampaignObstacleLesson(storage,lesson.id),true);
assert.equal(campaignObstacleLesson(first,storage),undefined);
assert.equal(markCampaignObstacleLesson(storage,'phoenix'),false);
const game=fs.readFileSync(path.join(root,'src/screens/GameScreen.ts'),'utf8');
assert.match(game,/!qaMode && selected.id > 0 \? campaignObstacleEncounter/);
assert.match(game,/hazards && qaMode \? \(\) => this.obstaclesV2.seedHazardBonuses/);
assert.match(game,/this.obstaclesV2.reset\(modeV2, encounter\?\.items\)/);
assert.match(game,/this.attempt = economy.begin\(playtestActive\(\) \? 0 : this.level.spec.id\)/);
console.log('Obstacle campaign regression: 47 introductions, 12 combinations, 105 valid fields, real levels and isolated QA.');

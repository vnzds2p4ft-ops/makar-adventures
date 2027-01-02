import fs from 'node:fs';
import path from 'node:path';
const root='ci/game-field-ui-v4',base='puzzling-potions/src', marker='// MAKAR_GAME_FIELD_UI_V4';
function edit(file, patches) {
    const p=path.join(base,file);
    let s=fs.readFileSync(p,'utf8');
    if(s.includes(marker))return;
    for(const [from,to,count=1] of patches) {
        const re=new RegExp(from.source,'g'), hits=[...s.matchAll(re)];
        if(hits.length!==count)throw Error('Game Field V4 patch mismatch '+file+' '+from+' ('+hits.length+')');
        s=s.replace(re,to);
    }
    fs.writeFileSync(p,marker+'\n'+s);
}
fs.copyFileSync(root+'/GameFieldV4.ts',base+'/match3/GameFieldV4.ts');

edit('match3/Match3Config.ts', [
    [/rows:\s*9,/, 'rows: 11,'],
    [/columns:\s*7,/, 'columns: 9,'],
]);
edit('match3/BoardShape.ts', [
    [/^\/\*\* 1 = playable cell/, "import { fieldMaskGeometry } from './GameFieldV4';\n/** 1 = playable cell"],
    [/mask\.length\s*===\s*9\s*&&\s*mask\.every\(\(?r\)?\s*=>\s*typeof\s+r\s*===\s*'string'\s*&&\s*\/\^\[01\]\{7\}\$\/\.test\(r\)\)\s*&&/, '!!fieldMaskGeometry(mask) &&'],
]);
edit('match3/Campaign.ts', [
    [/import \{ boardShapes, validBoardMask \} from '\.\/BoardShape';/, "$&\nimport { fieldMaskGeometry } from './GameFieldV4';"],
    [/if \(x\.mask !== undefined && !validBoardMask\(x\.mask\)\) throw Error\('Некорректная маска поля'\);/, "$&\n    const geometry = fieldMaskGeometry(x.mask)!;"],
    [/x\.obstacles\.length\s*>\s*63/, 'x.obstacles.length > geometry.rows * geometry.columns'],
    [/o\.row\s*>\s*8\s*\|\|/, 'o.row >= geometry.rows ||'],
    [/o\.column\s*>\s*6\s*\|\|/, 'o.column >= geometry.columns ||'],
]);
edit('screens/GameScreen.ts', [
    [/import \{ fieldV3LevelTexture, fieldV3BackdropTexture \} from '\.\.\/ui\/SapphireGameplaySkin';/, "$&\nimport { adaptGameFieldV4, balanceGameFieldV4, V4_BOARD } from '../match3/GameFieldV4';"],
    [/const spec\s*=\s*preview\s*\?\s*variation\.spec\s*:\s*applyLevelPlaytestV1\(variation\.spec,\s*variation\.encounter\);\s*encounter\s*=\s*variation\.encounter;/, `const authoredSpec = preview ? variation.spec : applyLevelPlaytestV1(variation.spec, variation.encounter);
        const migrated = adaptGameFieldV4(authoredSpec, variation.encounter);
        const spec = preview ? migrated.spec : balanceGameFieldV4(migrated.spec, migrated.encounter);
        encounter = migrated.encounter;`],
    [/rows:\s*9,\s*columns:\s*7,\s*tileSize:\s*50,/, 'rows: V4_BOARD.rows,\n            columns: V4_BOARD.columns,\n            tileSize: 50,'],
    [/craftedGameplayLayout\(width, height, boardWidth, boardHeight, this\.shelf\.framePadding\)/, 'craftedGameplayLayout(width, height, boardWidth, boardHeight, this.shelf.framePadding, true)'],
]);
edit('ui/AdventureCraftedField.ts', [
    [/(padding\?:\s*\{ horizontal: number; vertical: number \},?)(\s*\)\s*\{\s*const wide)/, '$1\n    fullWidth = false,$2'],
    [/sceneWidth\s*-\s*43\s*\*\s*hudScale/, 'sceneWidth - (fullWidth ? 3 : 43) * hudScale'],
]);
edit('match3/GuardedParallelPolicy.ts', [
    [/active:\s*\(p: FieldCell\) => boolean,\s*\): FieldCell\[\]/, 'active: (p: FieldCell) => boolean,\n    columns = 7,\n): FieldCell[]'],
    [/for \(let c = 0; c < 7; c\+\+\)/, 'for (let c = 0; c < columns; c++)'],
]);
edit('match3/ObstaclePreview2509.ts', [
    [/import \{ supportsGuardedV2Parallel, guardedV2Footprint, MAX_GUARDED_TURNS \} from '\.\/GuardedParallelPolicy';/, "$&\nimport { fieldMaskGeometry, V3_BOARD, V4_BOARD, v4Cell, v4FieldItems } from './GameFieldV4';"],
    [/const activeCell\s*=\s*\(p: FieldCell\) => p\.row >= 0 && p\.row < 9 && p\.column >= 0 && p\.column < 7;\s*export class ObstaclePreviewAdapter/, 'const activeCell = (p: FieldCell) => p.row >= 0 && p.row < V3_BOARD.rows && p.column >= 0 && p.column < V3_BOARD.columns;\nexport class ObstaclePreviewAdapter'],
    [/private mask\?: readonly string\[\];\s*private readonly isActive\s*=\s*\(p: FieldCell\) => activeCell\(p\) && this\.mask\?\.\[p\.row\]\?\.\[p\.column\] !== '0';/, `private mask?: readonly string[];
    private geometry: { readonly rows: number; readonly columns: number } = V3_BOARD;
    private readonly isActive = (p: FieldCell) => p.row >= 0 && p.row < this.geometry.rows &&
        p.column >= 0 && p.column < this.geometry.columns && this.mask?.[p.row]?.[p.column] !== '0';
    /** QA hazard seeds are still authored in V3 coordinates. */
    public authoredCell(p: FieldCell): FieldCell { return this.geometry === V4_BOARD ? v4Cell(p) : p; }`],
    [/guardedV2Footprint\(this\.field\.snapshot\(\), this\.field\.frozenBonuses\(\), this\.isActive\)/, 'guardedV2Footprint(this.field.snapshot(), this.field.frozenBonuses(), this.isActive, this.geometry.columns)'],
    [/if\s*\(mask\s*&&\s*\(mask\.length !== 9\s*\|\|\s*mask\.some\(\(?row\)?\s*=>\s*!\/\^\[01\]\{7\}\$\/\.test\(row\)\)\)\)\s*throw Error\('Invalid active obstacle mask'\);/, `const geometry = fieldMaskGeometry(mask);
        if (!geometry) throw Error('Invalid active obstacle mask');
        this.geometry = geometry;`],
    [/this\.field\.reset\(mode \? \(items \?\? obstaclePreview\(mode\)\.items\) : \[\]\);/, `const template = mode && !items ? obstaclePreview(mode).items : undefined;
        this.field.reset(mode ? (items ?? (this.geometry === V4_BOARD ? v4FieldItems(template ?? [], this.mask!) : template ?? [])) : []);`],
]);
edit('ui/ObstaclePreviewLayer2509.ts', [
    [/for \(const \{ cell, name \} of hazardDemoBonuses\(mode\)\) \{/, 'for (const { cell: original, name } of hazardDemoBonuses(mode)) {\n            const cell = this.adapter.authoredCell(original);'],
]);
// Historical balance regression still validates its original definition. Its
// integration assertion additionally requires the explicit V4 transform.
const oldTest='puzzling-potions/scripts/level-playtest-regression.cjs';
let old=fs.readFileSync(oldTest,'utf8');
if(!old.includes('adaptGameFieldV4(authoredSpec')) {
    const from=String.raw`const spec\s*=\s*preview`;
    if(!old.includes(from))throw Error('V4 historical integration assertion missing');
    old=old.replace(from,String.raw`const authoredSpec\s*=\s*preview`);
    old=old.replace("ok(game.includes('this.level.reset(spec)'));", "ok(game.includes('adaptGameFieldV4(authoredSpec, variation.encounter)'));ok(game.includes('this.level.reset(spec)'));");
    fs.writeFileSync(oldTest,old);
}
fs.copyFileSync(root+'/regression.cjs','puzzling-potions/scripts/game-field-ui-v4-regression.cjs');
const packagePath='puzzling-potions/package.json', pkg=JSON.parse(fs.readFileSync(packagePath,'utf8'));
const regression='node scripts/game-field-ui-v4-regression.cjs';
if(!pkg.scripts.prebuild.includes(regression)){
    pkg.scripts.prebuild=regression+' && '+pkg.scripts.prebuild;
    pkg.scripts['test:game-field-ui-v4']=regression;
    fs.writeFileSync(packagePath,JSON.stringify(pkg,null,2)+'\n');
}
console.log('Game Field V4: native field dimensions, centered authored campaign migration and edge-to-edge layout.');

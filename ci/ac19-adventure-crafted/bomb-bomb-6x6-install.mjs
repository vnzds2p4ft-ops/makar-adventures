import fs from 'node:fs';
import path from 'node:path';

// Stage-specific mechanics overlay: authoritative damage and concurrent-action
// prediction share the same integer 6x6 footprint. No other bonus is changed.
const root = path.resolve('puzzling-potions');
function patch(file, before, after) {
    const target = path.join(root, file);
    const source = fs.readFileSync(target, 'utf8');
    if (source.includes(after)) return;
    if (source.split(before).length !== 2) throw Error(`Double bomb 6x6 anchor mismatch: ${file}`);
    fs.writeFileSync(target, source.replace(before, after));
}
patch('src/match3/Match3Utility.ts',
    'export type Match3Position = { row: number; column: number };',
    `export type Match3Position = { row: number; column: number };

/** A 6x6 square centered between the two consumed bombs along the swipe axis.
 * The perpendicular half-cell tie goes toward the board center (positive on
 * an exact tie), making the affected cells identical for reversed swipes. */
export function match3DoubleBombHits(
    grid: Match3Grid,
    origin: Match3Position,
    position: Match3Position,
    otherSource?: Match3Position,
) {
    const start = (center: number, source: number | undefined, size: number) => {
        const negative = source !== undefined && source !== center ? source < center : center > (size - 1) / 2;
        return center - (negative ? 3 : 2);
    };
    const row = start(origin.row, otherSource?.row, grid.length);
    const column = start(origin.column, otherSource?.column, grid[origin.row]?.length ?? 0);
    return position.row >= row && position.row < row + 6 && position.column >= column && position.column < column + 6;
}`);
patch('src/match3/Match3Combo.ts',
    "import { match3ForEach, Match3Position, Match3Type } from './Match3Utility';",
    "import { match3DoubleBombHits, match3ForEach, Match3Position, Match3Type } from './Match3Utility';");
patch('src/match3/Match3Combo.ts',
    'public async trigger(a: Match3Type, b: Match3Type, origin: Match3Position) {',
    'public async trigger(a: Match3Type, b: Match3Type, origin: Match3Position, otherSource?: Match3Position) {');
patch('src/match3/Match3Combo.ts',
    '        const radius = 2 + tntCount;\n        const positions = cells()',
    "        const radius = 2 + tntCount;\n        const doubleBomb = names.every((n) => n === 'special-blast');\n        const positions = cells()");
patch('src/match3/Match3Combo.ts',
    '                return dr <= radius && dc <= radius;',
    '                if (doubleBomb) return match3DoubleBombHits(board.grid, origin, p, otherSource);\n                return dr <= radius && dc <= radius;');
patch('src/match3/Match3Actions.ts',
    'new Match3Combo(this.match3).trigger(a, b, positionB),',
    'new Match3Combo(this.match3).trigger(a, b, positionB, positionA),');
patch('src/match3/LiveSwap.ts',
    '    match3CloneGrid,\n    match3GetGroups,',
    '    match3CloneGrid,\n    match3DoubleBombHits,\n    match3GetGroups,');
patch('src/match3/LiveSwap.ts',
    'export function areaImpactCells(grid: Match3Grid, origin: Match3Position, name: string, other?: string) {',
    `export function areaImpactCells(
    grid: Match3Grid,
    origin: Match3Position,
    name: string,
    other?: string,
    otherSource?: Match3Position,
) {`);
patch('src/match3/LiveSwap.ts',
    '            const hit = other\n                ? lance(name)',
    "            const doubleBomb = name === 'special-blast' && other === 'special-blast';\n            const hit = doubleBomb\n                ? match3DoubleBombHits(grid, origin, { row, column }, otherSource)\n                : other\n                  ? lance(name)");
patch('src/match3/LiveSwap.ts',
    'areaImpactCells(grid, to, names[a], names[b]);',
    'areaImpactCells(grid, to, names[a], names[b], from);');
patch('scripts/premium-animations-regression.cjs',
    "check(pops.length===24,'double bomb clears 5x5 minus consumed origin');check(pops.every(p=>Math.abs(p.row-3)<=2&&Math.abs(p.column-3)<=2),'within 5x5');",
    "check(pops.length===35,'double bomb clears 6x6 minus consumed origin');check(pops.every(p=>p.row>=1&&p.row<=6&&p.column>=1&&p.column<=6),'within 6x6');");
patch('scripts/ac230-presentation-regression.cjs',
    "check(events[0][0]==='area'&&events[0][1].length===(2*radius+1)**2-1,'correct blast footprint');",
    "check(events[0][0]==='area'&&events[0][1].length===(tnts.length===0?36:(2*radius+1)**2)-1,'correct blast footprint');");
patch('scripts/ac230-presentation-regression.cjs',
    " check(pairs===49,'seven bonus types, 28 unordered and 49 directed pair dispatches');",
    ` // Real source-pair geometry and the concurrent impact reservation must agree.
 for(const [first,second,voidCell] of [
   [pos(4,3),pos(4,4)], [pos(3,4),pos(4,4)], [pos(0,0),pos(0,1)],
   [pos(8,7),pos(8,8)], [pos(4,3),pos(4,4),pos(2,2)],
 ]) {
   let original;
   for(const [from,to] of [[first,second],[second,first]]) {
     const grid=Array.from({length:9},(_,r)=>Array.from({length:9},(_,c)=>(r+c)%4+1));
     if(voidCell)grid[voidCell.row][voidCell.column]=-1;
     grid[from.row][from.column]=8;grid[to.row][to.column]=8;
     const planned=live.planLocalSwap(grid,[1,2,3,4],names,from,to,()=>true,()=>true);
     const expected=live.areaImpactCells(grid,to,names[8],names[8],from);
     check(!!planned&&planned.impactCells.map(key).sort().join()===expected.map(key).sort().join(),'reservation equals exact 6x6 area');
     const expectedCount=first.row===0||first.row===8?16:voidCell?35:36;
     check(expected.length===expectedCount,'full square or board-clipped area');
     const footprint=expected.map(key).sort().join();
     if(original)check(footprint===original,'reverse swipe has identical footprint');else original=footprint;
     grid[from.row][from.column]=0;grid[to.row][to.column]=0;
     const hits=[],visuals=[],windows=[];
     const board={grid,typesMap:names,commonTypes:[1,2,3,4],getAnimationEpoch:()=>1,
       specialVisual:(name,o,ps)=>visuals.push(ps),popBombComboWave:async(o,ps)=>hits.push(...ps)};
     await new Combo({board,actions:{openFixedComboWindow:(o,ps)=>windows.push(ps)}}).trigger(8,8,to,from);
     const remaining=expected.filter(p=>key(p)!==key(from)&&key(p)!==key(to)).map(key).sort().join();
     check(hits.map(key).sort().join()===remaining,'exact real impact excludes two consumed bombs');
     check(visuals.length===1&&visuals[0].map(key).sort().join()===remaining,'visual wave uses identical targets');
     check(windows.length===1&&windows[0].map(key).sort().join()===remaining,'active wave uses identical targets');
   }
 }
 check(pairs===49,'seven bonus types, 28 unordered and 49 directed pair dispatches');`);
console.log('Double bomb: shared 6x6 impact, synchronized reservation and regression fixtures.');

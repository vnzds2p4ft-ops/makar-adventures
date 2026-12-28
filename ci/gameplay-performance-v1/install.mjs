/* Same gameplay and art; remove redundant hot-path scans and idle graphics work. */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../puzzling-potions');
const marker='// MAKAR_GAMEPLAY_PERFORMANCE_V1';
function patch(name,modify){
 const file=path.join(root,name), original=fs.readFileSync(file,'utf8');
 if(original.includes(marker))return;
 let source=original;
 const edit=(from,to)=>{
  const count=typeof from==='string'?source.split(from).length-1:[...source.matchAll(new RegExp(from.source,from.flags.includes('g')?from.flags:from.flags+'g'))].length;
  assert.equal(count,1,name+': '+from);
  source=source.replace(from,to);
 };
 modify(edit,source);
 fs.writeFileSync(file,marker+'\n'+source);
}
patch('src/match3/ObstacleState.ts',(edit)=>{
 edit(/public cells: ObstacleSpec\[\] = \[\];/, `public cells: ObstacleSpec[] = [];
    private readonly cellIndex = new Map<string, ObstacleSpec[]>();
    private indexedCells?: ObstacleSpec[];
    private indexedLength = -1;
    /** Only the platform mover changes coordinates outside this model. */
    public invalidateCellIndex() {
        this.cellIndex.clear();
        this.indexedCells = undefined;
        this.indexedLength = -1;
    }
    private cellBucket(p: Cell): readonly ObstacleSpec[] | undefined {
        if (!this.cells.length) return undefined;
        // Array replacement/removal/addition (including honey growth) never leaves stale buckets.
        if (this.indexedCells !== this.cells || this.indexedLength !== this.cells.length) {
            this.cellIndex.clear();
            for (const o of this.cells) {
                const id = o.row + ':' + o.column;
                let bucket = this.cellIndex.get(id);
                if (!bucket) this.cellIndex.set(id, bucket = []);
                bucket.push(o);
            }
            this.indexedCells = this.cells;
            this.indexedLength = this.cells.length;
        }
        return this.cellIndex.get(p.row + ':' + p.column);
    }`);
 edit(/return this\.cells\.some\(\(o\) => isSolidObstacle\(o\.kind\) && o\.hp > 0 && o\.row === p\.row && o\.column === p\.column\);/,
 'return !!this.cellBucket(p)?.some((o) => isSolidObstacle(o.kind) && o.hp > 0);');
 edit(/return this\.cells\.some\(\(o\) => isMatchableCover\(o\.kind\) && o\.hp > 0 && o\.row === p\.row && o\.column === p\.column\);/,
 'return !!this.cellBucket(p)?.some((o) => isMatchableCover(o.kind) && o.hp > 0);');
 edit(/return this\.cells\.some\(\s*\(o\) =>\s*o\.hp > 0 && o\.row === p\.row && o\.column === p\.column && \(o\.kind === 'lock' \|\| o\.kind === 'colorLock'\),?\s*\);/,
 "return !!this.cellBucket(p)?.some((o) => o.hp > 0 && (o.kind === 'lock' || o.kind === 'colorLock'));");
 edit('this.cells = items.map((o) => ({ ...o }));','this.cells = items.map((o) => ({ ...o }));\n        this.invalidateCellIndex();');
 edit('this.cells = this.cells.filter((o) => o.hp > 0);',`// Most cascade impacts do not finish a cover. Keep the existing cells and index then.
        if (this.cells.some((o) => o.hp <= 0)) {
            this.cells = this.cells.filter((o) => o.hp > 0);
            this.invalidateCellIndex();
        }`);
});
patch('src/ui/ObstacleLayer.ts',(edit)=>{
 edit(/obstacle\.row = to\.row;\s*obstacle\.column = to\.column;\s*this\.draw\(obstacle\);/,
 'obstacle.row = to.row;\n            obstacle.column = to.column;\n            this.state.invalidateCellIndex();\n            this.draw(obstacle);');
});
patch('src/match3/ObstacleField2508.ts',(edit)=>{
 edit('private readonly entries = new Map<string, FieldObstacle>();', 'private readonly entries = new Map<string, FieldObstacle>();\n    private readonly idolSlots: string[] = [];');
 edit(/this\.entries\.clear\(\);\s*for \(const \[slot, o\] of next\) this\.entries\.set\(slot, o\);/,
 `this.entries.clear();
        this.idolSlots.length = 0;
        for (const [slot, o] of next) {
            this.entries.set(slot, o);
            if (o.kind === 'rayIdol') this.idolSlots.push(slot);
        }`);
 edit('public snapshot(): FieldObstacle[] {',`/** Project only the requested kind; never clone unrelated obstacle state. */
    public obstaclesOfKind(kind: FieldObstacleKind): FieldObstacle[] {
        const result: FieldObstacle[] = [];
        for (const o of this.entries.values()) if (o.kind === kind) result.push({ ...o });
        return result;
    }
    public snapshot(): FieldObstacle[] {`);
 edit(/public idolBeams\(\)\s*\{[\s\S]*?\}(?=\s*public idolCrossing)/,
 `public idolBeams() {
        const result: { origin: FieldCell; direction: FieldDirection; cells: FieldCell[] }[] = [];
        for (const slot of this.idolSlots) {
            const o = this.entries.get(slot);
            if (o?.kind !== 'rayIdol') continue;
            result.push({ origin: { row: o.row, column: o.column }, direction: o.direction!, cells: fieldRay(o, o.direction!, this.active) });
        }
        return result;
    }`);
 edit(/public idolCrossing\([\s\S]*?\}(?=\s*public fallTurtle)/,
 `public idolCrossing(from: FieldCell, to: FieldCell): FieldCell | undefined {
        if (from.column !== to.column || to.row <= from.row) return undefined;
        let nearest: FieldCell | undefined;
        for (const slot of this.idolSlots) {
            const o = this.entries.get(slot);
            if (o?.kind !== 'rayIdol' || o.row <= from.row || o.row > to.row || (nearest && o.row >= nearest.row)) continue;
            // Walk only to the crossing; a masked hole still ends the beam.
            let steps = 0;
            for (let cell = fieldStep(o, o.direction!); valid(cell) && this.active(cell) && steps++ < 64; cell = fieldStep(cell, o.direction!)) {
                if (cell.column === from.column) { nearest = cell; break; }
            }
        }
        return nearest;
    }`);
 // Filter before constructing warnings; no array for every non-hazard.
 edit(/return \[\.\.\.this\.entries\.values\(\)\]\.flatMap\([\s\S]*?\);(?=\s*\}\s*\/\*\* Never take)/,
 `const warnings: { cell: FieldCell; kind: 'frostTotem' | 'sandVortex' | 'iceGuardian' | 'magicVortex'; source: FieldCell }[] = [];
        for (const o of this.entries.values()) {
            if (!isHazard(o) || o.phase !== 'warning') continue;
            for (const cell of hazardCells(o, this.active)) {
                if (o.kind === 'magicVortex' && !this.bareForVortex(cell)) continue;
                warnings.push({ cell, kind: o.kind as 'frostTotem' | 'sandVortex' | 'iceGuardian' | 'magicVortex', source: { row: o.row, column: o.column } });
            }
        }
        return warnings;`);
});
patch('src/ui/ObstaclePreviewLayer2509.ts',(edit)=>{
 edit('private readonly hazardArt = new Map<string, Container>();','private readonly hazardArt = new Map<string, Container>();\n    private readonly hazardDesired = new Set<string>();');
 edit('this.hazardArt.clear();','this.hazardArt.clear();\n        this.hazardDesired.clear();');
 edit(/const desired = new Set<string>\(\),\s*held = new Map<string, FieldCell>\(\);/,
 'const desired = this.hazardDesired;\n        desired.clear();\n        const held = settled ? new Map<string, FieldCell>() : undefined;');
 edit(/for \(const o of this\.adapter\.field\.snapshot\(\)\)\s*if \(o\.kind === 'magicTrap' && this\.bonusAt\(o\)\)/,
 "for (const o of this.adapter.field.obstaclesOfKind('magicTrap'))\n            if (this.bonusAt(o))");
 edit("held.set(o.row + ':' + o.column, o);","held?.set(o.row + ':' + o.column, o);");
 edit("held.set(f.cell.row + ':' + f.cell.column, f.cell);","held?.set(f.cell.row + ':' + f.cell.column, f.cell);");
 edit(/if \(settled\) \{\s*for \(const \[id, p\] of this\.heldCells\)/,'if (held) {\n            for (const [id, p] of this.heldCells)');
 // Evaluate the OS motion preference once per frame; every effect uses the same sample.
 edit(/public tick\(dt:\s*number\)\s*\{([\s\S]*?)\n\s*\}\s*\}(?=\s*$)/,(match,body)=>'public tick(dt: number) {\n        const reduced = reducedEffects();'+body.replace(/reducedEffects\(\)/g,'reduced')+'\n    }\n}');
});
patch('src/ui/CrystalGrowthArt.ts',(edit)=>{
 edit('private readonly pulse = new Graphics();','private readonly pulse = new Graphics();\n    private settledPaint = false;');
 edit(/this\.growth\.impact\(stage, animate\);\s*this\.gem\.texture = textures\[stage \+ 1\];/,
 'this.growth.impact(stage, animate);\n        this.settledPaint = false;\n        this.gem.texture = textures[stage + 1];');
 edit(/public tick\(dt: number, animate: boolean\) \{\s*if \(!animate\) this\.growth\.settle\(\);/,
 `public tick(dt: number, animate: boolean) {
        // A stationary gem has no glow or transform changes; do not dirty Pixi geometry.
        if (!this.growth.active && this.settledPaint) return;
        if (!animate) this.growth.settle();`);
 edit(/this\.pulse\.clear\(\);\s*if \(animate && this\.growth\.active && glow > 0\)/,
 'this.pulse.clear();\n        this.settledPaint = !this.growth.active;\n        if (animate && this.growth.active && glow > 0)');
});
const pkgFile=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgFile,'utf8'));
for(const name of ['prebuild','test:build-output'])if(!pkg.scripts[name].includes('gameplay-performance-v1/regression'))pkg.scripts[name]='node ../ci/gameplay-performance-v1/regression.cjs && '+pkg.scripts[name];
fs.writeFileSync(pkgFile,JSON.stringify(pkg,null,2)+'\n');
console.log('Gameplay Performance 1.0: indexed legacy queries, sparse idol traversal, targeted hazard projection and idle crystal paint elimination.');

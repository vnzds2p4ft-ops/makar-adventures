/* V2 must honor permanent gaps in the same way the actual board does.
 * QA/default full fields retain exactly the existing active-cell function. */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=process.env.LEVEL_VARIETY_ROOT||path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_VARIETY_ACTIVE_MASK_V1',pending=[];
function once(s,re,to){assert.equal([...s.matchAll(new RegExp(re.source,'g'))].length,1,String(re));return s.replace(re,to);}
function edit(file,fn){const p=path.join(root,file),s=fs.readFileSync(p,'utf8');if(!s.includes(marker))pending.push([p,marker+'\n'+fn(s)]);}
edit('src/match3/ObstaclePreview2509.ts',s=>{
 s=once(s,/public readonly field\s*=\s*new ObstacleField2508\(activeCell\);/,
  "private mask?: readonly string[];\n    private readonly isActive = (p: FieldCell) => activeCell(p) && this.mask?.[p.row]?.[p.column] !== '0';\n    public readonly field = new ObstacleField2508(this.isActive);");
 s=once(s,/public reset\(mode\?: ObstaclePreviewMode, items\?: readonly FieldObstacle\[\]\)\s*\{/,
  "public reset(mode?: ObstaclePreviewMode, items?: readonly FieldObstacle[], mask?: readonly string[]) {\n        if (mask && (mask.length !== 9 || mask.some(row => !/^[01]{7}$/.test(row)))) throw Error('Invalid active obstacle mask');\n        this.mask = mask ? [...mask] : undefined;");
 s=once(s,/strikeCells\(\{\s*\.\.\.change.cell,\s*kind:\s*change.kind\s*\},\s*activeCell\)/,'strikeCells({ ...change.cell, kind: change.kind }, this.isActive)');
 s=once(s,/fieldRay\(change.cell,\s*change.direction,\s*activeCell\)/,'fieldRay(change.cell, change.direction, this.isActive)');
 s=once(s,/for \(const target of targets\) this.wetTargets.set\(key\(target\), \{ \.\.\.origin \}\);/,
 'for (const target of targets) if (this.isActive(target)) this.wetTargets.set(key(target), { ...origin });');
 return s;
});
edit('src/ui/ObstaclePreviewLayer2509.ts',s=>{
 s=once(s,/public reset\(mode\?: ObstaclePreviewMode, items\?: readonly FieldObstacle\[\]\)\s*\{/,
 'public reset(mode?: ObstaclePreviewMode, items?: readonly FieldObstacle[], mask?: readonly string[]) {');
 return once(s,/this.adapter.reset\(mode,\s*items\);/,'this.adapter.reset(mode, items, mask);');
});
for(const [file,s] of pending)fs.writeFileSync(file,s);
console.log('Level Variety mask support: actual gap-aware V2 targets, rays and lifecycle; full QA fields unchanged.');

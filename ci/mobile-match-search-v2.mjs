import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {verifyMatchSearch} from './match-search-regression-v2.mjs';
const root = process.argv[2] || 'puzzling-potions';
const file = path.join(root,'src/match3/Match3Utility.ts');
let source = fs.readFileSync(file,'utf8');
const edits = [
  [
    "function match3GetMatchesByOrientation(grid: Match3Grid, matchSize: number, orientation: Match3Orientation) {\n    const matches = [];\n    const rows = grid.length;\n    const columns = grid[0].length;\n    let lastType = undefined;\n    let currentMatch: Match3Position[] = [];\n\n    // Define primary and secondary orientations for the loop\n    const primary = orientation === 'horizontal' ? rows : columns;\n    const secondary = orientation === 'horizontal' ? columns : rows;\n\n    for (let p = 0; p < primary; p++) {\n        for (let s = 0; s < secondary; s++) {\n            // On horizontal 'p' is row and 's' is column, vertical is opposite\n            const row = orientation === 'horizontal' ? p : s;\n            const column = orientation === 'horizontal' ? s : p;\n            const type = grid[row][column];\n\n            if (type && type === lastType) {\n                // Type is the same as the last type, append to the match list\n                currentMatch.push({ row, column });\n            } else {\n                // Type is different from last - check current match length and append it to the results if suitable\n                if (currentMatch.length >= matchSize) {\n                    matches.push(currentMatch);\n                }\n                // Start a new match\n                currentMatch = [{ row, column }];\n                // Save last type to check in the next pass\n                lastType = type;\n            }\n        }\n\n        // Row (or column) finished. Append current match if suitable\n        if (currentMatch.length >= matchSize) {\n            matches.push(currentMatch);\n        }\n\n        // Cleanup before mmoving to the next row (or column)\n        lastType = undefined;\n        currentMatch = [];\n    }\n\n    return matches;\n}\n",
    "function match3GetMatchesByOrientation(grid: Match3Grid, matchSize: number, orientation: Match3Orientation) {\n    const matches: Match3Position[][] = [];\n    const horizontal = orientation === 'horizontal';\n    const primary = horizontal ? grid.length : grid[0].length;\n    const secondary = horizontal ? grid[0].length : grid.length;\n    // Materialize coordinates only for a completed matching run.\n    for (let p = 0; p < primary; p++) {\n        let start = 0;\n        let lastType: Match3Type | undefined = horizontal ? grid[p][0] : grid[0][p];\n        for (let s = 1; s <= secondary; s++) {\n            const type = s < secondary ? (horizontal ? grid[p][s] : grid[s][p]) : undefined;\n            if (s < secondary && type && type === lastType) continue;\n            if (s - start >= matchSize) {\n                const cells: Match3Position[] = [];\n                for (let i = start; i < s; i++) cells.push(horizontal ? { row: p, column: i } : { row: i, column: p });\n                matches.push(cells);\n            }\n            start = s;\n            lastType = type;\n        }\n    }\n    return matches;\n}\n"
  ],
  [
    "        if (!t) continue;\n        for (const [h, w] of [[2, 2], [2, 3], [3, 2]]) {\n            if (row + h > rows || column + w > cols) continue;\n            const cells = Array.from({ length: h * w }, (_, i) => ({ row: row + Math.floor(i / w), column: column + i % w }));\n            if (!cells.every(p => clean[p.row][p.column] === t)) continue;",
    "        if (!t || row + 1 >= rows || column + 1 >= cols ||\n            clean[row][column + 1] !== t || clean[row + 1][column] !== t || clean[row + 1][column + 1] !== t) continue;\n        // All three shapes contain the same top-left 2x2. Check before allocating.\n        for (const [h, w] of [[2, 2], [2, 3], [3, 2]]) {\n            if (row + h > rows || column + w > cols) continue;\n            if (w === 3 && (clean[row][column + 2] !== t || clean[row + 1][column + 2] !== t)) continue;\n            if (h === 3 && (clean[row + 2][column] !== t || clean[row + 2][column + 1] !== t)) continue;\n            const cells = Array.from({ length: h * w }, (_, i) => ({ row: row + Math.floor(i / w), column: column + i % w }));"
  ],
  [
    "    const clusters: { cells: Match3Position[]; patterns: Pattern[] }[] = [];\n    for (const p of patterns) {\n        const hits = clusters.filter(c => p.cells.some(pos => match3IncludesPosition(c.cells, pos)));\n        const merged = { cells: match3FilterUniquePositions([...p.cells, ...hits.flatMap(c => c.cells)]), patterns: [p, ...hits.flatMap(c => c.patterns)] };\n        for (const h of hits) clusters.splice(clusters.indexOf(h), 1);\n        clusters.push(merged);\n    }",
    "    type Cluster = { cells: Match3Position[]; patterns: Pattern[]; order: number };\n    const clusters = new Set<Cluster>();\n    const owners = new Map<number, Cluster>();\n    const cellKey = (p: Match3Position) => p.row * cols + p.column;\n    let order = 0;\n    for (const p of patterns) {\n        const hitSet = new Set<Cluster>();\n        for (const pos of p.cells) {\n            const owner = owners.get(cellKey(pos));\n            if (owner) hitSet.add(owner);\n        }\n        // Preserve the original insertion order of clusters and overlapping cells.\n        const hits = [...hitSet].sort((a,b) => a.order - b.order);\n        const merged: Cluster = { cells: match3FilterUniquePositions([...p.cells, ...hits.flatMap(c => c.cells)]), patterns: [p, ...hits.flatMap(c => c.patterns)], order: order++ };\n        for (const h of hits) clusters.delete(h);\n        clusters.add(merged);\n        for (const pos of merged.cells) owners.set(cellKey(pos), merged);\n    }"
  ],
  [
    "    return clusters.map(cluster => {",
    "    return [...clusters].map(cluster => {"
  ],
  [
    "    const register: string[] = [];\n\n    for (const position of positions) {\n        const id = position.row + ':' + position.column;\n        if (!register.includes(id)) {\n            register.push(id);",
    "    const register = new Set<string>();\n\n    for (const position of positions) {\n        const id = position.row + ':' + position.column;\n        if (!register.has(id)) {\n            register.add(id);"
  ]
];
if (!source.includes('const owners = new Map<number, Cluster>();')) {
    const before = source;
    for (const [oldText,newText] of edits) {
        assert.equal(source.split(oldText).length,2,'Match search V2 anchor mismatch: '+oldText.slice(0,100));
        source = source.replace(oldText,()=>newText);
    }
    verifyMatchSearch(before,source);
    fs.writeFileSync(file,source);
} else {
    // Idempotent build; reconstruct the baseline for the same differential test.
    let before = source;
    for (const [oldText,newText] of [...edits].reverse()) {
        assert.equal(before.split(newText).length,2,'Match search V2 installed anchor mismatch');
        before = before.replace(newText,()=>oldText);
    }
    verifyMatchSearch(before,source);
}
console.log('Match search V2: run-only coordinates, prechecked shapes and indexed cluster ownership installed.');

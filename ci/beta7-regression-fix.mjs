// BETA 7.0.2: preserve the reference's enlarged obstacle artwork.
import fs from 'node:fs';
const path = 'puzzling-potions/scripts/premium655-regression.cjs';
const old = "  check(p.family==='overlay'?p.x===0&&p.y===0:p.size<=.56,'chip visibility');";
const next = "  const referenceLarge=['stone','flower','vegetation','lock','colorLock','generator'].includes(kind);\n  check(p.family==='overlay'?p.x===0&&p.y===0:referenceLarge?p.size===.87&&p.x===.04&&p.y===.04:p.size<=.56,'reference obstacle size and chip visibility');";
const text = fs.readFileSync(path, 'utf8');
if (text.includes(next)) {
    console.log('BETA 7.0.2 regression already updated');
} else {
    if (text.split(old).length !== 2) throw new Error('Expected obstacle assertion not found exactly once; inspect the new archive');
    fs.writeFileSync(path, text.replace(old, next));
    console.log('BETA 7.0.2 reference obstacle regression updated');
}

// AC.25.21: one wave must not consume the carrier it just unlocked.
// Apply to every QA obstacle layer, not only the hazard-specific layouts.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../../puzzling-potions');
function patch(file,from,to){
 const target=path.join(root,file),source=fs.readFileSync(target,'utf8');
 if(source.includes(to))return;
 if(source.split(from).length!==2)throw Error('AC.25.21 source mismatch '+file);
 fs.writeFileSync(target,source.replace(from,()=>to));
}
patch('src/ui/ObstaclePreviewLayer2509.ts',
    '        if (!this.hasHazards || !batch) return false;\n        const id = markKey(p, \'magicTrap\');',
    '        if (!this.active || !batch) return false;\n        const id = markKey(p, \'magicTrap\');');
patch('src/ui/ObstaclePreviewLayer2509.ts',
    '        if (this.adapter.field.hasChain(p) || this.adapter.field.hasAmphoraShell(p) || this.adapter.field.isHeld(p, this.bonusAt(p))) {',
    '        // Remember every blocked carrier on its first hit, even if that hit exposes it.\n        if (this.isFrozen(p)) {');
{
 const file=path.join(root,'src/screens/GameScreen.ts'),text=fs.readFileSync(file,'utf8');
 const next='        board.repeatV2HeldHit = modeV2 ? (p, batch) => this.obstaclesV2.repeatHeldHit(p, batch) : undefined;';
 if(!text.includes(next)){
  const prior=/        board\.repeatV2HeldHit\s*=\s*hazards\s*\?\s*\(p,\s*batch\)\s*=>\s*this\.obstaclesV2\.repeatHeldHit\(p,\s*batch\)\s*:\s*undefined;/g;
  if([...text.matchAll(prior)].length!==1)throw Error('AC.25.21 held-hit hook mismatch');
  fs.writeFileSync(file,text.replace(prior,()=>next));
 }
}
const regression='scripts/ac2521-field-audit.cjs';
fs.copyFileSync(path.join(here,'ac2521-source/ac2521-field-audit.cjs'),path.join(root,regression));
const pkg=path.join(root,'package.json'),packageText=fs.readFileSync(pkg,'utf8');
const marker='node '+regression+' && ';
if(!JSON.parse(packageText).scripts.prebuild.includes(marker)){
 const next=packageText.replace(/("prebuild"\s*:\s*")/,('$1'+marker));
 if(next===packageText||!JSON.parse(next).scripts.prebuild.startsWith(marker))throw Error('AC.25.21 missing prebuild hook');
 fs.writeFileSync(pkg,next);
}
console.log('AC.25.21: wave-wide carrier protection in every V2 layout, exhaustive field audit prebuild.');

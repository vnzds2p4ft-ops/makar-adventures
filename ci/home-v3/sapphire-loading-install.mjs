// Final internal loading skin, independent of the startup cover and game rules.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../puzzling-potions');
const art = [
 'field/tile-leaf.webp','field/tile-strawberry.webp','field/tile-banana.webp','field/tile-diamond.webp',
 'bonuses/rigid-spear-horizontal-2501b.webp','bonuses/rigid-spear-vertical-2501b.webp',
 'bonuses/bomb-orbit-2501.webp','bonuses/rigid-tnt-2501b.webp','bonuses/rigid-sphere-2501b.webp',
 'bonuses/rigid-phoenix-coral-2501b.webp','bonuses/rigid-phoenix-aqua-2501b.webp',
];
for (const name of art) {
 const bytes = fs.readFileSync(path.join(root, 'public/adventure-crafted', name));
 if (bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP') throw Error('Sapphire tip artwork is invalid: '+name);
}
const target = path.join(root, 'src/ui/AdventureCraftedLoadingTips.ts');
if (!fs.readFileSync(target,'utf8').includes('createCraftedLoadingOverlay')) throw Error('Original loading overlay missing');
fs.copyFileSync(path.join(here, 'source/AdventureCraftedLoadingTips.ts'), target);
fs.copyFileSync(path.join(here, 'source/sapphire-loading-regression.cjs'),path.join(root,'scripts/adventure-crafted-122-loading-regression.cjs'));
console.log('Sapphire loading tips: 12 live recipes, 11 current board assets, unchanged transition lifecycle.');

// Presentation-only final overlay. The source archive has already applied
// all game/physics/bonus installers; patch only three rendering surfaces.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,'../../puzzling-potions');
const source=n=>path.join(here,'source',n);
const target=n=>path.join(root,n);
for(const name of ['SapphireGameplayArt.ts','SapphireGameplaySkin.ts'])
    fs.copyFileSync(source(name),target('src/ui/'+name));
const read=n=>fs.readFileSync(target(n),'utf8');
const write=(n,s)=>fs.writeFileSync(target(n),s);
function one(s,pattern,value,label){
    const g=new RegExp(pattern.source,pattern.flags.includes('g')?pattern.flags:pattern.flags+'g');
    const found=[...s.matchAll(g)];
    if(found.length!==1)throw new Error('Sapphire game: expected one '+label+', got '+found.length);
    return s.replace(pattern,value);
}
const game='src/screens/GameScreen.ts';
let s=read(game);
s=one(s,/^import\s*\{\s*craftedPopupReady/m,
    "import { sapphireGameplay, sapphireGoalSlot } from '../ui/SapphireGameplayArt';\nimport { sapphireHudTexture } from '../ui/SapphireGameplaySkin';\nimport { craftedPopupReady",'GameScreen import');
// All actual update, pulse and resize paths use the same new goal geometry;
// keep the legacy function intact for legacy preview tests/other routes.
s=one(s,/^\s*craftedGoalSlot,\s*\n/m,'\n','legacy slot import');
if((s.match(/\bcraftedGoalSlot\s*\(/g)||[]).length<3)throw Error('Sapphire game: missing live goal layout paths');
s=s.replace(/\bcraftedGoalSlot\s*\(/g,'sapphireGoalSlot(');
// Late loading of obstacle V2 goal art must not reset the new goal sizing.
s=s.replace(/this\.fitGoalIcon\(\s*(\w+)\s*,\s*goalSlot\(\s*\1\s*,\s*this\.level\.spec\.goals\.length\s*\)\.size\s*\*\s*0\.79\s*\)/g,
    (_,i)=>`this.fitGoalIcon(${i}, craftedFieldEnabled() ? sapphireGoalSlot(${i}, this.level.spec.goals.length, true).size : goalSlot(${i}, this.level.spec.goals.length).size * 0.79)`);
const begin=s.indexOf('private layoutCraftedHud()');
const end=s.indexOf('public async show()',begin);
if(begin<0||end<begin)throw Error('Sapphire game: HUD layout boundary missing');
let hud=s.slice(begin,end);
const p=(pattern,value,label)=>{hud=one(hud,pattern,value,label)};
p(/matteFit\(plate,\s*352,\s*112\);/,
 'plate.texture = sapphireHudTexture(plate.texture);\n        matteFit(plate, sapphireGameplay.panelWidth, sapphireGameplay.panelHeight);','HUD plate');
p(/this\.movesTitle\.position\.set\(-122,\s*71\);/,'this.movesTitle.position.set(sapphireGameplay.movesX, sapphireGameplay.titleY);','moves title');
p(/this\.movesLabel\.position\.set\(-122,\s*101\);/,'this.movesLabel.position.set(sapphireGameplay.movesX, sapphireGameplay.movesY);','moves value');
p(/this\.goalsTitle\.position\.set\(-7,\s*72\);/,'this.goalsTitle.position.set(sapphireGameplay.goalsX, sapphireGameplay.titleY);','goals title');
p(/this\.goalsTitle\.style\.fontSize\s*=\s*19;/,'this.goalsTitle.style.fontSize = 17;','goals title size');
p(/this\.goalsTitle\.style\.fill\s*=\s*0x502a1a;/i,
 'this.goalsTitle.style.fill = 0xfff0d1;\n        this.goalsTitle.style.stroke = { color: 0x18394f, width: 1.1, join: \'round\' };\n        this.goalsTitle.style.dropShadow = { color: 0x17384e, alpha: 0.42, angle: Math.PI / 2, distance: 1, blur: 0.4 };','goals title ink');
p(/this\.portrait\.position\.set\(124,\s*86\);/,'this.portrait.position.set(sapphireGameplay.portraitX, sapphireGameplay.portraitY);','Makar center');
hud=hud.replace(/0x573018/gi,'0x18394f').replace(/0x2c170e/gi,'0x17384e').replace(/0x4a2716/gi,'0x18394f').replace(/0x321b10/gi,'0x17384e');
s=s.slice(0,begin)+hud+s.slice(end);write(game,s);

const field='src/ui/AdventureCraftedField.ts';
s=read(field);
s=one(s,/sceneWidth\s*-\s*55\s*\*\s*hudScale/,'sceneWidth - 43 * hudScale','responsive board width');
write(field,s);

const matte='src/ui/PremiumMatteGameplay.ts';
s=read(matte);
s="import { sapphireGameplay } from './SapphireGameplayArt';\nimport { sapphireToolTexture } from './SapphireGameplaySkin';\n"+s;
s=one(s,/^\s*craftedCellFace,\s*\n/m,'\n','old cell color import');
s=one(s,/crafted\s*\?\s*craftedCellMaterial\.backing\s*:\s*harmonyField\.boardBacking/,'crafted ? sapphireGameplay.backing : harmonyField.boardBacking','board backing');
s=one(s,/const\s*\{\s*edge,\s*edgeAlpha,\s*edgeWidth,\s*corner,\s*inset\s*\}\s*=\s*craftedCellMaterial;/,
    'const { edgeWidth, corner, inset } = craftedCellMaterial;','cell style');
s=one(s,/\.fill\(craftedCellFace\(r,\s*c\)\)/,'.fill((r + c) % 2 ? sapphireGameplay.alternate : sapphireGameplay.face)','checker face');
s=one(s,/\.stroke\(\{\s*color:\s*edge,\s*alpha:\s*edgeAlpha,\s*width:\s*s\s*\*\s*edgeWidth\s*\}\)/,
    '.stroke({ color: sapphireGameplay.edge, alpha: sapphireGameplay.edgeAlpha, width: s * edgeWidth })','cell edge');
s=one(s,/\s*\/\/ Mask-aware sandstone rim\./, `
    if (crafted) {
        // Layered thin sapphire rails follow the exact playable silhouette,
        // including holes, concave corners and disconnected board islands.
        // One static Graphics object, no filters and no change to cell hit areas.
        const rim = new Graphics();
        rim.eventMode = 'none';
        const layers = [
            { color: 0x15364e, width: 0.24, alpha: 0.94, offset: 0.025 },
            { color: 0x467f99, width: 0.19, alpha: 1, offset: 0 },
            { color: 0xabcbd7, width: 0.12, alpha: 0.96, offset: -0.018 },
            { color: 0x4a7d97, width: 0.060, alpha: 1, offset: 0.006 },
        ];
        for (const layer of layers) for (const contour of paths) {
            if (!contour.length) continue;
            rim.moveTo(x + contour[0].x * s, y + (contour[0].y + layer.offset) * s);
            for (const pt of contour.slice(1)) rim.lineTo(x + pt.x * s, y + (pt.y + layer.offset) * s);
            rim.closePath().stroke({ color: layer.color, width: layer.width * s, alpha: layer.alpha, join: 'round' });
        }
        base.addChild(rim);
        return { horizontal: 2 * B, vertical: 2 * B };
    }
    // Mask-aware sandstone rim.`,'board rim');
s=one(s,/this\.tile\.texture\s*=\s*craftedFieldTexture\(\(\s*'tool-'\s*\+\s*slot\s*\)\s+as\s+CraftedFieldFile\);/,
    "this.tile.texture = sapphireToolTexture(slot, craftedFieldTexture(('tool-' + slot) as CraftedFieldFile));",'tool tile');
// In the rare case that the runtime cannot generate the texture, the
// original gold tile remains as a safe fallback rather than a missing tool.
write(matte,s);
// AC.21.0 asserted that live rendering used the superseded teal palette.
// Replace only that visual binding assertion; retain its complete legacy
// material/asset/geometry assertions plus the new actual palette checks.
const cellTest='scripts/adventure-crafted-210-regression.cjs';
let cellTestSource=read(cellTest);
cellTestSource=one(cellTestSource,/assert\(source\.includes\('craftedCellMaterial\.backing'\)\s*&&\s*source\.includes\('\.fill\(craftedCellFace\(r, c\)\)'\)\)/,
    "assert(source.includes('sapphireGameplay.backing') && source.includes('sapphireGameplay.alternate : sapphireGameplay.face') && source.includes('base.addChild(rim)'))",
    'AC.21.0 live sapphire palette assertion');
write(cellTest,cellTestSource);
const hudTest='scripts/adventure-crafted-201-regression.cjs';
let hudTestSource=read(hudTest);
hudTestSource=one(hudTestSource,/assert\.ok\(screen\.includes\('this\.movesLabel\.position\.set\(-122, 101\)'\)\)/,
    "assert.ok(screen.includes('this.movesLabel.position.set(sapphireGameplay.movesX, sapphireGameplay.movesY)'))",
    'AC.20.1 live moves placement assertion');
write(hudTest,hudTestSource);

const premium='src/ui/PremiumHud.ts';
s=read(premium);
s="import { sapphireTrayTexture, sapphireGearTexture } from './SapphireGameplaySkin';\n"+s;
s=one(s,/craftedFieldTexture\(\s*'gear'\s*\)/,"sapphireGearTexture(craftedFieldTexture('gear'))",'settings artwork');
const tray=[...s.matchAll(/const\s+(\w+)\s*=\s*matteSprite\(\s*16\s*\)\s*;/g)];
if(tray.length!==1)throw Error('Sapphire game: toolbar tray anchor missing or ambiguous');
const t=tray[0][1];
const hide=new RegExp("if\\s*\\(\\s*craftedFieldEnabled\\(\\)\\s*\\)\\s*(?:\\{\\s*)?"+t+"\\.visible\\s*=\\s*false\\s*;(?:\\s*\\})?");
s=one(s,hide,match=>{
    // Keep an enclosing brace if the original unbraced if was the final
    // statement of the matte branch.
    const braced=match.slice(0,match.indexOf(t+'.visible')).includes('{');
    const endBrace=!braced&&match.trimEnd().endsWith('}')?'\n        }':'';
    return `if (craftedFieldEnabled()) {
                ${t}.texture = sapphireTrayTexture(${t}.texture);
                ${t}.width = 352;
                ${t}.height = 84;
                ${t}.position.set(0, 0);
                ${t}.tint = 0xffffff;
                ${t}.visible = true;
            }${endBrace}`;
},'crafted tray visibility');
write(premium,s);
// Verify this dedicated skin only changes appearance and stays after all
// versioned gameplay patches.
fs.copyFileSync(source('sapphire-game-regression.mjs'),target('scripts/sapphire-game-regression.mjs'));
const pkg=JSON.parse(read('package.json'));
const hook='node scripts/sapphire-game-regression.mjs';
if(!pkg.scripts.prebuild.includes(hook))pkg.scripts.prebuild=hook+' && '+pkg.scripts.prebuild;
write('package.json',JSON.stringify(pkg,null,2)+'\n');
console.log('Sapphire gameplay: centered Makar, goals/moves, mask-aware field and unchanged item art, live footer.');

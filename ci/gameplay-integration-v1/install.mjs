/* Keep the approved tool artwork, route it to the actual teleport action,
 * and isolate attempt/result callbacks from a later board or practice session. */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../puzzling-potions');
const marker='// MAKAR_GAMEPLAY_INTEGRATION_V1';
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
patch('src/screens/GameScreen.ts',(edit)=>{
 edit('private toolBusy = false;', 'private toolBusy = false;\n    private toolActionGeneration = 0;');
 edit(/public prepare\(\)\s*\{/, 'public prepare() {\n        ++this.toolActionGeneration;');
 edit(/public async hide\(\)\s*\{/, 'public async hide() {\n        ++this.toolActionGeneration;\n        this.finished = true;\n        this.toolBusy = false;\n        this.premium.interactiveChildren = false;\n        this.gameContainer.interactiveChildren = false;');
 edit(/const tool = this\.selectedTool;\s*if \(tool < 0\) return false;/,
 `const inventoryTool = this.selectedTool;
        if (inventoryTool < 0) return false;
        // Slot 3 retains its existing inventory and approved portal artwork.
        const tool = inventoryTool === 3 ? 7 : inventoryTool;`);
 edit(/(if \(this\.finished \|\| this\.portraitPaused \|\| this\.toolBusy \|\| !this\.match3\.actions\.canUseTool\(\)\) return true;)/,
 `$1
        if (!this.premium.hasTool(inventoryTool)) {
            this.selectedTool = -1;
            this.gloveOrigin = undefined;
            this.toolHighlight.clear();
            this.premium.select(-1);
            return true;
        }`);
 edit(/this\.toolBusy = true;\s*this\.premium\.closeTools\(\);\s*this\.premium\.interactiveChildren = false;/,
 `this.toolBusy = true;
        const generation = ++this.toolActionGeneration;
        const epoch = this.match3.board.getAnimationEpoch();
        const current = () => generation === this.toolActionGeneration && epoch === this.match3.board.getAnimationEpoch();
        this.premium.closeTools();
        this.premium.interactiveChildren = false;`);
 edit(/\.then\(\(used\)\s*=>\s*\{\s*if \(used\)\s*\{/,
 '.then((used) => {\n                if (current() && used) {');
 edit('this.premium.consume(tool);','this.premium.consume(inventoryTool);');
 edit(/\.finally\(\(\)\s*=>\s*\{\s*this\.toolBusy = false;/,
 `.catch((error) => {
                if (current()) console.warn('[Makar] Tool action interrupted', error);
            })
            .finally(() => {
                if (!current()) return;
                this.toolBusy = false;`);
 edit(/if \(won && !playtestActive\(\) && reward === undefined\)/,
 'const practice = this.attempt?.practice === true;\n        if (won && !practice && !playtestActive() && reward === undefined)');
 edit(/this\.attempt = undefined;\s*if \(won\)\s*\{\s*if \(playtestActive\(\)\)/,
 'this.attempt = undefined;\n        if (won && (!practice || playtestActive())) {\n            if (playtestActive())');
});
patch('src/ui/PremiumHud.ts',(edit)=>{
 edit("'Молоток', 'Арбалет', 'Пушка', 'Перчатка'", "'Кирка', 'Духовая трубка', 'Обелиск энергии', 'Телепорт'");
 edit("'Перчатка: две соседние фишки'","'Телепорт: две фишки или фишка и бонус'");
 edit("'Порталы: выбери две соседние фишки'","'Телепорт: две фишки или фишка и бонус'");
 edit("'Суперперчатка: любые две фишки'","'Телепорт: две фишки или фишка и бонус'");
 edit(/public consume\(index: number\)\s*\{\s*this\.inventory\[index\] = Math\.max\(0, this\.inventory\[index\] - 1\);/,
 `public hasTool(index: number): boolean {
        return Number.isInteger(index) && index >= 0 && index < this.inventory.length
            && Number.isFinite(this.inventory[index]) && this.inventory[index] > 0;
    }
    public consume(index: number): boolean {
        if (!this.hasTool(index)) return false;
        this.inventory[index] = Math.max(0, this.inventory[index] - 1);`);
 edit(/\/\* Local storage is optional\. \*\/\s*\}\s*\}\s*\}/,
 '/* Local storage is optional. */\n        }\n        return true;\n    }\n}');
});
patch('scripts/ac230-presentation-regression.cjs',(edit)=>{
 edit('premium:{menuOpen:false,hint:{}}','premium:{menuOpen:false,hint:{},hasTool:()=>true}');
 edit("check(!screen.gloveOrigin,'glove still excludes bonuses');", "check(key(screen.gloveOrigin)===key(s.from),'approved portal slot accepts a bonus');");
});
const pkgFile=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgFile,'utf8'));
for(const name of ['prebuild','test:build-output'])if(!pkg.scripts[name].includes('gameplay-integration-v1/regression'))pkg.scripts[name]='node ../ci/gameplay-integration-v1/regression.cjs && '+pkg.scripts[name];
fs.writeFileSync(pkgFile,JSON.stringify(pkg,null,2)+'\n');
console.log('Gameplay Integration 1.0: portal routing, inventory guard, practice completion and stale callbacks.');

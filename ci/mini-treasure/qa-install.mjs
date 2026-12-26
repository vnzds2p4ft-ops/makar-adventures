// Test menu extension must run after all historical, checksum-verified overlays.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../puzzling-potions');
const file=path.join(root,'src/match3/DevelopmentPlaytest.ts');
let src=fs.readFileSync(file,'utf8');
const anchor=/\bdialog\.append\(\s*btn\(\s*['"]Закрыть['"]\s*,\s*close\s*\)\s*\)/g;
if(!src.includes('qa-treasure')){
 if([...src.matchAll(anchor)].length!==1)throw Error('Treasure QA: expected one playtest dialog mount');
 src=src.replace(anchor,(closeAction)=>`const treasureSection = document.createElement('div');
    const treasureLabel = document.createElement('label');
    treasureLabel.htmlFor = 'qa-treasure';
    treasureLabel.textContent = 'Тайники Атлантиды';
    const treasure = document.createElement('select');
    treasure.id = 'qa-treasure';
    treasure.style.cssText = controls;
    for (let n = 5; n <= 200; n += 5) {
        const option = document.createElement('option');
        option.value = String(n);
        option.textContent = 'Тайник ' + n / 5 + ' · ' + (n % 15 === 0 ? 15 : 10) + ' монет';
        treasure.append(option);
    }
    treasure.value = String(Math.max(5, Math.min(200, Math.ceil(initial / 5) * 5)));
    let treasureOpening = false;
    const treasureButton = btn('Проверить тайник с замками', () => {
        if (treasureOpening || !playtestAvailable()) return;
        treasureOpening = true;
        void import('../ui/TreasureView').then(({ openTreasureDialog }) => {
            openTreasureDialog({
                level: Number(treasure.value),
                preview: true,
                claim: () => undefined,
                complete: () => {},
            });
            dialog.close();
        }).catch(() => {
            status.textContent = 'Не удалось открыть тайник. Попробуй ещё раз.';
        }).finally(() => { treasureOpening = false; });
    }, true);
    treasureSection.append(treasureLabel, treasure, treasureButton);
    dialog.append(treasureSection);
    ${closeAction}`);
 fs.writeFileSync(file,src);
}
const regression=path.join(root,'scripts/playtest-522-regression.cjs');
if(fs.existsSync(regression)){
 let test=fs.readFileSync(regression,'utf8');
 if(!test.includes('Treasure QA preview isolation')){
  test+="\n// Treasure QA preview isolation: never claim into the real wallet.\n{const qa=fs.readFileSync('src/match3/DevelopmentPlaytest.ts','utf8');assert(qa.includes('qa-treasure')&&/preview\\s*:\\s*true/.test(qa));assert(!qa.includes('claimMiniTreasure'));}\n";
  fs.writeFileSync(regression,test);
 }
}
console.log('Treasure QA: 40 isolated rooms appended after all historical releases.');

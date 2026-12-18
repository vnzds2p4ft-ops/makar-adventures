import fs from 'node:fs';
import path from 'node:path';

const root = 'puzzling-potions';
const file = path.join(root, 'src/screens/GameScreen.ts');
const atlas = path.join(root, 'raw-assets/game{m}/game-atlas{tps}');
const win = 'visual-harmony-result-win';
const loss = 'visual-harmony-result-loss';
for (const name of [win, loss]) {
    const png = fs.readFileSync(path.join(atlas, name + '.png'));
    if (png.readUInt32BE(0) !== 0x89504e47 || png.readUInt32BE(16) < 1 || png.readUInt32BE(20) < 1) throw Error('Invalid emotion PNG: ' + name);
}
let source = fs.readFileSync(file, 'utf8');
if (source.includes(win) && source.includes(loss)) {
    console.log('Visual Harmony 1.6 already applied');
} else {
    const replaceOnce = (value, before, after) => {
        if (value.split(before).length !== 2) throw Error('Visual Harmony 1.6 anchor mismatch: ' + before);
        return value.replace(before, after);
    };
    source = replaceOnce(source,
        "frameName('victory',Math.min(12,1+Math.floor(this.victoryElapsed/clips.victory)))",
        "'" + win + "'");
    // Keep existing victory bounce, sparkles, timing and other worlds' poses.
    source = replaceOnce(source,
        "this.resultFace.texture=Texture.from(frameName('sadness',frame));",
        "this.resultFace.texture=Texture.from('" + loss + "');");
    // Only defeat uses the approved full-body image; no-lives dialog remains unchanged.
    const marker = 'private declineExtraMoves()';
    if (source.split(marker).length !== 2) throw Error('Visual Harmony defeat method missing');
    const [prefix, tail] = source.split(marker);
    let defeat = replaceOnce(tail,
        "this.world==='atlantis'?frameName('sadness',1):'premium64-portrait-'+this.world",
        "this.world==='atlantis'?'" + loss + "':'premium64-portrait-'+this.world");
    defeat = replaceOnce(defeat,
        'Math.min(99 / this.resultFace.texture.width, 106 / this.resultFace.texture.height)',
        'Math.min(99 / this.resultFace.texture.width, (this.world === \'atlantis\' ? 138 : 106) / this.resultFace.texture.height)');
    source = prefix + marker + defeat;
    fs.writeFileSync(file, source);
    console.log('Visual Harmony 1.6: approved Atlantis win/loss poses installed');
}

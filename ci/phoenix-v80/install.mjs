// Makar's Adventures — folded Phoenix V80 in the existing AC.25.01B atlas pipeline.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../puzzling-potions');
const digest = data => createHash('sha256').update(data).digest('hex');
const manifest = JSON.parse(fs.readFileSync(path.join(here, 'manifest.json'), 'utf8'));
const assets = path.join(root, 'public/adventure-crafted/bonuses');
const oldHashes = {
    coral: '4b3d740a218d3d14f7cfef61e1e031e8fe59c1fcb2fb9a6ace31725c9aeb7ba0',
    aqua: 'f88ed7b3eaa529ee2fedaf5983b5e25c2f1359eb94e264b83236bf821639aee7',
};
for (const v of ['coral', 'aqua']) {
    const m = manifest[v];
    const file = 'rigid-phoenix-' + v + '-v80.webp';
    const original = path.join(assets, 'rigid-phoenix-' + v + '-2501b.webp');
    if (m.file !== file || m.frames !== 96 || m.width !== 1392 || m.height !== 928 ||
        m.frameSize !== 112 || m.stride !== 116 || digest(fs.readFileSync(original)) !== oldHashes[v])
        throw Error('Phoenix V80 original atlas contract mismatch: ' + v);
    const bytes = fs.readFileSync(path.join(here, file));
    if (bytes.length !== m.bytes || bytes.length >= 650000 || digest(bytes) !== m.sha256)
        throw Error('Phoenix V80 damaged atlas: ' + v);
    fs.writeFileSync(path.join(assets, file), bytes);
}
const file = path.join(root, 'src/ui/BonusArt214.ts');
let src = fs.readFileSync(file, 'utf8');
const before = `            await Assets.load({
                alias: key,
                src: new URL('adventure-crafted/bonuses/rigid-' + model + '-2501b.webp', document.baseURI).href,
            });
            const source = Texture.from(key).source;`;
const after = `            // V80: preserve the exact 96-view layout and existing texture aliases.
            const originalFile = 'rigid-' + model + '-2501b.webp';
            const isPhoenixV80 = model === 'phoenix-coral' || model === 'phoenix-aqua';
            const modelFile = isPhoenixV80 ? 'rigid-' + model + '-v80.webp' : originalFile;
            let sourceKey = key;
            try {
                await Assets.load({
                    alias: key,
                    src: new URL('adventure-crafted/bonuses/' + modelFile, document.baseURI).href,
                });
            } catch (error) {
                if (!isPhoenixV80) throw error;
                // Keep the previous folded artwork available if a preview atlas is unavailable.
                sourceKey = key + '-legacy';
                await Assets.load({
                    alias: sourceKey,
                    src: new URL('adventure-crafted/bonuses/' + originalFile, document.baseURI).href,
                });
            }
            const source = Texture.from(sourceKey).source;`;
if (!src.includes(after)) {
    if (src.split(before).length !== 2) throw Error('Phoenix V80 registration anchor mismatch');
    src = src.replace(before, after);
    fs.writeFileSync(file, src);
}
const script = 'scripts/phoenix-v80-regression.mjs';
fs.copyFileSync(path.join(here, 'verify.mjs'), path.join(root, script));
fs.copyFileSync(path.join(here, 'manifest.json'), path.join(root, 'scripts/phoenix-v80-manifest.json'));
const packageFile = path.join(root, 'package.json');
const pkg = JSON.parse(fs.readFileSync(packageFile, 'utf8'));
for (const [key, cmd] of [['prebuild', 'node ' + script], ['test:build-output', 'node ' + script + ' --dist']]) {
    if (typeof pkg.scripts?.[key] !== 'string') throw Error('Phoenix V80 missing ' + key + ' contract');
    if (!pkg.scripts[key].includes(cmd)) pkg.scripts[key] = cmd + ' && ' + pkg.scripts[key];
}
fs.writeFileSync(packageFile, JSON.stringify(pkg, null, 2) + '\n');
console.log('Phoenix V80: two verified 96-view transparent atlases; only the folded Phoenix registration is updated.');

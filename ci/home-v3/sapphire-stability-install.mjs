// Last-pass stability and fit corrections, after all existing gameplay overlays.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,'../../puzzling-potions');
const read=n=>fs.readFileSync(path.join(root,n),'utf8');
const write=(n,s)=>fs.writeFileSync(path.join(root,n),s);
function one(s,pattern,change,label){
    const found=[...s.matchAll(new RegExp(pattern.source,pattern.flags.includes('g')?pattern.flags:pattern.flags+'g'))];
    if(found.length!==1)throw Error('Sapphire stability: expected one '+label+', got '+found.length);
    return s.replace(pattern,change);
}
const nav='src/utils/navigation.ts';
let s=read(nav);
s=one(s,/private recoveryReason\?: 'renderer' \| 'transition';/,
    "private recoveryReason?: 'waiting' | 'renderer' | 'transition';\n    private recoveryActionTimer?: ReturnType<typeof setTimeout>;",'recovery state');
s=one(s,/    private showRecovery\([\s\S]*?(?=    private clearRecovery\(\))/, `    private showRecovery(message: string, reason: 'waiting' | 'renderer' | 'transition' = 'transition', allowReturn = true) {
        if (typeof document === 'undefined' || !document.body) return;
        // A slow connection is not an error. Never let a pending timer obscure a real fault.
        if (reason === 'waiting' && this.recoveryReason && this.recoveryReason !== 'waiting') return;
        this.recoveryPanel?.remove();
        this.recoveryReason = reason;
        const waiting = reason === 'waiting';
        const panel = document.createElement('div');
        panel.setAttribute('role', waiting ? 'status' : 'alert');
        panel.setAttribute('aria-live', waiting ? 'polite' : 'assertive');
        panel.style.cssText = waiting
            ? 'position:fixed;top:max(70px,calc(env(safe-area-inset-top) + 16px));left:50%;transform:translateX(-50%);width:min(86vw,350px);z-index:2147483647;display:flex;flex-direction:column;align-items:center;gap:7px;padding:12px 15px;box-sizing:border-box;border:1px solid #9ab9c8;border-radius:17px;background:linear-gradient(165deg,#517b96f5,#244a65f5);box-shadow:0 4px 14px #142c4780;color:#fff4dc;text-align:center;pointer-events:none'
            : 'position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;box-sizing:border-box;background:radial-gradient(ellipse at 50% 32%,#497a96f5,#254c68f7 54%,#16344ffb);color:#fff4dc;text-align:center;gap:14px';
        panel.style.fontFamily = '"Makar Sapphire Soft", "Arial Rounded MT Bold", system-ui, sans-serif';
        const title = document.createElement('strong');
        title.style.cssText = 'font-size:' + (waiting ? '17px' : '25px') + ';font-weight:900;text-shadow:0 2px 2px #17394f;';
        title.textContent = waiting ? 'Продолжаем загрузку…' : reason === 'renderer' ? 'Восстанавливаем графику' : 'Не удалось загрузить экран';
        const detail = document.createElement('p');
        detail.textContent = message;
        detail.style.cssText = 'margin:0;max-width:340px;font-size:' + (waiting?'13px':'16px') + ';font-weight:700;line-height:1.4;color:#edf1f1';
        const button = document.createElement('button');
        button.textContent = 'Вернуться на главную';
        button.hidden = !allowReturn;
        button.style.cssText =
            'padding:12px 18px;border:1px solid #b4cfb3;border-radius:13px;background:linear-gradient(#80ae65,#527940);box-shadow:0 3px 5px #17394f88,inset 0 1px 1px #d5e5b9;color:#fff9e8;font:inherit;font-weight:900;pointer-events:auto;min-height:44px';
        button.onclick = () => {
            // A user-initiated return only. Do not restart or settle an attempt automatically.
            window.location.assign(new URL('.', document.baseURI).href);
        };
        panel.append(title, detail, button);
        document.body.appendChild(panel);
        this.recoveryPanel = panel;
    }
`,'recovery UI');
s=one(s,/if \(!this\.screenTransition && this\.recoveryReason === 'renderer'\) this\.clearRecovery\(\);/,
    "if (this.recoveryReason === 'renderer') this.clearRecovery();",'renderer restored during route');
s=one(s,/        if \(this\.screenTransition\) return this\.screenTransition;\s*\n        const task/,
    '        if (this.screenTransition) return this.screenTransition;\n        if (!this.rendererLost) this.clearRecovery();\n        const task','new route clears stale recovery');
s=one(s,/        \/\/ Don't race or cancel settlement\.[\s\S]*?        \}, 12000\);/, `        // Initial load and hidden-page recovery can legitimately take longer than 12s.
        // Keep the current single flight and only add a small, non-blocking status.
        // A longer wait offers a manual escape, never a false fatal screen.
        this.transitionTimer = setTimeout(() => {
            if (this.screenTransition === task && !this.rendererLost)
                this.showRecovery('Ещё немного, готовим игру.', 'waiting', false);
        }, 12000);
        this.recoveryActionTimer = setTimeout(() => {
            if (this.screenTransition === task && !this.rendererLost)
                this.showRecovery('Загрузка занимает больше времени. Можно продолжить ждать или вернуться.', 'waiting');
        }, 35000);`,'slow-route watchdog');
s=one(s,/            this\.transitionTimer = undefined;/,
    '            this.transitionTimer = undefined;\n            clearTimeout(this.recoveryActionTimer);\n            this.recoveryActionTimer = undefined;','watchdog cleanup');
s=one(s,/        const existing = this\.currentScreen;/,
    '        const existing = this.currentScreen;\n        const priorVisible = existing?.visible;','previous screen visibility');
s=one(s,/            if \(overlay\) document\.body\.appendChild\(overlay\);/,
    `            if (overlay) {
                document.body.appendChild(overlay);
                // The opaque loading cover owns presentation until the new scene is ready.
                // Do not render the old canvas underneath while decoding new assets.
                if (existing) existing.visible = false;
            }`,'skip covered old-screen rendering');
s=one(s,/        \} finally \{\s*\n            disposeOverlay\(\);\s*\n        \}/,
    `        } finally {
            disposeOverlay();
            // An asset rejection leaves the old route in place. Restore its exact
            // visibility; never reattach or redraw a destroyed screen.
            if (existing && this.currentScreen === existing && priorVisible !== undefined)
                existing.visible = priorVisible;
        }`,'restore previous visibility after failed transition');
s=one(s,/                    await loadBundles\(ctor\.assetBundles\);/,
    `                    try {
                        await loadBundles(ctor.assetBundles);
                    } catch (error) {
                        // Only retry the failed asset request, before hiding the old screen
                        // or creating the next one. Failed bundle promises are evicted by assets.ts.
                        // Never retry a constructor, hide, settlement or show animation.
                        if (this.rendererLost) throw error;
                        console.warn('[Navigation] Asset request interrupted; retrying once', error);
                        await loadBundles(ctor.assetBundles);
                    }`,'single transient asset retry');
s=one(s,/                              disposeOverlay\(\);\s*\n\s*if \(!existing\) window\.dispatchEvent/,
    `                              disposeOverlay();
                              // Ready artwork should not be covered by a waiting status during entry animation.
                              if (this.recoveryReason === 'waiting') this.clearRecovery();
                              clearTimeout(this.transitionTimer);
                              clearTimeout(this.recoveryActionTimer);
                              if (!existing) window.dispatchEvent`,'ready-scene watchdog dismissal');
write(nav,s);

// Existing animated portrait: the bottom mask must share the sapphire medallion geometry.
const portrait='src/ui/PremiumMatteGameplay.ts';
s=read(portrait);
s=one(s,/new Graphics\(\)\.rect\(-54, -75, 108, 104\)\.fill\(0xffffff\)\.ellipse\(-3\.3, 5\.5, 38\.5, 38\)\.fill\(0xffffff\)/,
    `new Graphics()
                  .rect(-54, -75, 108, sapphireGameplay.portraitClipCenter + 75).fill(0xffffff)
                  .circle(0, sapphireGameplay.portraitClipCenter, sapphireGameplay.portraitClipRadius).fill(0xffffff)`,
    'portrait lower circular mask');
write(portrait,s);
// AC.20.1 previously asserted the old smaller, offset oval literally.
// Verify the new live circular mask and retain the existing pose/haptics assertions.
const priorTest='scripts/adventure-crafted-201-regression.cjs';
let prior=read(priorTest);
prior=one(prior,/assert\.ok\(portrait\.includes\('ellipse\(-3\.3, 5\.5, 38\.5, 38\)'\)\)/,
    "assert.ok(portrait.includes('.circle(0, sapphireGameplay.portraitClipCenter, sapphireGameplay.portraitClipRadius)'))",'AC.20.1 portrait mask assertion');
write(priorTest,prior);

const hud='src/screens/GameScreen.ts';
s=read(hud);
s=one(s,/this\.portrait\.scale\.set\(0\.93\);/,'this.portrait.scale.set(sapphireGameplay.portraitScale);','shared portrait scale');
write(hud,s);
const premium='src/ui/PremiumHud.ts';
s=read(premium);
s=one(s,/^(import \{ sapphireTrayTexture, sapphireGearTexture \} from '\.\/SapphireGameplaySkin';)$/m,
    "$1\nimport { sapphireGameplay } from './SapphireGameplayArt';",'toolbar geometry import');
s=one(s,/(sapphireGearTexture\(craftedFieldTexture\('gear'\)\);[\s\S]{0,240}?matteFit\([\w.$]+,\s*)53,\s*53\)/,
    '$1sapphireGameplay.gearDiameter, sapphireGameplay.gearDiameter)','settings art fit');
s=one(s,/(this\.craftedCancel\s*=\s*[\w.]+\(\s*['"]cancel['"],\s*)53,\s*53\)/,
    '$1sapphireGameplay.gearDiameter, sapphireGameplay.gearDiameter)','settings close art fit');
// Keep the original 54x54 tap target and submenu geometry.
write(premium,s);

// Regression executes the live navigation class with mocked rendering and fake time.
fs.copyFileSync(path.join(here,'source/sapphire-stability-regression.cjs'),path.join(root,'scripts/sapphire-stability-regression.cjs'));
const pkg=JSON.parse(read('package.json'));
const hook='node scripts/sapphire-stability-regression.cjs';
if(!pkg.scripts.prebuild.includes(hook))pkg.scripts.prebuild=hook+' && '+pkg.scripts.prebuild;
write('package.json',JSON.stringify(pkg,null,2)+'\n');
console.log('Sapphire stability: slow-load status, single asset retry, recovery theme, registered portrait rim and compact settings.');

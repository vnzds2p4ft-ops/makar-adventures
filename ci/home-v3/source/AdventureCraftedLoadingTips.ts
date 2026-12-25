// Sapphire internal loading tips. All illustrated pieces reference the public
// textures installed by the active board art pipeline; no baked tutorial art.
type Chip = 'leaf' | 'strawberry' | 'banana' | 'diamond';
type Bonus = 'spear-horizontal' | 'spear-vertical' | 'bomb' | 'tnt' | 'sphere' | 'phoenix-coral' | 'phoenix-aqua';
type Effect = 'cross' | 'wide-cross' | 'all' | 'convert' | 'target';
type Formation = { title: string; caption: string; chip: Chip; rows: readonly string[]; result: Bonus; engineBonus: string };
type Combination = { title: string; caption: string; pair: readonly [Bonus, Bonus]; effect: Effect };
export const sapphireRecipes: readonly (Formation | Combination)[] = [
    { title: 'Копьё', caption: 'Четыре одинаковые фишки в ряд', chip: 'leaf', rows: ['1111'], result: 'spear-horizontal', engineBonus: 'special-row' },
    { title: 'Копьё', caption: 'Четыре одинаковые фишки в колонку', chip: 'diamond', rows: ['1','1','1','1'], result: 'spear-vertical', engineBonus: 'special-column' },
    { title: 'Бомба', caption: 'Пять одинаковых фишек крестом', chip: 'strawberry', rows: ['010','111','010'], result: 'bomb', engineBonus: 'special-blast' },
    { title: 'TNT', caption: 'Шесть одинаковых фишек буквой Т', chip: 'banana', rows: ['111','010','010','010'], result: 'tnt', engineBonus: 'special-tnt' },
    { title: 'Космическая сфера', caption: 'Пять одинаковых фишек в ряд', chip: 'diamond', rows: ['11111'], result: 'sphere', engineBonus: 'special-colour' },
    { title: 'Солнечный вестник', caption: 'Четыре одинаковые фишки квадратом', chip: 'strawberry', rows: ['11','11'], result: 'phoenix-coral', engineBonus: 'special-snitch-green' },
    { title: 'Солнечный вестник', caption: 'Шесть одинаковых фишек прямоугольником', chip: 'leaf', rows: ['111','111'], result: 'phoenix-aqua', engineBonus: 'special-snitch-gold' },
    { title: 'Два копья', caption: 'Удар по горизонтали и вертикали', pair: ['spear-horizontal','spear-vertical'], effect: 'cross' },
    { title: 'Копьё и бомба', caption: 'Усиленный удар по линиям', pair: ['spear-horizontal','bomb'], effect: 'wide-cross' },
    { title: 'Две сферы', caption: 'Очищают игровое поле', pair: ['sphere','sphere'], effect: 'all' },
    { title: 'Сфера и бомба', caption: 'Превращают выбранный цвет в бонусы', pair: ['sphere','bomb'], effect: 'convert' },
    { title: 'Вестник и копьё', caption: 'Переносит бонус к цели', pair: ['phoenix-coral','spear-horizontal'], effect: 'target' },
];
export const craftedLoadingTips = sapphireRecipes.map((r) => [r.title, r.caption] as const);
export function craftedLoadingTipIndex(index: number) {
    return Number.isFinite(index) ? ((Math.trunc(index) % sapphireRecipes.length) + sapphireRecipes.length) % sapphireRecipes.length : 0;
}
// Retained for layout consumers; current artwork adapts to the physical viewport.
export function craftedLoadingFrame(width: number, height: number) {
    const w = Math.min(Math.max(0, width), Math.max(0, height) * 9 / 16);
    const h = w * 16 / 9;
    return { width: w, height: h, x: (width - w) / 2, y: (height - h) / 2 };
}
const root = 'adventure-crafted/';
export const sapphireTipArt: Record<Chip | Bonus, { file: string; tile?: number; stride?: number }> = {
    leaf: { file: root + 'field/tile-leaf.webp' },
    strawberry: { file: root + 'field/tile-strawberry.webp' },
    banana: { file: root + 'field/tile-banana.webp' },
    diamond: { file: root + 'field/tile-diamond.webp' },
    'spear-horizontal': { file: root + 'bonuses/rigid-spear-horizontal-2501b.webp', tile: 112, stride: 116 },
    'spear-vertical': { file: root + 'bonuses/rigid-spear-vertical-2501b.webp', tile: 112, stride: 116 },
    bomb: { file: root + 'bonuses/bomb-orbit-2501.webp', tile: 128, stride: 132 },
    tnt: { file: root + 'bonuses/rigid-tnt-2501b.webp', tile: 112, stride: 116 },
    sphere: { file: root + 'bonuses/rigid-sphere-2501b.webp', tile: 112, stride: 116 },
    'phoenix-coral': { file: root + 'bonuses/rigid-phoenix-coral-2501b.webp', tile: 112, stride: 116 },
    'phoenix-aqua': { file: root + 'bonuses/rigid-phoenix-aqua-2501b.webp', tile: 112, stride: 116 },
};
const create = (tag: string, style: string, label?: string) => {
    const element = document.createElement(tag);
    element.style.cssText = style;
    if (label) element.textContent = label;
    return element;
};
function art(name: Chip | Bonus) {
    const asset = sapphireTipArt[name];
    const element = create('span', 'display:block;width:100%;height:100%;aspect-ratio:1;background-repeat:no-repeat;flex:none;');
    element.setAttribute('data-tip-art', name);
    const url = new URL(asset.file, document.baseURI).href;
    // Same frame 0 and padded 12 x 8 atlas geometry as BonusArt214.
    element.style.cssText += 'background-image:url("' + url + '");';
    if (asset.tile && asset.stride) {
        const width = 12 * asset.stride, height = 8 * asset.stride, tile = asset.tile;
        element.style.cssText += 'background-size:' + (width / tile * 100) + '% ' + (height / tile * 100) + '%;background-position:' + (2 / (width - tile) * 100) + '% ' + (2 / (height - tile) * 100) + '%;';
    } else element.style.cssText += 'background-size:contain;background-position:center;';
    return element;
}
const tileStyle = 'aspect-ratio:1;min-width:0;min-height:0;border:1px solid #7198af66;border-radius:18%;background:linear-gradient(160deg,#31576e,#203c54);box-shadow:inset 0 1px 2px #172c46ab,0 2px 3px #142d4670;box-sizing:border-box;display:flex;align-items:center;justify-content:center;overflow:hidden;';
function renderFormation(recipe: Formation) {
    const cols = Math.max(...recipe.rows.map(r => r.length));
    const n = Math.max(cols, recipe.rows.length);
    const board = create('div', 'display:grid;grid-template-columns:repeat(' + cols + ',1fr);grid-template-rows:repeat(' + recipe.rows.length + ',1fr);gap:clamp(3px,1vw,7px);width:min(100%,' + (cols * 78) + 'px,' + (cols / n * 34) + 'dvh);aspect-ratio:' + cols + '/' + recipe.rows.length + ';max-height:100%;');
    for (const row of recipe.rows) for (const cell of row) {
        const tile = create('div', cell === '1' ? tileStyle : 'aspect-ratio:1;');
        if (cell === '1') tile.appendChild(art(recipe.chip));
        board.appendChild(tile);
    }
    return board;
}
function renderPair(recipe: Combination) {
    const pair = create('div', 'display:flex;align-items:center;justify-content:center;gap:clamp(9px,4vw,20px);width:100%;height:100%;');
    for (const [i, name] of recipe.pair.entries()) {
        if (i) pair.appendChild(create('span', 'color:#eaf4f8;font-size:clamp(24px,7vw,36px);font-weight:800;', '+'));
        const cell = create('div', tileStyle + 'width:min(27vw,116px,20dvh);');
        cell.appendChild(art(name));
        pair.appendChild(cell);
    }
    return pair;
}
function renderEffect(effect: Effect) {
    const board = create('div', 'display:grid;grid-template-columns:repeat(5,1fr);grid-template-rows:repeat(5,1fr);gap:3px;width:min(62vw,202px,22dvh);aspect-ratio:1;');
    for (let row = 0; row < 5; row++) for (let col = 0; col < 5; col++) {
        const converted = effect === 'convert' && (row + col * 2) % 3 === 0;
        const hit = effect === 'all' || effect === 'cross' && (row === 2 || col === 2) ||
            effect === 'wide-cross' && (Math.abs(row - 2) <= 1 || Math.abs(col - 2) <= 1) ||
            effect === 'target' && row === 2;
        const cell = create('div', tileStyle + (hit ? 'background:linear-gradient(#b8dce5,#5fa7c2);border-color:#e4f5fa;box-shadow:0 0 5px #a8deec70;' : ''));
        if (converted) cell.appendChild(art('bomb'));
        if (effect === 'target' && row === 2 && col === 2) cell.appendChild(art('spear-horizontal'));
        board.appendChild(cell);
    }
    return board;
}
export function createCraftedLoadingOverlay(index: number) {
    if (typeof document === 'undefined' || typeof window === 'undefined' ||
        !(window as Window & { makarAdventureCraftedPreview?: boolean }).makarAdventureCraftedPreview) return;
    const recipe = sapphireRecipes[craftedLoadingTipIndex(index)];
    const overlay = create('div', 'position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;overflow:hidden;box-sizing:border-box;background:radial-gradient(ellipse at 50% 44%,#507f9a 0%,#365f7c 42%,#254862 72%,#19334f 100%);color:#fff7e6;text-align:center;font-family:system-ui,sans-serif;');
    overlay.setAttribute('role', 'status');
    overlay.setAttribute('aria-label', recipe.title + '. ' + recipe.caption + '. Загрузка');
    overlay.setAttribute('data-sapphire-tips', 'v1');
    // Same satin sapphire chrome as the HUD; the content is a live, scalable layout.
    const frame = create('div', 'box-sizing:border-box;width:min(100%,540px);height:100%;padding:calc(env(safe-area-inset-top,0px) + 16px) clamp(14px,6vw,32px) calc(env(safe-area-inset-bottom,0px) + 18px);display:grid;grid-template-rows:minmax(0,1fr) minmax(0,2.1fr) minmax(0,.5fr) minmax(0,1.55fr) minmax(0,.75fr) minmax(0,.9fr);align-items:center;justify-items:center;gap:clamp(3px,1.15dvh,10px);');
    const heading = create('div', 'font-size:clamp(20px,6vw,34px);font-weight:850;line-height:1.12;color:#fff7e6;text-shadow:0 2px 1px #1b354e,0 4px 7px #182f4780;', recipe.title);
    const example = create('div', 'display:flex;align-items:center;justify-content:center;width:100%;height:100%;min-height:0;');
    example.appendChild('rows' in recipe ? renderFormation(recipe) : renderPair(recipe));
    const arrow = create('div', 'font-size:clamp(22px,6vw,38px);line-height:1;font-weight:900;color:#bbdfeb;text-shadow:0 2px 3px #19334f;', '⌄');
    arrow.setAttribute('aria-hidden', 'true');
    const result = create('div', 'display:flex;align-items:center;justify-content:center;height:100%;width:100%;min-height:0;');
    if ('rows' in recipe) {
        const icon = create('div', 'width:min(44vw,174px,23dvh);aspect-ratio:1;');
        icon.appendChild(art(recipe.result));
        result.appendChild(icon);
    } else result.appendChild(renderEffect(recipe.effect));
    const caption = create('div', 'max-width:100%;font-size:clamp(13px,3.8vw,20px);line-height:1.2;font-weight:700;color:#eaf4f6;text-shadow:0 1px 2px #1b354e;', recipe.caption);
    const progress = create('div', 'width:min(70%,290px);display:flex;flex-direction:column;align-items:center;gap:8px;');
    progress.appendChild(create('div', 'font-size:clamp(14px,4vw,21px);font-weight:750;text-shadow:0 2px 2px #19334f;', 'Загрузка…'));
    const track = create('div', 'width:100%;height:10px;box-sizing:border-box;padding:1px;border:1px solid #a1becd;border-radius:999px;background:linear-gradient(#19334f,#294f68);box-shadow:inset 0 1px 3px #152e4799,0 2px 4px #132d467d;overflow:hidden;');
    const light = create('div', 'width:38%;height:100%;border-radius:999px;background:linear-gradient(#a6d2dc,#76b5cd 26%,#5098b4 78%,#407c9c);box-shadow:inset 0 1px 1px #d3e9ed80;');
    track.appendChild(light);
    progress.appendChild(track);
    frame.append(heading, example, arrow, result, caption, progress);
    overlay.appendChild(frame);
    let animation: Animation | undefined;
    if (!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)
        animation = light.animate?.([{ transform: 'translateX(-100%)' }, { transform: 'translateX(270%)' }], { duration: 950, iterations: Infinity, easing: 'ease-in-out' });
    let disposed = false;
    return { element: overlay, dispose: () => { if (disposed) return; disposed = true; animation?.cancel(); overlay.remove(); } };
}

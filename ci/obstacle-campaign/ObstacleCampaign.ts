/** Chapter-independent progression of production V2 obstacles.
 * The tested mechanics and art are shared with QA; campaign goals, moves and layouts are not QA presets. */
import { obstaclePreview, type ObstaclePreviewMode } from './ObstaclePreview2509';
import { fieldColors, fieldChipForColor, type FieldObstacle, type FieldDirection } from './ObstacleField2508';

type Intro = readonly [ObstaclePreviewMode, string];
const groups: readonly { lessons: readonly Intro[]; mixed: ObstaclePreviewMode }[] = [
    { lessons: [
        ['crate', 'Собирай фишки рядом с ящиком или используй бонусы. У больших ящиков несколько слоёв.'],
        ['water', 'Собирай комбинации на воде. Чтобы покрыть больше клеток, распространяй её по соседним фишкам.'],
        ['moss', 'Собирай фишки прямо на мху, чтобы очистить все его слои.'],
        ['ice', 'Собирай комбинации прямо на замёрзших фишках или попадай по ним бонусом.'],
        ['altar', 'Заряжай алтарь комбинациями рядом с ним. Три попадания дают одну награду цели.'],
    ], mixed: 'mixed' },
    { lessons: [
        ['chest', 'Собирай фишки цвета самоцвета рядом с сундуком или попадай по нему бонусами.'],
        ['amphora', 'Разбивай печати на амфорах комбинациями рядом или бонусами.'],
        ['crystal', 'Заряжай кристалл комбинациями указанного цвета рядом с ним.'],
        ['sand', 'Собирай фишки на песке, чтобы снять его слои.'],
    ], mixed: 'mixed2' },
    { lessons: [
        ['idol', 'Три комбинации рядом с идолом запускают его луч. Следи за направлением!'],
        ['egg', 'Собирай фишки рядом с яйцом, чтобы постепенно расколоть скорлупу.'],
        ['turtle', 'Черепашки перемещаются по полю. Собирай комбинации рядом с ними или направляй бонусы.'],
        ['coconut', 'Разбей кокосы комбинациями рядом или попаданиями бонусов.'],
    ], mixed: 'mixed3' },
    { lessons: [
        ['trap', 'Ловушки задерживают бонусы. Освобождай клетки комбинациями рядом.'],
        ['frost', 'Морозный тотем замораживает отмеченные клетки. Попадания рядом или бонусы его ослабляют.'],
        ['vortex', 'Песчаная воронка поглощает фишки на отмеченных клетках. Убирай её комбинациями рядом.'],
        ['pearl', 'Разбивай раковины комбинациями рядом или бонусами, чтобы получить жемчуг.'],
    ], mixed: 'mixed4' },
    { lessons: [
        ['parrot', 'Корми попугая комбинациями фишек того цвета, который он просит.'],
        ['seeds', 'Выращивай семена комбинациями рядом, затем собирай фишки прямо на выросшем растении.'],
        ['statue', 'Снимай слои статуи комбинациями рядом или прямыми попаданиями бонусов.'],
        ['heart', 'Собери комбинацию на каждой из трёх отмеченных рун, чтобы активировать сердце.'],
    ], mixed: 'mixed5' },
    { lessons: [
        ['disc', 'Комбинации рядом и бонусы поворачивают диск. Сделай нужное число поворотов.'],
        ['mushrooms', 'Собирай фишки прямо на грибах, чтобы убрать все слои.'],
        ['cage', 'Освободи динозавра, разбивая клетку комбинациями рядом или бонусами.'],
        ['wind', 'Три комбинации рядом с тотемом запускают поток ветра по стрелке.'],
    ], mixed: 'mixed6' },
    { lessons: [
        ['seeker', 'Заряди птицу тремя комбинациями рядом. Она полетит к подходящей цели и поможет её собрать.'],
        ['storm', 'Попадай по грозовому кристаллу настоящими бонусами. После трёх зарядов он выпускает молнию.'],
        ['shock', 'Заряди ударный тотем тремя комбинациями рядом, чтобы создать ударную волну.'],
        ['treasury', 'Собирай фишки на трёх ключах одной сокровищницы, чтобы открыть её.'],
    ], mixed: 'mixed7' },
    { lessons: [
        ['vine', 'Выращивай лиану комбинациями рядом, затем собери фишки на созревших плодах.'],
        ['sarcophagus', 'Саркофаг открывается только от прямых попаданий бонусов.'],
        ['golem', 'Снимай броню голема комбинациями рядом и попаданиями бонусов.'],
        ['guardian', 'Ледяной страж замораживает соседние фишки. Удары по стражу освобождают лёд.'],
    ], mixed: 'mixed8' },
    { lessons: [
        ['runes', 'Собери комбинации на обеих рунах с одинаковым символом, чтобы закрыть пару.'],
        ['chains', 'Разрывай звенья комбинациями рядом или прямым попаданием бонуса.'],
        ['worm', 'Червь передвигается по песку. Убирай его комбинациями рядом или бонусами.'],
        ['lightning', 'Заряжай шар молний комбинациями рядом. Каждый третий заряд даёт разряд.'],
    ], mixed: 'mixed9' },
    { lessons: [
        ['magma', 'Собирай фишки прямо на магме или попадай по ней бонусом, чтобы снять слои.'],
        ['regeneration', 'Кристалл восстанавливает слои, если долго не получает попаданий. Действуй подряд.'],
        ['sandamphora', 'Сначала разбей амфору комбинациями рядом или бонусом, затем собери фишки на открывшемся песке.'],
        ['barrier', 'Собирай комбинации цвета барьера рядом с ним или используй бонусы.'],
    ], mixed: 'mixed10' },
    { lessons: [
        ['platform', 'Платформы перемещаются. Собирай фишки прямо на платформе, чтобы убрать её слои.'],
        ['wateraltar', 'Заряди водный алтарь комбинациями рядом, чтобы выпустить воду.'],
        ['prism', 'Собирай комбинации цвета призмы рядом с ней. После попадания цвет изменится.'],
        ['patrol', 'Страж перемещается и защищён спереди. Собирай комбинации сбоку или сзади, либо используй бонусы.'],
    ], mixed: 'mixed11' },
    { lessons: [
        ['chameleon', 'Хамелеон меняет цвет. Собирай рядом фишки его текущего цвета или используй бонусы.'],
        ['magicvortex', 'Следи за клетками, отмеченными вихрем. Убирай вихрь комбинациями рядом или бонусами.'],
    ], mixed: 'mixed12' },
];
type Entry = { mode: ObstaclePreviewMode; intro: boolean; mixed: boolean; text?: string };
const schedule = new Map<number, Entry>();
const introduced: { id: number; mode: ObstaclePreviewMode }[] = [];
const put = (id: number, entry: Entry) => {
    if (schedule.has(id)) throw Error('Duplicate obstacle campaign level ' + id);
    schedule.set(id, entry);
};
let ordinal = 0;
for (const group of groups) {
    let last = 0;
    for (const [mode, text] of group.lessons) {
        // One mechanic every three or four levels, independent of chapter boundaries.
        last = 18 + ordinal * 3 + Math.floor(ordinal / 4);
        ordinal++;
        introduced.push({ id: last, mode });
        put(last, { mode, intro: true, mixed: false, text });
    }
    put(last + 2, { mode: group.mixed, intro: false, mixed: true });
}
// Alternate with untouched legacy levels. Revisit familiar mechanics instead of introducing
// everything at a chapter boundary; mix the harder late-game boards in the final stretch.
for (let id = 23; id <= 200; id++) {
    if (schedule.has(id) || id % 3 !== 2) continue;
    const known = introduced.filter(e => e.id < id - 3);
    if (known.length) put(id, { mode: known[(id * 7 + Math.floor(id / 9)) % known.length].mode, intro: false, mixed: false });
}
for (const [id, mode] of [[177, 'mixed7'], [182, 'mixed8'], [186, 'mixed9'], [190, 'mixed10'], [194, 'mixed11'], [198, 'mixed12'], [200, 'mixed11']] as const) {
    schedule.set(id, { mode, intro: false, mixed: true });
}
const reverseDirection = (d: FieldDirection | undefined): FieldDirection | undefined => d === 'left' ? 'right' : d === 'right' ? 'left' : d;
const mirror = (o: FieldObstacle): FieldObstacle => ({ ...o, column: 6 - o.column, ...(o.direction ? { direction: reverseDirection(o.direction) } : {}) });
const complex = new Set<ObstaclePreviewMode>(['water', 'altar', 'crystal', 'idol', 'heart', 'wind', 'storm', 'shock', 'treasury', 'runes', 'lightning', 'sarcophagus', 'regeneration', 'prism', 'wateraltar', 'magicvortex']);
export function hasCampaignObstacleEncounter(id: number) { return schedule.has(id); }
export function campaignObstacleEncounter(id: number, hard = false) {
    const entry = schedule.get(id);
    if (!entry) return undefined;
    const template = obstaclePreview(entry.mode);
    const items = template.items.map(o => !entry.intro && id % 2 === 0 ? mirror(o) : { ...o });
    const goals = template.goals.map(g => ({ ...g }));
    // The late chameleon/vortex challenge has four devices rather than the introductory pair.
    if (id === 198) {
        items.push(...template.items.map(o => ({ ...o })));
        goals.forEach(g => { g.count *= 2; });
    }
    const chip = fieldChipForColor(fieldColors[(id + Math.floor(id / 10)) % fieldColors.length]);
    if (goals.length < 4) goals.push({ name: chip, count: Math.min(29, 12 + Math.floor(id / 11)) });
    if (!entry.intro && id >= 145 && goals.length < 4) {
        const next = fieldChipForColor(fieldColors[(id + Math.floor(id / 10) + 1) % fieldColors.length]);
        goals.push({ name: next, count: 16 + Math.floor((id - 145) / 10) });
    }
    // These are first-pass campaign limits, not a measured win-rate model.
    const moves = id === 198 ? 22 : entry.mixed ? (id < 100 ? 25 : 24) : complex.has(entry.mode) ? 23 : entry.intro ? 20 : 19;
    return { ...entry, items, goals, moves: Math.max(17, moves - (hard ? 2 : 0)), title: template.title };
}
type Encounter = NonNullable<ReturnType<typeof campaignObstacleEncounter>>;
const seenMemory = new Set<string>();
const storageKey = 'makar-obstacle-campaign-lessons-v1';
function seen(storage?: Storage): string[] {
    try { const v: unknown = JSON.parse(storage?.getItem(storageKey) ?? '[]'); return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []; }
    catch { return []; }
}
export function campaignObstacleLesson(encounter: Encounter | undefined, storage?: Storage, cleared = false) {
    if (!encounter?.intro || !encounter.text || cleared) return undefined;
    const id = 'campaign-obstacle-' + encounter.mode;
    if (seenMemory.has(id) || seen(storage).includes(id)) return undefined;
    return { id, title: encounter.title, text: encounter.text };
}
export function markCampaignObstacleLesson(storage: Storage | undefined, id: string) {
    if (!id.startsWith('campaign-obstacle-')) return false;
    seenMemory.add(id);
    try { storage?.setItem(storageKey, JSON.stringify([...new Set([...seen(storage), id])])); } catch { /* memory is sufficient for this session */ }
    return true;
}

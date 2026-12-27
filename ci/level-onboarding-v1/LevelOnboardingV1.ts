/** Campaign-only instructional presentation. The authored campaign definitions,
 * seeds, moves, goals and obstacle mechanics are deliberately not modified. */
import { campaignLevel, type LevelSpec, type ObstacleKind } from './Campaign';
import { campaignObstacleEncounter, campaignObstacleLesson, markCampaignObstacleLesson } from './ObstacleCampaign';
import { liveTutorialForLevel, loadLiveTutorial, markLiveTutorial, type LiveLesson } from './LiveTutorial';
import type { FieldObstacleKind } from './ObstacleField2508';
import type { Match3BonusName } from './Match3Utility';
type Encounter = NonNullable<ReturnType<typeof campaignObstacleEncounter>>;
export type LessonCue = 'near' | 'on' | 'bonus' | 'color' | 'field' | 'condition' | 'key' | 'pair' | 'charge';
export type LessonArt = Readonly<{ legacy?: ObstacleKind; v2?: FieldObstacleKind; cue: LessonCue }>;
export interface OnboardingLesson extends LiveLesson {
    art?: readonly LessonArt[];
    acknowledge?: readonly string[];
    preferredBonuses?: readonly Match3BonusName[];
}
type V2Lesson = readonly [FieldObstacleKind, LessonCue, string];
/** The copy is separate from the campaign's immutable encounter text/hash. */
export const v2Onboarding: Readonly<Record<string, V2Lesson>> = {
    crate: ['crate','near','Собирай фишки рядом или направляй бонус в ящик. Каждый удар убирает один слой.'],
    water: ['magicWater','on','Собирай фишки на воде вместе с сухими клетками. Вода покроет клетки этой комбинации.'],
    moss: ['moss','on','Собирай фишки прямо на мху, пока все его слои не исчезнут.'],
    ice: ['iceV2','on','Включи замёрзшую фишку в комбинацию или попади в неё бонусом. Снимай лёд слой за слоем.'],
    altar: ['ancientAltar','color','Собирай рядом тройки трёх светящихся цветов. Центральный камень не нужен. Погаси все три.'],
    chest: ['gemChest','field','Собирай фишки цвета сундука по всему полю. Когда счётчик обнулится, откроется скрытая область.'],
    amphora: ['sealedAmphora','near','Собирай фишки рядом или попадай бонусом. Амфора трескается, теряет воду и разбивается.'],
    crystal: ['magicCrystal','color','Собирай рядом фишки указанного цвета. После трёх зарядов кристалл соберётся.'],
    sand: ['sand','on','Собирай фишки прямо на песке или попадай бонусом, снимая слои.'],
    idol: ['rayIdol','bonus','Горизонтальный луч сжигает падающие через него бонусы. Уничтожь идол двумя прямыми попаданиями.'],
    egg: ['dinoEgg','condition','Ударь по открытому яйцу комбинацией рядом или бонусом. Закрытое яйцо неуязвимо.'],
    turtle: ['turtle','condition','Черепаха ползёт на три клетки за ход. Убирай фишки под ней: цель соберётся на дне.'],
    coconut: ['coconut','near','Собирай фишки рядом или направляй бонус в кокос. Снимай скорлупу по слоям.'],
    trap: ['magicTrap','near','Ловушка удерживает бонус. Собери фишки рядом или попади другим бонусом, чтобы освободить клетку.'],
    frost: ['frostTotem','near','Тотем замораживает отмеченные фишки. Собирай рядом или попадай бонусом в тотем.'],
    vortex: ['sandVortex','near','Воронка поглощает фишки на отмеченных клетках. Убирай её комбинациями рядом или бонусом.'],
    pearl: ['pearlShell','near','Разбей раковину комбинациями рядом или бонусом, чтобы получить жемчуг.'],
    parrot: ['parrot','color','Собирай рядом тройки цвета, который просит попугай. Бонусы его не кормят.'],
    seeds: ['seeds','near','Выращивай семена комбинациями рядом. Затем собери фишки прямо на выросшем растении.'],
    statue: ['ancientStatue','near','Три попадания разрушат статую. Она очистит все обычные фишки, не разрушая препятствия.'],
    heart: ['atlantisHeart','on','Собери комбинацию на каждой из трёх отмеченных рун. Бонусы не заряжают руны.'],
    disc: ['rotatingDisc','near','Поворачивай диск комбинациями рядом или бонусами. После разрушения он выпустит серию взрывов.'],
    mushrooms: ['glowingMushrooms','on','Собирай фишки прямо на грибах или попаданиями бонуса снимай их слои.'],
    cage: ['dinoCage','near','Собирай фишки рядом или попадай бонусом в клетку, пока динозавр не освободится.'],
    wind: ['windTotem','charge','Три комбинации рядом запускают ветер по стрелке. Бонусы тотем не заряжают.'],
    seeker: ['seekerBird','charge','Три комбинации рядом заряжают птицу. Она полетит к цели и поможет её собрать.'],
    storm: ['stormCrystal','bonus','Три прямых попадания настоящих бонусов заряжают кристалл. Он выпустит молнию.'],
    shock: ['shockTotem','charge','Три комбинации рядом с тотемом запускают ударную волну.'],
    treasury: ['treasury','key','Собирай фишки на трёх ключах одной сокровищницы, чтобы открыть её.'],
    vine: ['fruitVine','near','Выращивай лиану комбинациями рядом. Затем собери фишки на созревших плодах.'],
    sarcophagus: ['sarcophagus','bonus','Саркофаг открывается только от прямых попаданий бонусов.'],
    golem: ['ancientGolem','near','Снимай броню голема комбинациями рядом или прямыми попаданиями бонусов.'],
    guardian: ['iceGuardian','near','Страж замораживает соседние фишки. Удары по стражу освобождают лёд.'],
    runes: ['pairedRune','pair','Собери комбинации на обеих рунах с одинаковым символом, чтобы закрыть пару.'],
    chains: ['reinforcedChain','near','Снимай звенья комбинациями рядом или прямым попаданием бонуса.'],
    worm: ['sandWorm','near','Червь перемещается по песку. Убирай его комбинациями рядом или бонусом.'],
    lightning: ['lightningOrb','charge','Заряжай шар молний комбинациями рядом. Каждый третий заряд даёт разряд.'],
    magma: ['magma','on','Собирай фишки прямо на магме или попадай бонусом, снимая её слои.'],
    regeneration: ['regeneratingCrystal','near','Кристалл восстанавливает слои без попаданий. Собирай комбинации рядом или бей подряд бонусами.'],
    sandamphora: ['sandAmphora','near','Разбей амфору комбинациями рядом или бонусом. Затем собери фишки прямо на открытом песке.'],
    barrier: ['magicBarrier','color','Собирай рядом фишки цвета барьера или попадай бонусом прямо в него.'],
    platform: ['movingPlatform','on','Платформа перемещается. Собирай фишки прямо на ней, чтобы снять слои.'],
    wateraltar: ['waterAltar','charge','Заряди алтарь комбинациями рядом, чтобы он выпустил воду.'],
    prism: ['prismCrystal','color','Собирай рядом фишки цвета призмы. После попадания цвет меняется.'],
    patrol: ['movingGuardian','condition','Страж защищён спереди. Собирай комбинации сбоку и сзади или попадай бонусом.'],
    chameleon: ['chameleon','color','Хамелеон меняет цвет. Собирай рядом фишки его текущего цвета или попадай бонусом.'],
    magicvortex: ['magicVortex','near','Следи за отмеченными вихрем клетками. Убирай его комбинациями рядом или бонусом.'],
};
type Legacy = readonly [id: string, kind: ObstacleKind, title: string, cue: LessonCue, text: string];
/** First actual encounters, excluding boards replaced by production V2 encounters. */
export const legacyOnboarding: Readonly<Record<number, readonly Legacy[]>> = {
    6: [['ice','ice','Лёд','near','Собирай фишки рядом со льдом или попадай бонусом. Снимай слои по одному.']],
    8: [['vine','vine','Лианы','on','Собери тройку вместе с опутанной фишкой или попади бонусом прямо в неё. Соседняя комбинация не распутает лианы.']],
    10: [['crate','crate','Ящики','near','Собирай фишки рядом с ящиком или попадай бонусом. Каждый удар снимает слой.']],
    12: [['stone','stone','Камни','bonus','Обычные комбинации не ломают камни. Направляй в них бонусы.']],
    28: [['chain','chain','Цепи','near','Цепи удерживают фишку или бонус. Собирай рядом или попадай бонусом прямо в цепь.']],
    45: [['flower','flower','Цветы','near','Собирай фишки рядом с цветком или попадай бонусом, снимая слои.']],
    48: [['colorLock','colorLock','Цветные замки','key','Собери фишки на ключе нужного цвета или попади в него бонусом. Ключ открывает замки своего цвета.']],
    54: [['vegetation','vegetation','Кусты','near','Собирай фишки рядом с кустами или попадай бонусом.'],['generator','generator','Пожиратель фениксов','bonus','Он поглощает фениксов. Разрушь его тремя ударами рядом или другим бонусом — он выпустит всех.']],
    64: [['honey','honey','Мёд','near','Мёд растёт после хода без повреждения. Собирай рядом или попадай бонусом прямо в мёд.']],
    126: [['shell','shell','Ракушки','bonus','Ракушка открывается только при прямом попадании бонуса.']],
    147: [['locks','lock','Ключи и замки','key','Собери фишки на ключе или попади в него бонусом. Ключ снимает слой обычных замков.']],
};
const stageIds = new Set([1,2,3,4,5,7,9,11,13,15]);
const preferred: Readonly<Record<string, readonly Match3BonusName[]>> = {
    spear: ['special-row','special-column'], bomb:['special-blast'], phoenix:['special-snitch-green','special-snitch-gold'],
    sphere:['special-colour'], tnt:['special-tnt'],
};
const stageText: Readonly<Record<string,string>> = {
    match:'Поменяй местами две соседние фишки и собери три одинаковые в ряд. Подсказка покажет возможный ход.',
    spear:'Четыре одинаковые фишки в ряд создают копьё. Нажми на него, чтобы очистить линию.',
    bomb:'Две пересекающиеся тройки создают бомбу. Нажми на неё, чтобы очистить область 3×3.',
    phoenix:'Квадрат 2×2 создаёт феникса с одной целью. Квадрат с пятой фишкой или 2×3 — феникса с двумя целями.',
    sphere:'Пять фишек в ряд создают сферу. Она убирает фишки одного цвета.',
    tnt:'Пересекающиеся линии из шести и более фишек создают TNT. Она очищает область 5×5.',
    tools:'Инструменты находятся под полем. Они необязательны: сохрани их для трудных моментов.',
    'combo-area':'Соедини соседние бомбу и копьё одним движением. Они очистят несколько линий сразу.',
    'combo-sphere':'Соедини сферу с бомбой. Фишки одного цвета превратятся в бомбы и взорвутся.',
    'combo-phoenix':'Соедини феникса с бомбой или копьём. Он доставит силу бонуса к цели.',
};
export function selectOnboardingLesson(spec: LevelSpec, encounter: Encounter|undefined, store: Storage|undefined, practice=false, completed=false): OnboardingLesson|undefined {
    if(practice||completed||spec.id<1||spec.id>200)return;
    if(encounter){
        const lesson=campaignObstacleLesson(encounter,store,completed);
        const data=v2Onboarding[encounter.mode];
        if(!lesson||!data||!encounter.items.some(o=>o.kind===data[0]))return;
        return {...lesson,text:data[2],art:[{v2:data[0],cue:data[1]}]};
    }
    const seen=loadLiveTutorial(store);
    const legacy=(legacyOnboarding[spec.id]??[]).filter(l=>!seen[l[0]]&&spec.obstacles.some(o=>o.kind===l[1]));
    if(legacy.length){
        return {id:legacy[0][0],title:legacy.length>1?'Кусты и пожиратель':legacy[0][2],text:legacy.map(l=>l[4]).join('\n'),obstacle:legacy[0][1],art:legacy.map(l=>({legacy:l[1],cue:l[3]})),acknowledge:legacy.map(l=>l[0])};
    }
    if(!stageIds.has(spec.id))return;
    const lesson=liveTutorialForLevel(spec,campaignLevel,seen,false,false);
    if(!lesson||!(lesson.id in stageText))return;
    return {...lesson,text:stageText[lesson.id],guideFirstMove:lesson.id==='match'||!!preferred[lesson.id],preferredBonuses:preferred[lesson.id]};
}
export function acknowledgeOnboardingLesson(store:Storage|undefined,lesson:OnboardingLesson){
    if(markCampaignObstacleLesson(store,lesson.id))return;
    for(const id of lesson.acknowledge??[lesson.id])markLiveTutorial(store,id);
}

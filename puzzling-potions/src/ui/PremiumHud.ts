import { Container, Graphics, Sprite } from 'pixi.js';
import gsap from 'gsap';
import { Label } from './Label';

const names = ['Молоток', 'Арбалет', 'Пушка', 'Перчатка', '+5 ходов', 'Компас', 'Палочка', 'Молния'];
const textures = ['makar-tool-hammer', 'special-row', 'special-column', 'makar-tool-glove'];
const storageKey = 'makar.tools.beta508';
const font = 'Arial Rounded MT Bold, Arial, sans-serif';

/** Local prototype inventory and responsive in-game toolbar. */
export class PremiumHud extends Container {
    public onSelect?: (index: number) => void;
    public readonly hint = new Label('', { fontFamily: font, fontSize: 12, fill: 0xfff2cb, fontWeight: 'bold' });
    private readonly meter = new Container();
    private readonly track = new Graphics();
    private readonly stars: Sprite[] = [];
    private readonly toolbar = new Container();
    private readonly buttons: Container[] = [];
    private readonly plates: Graphics[] = [];
    private readonly counts: Label[] = [];
    private inventory = [3, 3, 3, 3, 3, 3, 3, 3];

    constructor() {
        super();
        try {
            const stored = JSON.parse(localStorage.getItem(storageKey) || 'null');
            if (
                Array.isArray(stored) &&
                (stored.length === 4 || stored.length === 8) &&
                stored.every((n) => Number.isInteger(n) && n >= 0)
            ) {
                this.inventory = [...stored, ...Array(8 - stored.length).fill(3)];
            }
        } catch {
            /* Storage can be unavailable in private browsing. */
        }
        this.meter.addChild(this.track);
        for (let i = 0; i < 3; i++) {
            const star = Sprite.from('makar-progress-star');
            star.anchor.set(0.5);
            star.width = 23;
            star.height = 23;
            star.position.set(-146 + ((i + 1) * 292) / 3, 0);
            this.stars.push(star);
            this.meter.addChild(star);
        }
        this.addChild(this.meter, this.toolbar);
        this.hint.y = -29;
        this.toolbar.addChild(this.hint);
        for (let i = 0; i < names.length; i++) {
            const button = new Container();
            const plate = new Graphics();
            const backing = Sprite.from('makar-game-ui-tool');
            backing.anchor.set(0.5);
            backing.width = 76;
            backing.height = 74;
            const art =
                i < 4
                    ? Sprite.from(textures[i])
                    : new Label(['+5', '🧭', '🪄', '⚡'][i - 4], {
                          fontFamily: font,
                          fontSize: 35,
                          fill: 0xfff2cb,
                          fontWeight: 'bold',
                      });
            art.anchor.set(0.5);
            if (i < 4) {
                const scale = Math.min(52 / art.width, 52 / art.height);
                art.scale.set(scale);
            }
            art.y = -3;
            const badge = new Graphics()
                .circle(27, 23, 11)
                .fill(0x7b1329)
                .circle(27, 21, 10)
                .fill(0xf0a64c)
                .circle(27, 21, 8.8)
                .fill(0xc72934);
            const count = new Label(this.inventory[i], {
                fontFamily: font,
                fontSize: 12,
                fill: 0xffffff,
                fontWeight: 'bold',
            });
            count.position.set(27, 21);
            button.addChild(backing, plate, art, badge, count);
            button.position.set(-147 + 42 * i, 0);
            button.scale.set(0.55);
            button.eventMode = 'static';
            button.cursor = 'pointer';
            button.on('pointertap', () => {
                if (this.inventory[i] <= 0) {
                    this.hint.text = 'Нет инструментов';
                    return;
                }
                gsap.fromTo(button.scale, { x: 0.5, y: 0.5 }, { x: 0.55, y: 0.55, duration: 0.2 });
                this.onSelect?.(i);
            });
            this.buttons.push(button);
            this.plates.push(plate);
            this.counts.push(count);
            this.toolbar.addChild(button);
        }
        this.select(-1);
        this.progress(0);
    }

    public layout(x: number, meterY: number, toolsY: number, scale: number) {
        this.meter.position.set(x, meterY);
        this.meter.scale.set(scale);
        this.toolbar.position.set(x, toolsY);
        this.toolbar.scale.set(scale);
    }

    public progress(value: number) {
        const p = Math.max(0, Math.min(1, value));
        this.track
            .clear()
            .roundRect(-151, -8, 302, 16, 8)
            .fill(0x91601d)
            .roundRect(-150, -7, 300, 14, 7)
            .fill(0xffdc78)
            .roundRect(-146, -4, 292, 8, 4)
            .fill(0x2b1b50);
        if (p > 0) this.track.roundRect(-146, -4, Math.max(1, 292 * p), 8, Math.min(4, 146 * p)).fill(0x77c72b);
        for (let i = 0; i < 3; i++) {
            this.stars[i].tint = p + 0.0001 >= (i + 1) / 3 ? 0xffffff : 0x77728b;
        }
    }

    public select(index: number) {
        this.hint.text =
            index < 0 ? '' : index === 3 ? 'Перчатка: выбери две соседние фишки' : names[index] + ': выбери клетку';
        this.plates.forEach((plate, i) => {
            const active = index === i;
            plate.clear();
            if (active) plate.roundRect(-34, -31, 68, 62, 13).stroke({ color: 0xfff6bc, width: 3 });
            this.buttons[i].alpha = this.inventory[i] > 0 ? 1 : 0.55;
        });
    }

    public consume(index: number) {
        this.inventory[index] = Math.max(0, this.inventory[index] - 1);
        this.counts[index].text = this.inventory[index];
        try {
            localStorage.setItem(storageKey, JSON.stringify(this.inventory));
        } catch {
            /* Local storage is optional. */
        }
    }
}

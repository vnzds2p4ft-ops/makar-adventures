import { Container, Graphics, Sprite } from 'pixi.js';
import gsap from 'gsap';
import { Label } from './Label';

const names = ['Молоток', 'Арбалет', 'Пушка', 'Перчатка'];
const textures = ['makar-tool-hammer', 'special-row', 'special-column', 'makar-tool-glove'];
const storageKey = 'makar.tools.beta508';
const font = 'Arial, sans-serif';

/** Local prototype inventory and responsive in-game toolbar. */
export class PremiumHud extends Container {
    public onSelect?: (index: number) => void;
    public readonly hint = new Label('Выбери инструмент', { fontFamily: font, fontSize: 12, fill: 0xfff2cb, fontWeight: 'bold' });
    private readonly meter = new Container();
    private readonly track = new Graphics();
    private readonly stars: Sprite[] = [];
    private readonly toolbar = new Container();
    private readonly buttons: Container[] = [];
    private readonly plates: Graphics[] = [];
    private readonly counts: Label[] = [];
    private inventory = [3, 3, 3, 3];

    constructor() {
        super();
        try {
            const stored = JSON.parse(localStorage.getItem(storageKey) || 'null');
            if (Array.isArray(stored) && stored.length === 4 && stored.every((n) => Number.isInteger(n) && n >= 0)) {
                this.inventory = stored;
            }
        } catch { /* Storage can be unavailable in private browsing. */ }
        this.meter.addChild(this.track);
        for (let i = 0; i < 3; i++) {
            const star = Sprite.from('makar-progress-star');
            star.anchor.set(0.5);
            star.width = 23;
            star.height = 23;
            star.position.set(-42 + i * 98, 0);
            this.stars.push(star);
            this.meter.addChild(star);
        }
        this.addChild(this.meter, this.toolbar);
        this.hint.y = -43;
        this.toolbar.addChild(this.hint);
        for (let i = 0; i < names.length; i++) {
            const button = new Container();
            const plate = new Graphics();
            const art = Sprite.from(textures[i]);
            art.anchor.set(0.5);
            const scale = Math.min(41 / art.texture.width, 41 / art.texture.height);
            art.scale.set(scale);
            art.y = -5;
            const name = new Label(names[i], { fontFamily: font, fontSize: 10, fill: 0xfff9e8, fontWeight: 'bold' });
            name.y = 24;
            const badge = new Graphics().circle(27, 23, 11).fill(0x7b1329).circle(27, 21, 10).fill(0xf0a64c).circle(27, 21, 8.8).fill(0xc72934);
            const count = new Label(this.inventory[i], { fontFamily: font, fontSize: 12, fill: 0xffffff, fontWeight: 'bold' });
            count.position.set(27, 21);
            button.addChild(plate, art, name, badge, count);
            button.position.set(-123 + 82 * i, 0);
            button.eventMode = 'static';
            button.cursor = 'pointer';
            button.on('pointertap', () => {
                if (this.inventory[i] <= 0) { this.hint.text = 'Нет инструментов'; return; }
                gsap.fromTo(button.scale, { x: 0.92, y: 0.92 }, { x: 1, y: 1, duration: 0.2 });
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
        this.track.clear().roundRect(-148, -10, 306, 20, 9).fill(0x91601d)
            .roundRect(-146, -9, 302, 17, 8).fill(0xffdc78)
            .roundRect(-143, -6, 296, 11, 5).fill(0x2b1b50);
        if (p > 0) this.track.roundRect(-143, -6, Math.max(1, 296 * p), 11, Math.min(5, 148 * p)).fill(0x77c72b);
        for (let i = 0; i < 3; i++) {
            this.stars[i].tint = p + 0.0001 >= (i + 1) / 3 ? 0xffffff : 0x77728b;
        }
    }

    public select(index: number) {
        this.hint.text = index < 0 ? 'Выбери инструмент' : index === 3 ? 'Выбери две соседние фишки' : 'Выбери клетку';
        this.plates.forEach((plate, i) => {
            const active = index === i;
            plate.clear().roundRect(-36, -32, 72, 67, 15).fill(0x4b2911)
                .roundRect(-36, -35, 72, 66, 15).fill(active ? 0xfff3b0 : 0xd79e32)
                .roundRect(-33, -33, 66, 61, 13).fill(0xffdf82)
                .roundRect(-30, -30, 60, 55, 11).fill(active ? 0x6a9e22 : 0x236d22)
                .roundRect(-28, -28, 56, 24, 9).fill(active ? 0xc1ed63 : 0x72c63a)
                .roundRect(-27, -27, 54, 2, 1).fill({ color: 0xffffff, alpha: 0.55 });
            this.buttons[i].alpha = this.inventory[i] > 0 ? 1 : 0.55;
        });
    }

    public consume(index: number) {
        this.inventory[index] = Math.max(0, this.inventory[index] - 1);
        this.counts[index].text = this.inventory[index];
        try { localStorage.setItem(storageKey, JSON.stringify(this.inventory)); } catch { /* Local storage is optional. */ }
    }
}

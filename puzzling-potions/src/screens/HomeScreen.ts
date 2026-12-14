import gsap from 'gsap';
import { Container, Graphics, Sprite, Texture, Ticker } from 'pixi.js';

import { SettingsPopup } from '../popups/SettingsPopup';
import { Label } from '../ui/Label';
import { bgm } from '../utils/audio';
import { goldenAssets, GoldenName } from '../utils/GoldenAdventureAssets';
import { clearedAtlantisLevels } from '../utils/GoldenAdventureProgress';
import { navigation } from '../utils/navigation';
import { GameScreen } from './GameScreen';

const W = 864;
const H = 1536;
const font = 'Arial Rounded MT Bold, Arial, sans-serif';
const titles = ['Карта', 'Рейтинг', 'Главная', 'Команда', 'Магазин'];
const icons: GoldenName[] = ['map', 'ranking', 'home', 'team', 'shop'];
const aliases: Partial<Record<GoldenName, string>> = {
    avatar: 'avatar', coin: 'coin', heart: 'heart', gem: 'gem', gear: 'gear',
    'logo-base': 'ui-logo', 'event-tile': 'ui-event', tasks: 'tasks', chest: 'chest',
    trophy: 'trophy', balloon: 'gift', 'play-frame': 'ui-play', nav: 'ui-nav',
    'active-tab': 'ui-selected', map: 'map', ranking: 'trophy', home: 'home', shop: 'shop',
};

function label(value: string, size: number, color = 0xffffff) {
    return new Label(value, {
        fontFamily: font,
        fontSize: size,
        fontWeight: 'bold',
        fill: color,
        align: 'center',
        stroke: { color: 0x4b2414, width: size > 38 ? 7 : 4 },
        dropShadow: { color: 0x2c130b, alpha: 0.7, distance: 3, blur: 1 },
    });
}

function at<T extends Container>(child: T, x: number, y: number): T {
    child.position.set(x, y);
    return child;
}

function texture(name: GoldenName): Texture | undefined {
    const current = goldenAssets.textures.get(name);
    if (current) return current;
    const alias = aliases[name];
    return alias ? Texture.from('makar-menu-' + alias) : undefined;
}

function art(name: GoldenName, w: number, h: number, stretch = false): Container {
    const result = new Container();
    const tex = texture(name);
    if (tex && tex.width > 1 && tex.height > 1) {
        const s = new Sprite(tex);
        s.anchor.set(0.5);
        if (stretch) {
            s.width = w;
            s.height = h;
        } else {
            s.scale.set(Math.min(w / tex.width, h / tex.height));
        }
        result.addChild(s);
    }
    result.eventMode = 'none';
    return result;
}

function bevel(w: number, h: number, r: number, color = 0x814217): Graphics {
    return new Graphics()
        .roundRect(-w / 2, -h / 2 + 10, w, h, r).fill(0x492413)
        .roundRect(-w / 2, -h / 2, w, h, r).fill(0xc98b52)
        .roundRect(-w / 2 + 9, -h / 2 + 9, w - 18, h - 20, Math.max(4, r - 8)).fill(color);
}

function surface(name: GoldenName, w: number, h: number, r: number, color?: number): Container {
    const box = new Container();
    if (goldenAssets.textures.has(name)) box.addChild(art(name, w, h, true));
    else box.addChild(bevel(w, h, r, color));
    return box;
}

function click(button: Container, action: () => void) {
    button.eventMode = 'static';
    button.cursor = 'pointer';
    button.on('pointertap', () => {
        gsap.killTweensOf(button.scale);
        gsap.fromTo(button.scale, { x: 0.97, y: 0.97 }, { x: 1, y: 1, duration: 0.14 });
        action();
    });
}

/** Render the lettering along a shallow arc, with the gradient inside each glyph. */
function logoLettering(): Sprite {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 420;
    const ctx = canvas.getContext('2d');
    if (ctx) {
        const line = (value: string, size: number, baseline: number, maxWidth: number, lower: boolean) => {
            ctx.font = '900 ' + size + 'px ' + font;
            const widths = Array.from(value, (letter) => ctx.measureText(letter).width);
            const total = widths.reduce((sum, width) => sum + width, 0);
            const factor = Math.min(1, maxWidth / total);
            let x = -total / 2;
            for (const [i, letter] of Array.from(value).entries()) {
                const center = (x + widths[i] / 2) * factor;
                const t = center / (maxWidth / 2);
                ctx.save();
                ctx.translate(600 + center, baseline + 25 * t * t);
                ctx.rotate(0.075 * t);
                ctx.scale(factor, 1);
                ctx.textAlign = 'center';
                ctx.textBaseline = 'alphabetic';
                ctx.lineJoin = 'round';
                ctx.lineWidth = 16;
                ctx.strokeStyle = '#4c210e';
                ctx.strokeText(letter, 0, 10);
                ctx.fillStyle = lower ? '#a94b17' : '#ba4b0e';
                ctx.fillText(letter, 0, 10);
                ctx.strokeStyle = '#6d2f10';
                ctx.lineWidth = 9;
                ctx.strokeText(letter, 0, 0);
                const gradient = ctx.createLinearGradient(0, -size, 0, 0);
                gradient.addColorStop(0, '#fff9d7');
                gradient.addColorStop(0.45, lower ? '#ffe9a6' : '#ffe57a');
                gradient.addColorStop(1, lower ? '#efac3c' : '#ff9e0b');
                ctx.fillStyle = gradient;
                ctx.fillText(letter, 0, 0);
                ctx.restore();
                x += widths[i];
            }
        };
        line('Makar’s', 172, 181, 850, false);
        line('Adventures', 152, 342, 1080, true);
    }
    const sprite = new Sprite(Texture.from(canvas));
    sprite.anchor.set(0.5);
    sprite.width = 500;
    sprite.height = 175;
    sprite.eventMode = 'none';
    return sprite;
}

function safeArea(): { top: number; bottom: number } {
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)';
    document.body.appendChild(probe);
    const style = getComputedStyle(probe);
    const result = { top: parseFloat(style.paddingTop) || 0, bottom: parseFloat(style.paddingBottom) || 0 };
    probe.remove();
    return result;
}

export class HomeScreen extends Container {
    public static assetBundles = ['home', 'common', 'game'];
    private readonly background = Sprite.from('makar-game-background');
    private readonly root = new Container();
    private readonly header = new Container();
    private readonly logo = new Container();
    private readonly lower = new Container();
    private readonly nav = new Container();
    private readonly page = new Container();
    private readonly modal = new Container();
    private readonly modalShade = new Graphics();
    private readonly modalPanel = new Container();
    private readonly pageTitle = label('', 48);
    private readonly pageBody = label('', 28);
    private readonly modalTitle = label('', 42);
    private readonly modalBody = label('', 28);
    private readonly progressText = label('0 / 30', 29);
    private readonly fill = new Graphics();
    private readonly navButtons: Container[] = [];
    private readonly flames: Container[] = [];
    private eventsPopup?: Container;
    private built = false;
    private leaving = false;
    private tab = 2;
    private viewWidth = W;
    private viewHeight = H;
    private time = 0;

    constructor() {
        super();
        this.background.anchor.set(0.5);
        this.addChild(this.background, this.root);
        this.root.addChild(this.header, this.logo, this.lower, this.page, this.nav, this.modal);
    }

    private build() {
        this.built = true;
        this.header.addChild(at(art('avatar', 122, 122), 76, 69));
        this.header.addChild(at(art('avatar-ring', 143, 143), 76, 69));
        this.header.addChild(at(art('badge', 60, 60), 126, 126));
        this.header.addChild(at(label('1', 31), 126, 126));

        const resources: { name: GoldenName; value: string; x: number; width: number }[] = [
            { name: 'coin', value: '0', x: 249, width: 192 },
            { name: 'heart', value: '5  Полные', x: 467, width: 202 },
            { name: 'gem', value: '0', x: 680, width: 180 },
        ];
        for (const item of resources) {
            const box = at(new Container(), item.x, 57);
            box.addChild(surface('resource', item.width, 62, 25));
            box.addChild(at(art(item.name, 65, 65), -item.width / 2 + 16, 0));
            const count = label(item.value, item.name === 'heart' ? 25 : 34);
            count.x = 7;
            box.addChild(count);
            const plus = at(new Container(), item.width / 2 - 20, 0);
            if (goldenAssets.textures.has('plus')) plus.addChild(art('plus', 48, 48));
            else plus.addChild(new Graphics().circle(0, 0, 23).fill(0x419a24), label('+', 34));
            click(plus, () => this.info('Ресурсы', 'Покупки пока недоступны.'));
            box.addChild(plus);
            this.header.addChild(box);
        }
        const settings = at(new Container(), 809, 58);
        settings.addChild(surface('settings-base', 80, 80, 38), art('gear', 56, 56));
        click(settings, () => { void navigation.presentPopup(SettingsPopup); });
        this.header.addChild(settings);

        this.logo.position.set(W / 2, 245);
        this.logo.addChild(art('logo-base', 565, 250, true));
        this.logo.addChild(art('leaves', 605, 300, true));
        this.logo.addChild(at(art('compass', 112, 112), 0, -115));
        this.logo.addChild(at(logoLettering(), 0, 19));

        const events: [GoldenName, string][] = [
            ['tasks', 'Задания'], ['chest', 'Сокровища'], ['trophy', 'Турнир'], ['balloon', 'События'],
        ];
        for (const [i, [name, title]] of events.entries()) {
            const tile = at(new Container(), 145 + i * 192, 913);
            tile.addChild(surface('event-tile', 185, 179, 36));
            tile.addChild(at(art(name, 129, 113), 0, -25));
            tile.addChild(at(label(title, title === 'Сокровища' ? 27 : 31), 0, 50));
            click(tile, () => {
                if (i === 3 && this.eventsPopup) this.eventsPopup.visible = !this.eventsPopup.visible;
                else this.info(title, 'Раздел пока недоступен.');
            });
            this.lower.addChild(tile);
        }

        for (const x of [77, 787]) {
            const torch = at(new Container(), x, 1175);
            if (goldenAssets.textures.has('torch')) {
                torch.addChild(art('torch', 152, 235, true));
                const flame = at(art('torch-fire', 112, 145), 0, -173);
                torch.addChild(flame);
                this.flames.push(flame);
            }
            this.lower.addChild(torch);
        }

        const play = at(new Container(), W / 2, 1087);
        play.addChild(surface('play-frame', 580, 195, 83));
        const side = new Graphics().roundRect(-252, -65, 504, 143, 68).fill(0x276818);
        play.addChild(side);
        if (goldenAssets.textures.has('green')) play.addChild(at(art('green', 510, 147, true), 0, -13));
        else play.addChild(at(bevel(510, 148, 70, 0x62b625), 0, -13));
        const playTitle = at(label('Играть', 77, 0xffe49b), -48, -15);
        play.addChild(playTitle);
        if (goldenAssets.textures.has('arrow')) play.addChild(at(art('arrow', 82, 82), 162, -14));
        else play.addChild(at(new Graphics().poly([-31, -39, 35, 0, -31, 39]).fill(0xffc431).stroke({ color: 0x7c3c15, width: 5 }), 162, -14));
        click(play, () => this.startGame());
        this.lower.addChild(play);

        const progress = at(new Container(), W / 2, 1242);
        progress.addChild(surface('progress-panel', 500, 102, 42));
        progress.addChild(at(art('star', 69, 69), -190, 0));
        progress.addChild(at(surface('progress-track', 250, 40, 19, 0x41200d), -27, 0));
        progress.addChild(at(this.fill, -152, 0));
        progress.addChild(at(surface('counter', 111, 43, 10, 0x51260d), 171, 0));
        progress.addChild(at(this.progressText, 171, 0));
        this.lower.addChild(progress);
        const world = at(new Container(), W / 2, 1177);
        world.addChild(surface('world-label', 326, 58, 23));
        world.addChild(label('Мир 1 · Атлантида', 31));
        this.lower.addChild(world);

        this.eventsPopup = at(new Container(), 717, 702);
        this.eventsPopup.addChild(surface('events-popup', 266, 330, 28, 0xf0d29a));
        const choices: [GoldenName, string][] = [
            ['flags', 'Гонка'], ['target', 'Испытание'], ['wheel', 'Колесо удачи'], ['team-event', 'Командное событие'],
        ];
        for (const [i, [name, title]] of choices.entries()) {
            const row = at(new Container(), 0, -123 + i * 65);
            row.addChild(new Graphics().roundRect(-116, -28, 232, 56, 14).fill(0xffe5b4));
            row.addChild(at(art(name, 52, 48), -83, 0));
            row.addChild(at(label(title, title.length > 13 ? 17 : 22, 0xfff3cb), 13, 0));
            click(row, () => this.info(title, 'Раздел пока недоступен.'));
            this.eventsPopup.addChild(row);
        }
        this.eventsPopup.visible = false;
        this.lower.addChild(this.eventsPopup);

        this.nav.addChild(surface('nav', 856, 197, 65));
        for (const i of titles.keys()) {
            const button = new Container();
            this.navButtons.push(button);
            click(button, () => this.setTab(i));
            this.nav.addChild(button);
        }

        this.page.addChild(bevel(700, 650, 40), at(this.pageTitle, 0, -230), this.pageBody);
        this.modalShade.eventMode = 'static';
        this.modalPanel.addChild(bevel(700, 430, 40), at(this.modalTitle, 0, -125), this.modalBody);
        const close = at(new Container(), 0, 135);
        close.addChild(bevel(260, 75, 35, 0x529b24), label('Закрыть', 32));
        click(close, () => { this.modal.visible = false; });
        this.modalPanel.addChild(close);
        this.modal.addChild(this.modalShade, this.modalPanel);
        this.modal.visible = false;
        this.setTab(2);
    }

    private setTab(index: number) {
        this.tab = index;
        this.logo.visible = index === 2;
        this.lower.visible = index === 2;
        this.page.visible = index !== 2;
        this.pageTitle.text = titles[index];
        this.pageBody.text = index === 0 ? 'Мир 1 · Атлантида\nКампания пока недоступна' : 'Раздел пока недоступен';
        if (this.eventsPopup) this.eventsPopup.visible = false;
        let left = -409;
        this.navButtons.forEach((button, i) => {
            const active = i === index;
            const width = active ? 210 : 152;
            button.removeChildren().forEach((child) => child.destroy({ children: true }));
            button.position.set(left + width / 2, active ? -24 : -2);
            left += width;
            button.addChild(surface(active ? 'active-tab' : 'inactive-tab', width - 3, active ? 225 : 163, 29));
            button.addChild(at(art(icons[i], active ? 159 : 109, active ? 139 : 94), 0, active ? -33 : -21));
            button.addChild(at(label(titles[i], active ? 34 : 27), 0, active ? 72 : 54));
        });
        this.nav.setChildIndex(this.navButtons[index], this.nav.children.length - 1);
    }

    private info(title: string, body: string) {
        this.modalTitle.text = title;
        this.modalBody.text = body;
        this.modal.visible = true;
    }

    private startGame() {
        if (this.leaving) return;
        this.leaving = true;
        this.interactiveChildren = false;
        navigation.showScreen(GameScreen).catch((error: unknown) => {
            console.error(error);
            this.leaving = false;
            this.interactiveChildren = true;
        });
    }

    private refreshProgress() {
        goldenAssets.refresh();
        const count = clearedAtlantisLevels().length;
        this.progressText.text = count + ' / 30';
        this.fill.clear();
        if (count > 0) this.fill.roundRect(0, -16, 250 * count / 30, 32, 15).fill(0x73c930);
    }

    public prepare() {
        this.leaving = false;
        this.modal.visible = false;
        this.time = 0;
        if (this.built) {
            this.setTab(2);
            this.refreshProgress();
        }
    }

    public resize(width: number, height: number) {
        this.viewWidth = width;
        this.viewHeight = height;
        const safe = safeArea();
        const cssScale = width / Math.max(1, window.innerWidth);
        const top = safe.top * cssScale;
        const bottom = safe.bottom * cssScale;
        const scale = Math.min(width / W, Math.max(1, height - top - bottom) / H);
        const logicalHeight = (height - top - bottom) / scale;
        const offset = logicalHeight - H;
        this.root.scale.set(scale);
        this.root.position.set((width - W * scale) / 2, top);
        this.lower.y = offset;
        this.nav.position.set(W / 2, 1402 + offset);
        this.page.position.set(W / 2, logicalHeight / 2);
        this.modalPanel.position.set(W / 2, logicalHeight / 2);
        this.modalShade.clear().rect(-width / scale, -top / scale, width * 3 / scale, height / scale).fill({ color: 0x28170e, alpha: 0.75 });
        const tex = this.background.texture;
        this.background.scale.set(Math.max(width / tex.width, height / tex.height));
        this.background.position.set(width / 2, height / 2);
    }

    public update(ticker: Ticker) {
        if (this.tab !== 2 || this.modal.visible || document.hidden) return;
        this.time += Math.min(ticker.deltaMS, 50) / 1000;
        this.flames.forEach((flame, i) => {
            flame.scale.y = 1 + 0.035 * Math.sin(this.time * 6 + i * 1.8);
            flame.alpha = 0.95 + 0.05 * Math.cos(this.time * 8 + i);
        });
    }

    public async show() {
        await goldenAssets.load();
        if (!this.built) this.build();
        if (goldenAssets.puzzleTexture) this.background.texture = goldenAssets.puzzleTexture;
        this.refreshProgress();
        this.resize(this.viewWidth, this.viewHeight);
        bgm.play('common/bgm-main.mp3', { volume: 0.7 });
        await gsap.fromTo(this.root, { alpha: 0 }, { alpha: 1, duration: 0.25 });
    }

    public async hide() {
        await gsap.to(this.root, { alpha: 0, duration: 0.2 });
    }
}

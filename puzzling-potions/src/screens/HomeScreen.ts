import { Container, Graphics, Sprite, Ticker } from 'pixi.js';
import gsap from 'gsap';
import { navigation } from '../utils/navigation';
import { GameScreen } from './GameScreen';
import { SettingsPopup } from '../popups/SettingsPopup';
import { Label } from '../ui/Label';
import { bgm } from '../utils/audio';

const W = 375;
const H = 700;
const font = 'Arial, sans-serif';
const tabs = ['Карта', 'Таблицы', 'Главная', 'Команда', 'Магазин'];
const tabArt = ['map', 'trophy', 'home', 'team', 'shop'];
const gold = 0xffd77c;
const purple = 0x40216e;

function label(text: string, size = 16, fill = 0xffffff) {
    return new Label(text, { fontFamily: font, fontSize: size, fill, fontWeight: 'bold', align: 'center' });
}

function art(name: string, w: number, h = w) {
    const sprite = Sprite.from('makar-menu-' + name);
    sprite.anchor.set(0.5);
    sprite.scale.set(Math.min(w / sprite.texture.width, h / sprite.texture.height));
    sprite.eventMode = 'none';
    return sprite;
}

/** Layered bevels; all labels remain separate, localisable text. */
function plate(g: Graphics, w: number, h: number, color = purple, light = 0x7549b9) {
    const x = -w / 2;
    const y = -h / 2;
    g.clear().roundRect(x, y + 4, w, h, 15).fill({ color: 0x180b27, alpha: 0.75 });
    g.roundRect(x, y, w, h, 15).fill(0x925313);
    g.roundRect(x + 2, y + 1, w - 4, h - 5, 13).fill(gold);
    g.roundRect(x + 5, y + 4, w - 10, h - 10, 10).fill(color);
    g.roundRect(x + 7, y + 6, w - 14, Math.max(8, h * 0.34), 8).fill(light);
    g.roundRect(x + 12, y + 7, w - 24, 2, 1).fill({ color: 0xffffff, alpha: 0.42 });
    return g;
}

function clickable(button: Container, action: () => void) {
    button.eventMode = 'static';
    button.cursor = 'pointer';
    button.on('pointertap', () => {
        gsap.killTweensOf(button.scale);
        gsap.fromTo(button.scale, { x: 0.95, y: 0.95 }, { x: 1, y: 1, duration: 0.16 });
        action();
    });
}

function teamIcon() {
    const g = new Graphics();
    for (const [x, y, r] of [[-12, -4, 8], [12, -4, 8], [0, -10, 10]]) {
        g.roundRect(x - r, y + 6, r * 2, 19, 7).fill(0xb77413);
        g.roundRect(x - r + 1, y + 5, r * 2 - 2, 16, 6).fill(0xffce4a);
        g.circle(x, y, r).fill(0xa96812).circle(x, y - 1, r - 1.5).fill(0xffdd76);
    }
    return g;
}

export class HomeScreen extends Container {
    public static assetBundles = ['home', 'common', 'game'];
    private readonly background = Sprite.from('makar-game-background');
    private readonly shade = new Graphics();
    private readonly layoutRoot = new Container();
    private readonly mainPage = new Container();
    private readonly otherPage = new Container();
    private readonly nav = new Container();
    private readonly navButtons: Container[] = [];
    private readonly navPlates: Graphics[] = [];
    private readonly title = label('', 28, 0xffdf8b);
    private readonly detail = label('', 16, 0xfff2d9);
    private readonly otherPlay: Container;
    private readonly hero = art('makar-full', 210, 355);
    private readonly modal = new Container();
    private readonly modalTitle = label('', 23, 0xffdf8b);
    private readonly modalDetail = label('', 16, 0xfff2d9);
    private clock = 0;
    private activeTab = 2;
    private leaving = false;

    constructor() {
        super();
        this.background.anchor.set(0.5);
        this.addChild(this.background, this.shade, this.layoutRoot);
        this.layoutRoot.addChild(this.mainPage, this.otherPage);
        this.hero.position.set(W / 2, 337);
        const shadow = new Graphics().ellipse(W / 2, 507, 69, 11).fill({ color: 0x101624, alpha: 0.37 });
        this.mainPage.addChild(shadow, this.hero);
        this.hero.eventMode = 'static';
        this.hero.cursor = 'pointer';
        this.hero.on('pointertap', () => {
            gsap.killTweensOf(this.hero);
            gsap.to(this.hero, { rotation: 0.045, duration: 0.15, yoyo: true, repeat: 3, onComplete: () => { this.hero.rotation = 0; } });
        });
        const banner = new Container();
        banner.position.set(W / 2, 118);
        banner.addChild(plate(new Graphics(), 293, 77));
        const logo = label('Makar’s', 30, 0xffde69);
        logo.y = -15;
        const sub = label('Adventures', 25, 0xfff4db);
        sub.y = 17;
        banner.addChild(logo, sub);
        this.mainPage.addChild(banner);
        const events = [
            ['trophy', 'Гонка', 'Королевская гонка'],
            ['chest', 'Сокровища', 'Охота за сокровищами'],
            ['tasks', 'Задания', 'Ежедневные задания'],
            ['gift', 'Сезон', 'Сезон приключений'],
        ];
        events.forEach(([image, text, full], i) => {
            const button = new Container();
            const frame = new Graphics().circle(0, 0, 31).fill(0x925313).circle(0, -1, 29).fill(gold).circle(0, -1, 26).fill(purple).circle(0, -6, 23).fill(0x7043a9);
            const icon = art(image, 43);
            const name = label(text, 10);
            name.y = 33;
            const strip = new Graphics().roundRect(-36, 24, 72, 19, 6).fill(0x362054).stroke({ color: gold, width: 1 });
            button.addChild(frame, icon, strip, name);
            button.position.set(i < 2 ? 43 : W - 43, 220 + (i % 2) * 107);
            clickable(button, () => this.openInfo(full, 'Событие в разработке.\nБудет доступно после\nподключения игровой системы.'));
            this.mainPage.addChild(button);
        });
        const play = this.makePlay();
        play.position.set(W / 2, 568);
        this.mainPage.addChild(play);

        const panel = new Container();
        panel.position.set(W / 2, 333);
        panel.addChild(plate(new Graphics(), 335, 398));
        this.title.y = -144;
        this.detail.y = -19;
        this.otherPlay = this.makePlay();
        this.otherPlay.y = 132;
        panel.addChild(this.title, this.detail, this.otherPlay);
        this.otherPage.addChild(panel);

        this.buildHeader();
        this.nav.position.set(W / 2, 658);
        this.nav.addChild(new Graphics().roundRect(-185, -36, 370, 78, 12).fill(0x956024).roundRect(-182, -33, 364, 75, 10).fill(0x3e246e));
        tabs.forEach((text, i) => {
            const b = new Container();
            const g = new Graphics();
            const icon = i === 3 ? teamIcon() : art(tabArt[i], 40);
            icon.position.set(0, -9);
            const name = label(text, 11);
            name.y = 23;
            b.addChild(g, icon, name);
            b.x = (i - 2) * 72;
            clickable(b, () => this.setTab(i));
            this.navButtons.push(b);
            this.navPlates.push(g);
            this.nav.addChild(b);
        });
        this.layoutRoot.addChild(this.nav);

        const block = new Graphics().rect(0, 0, W, H).fill({ color: 0x0d071c, alpha: 0.75 });
        block.eventMode = 'static';
        const dialog = new Container();
        dialog.position.set(W / 2, H / 2);
        dialog.addChild(plate(new Graphics(), 327, 238));
        this.modalTitle.y = -65;
        this.modalDetail.y = -4;
        const close = new Container();
        close.addChild(plate(new Graphics(), 165, 43, 0x317d1b, 0x7ac745), label('Закрыть', 19));
        close.y = 79;
        clickable(close, () => { this.modal.visible = false; });
        dialog.addChild(this.modalTitle, this.modalDetail, close);
        this.modal.addChild(block, dialog);
        this.modal.visible = false;
        this.layoutRoot.addChild(this.modal);
        this.setTab(2);
    }

    private buildHeader() {
        const header = new Container();
        header.position.set(W / 2, 41);
        header.addChild(plate(new Graphics(), 366, 57));
        const avatar = art('avatar', 62);
        avatar.x = -151;
        header.addChild(avatar);
        const resources = [['coin', '0'], ['heart', '5'], ['gem', '0']];
        resources.forEach(([name, amount], i) => {
            const container = new Container();
            container.x = -76 + 85 * i;
            const base = new Graphics().roundRect(-39, -16, 77, 32, 9).fill(0x2a174f).stroke({ color: gold, width: 1 });
            const icon = art(name, 29);
            icon.x = -22;
            const count = label(amount, 20);
            count.x = 12;
            container.addChild(base, icon, count);
            header.addChild(container);
        });
        const settings = new Container();
        settings.x = 154;
        settings.addChild(new Graphics().circle(0, 0, 19).fill(gold).circle(0, 0, 16).fill(purple), art('gear', 25));
        clickable(settings, () => { navigation.presentPopup(SettingsPopup); });
        header.addChild(settings);
        const preview = label('Тестовые ресурсы', 10, 0xffe1a3);
        preview.y = 34;
        header.addChild(preview);
        this.layoutRoot.addChild(header);
    }

    private makePlay() {
        const button = new Container();
        const g = plate(new Graphics(), 278, 80, 0x226d17, 0x81c94a);
        const title = label('Уровень 1', 27);
        title.y = -13;
        const play = label('▶  Играть', 21, 0xfff1bd);
        play.y = 17;
        button.addChild(g, title, play);
        clickable(button, () => this.startGame());
        return button;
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

    private openInfo(title: string, detail: string) {
        this.modalTitle.text = title;
        this.modalDetail.text = detail;
        this.modal.visible = true;
    }

    private setTab(index: number) {
        if (this.activeTab !== index) {
            gsap.killTweensOf(this.mainPage);
            gsap.killTweensOf(this.otherPage);
        }
        this.activeTab = index;
        this.mainPage.visible = index === 2;
        this.otherPage.visible = index !== 2;
        this.otherPlay.visible = index === 0;
        this.title.text = tabs[index];
        this.detail.text = [
            'Волшебное королевство\n\nУровень 1 доступен.\nСледующие уровни появятся\nпосле внедрения карты.',
            'Рейтинги ещё не подключены.\nЗдесь будут только реальные\nигроки и команды.',
            '',
            'Команды и обмен жизнями\nбудут доступны после\nподключения аккаунтов.',
            'Магазин в разработке.\nПокупки и списания\nпока недоступны.',
        ][index];
        this.navButtons.forEach((b, i) => {
            const active = i === index;
            b.y = active ? -7 : 0;
            plate(this.navPlates[i], active ? 78 : 68, active ? 79 : 67, active ? 0x6840aa : purple, active ? 0x9b70ec : 0x68419e);
        });
        this.nav.setChildIndex(this.navButtons[index], this.nav.children.length - 1);
        const page = index === 2 ? this.mainPage : this.otherPage;
        gsap.fromTo(page, { alpha: 0.65 }, { alpha: 1, duration: 0.18 });
    }

    public prepare() {
        this.leaving = false;
        this.modal.visible = false;
        this.clock = 0;
        this.hero.rotation = 0;
        this.setTab(2);
    }

    public resize(width: number, height: number) {
        const texture = this.background.texture;
        this.background.scale.set(Math.max(width / texture.width, height / texture.height));
        this.background.position.set(width / 2, height / 2);
        this.shade.clear().rect(0, 0, width, height).fill({ color: 0x13102e, alpha: 0.18 });
        const scale = Math.min(width / W, height / H, 1.45);
        this.layoutRoot.scale.set(scale);
        this.layoutRoot.position.set((width - W * scale) / 2, (height - H * scale) / 2);
    }

    public update(ticker: Ticker) {
        if (this.activeTab !== 2 || this.modal.visible || document.hidden) return;
        this.clock += Math.min(ticker.deltaMS, 50) / 1000;
        this.hero.y = 337 + Math.sin(this.clock * 1.8) * 2;
    }

    public async show() {
        bgm.play('common/bgm-main.mp3', { volume: 0.7 });
        await gsap.fromTo(this.layoutRoot, { alpha: 0 }, { alpha: 1, duration: 0.3 });
    }

    public async hide() {
        gsap.killTweensOf(this.hero);
        await gsap.to(this.layoutRoot, { alpha: 0, duration: 0.2 });
    }
}

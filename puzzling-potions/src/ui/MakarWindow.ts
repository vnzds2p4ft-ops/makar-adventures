import { Container, Graphics, Rectangle } from 'pixi.js';
import gsap from 'gsap';
import { Label } from './Label';

const font = 'Arial Rounded MT Bold, Arial, sans-serif';

/** Shared, responsive modal skin. All coordinates inside the panel are logical units. */
export class MakarWindow extends Container {
    public readonly panel = new Container();
    public readonly heading: Label;
    private readonly veil = new Graphics();
    private readonly skin = new Graphics();
    private readonly panelHeight: number;

    constructor(title: string, height: number) {
        super();
        this.panelHeight = height;
        this.veil.eventMode = 'static';
        this.addChild(this.veil, this.panel);
        const y = -height / 2;
        this.skin
            .roundRect(-165, y + 6, 330, height, 24)
            .fill(0x482918)
            .roundRect(-165, y, 330, height, 24)
            .fill(0x9e651d)
            .roundRect(-162, y + 2, 324, height - 4, 22)
            .fill(0xffd982)
            .roundRect(-157, y + 7, 314, height - 14, 19)
            .fill(0x3b2166)
            .roundRect(-152, y + 12, 304, 62, 16)
            .fill(0x7446b1)
            .roundRect(-151, y + 78, 302, height - 91, 14)
            .fill(0x2e1a50);
        this.heading = new Label(title, { fontFamily: font, fontSize: 26, fontWeight: 'bold', fill: 0xffe59d });
        this.heading.y = y + 43;
        this.panel.addChild(this.skin, this.heading);
    }

    public resize(width: number, height: number) {
        this.veil.clear().rect(0, 0, width, height).fill({ color: 0x110a24, alpha: 0.79 });
        this.panel.position.set(width / 2, height / 2);
        this.panel.scale.set(Math.min((width - 16) / 330, (height - 24) / (this.panelHeight + 8), 1.4));
    }

    public async show() {
        gsap.killTweensOf(this.panel.pivot);
        gsap.killTweensOf(this);
        this.alpha = 0;
        this.panel.pivot.y = -24;
        gsap.to(this, { alpha: 1, duration: 0.18 });
        await gsap.to(this.panel.pivot, { y: 0, duration: 0.3, ease: 'back.out(1.5)' });
    }

    public async hide() {
        gsap.killTweensOf(this.panel.pivot);
        gsap.killTweensOf(this);
        await gsap.to(this, { alpha: 0, duration: 0.16 });
    }
}

export function makarButton(text: string, action: () => void, purple = false) {
    const button = new Container();
    const plate = new Graphics()
        .roundRect(-125, -22, 250, 49, 15)
        .fill(0x654019)
        .roundRect(-125, -25, 250, 49, 15)
        .fill(0xe8b64e)
        .roundRect(-120, -20, 240, 39, 11)
        .fill(purple ? 0x503181 : 0x398c22)
        .roundRect(-116, -18, 232, 15, 7)
        .fill(purple ? 0x8456bf : 0x74c744);
    const label = new Label(text, { fontFamily: font, fontWeight: 'bold', fill: 0xffffff, fontSize: 19 });
    button.addChild(plate, label);
    button.hitArea = new Rectangle(-125, -25, 250, 52);
    button.eventMode = 'static';
    button.cursor = 'pointer';
    button.on('pointertap', action);
    return button;
}

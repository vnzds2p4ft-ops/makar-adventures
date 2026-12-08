import { Container, Graphics, Sprite } from 'pixi.js';

/** A compact game board, drawn behind the existing Match3 sprites. */
export class Shelf extends Container {
    private readonly base: Container;

    constructor() {
        super();
        this.base = new Container();
        this.addChild(this.base);
    }

    /** Rebuild the board to match the current rectangular grid. */
    public setup(options: { rows: number; columns: number; tileSize: number }) {
        this.reset();
        const { rows, columns, tileSize } = options;
        const width = columns * tileSize;
        const height = rows * tileSize;
        const x = -width / 2;
        const y = -height / 2;

        const frame = new Graphics();
        frame.roundRect(x - 6, y - 4, width + 12, height + 12, 9).fill({ color: 0x111e24, alpha: 0.6 });
        frame.roundRect(x - 5, y - 5, width + 10, height + 10, 8).fill(0x925019);
        frame.roundRect(x - 4, y - 4, width + 8, height + 8, 7).fill(0xf2c35d);
        frame.roundRect(x - 2, y - 2, width + 4, height + 4, 5).fill(0xffe6a1);
        frame.roundRect(x - 1, y - 1, width + 2, height + 2, 3).fill(0x214d3d);
        this.base.addChild(frame);

        const background = Sprite.from('makar-board');
        background.anchor.set(0.5);
        background.width = width;
        background.height = height;
        this.base.addChild(background);

        const cells = new Graphics();
        for (let row = 0; row < rows; row++) {
            for (let column = 0; column < columns; column++) {
                const cx = x + column * tileSize;
                const cy = y + row * tileSize;
                const alpha = (row + column) % 2 === 0 ? 0.08 : 0.16;
                cells.rect(cx, cy, tileSize, tileSize).fill({ color: 0x001b20, alpha });
                cells.rect(cx + 0.5, cy + 0.5, tileSize - 1, tileSize - 1).stroke({
                    color: 0xa2cfb8,
                    alpha: 0.12,
                    width: 1,
                });
            }
        }
        this.base.addChild(cells);
    }

    /** Release previous board display objects, leaving shared textures intact. */
    public reset() {
        for (const child of this.base.removeChildren()) {
            child.destroy();
        }
    }
}

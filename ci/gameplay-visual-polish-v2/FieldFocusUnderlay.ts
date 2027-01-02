import { Container, Graphics } from 'pixi.js';
import { focusMaskRuns } from './VisualFocusV2';
/** A screen-local presentation layer. Particles are below live chips and
 * above the ground art. The actual board/piece mask remains untouched. */
export class FieldFocusUnderlay {
    private readonly root = new Container();
    private readonly clip = new Graphics();
    private epoch?: number;
    private rows = 0;
    private columns = 0;
    private tile = 0;
    private mask?: readonly string[];
    constructor(parent: Container, chips: Container, air: Container, fragments: Container) {
        this.root.eventMode = this.clip.eventMode = 'none';
        this.root.visible = false;
        this.root.addChild(air, fragments);
        parent.addChildAt(this.clip, parent.getChildIndex(chips));
        parent.addChildAt(this.root, parent.getChildIndex(chips));
        this.root.mask = this.clip;
    }
    sync(epoch: number, rows: number, columns: number, tile: number, mask?: readonly string[]) {
        if (
            this.epoch === epoch &&
            this.rows === rows &&
            this.columns === columns &&
            this.tile === tile &&
            this.mask === mask
        )
            return;
        this.epoch = epoch;
        this.rows = rows;
        this.columns = columns;
        this.tile = tile;
        this.mask = mask;
        this.clip.clear();
        const runs = focusMaskRuns(rows, columns, tile, mask);
        this.root.visible = runs.length > 0;
        if (!runs.length) return;
        for (const run of runs) this.clip.rect(run.x, run.y, run.width, run.height);
        this.clip.fill(0xffffff);
    }
    clear() {
        this.epoch = undefined;
        this.mask = undefined;
        this.root.visible = false;
        this.clip.clear();
    }
    destroy() {
        this.root.mask = null;
        this.root.destroy({ children: true });
        this.clip.destroy();
    }
}

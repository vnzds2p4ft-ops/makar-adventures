import assert from 'node:assert/strict';
export function patchMotionHost(s){
 const one=(regex,value,label)=>{const matches=[...s.matchAll(new RegExp(regex.source,regex.flags.includes('g')?regex.flags:regex.flags+'g'))];assert.equal(matches.length,1,'C04.03 motion host '+label);s=s.replace(regex,value);};
 one(/(bannerFrame\??:\s*\(now:\s*number,\s*enabled:\s*boolean\)\s*=>[^\n]+;)/,
 '$1\n    homeControlMotionFrame?: (enabled: boolean) => { canvas: HTMLCanvasElement; box: [number, number, number, number]; changed: boolean } | undefined;', 'runtime type');
 one(/(this\.updateHomeLife\(now,\s*active\);)/,'this.updateHomeControlsMotion(enabled);\n        $1','existing lifecycle clock');
 one(/(this\.runtime\.resize\([^;]+\);)/,'this.hideHomeControlsMotion();\n        $1','resize');
 one(/(this\.showDock\s*=\s*visible;)/,'$1\n        if (!visible) this.hideHomeControlsMotion();','dock visibility');
 one(/(if\s*\(island\)\s*this\.homeLife\?\.hide\(\);)/,'$1\n        if (this.runtime.isMainActive?.() === false) this.hideHomeControlsMotion();','view visibility');
 one(/(this\.motionFailed\s*=\s*true;)/,'$1\n            this.hideHomeControlsMotion();','fallback');
 one(/(if\s*\(\s*this\.runtime\.setState\([\s\S]*?\)\s*\)\s*this\.texture\.source\.update\(\);)/,
 '$1\n        this.updateHomeControlsMotion(true);','immediate press/state frame');
 one(/(private\s+bannerMotionSprite\??:\s*Sprite;)/, `private homeControlsSprite?: Sprite;
    private homeControlsTexture?: Texture;
    private homeControlsFailed = false;
    private hideHomeControlsMotion() {
        if (this.homeControlsSprite) this.homeControlsSprite.visible = false;
        // Tell the runtime to discard an in-progress optical press.
        this.runtime.homeControlMotionFrame?.(false);
    }
    private updateHomeControlsMotion(enabled: boolean) {
        if (this.homeControlsFailed || !this.runtime.homeControlMotionFrame) return;
        try {
            const canAnimate = enabled && this.showDock && this.renderable && this.visibleForReward() && this.runtime.isMainActive?.() !== false;
            const frame = this.runtime.homeControlMotionFrame(canAnimate);
            if (!canAnimate || !frame || !frame.box.every(Number.isFinite) || frame.box[2] <= 0 || frame.box[3] <= 0) {
                if (this.homeControlsSprite) this.homeControlsSprite.visible = false;
                return;
            }
            if (!this.homeControlsSprite) {
                const texture = Texture.from(frame.canvas);
                this.homeControlsTexture = texture;
                const sprite = new Sprite(texture);
                sprite.eventMode = 'none';
                sprite.anchor.set(0);
                sprite.visible = false;
                this.homeControlsSprite = sprite;
                this.addChildAt(sprite, this.getChildIndex(this.hits));
            }
            const sprite = this.homeControlsSprite;
            const [x, y, w, h] = frame.box;
            if (sprite.x !== x || sprite.y !== y) sprite.position.set(x, y);
            if (sprite.width !== w) sprite.width = w;
            if (sprite.height !== h) sprite.height = h;
            if (frame.changed) this.homeControlsTexture?.source.update();
            sprite.visible = true;
        } catch (error) {
            this.homeControlsFailed = true;
            this.releaseHomeControlsMotion();
            console.warn('[Home Controls] static art retained', error);
        }
    }
    private releaseHomeControlsMotion() {
        this.homeControlsSprite?.destroy();
        this.homeControlsSprite = undefined;
        this.homeControlsTexture?.destroy(true);
        this.homeControlsTexture = undefined;
    }
    $1`,'bounded texture host');
 one(/(this\.releaseBannerMotion\(\);\s*this\.runtime\.destroy\(\);)/,'this.releaseHomeControlsMotion();\n        $1','resource release');
 return s;
}

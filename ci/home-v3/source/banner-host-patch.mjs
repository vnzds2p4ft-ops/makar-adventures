// Late overlay. Patch the live host, after historical release installers and
// the island input layer have been applied. Old runtime remains supported.
export function patchHomeBanner(s){
 const once=(re,fn,label)=>{
  const matches=[...s.matchAll(new RegExp(re.source,re.flags.includes('g')?re.flags:re.flags+'g'))];
  if(matches.length!==1)throw Error('Sapphire banner host: expected one '+label+', got '+matches.length);
  s=s.replace(re,fn);
 };
 once(/(hitBoxes:\s*\(\)\s*=>\s*Hit\[\];)/, '$1\n    bannerFrame?: (now: number, enabled: boolean) => { canvas: HTMLCanvasElement; box: [number, number, number, number]; changed: boolean } | undefined;', 'optional runtime frame');
 // The existing activity clock already pauses while overlays/reward flights
 // are active. Reuse it; do not run a second ticker or repaint the big texture.
 once(/this\.runtime\.animate\(\s*([\w$]+)\s*,\s*((?!false\b|true\b)[A-Za-z_$][\w$]*)\s*\)/,
 (_,now,enabled)=>'this.animateWithBanner('+now+', '+enabled+')','active home motion call');
 once(/(\n[ \t]*)((?:private\s+|public\s+)?renderLatest\(\)\s*(?::\s*void\s*)?\{)/,
 (_,indent,method)=>indent+`private bannerMotionSprite?: Sprite;
    private bannerMotionTexture?: Texture;
    private bannerMotionFailed = false;
    private animateWithBanner(now: number, enabled: boolean) {
        const changed = this.runtime.animate(now, enabled);
        if (!this.bannerMotionFailed && this.runtime.bannerFrame) {
            try {
                const frame = this.runtime.bannerFrame(now, enabled);
                if (!frame) {
                    if (this.bannerMotionSprite) this.bannerMotionSprite.visible = false;
                } else {
                    if (!this.bannerMotionSprite) {
                        const texture = Texture.from(frame.canvas);
                        this.bannerMotionTexture = texture;
                        const sprite = new Sprite(texture);
                        sprite.eventMode = 'none';
                        this.bannerMotionSprite = sprite;
                        this.addChildAt(sprite, this.getChildIndex(this.hits));
                    }
                    const sprite = this.bannerMotionSprite;
                    sprite.visible = true;
                    const [x, y, w, h] = frame.box;
                    sprite.position.set(x, y);
                    sprite.width = w;
                    sprite.height = h;
                    if (frame.changed) this.bannerMotionTexture?.source.update();
                }
            } catch (error) {
                this.bannerMotionFailed = true;
                this.releaseBannerMotion();
                console.warn('[Sapphire Banner] static art retained', error);
            }
        }
        return changed;
    }
    private releaseBannerMotion() {
        if (this.bannerMotionSprite) {
            this.bannerMotionSprite.destroy();
            this.bannerMotionSprite = undefined;
        }
        if (this.bannerMotionTexture) {
            this.bannerMotionTexture.destroy(true);
            this.bannerMotionTexture = undefined;
        }
    }`+indent+method+
 '\n        if (this.bannerMotionSprite && (!this.showDock || !this.visible)) this.bannerMotionSprite.visible = false;', 'motion fields and method');
 once(/(this\.runtime\.destroy\(\);)/,'this.releaseBannerMotion();\n        $1','resource release');
 return s;
}

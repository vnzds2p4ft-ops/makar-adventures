/** Pure presentation state; no timers, game actions, or persistent state. */
export type PortraitFrame='observe'|'blink-half'|'blink-closed'|'look-down'|'look-right'|'joy'|'worry';
const joyClips = new Set(['light-joy','joy','excitement','superjoy','surprise','applause','victory','greeting']);
const worryClips = new Set(['worry','disappointment','sadness']);
const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v));
export class MakarPortraitMotion {
    private blinkAt=2800;
    private blinkElapsed=-1;
    private clock=0;
    private gaze:PortraitFrame='observe';
    private waitingGaze:PortraitFrame='observe';
    private gazeDelay=0;
    public frame:PortraitFrame='observe';
    public y=0;
    public rotation=0;
    public reset() {
        this.blinkAt=2800;this.blinkElapsed=-1;this.clock=0;
        this.gaze=this.waitingGaze=this.frame='observe';this.gazeDelay=this.y=this.rotation=0;
    }
    public tick(ms:number,target:number,clip:string,active:boolean,reduced=false) {
        const dt=Number.isFinite(ms)?clamp(ms,0,50):0;
        if(reduced) {this.frame=active&&joyClips.has(clip)?'joy':active&&worryClips.has(clip)?'worry':'observe';this.y=this.rotation=0;return;}
        this.clock+=dt;
        const next=target<-.24?'observe':target>.42?'look-right':'look-down';
        if(next!==this.waitingGaze){this.waitingGaze=next;this.gazeDelay=85;}
        if(this.gazeDelay>0){this.gazeDelay=Math.max(0,this.gazeDelay-dt);if(this.gazeDelay===0)this.gaze=this.waitingGaze;}
        const emotion=active&&joyClips.has(clip)?'joy':active&&worryClips.has(clip)?'worry':null;
        // Do not interrupt a deliberate emotional response with unrelated blink art.
        if(emotion){this.blinkElapsed=-1;this.blinkAt=Math.max(this.blinkAt,500);this.frame=emotion;}
        else {
            if(this.blinkElapsed<0){this.blinkAt-=dt;if(this.blinkAt<=0)this.blinkElapsed=0;}
            else this.blinkElapsed+=dt;
            if(this.blinkElapsed>=168){this.blinkElapsed=-1;this.blinkAt=3300+450*Math.sin(this.clock*.0017);}
            this.frame=this.blinkElapsed<0?this.gaze:this.blinkElapsed<48?'blink-half':this.blinkElapsed<116?'blink-closed':'blink-half';
        }
        // Sub-pixel idle movement; the independently registered ring stays fixed.
        const wave=Math.sin(this.clock*.0021);
        this.y=.42*wave;
        this.rotation=.004*Math.sin(this.clock*.0013);
    }
}

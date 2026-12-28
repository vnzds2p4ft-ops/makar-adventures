import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(dir,'../../puzzling-potions');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const write=(file,s)=>fs.writeFileSync(path.join(root,file),s);
function patch(file,from,to){
 const s=read(file);if(s.includes(to))return;
 assert.equal(s.split(from).length,2,'Home Life unique anchor: '+file+' '+from);
 write(file,s.replace(from,to));
}
const home='src/ui/AdventureCraftedHome.ts',runtime='public/adventure-crafted/home-v3/runtime.mjs';
fs.copyFileSync(path.join(dir,'HomeLifeMotion.ts'),path.join(root,'src/ui/HomeLifeMotion.ts'));
patch(runtime,"let view='puzzle',l,viewport,state,last='',dirty=true,disposed=false,lost=false,profile={};",
 "let view='puzzle',l,viewport,state,last='',dirty=true,disposed=false,lost=false,profile={};\n let lifeSpecLayout,lifeSpecCache;");
patch(runtime,"  isIslandActive(){return view==='island';},",`  isIslandActive(){return view==='island';},
  homeLifeSpec(){
   if(disposed||lost||!l||!state||state.showDock===false||view!=='puzzle')return;
   if(lifeSpecLayout!==l){
    const bg=assets['scenes/'+world+'-landscape'];
    const [x,y,w,h]=ledgeFit(assets['actions/sapphire-events'],l.events);
    lifeSpecCache={world,viewport:[l.w,l.h],landscape:landscapeBox(bg,l),
     play:ledgeFit(assets['actions/sapphire-level'],l.play),event:[x+w*.885,y+h*.205,Math.min(w,h)*.087]};
    lifeSpecLayout=l;
   }
   return lifeSpecCache;
  },`);
patch(home,"import type { ReferenceHome } from './ReferenceHome';","import type { ReferenceHome } from './ReferenceHome';\nimport { HomeLifeMotion, type HomeLifeSpec } from './HomeLifeMotion';");
patch(home,"    isIslandActive?: () => boolean;","    isIslandActive?: () => boolean;\n    homeLifeSpec?: () => HomeLifeSpec | undefined;");
patch(home,"    private motionCheckAt = -Infinity;","    private motionCheckAt = -Infinity;\n    private homeLife?: HomeLifeMotion;\n    private homeLifeFailed = false;\n    private readonly reduceHomeLife = window.matchMedia?.('(prefers-reduced-motion: reduce)');");
patch(home,"home-v3/runtime.mjs?v=29","home-v3/runtime.mjs?v=30");
patch(home,"        this.showDock = visible;","        this.showDock = visible;\n        if (!visible) this.homeLife?.hide();");
patch(home,"        this.runtime.resize(w, h, safe, window.devicePixelRatio || 1);","        this.homeLife?.hide();\n        this.runtime.resize(w, h, safe, window.devicePixelRatio || 1);");
patch(home,"        const island = this.runtime.isIslandActive?.() === true;","        const island = this.runtime.isIslandActive?.() === true;\n        if (island) this.homeLife?.hide();");
patch(home,"        this.pressed = name;","        this.pressed = name;\n        if (name) this.homeLife?.hide();");
patch(home,"        const active = enabled && this.visibleForReward() && !this.puzzleFlight.active && !this.rewardFlight.active;","        const active = enabled && this.visibleForReward() && !this.puzzleFlight.active && !this.rewardFlight.active;\n        this.updateHomeLife(now, active);");
patch(home,"            this.motionFailed = true;","            this.motionFailed = true;\n            this.homeLife?.hide();");
patch(home,"    private bannerMotionSprite?: Sprite;",`    private updateHomeLife(now: number, active: boolean) {
        if (this.homeLifeFailed) return;
        try {
            if (!active || this.pressed || this.reduceHomeLife?.matches) {
                this.homeLife?.hide();
                return;
            }
            const spec = this.runtime.homeLifeSpec?.();
            if (!spec) {
                this.homeLife?.hide();
                return;
            }
            this.homeLife ??= new HomeLifeMotion(this, this.surface);
            this.homeLife.update(now, spec, true, this.latest?.eventRewardReady === true);
        } catch (error) {
            this.homeLifeFailed = true;
            this.homeLife?.destroy();
            this.homeLife = undefined;
            console.warn('[Home Life] static art retained', error);
        }
    }
    private bannerMotionSprite?: Sprite;`);
patch(home,"        this.disposed = true;\n        this.puzzleFlight.stop();","        this.disposed = true;\n        this.homeLife?.destroy();\n        this.homeLife = undefined;\n        this.puzzleFlight.stop();");
const p=JSON.parse(read('package.json')),cmd='node ../ci/home-screen-life-v1/regression.cjs && ';
for(const key of ['prebuild','test:build-output'])if(!p.scripts[key].startsWith(cmd))p.scripts[key]=cmd+p.scripts[key];
write('package.json',JSON.stringify(p,null,2)+'\n');
console.log('[Home Life 1.0] installed');

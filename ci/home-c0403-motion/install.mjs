import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
import {patchMotionHost} from './host-patch.mjs';
const dir=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(dir,'../../puzzling-potions'),home=path.join(root,'public/adventure-crafted/home-v3');
const r=p=>fs.readFileSync(p,'utf8'),w=(p,s)=>fs.writeFileSync(p,s);
const one=(s,a,b)=>{assert.equal(s.split(a).length,2,'C04.03 motion anchor: '+a.slice(0,100));return s.replace(a,b);};
fs.copyFileSync(path.join(dir,'control-motion.mjs'),path.join(home,'control-motion.mjs'));
const glow=path.join(home,'play-glow.mjs');
w(glow,one(r(glow),'c.globalAlpha=pressed?1:.87;', "c.globalAlpha=typeof pressed==='number'?.87+.13*Math.max(0,Math.min(1,pressed)):(pressed?1:.87);"));
const ref=path.join(home,'reference-home.mjs');w(ref,one(r(ref),"./play-glow.mjs?v=1","./play-glow.mjs?v=1&motion=1"));
const controller=path.join(home,'control-motion.mjs');let c=r(controller);
c=one(c,"./reference-home.mjs?v=2","./reference-home.mjs?v=2&motion=1");
c=one(c,"./play-glow.mjs?v=1","./play-glow.mjs?v=1&motion=1");w(controller,c);
const runtime=path.join(home,'runtime.mjs');let s=r(runtime);
s=one(s,"from './reference-home.mjs?v=2';","from './reference-home.mjs?v=2&motion=1';\nimport {createHomeControlMotion} from './control-motion.mjs?v=1';");
s=one(s,'const bannerMotion=createBannerMotion();','const bannerMotion=createBannerMotion();\n const homeControlMotion=createHomeControlMotion();');
s=one(s,'  bannerFrame(now,enabled){',`  homeControlMotionFrame(enabled){
   if(disposed||lost)return;
   const active=!!enabled&&view==='home'&&state?.showDock!==false&&!globalThis.document?.hidden;
   const reduced=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
   return homeControlMotion.frame(globalThis.performance?.now()??Date.now(),active,reduced,l,state,reference,badge,paintEventRewardBadge);
  },
  bannerFrame(now,enabled){`);
s=one(s,'bannerMotion.destroy();island.destroy();','homeControlMotion.destroy();bannerMotion.destroy();island.destroy();');w(runtime,s);
const host=path.join(root,'src/ui/AdventureCraftedHome.ts');let h=one(r(host),'home-v3/runtime.mjs?v=43','home-v3/runtime.mjs?v=44');w(host,patchMotionHost(h));
const pp=path.join(root,'package.json'),pkg=JSON.parse(r(pp));for(const k of ['prebuild','test:build-output'])pkg.scripts[k]='node ../ci/home-c0403-motion/regression.mjs && '+pkg.scripts[k];w(pp,JSON.stringify(pkg,null,2)+'\n');
console.log('[Home C04.03 Motion] finite Play press, true level transition and new reward badges; one small transient texture, reduced motion and navigation preserved.');

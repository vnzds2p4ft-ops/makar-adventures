import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(process.argv[2]??path.join(dir,'../../puzzling-potions'));
const pending=new Map(),read=f=>fs.readFileSync(path.join(root,f),'utf8'),stage=(f,b)=>pending.set(f,b);
function change(s,a,b,label){
 if(s.includes(b))return s;
 const token=/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|[A-Za-z_$][\w$]*|(?:\d+\.\d+|\.\d+|\d+)|[^\s]/g;
 const esc=x=>x.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g,'\\$&');
 const re=new RegExp((a.match(token)??[]).map(x=>/^0?\.\d+$/.test(x)?'0?'+esc(x.replace(/^0/,'')):esc(x)).join('\\s*'),'g');
 assert.equal([...s.matchAll(re)].length,1,'Scarab choreography V2 anchor: '+label);
 return s.replace(re,()=>b);
}
function edit(f,fn){const s=read(f);if(!s.includes('SCARAB_CHOREOGRAPHY_V2'))stage(f,fn(s)+'\n// SCARAB_CHOREOGRAPHY_V2\n');}
for(const f of ['ScarabV7Motion.ts','ScarabVolleyMotion.ts'])stage('src/ui/'+f,fs.readFileSync(path.join(dir,'src',f)));
edit('src/match3/Match3Board.ts',s=>{
 s=change(s,'station = departure.station; if (departure.delayMs && !(await this.waitForSpecial(departure.delayMs, epoch))) return false;',`station = departure.station;
        // Simultaneous visual departure for genuine 3D scarabs. Move the
        // old stagger to the lock hold so the real impact schedule is unchanged.
        const sweepTogether = !!departure.scarabStation && !reducedEffects() && !!getScarabV7(name);
        if (!sweepTogether && departure.delayMs && !(await this.waitForSpecial(departure.delayMs, epoch))) return false;`,'immediate launch');
 return change(s,'extra: extraTravel, reduced: reducedEffects(), station:',`extra: extraTravel, stagger: sweepTogether ? departure.delayMs : 0, reduced: reducedEffects(), station:`,'hold old stagger inside visual playback');
});
edit('src/ui/ScarabV7Flight.ts',s=>{
 s=change(s,"import { createScarabFlight, type ScarabPoint } from './ScarabV7Motion';","import { createScarabFlight, scarabPlaybackTime, type ScarabPoint } from './ScarabV7Motion';",'playback clock');
 s=change(s,'extra: number; reduced: boolean;','extra: number; stagger?: number; reduced: boolean;','optional retained stagger');
 s=change(s,'const duration = path.contactTime * 1000 + Math.max(0, h.extra);',`const baseDuration = path.contactTime * 1000 + Math.max(0, h.extra);
    const stagger = h.reduced ? 0 : Math.max(0, h.stagger ?? 0);
    const duration = baseDuration + stagger;`,'exact old hit deadline');
 s=change(s,'const time = (age / duration) * path.contactTime;', 'const time = scarabPlaybackTime(age, baseDuration, path.contactTime, path.attackAt, stagger);','separate departure and lock hold');
 return change(s,'shadow.position.set(p.groundX, p.groundY + tile * 0.25);',`if (h.station && !h.reduced) model.scale.x = Math.abs(model.scale.x) * (p.flipX ? -1 : 1);
        shadow.position.set(p.groundX, p.groundY + tile * 0.25);`,'side-facing primary atlas orientation');
});
edit('scripts/scarab-v7-regression.cjs',s=>change(s,'assert.ok(p.sample(M.DEPLOY).scale>1.7&&p.sample(M.DEPLOY).y<-50);','assert.ok(p.sample(M.DEPLOY).scale>=1.40&&p.sample(M.DEPLOY).scale<=1.44&&p.sample(M.DEPLOY).y<-50);','new intentionally reduced camera approach'));
stage('scripts/scarab-formation-v1-regression.cjs',fs.readFileSync(path.join(dir,'regression.cjs')));
for(const [f,b] of pending){const dest=path.join(root,f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,b);}
console.log('[Scarab Choreography V2] True simultaneous lateral separation before front-facing search, smaller scale, exact prior impact deadlines.');

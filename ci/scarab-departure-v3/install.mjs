import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(process.argv[2]??path.join(dir,'../../puzzling-potions'));
const pending=new Map(),read=f=>fs.readFileSync(path.join(root,f),'utf8'),stage=(f,b)=>pending.set(f,b);
function change(s,a,b,label){
 if(s.includes(b))return s;
 const token=/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|[A-Za-z_$][\w$]*|(?:\d+\.\d+|\.\d+|\d+)|[^\s]/g;
 const esc=x=>x.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g,'\\$&');
 const re=new RegExp((a.match(token)??[]).map(x=>/^0?\.\d+$/.test(x)?'0?'+esc(x.replace(/^0/,'')):esc(x)).join('\\s*'),'g');
 assert.equal([...s.matchAll(re)].length,1,'Scarab departure V3 anchor: '+label);
 return s.replace(re,()=>b);
}
function edit(f,fn){const s=read(f);if(!s.includes('SCARAB_DEPARTURE_V3'))stage(f,fn(s)+'\n// SCARAB_DEPARTURE_V3\n');}
for(const f of ['ScarabV7Motion.ts','ScarabVolleyMotion.ts'])stage('src/ui/'+f,fs.readFileSync(path.join(dir,'src',f)));
edit('src/match3/Match3Board.ts',s=>{
 s=change(s,`const sweepTogether = !!departure.scarabStation && !reducedEffects() && !!getScarabV7(name);
        if (!sweepTogether && departure.delayMs && !(await this.waitForSpecial(departure.delayMs, epoch))) return false;`,`const stagedScarab = !!departure.scarabStation && !reducedEffects() && !!getScarabV7(name);
        const visualDelay = stagedScarab ? departure.scarabStation?.visualDelayMs ?? 0 : departure.delayMs;
        if (visualDelay && !(await this.waitForSpecial(visualDelay, epoch))) return false;`,'respect lane launch order');
 s=s.replace('// Simultaneous visual departure for genuine 3D scarabs. Move the\n        // old stagger to the lock hold so the real impact schedule is unchanged.','// Staged spatial launch for genuine 3D scarabs; preserve the original hit deadlines.');
 return change(s,'stagger: sweepTogether ? departure.delayMs : 0,','stagger: stagedScarab ? departure.delayMs - visualDelay : 0,','signed correction preserves hit deadlines');
});
edit('src/ui/ScarabV7Flight.ts',s=>change(s,'const stagger = h.reduced ? 0 : Math.max(0, h.stagger ?? 0);', 'const stagger = h.reduced ? 0 : Math.max(-380, h.stagger ?? 0);','permit bounded later-scan compression'));
stage('scripts/scarab-formation-v1-regression.cjs',fs.readFileSync(path.join(dir,'regression.cjs')));
for(const [f,b] of pending){const dest=path.join(root,f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,b);}
console.log('[Scarab Departure V3] Left-first visual departure with 110 ms pair gap; exact existing hit deadlines and V2 poses preserved.');

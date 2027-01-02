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
 assert.equal([...s.matchAll(re)].length,1,'Scarab formation anchor: '+label);
 return s.replace(re,()=>b);
}
function edit(f,fn){const s=read(f);if(!s.includes('SCARAB_FORMATION_V1'))stage(f,fn(s)+'\n// SCARAB_FORMATION_V1\n');}
for(const f of ['ScarabVolleyMotion.ts','ScarabV7Motion.ts'])stage('src/ui/'+f,fs.readFileSync(path.join(dir,'src',f)));
edit('src/ui/BonusMotion.ts',s=>{
 s="import type { ScarabStation } from './ScarabVolleyMotion';\n"+s;
 return change(s,'export type PhoenixDeparture = { station?: PhoenixHover;', 'export type PhoenixDeparture = { station?: PhoenixHover; scarabStation?: ScarabStation;', 'optional dedicated station');
});
edit('src/match3/Match3Board.ts',s=>{
 s="import { scarabVolleySlots, type ScarabStation } from '../ui/ScarabVolleyMotion';\n"+s;
 s=change(s,'let stations: (PhoenixHover | undefined)[] | undefined;', 'let stations: (PhoenixHover | undefined)[] | undefined;\n                let scarabStations: (ScarabStation | undefined)[] | undefined;', 'grouped visual lanes');
 s=change(s,'if (active && jobs.length > 1 && jobs.length <= 5) {','if (active && jobs.length > 1) {','group all concurrent launches');
 s=change(s,`stations = phoenixVolleySlots(
                        origin,
                        jobs.map((job) => this.getViewPositionByGridPosition(job.to)),
                        this.tileSize,
                        this.getWidth(),
                        this.getHeight(),
                        reducedEffects(),
                    );`,`const targets = jobs.map((job) => this.getViewPositionByGridPosition(job.to));
                    const reduced = reducedEffects();
                    if (jobs.length <= 5)
                        stations = phoenixVolleySlots(origin, targets, this.tileSize, this.getWidth(), this.getHeight(), reduced);
                    scarabStations = scarabVolleySlots(origin, targets, this.tileSize, this.getWidth(), this.getHeight(), reduced);`,'compute separate scarab lanes and keep older primary fallback');
 s=change(s,'station: stations?.[i] ?? job.fallback, delayMs:', 'station: stations?.[i] ?? job.fallback,\n                        ...(scarabStations?.[i] ? { scarabStation: scarabStations[i] } : {}),\n                        delayMs:', 'pass real assigned lane');
 // The unique Scarab V7 host previously did not receive the departure station.
 s=change(s,'extra: extraTravel, reduced: reducedEffects(), active: () => epoch === this.animationEpoch && !this.match3.destroyed,',`extra: extraTravel,
                reduced: reducedEffects(),
                station: departure.scarabStation ?? (station ? {
                    ...station,
                    scanRadius: this.tileSize * station.scale * 0.115,
                    side: Math.sign(station.x - a.x),
                    row: Math.sign(station.y - a.y),
                } : undefined),
                active: () => epoch === this.animationEpoch && !this.match3.destroyed,`,'forward actual lane to live V8 scarab');
 return s;
});
edit('src/ui/ScarabV7Flight.ts',s=>{
 s="import type { ScarabStation } from './ScarabVolleyMotion';\n"+s;
 s=change(s,'reduced: boolean; active: () => boolean;', 'reduced: boolean; station?: ScarabStation; active: () => boolean;', 'host accepts assigned lane');
 s=change(s,s.includes('1,h.reduced)')?'1,h.reduced)':'1, h.reduced,','1, h.reduced, h.station'+(s.includes('1,h.reduced)')?')':','),'forward into motion');
 s=change(s,'tile * (h.reduced ? 1 : p.scale);','tile * p.scale;','respect fit scale and preserve solo reduced scale');
 return s;
});
edit('scripts/bonus-motion-regression.cjs',s=>{
 s=change(s,"const collect=new Function('phoenixVolleySlots','phoenixDepartureDelay','reducedEffects',js+';return run;')(phoenixVolleySlots,phoenixDepartureDelay,()=>false);",
 "const {scarabVolleySlots}=require('../src/ui/ScarabVolleyMotion.ts');\n const collect=new Function('phoenixVolleySlots','phoenixDepartureDelay','reducedEffects','scarabVolleySlots',js+';return run;')(phoenixVolleySlots,phoenixDepartureDelay,()=>false,scarabVolleySlots);",'inject real formation helper in source-extracted task');
 return change(s,'assert.equal(new Set(stations.map(p=>JSON.stringify(p.station))).size,4);','assert.equal(new Set(stations.map(p=>JSON.stringify(p.station))).size,4);\n assert.equal(new Set(stations.map(p=>JSON.stringify(p.scarabStation))).size,4);','validate distinct scarab lanes as well as legacy lanes');
});
stage('scripts/scarab-formation-v1-regression.cjs',fs.readFileSync(path.join(dir,'regression.cjs')));
const pkg=JSON.parse(read('package.json'));
for(const [key,cmd] of [['prebuild','node scripts/scarab-formation-v1-regression.cjs'],['test:build-output','node scripts/scarab-formation-v1-regression.cjs --dist']]){
 assert.equal(typeof pkg.scripts[key],'string');if(!pkg.scripts[key].includes(cmd))pkg.scripts[key]+=' && '+cmd;
}
stage('package.json',JSON.stringify(pkg,null,2)+'\n');
for(const [f,data] of pending){const dest=path.join(root,f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,data);}
console.log('[Scarab Formation V1] Separate fitted stations for simultaneous scarabs; original single flight, impact clocks and targets preserved.');

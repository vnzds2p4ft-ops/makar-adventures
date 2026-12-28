// Last, guarded production overlay. All historical B17 fallback and regression code remain.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(process.argv[2]??path.join(here,'../../puzzling-potions'));
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const write=(f,v)=>{const p=path.join(root,f);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,v)};
const replace=(s,a,b,label)=>{if(s.includes(b))return s;if(s.split(a).length!==2)throw new Error('B18.5 integration anchor: '+label);return s.replace(a,()=>b)};
const assets=path.join(here,'assets');
const flight=JSON.parse(fs.readFileSync(path.join(assets,'manifest.json'),'utf8'));
const impact=JSON.parse(fs.readFileSync(path.join(assets,'impact-manifest.json'),'utf8'));
if(flight.frames!==24||flight.tileSize!==192||impact.times.length!==8||impact.frameSize!==128)throw Error('Invalid approved atlas layout');
for(const colour of ['coral','aqua'])for(const m of [flight.variants[colour],impact.variants[colour]]){
 const b=fs.readFileSync(path.join(assets,m.file));
 if(b.length!==m.bytes||createHash('sha256').update(b).digest('hex')!==m.sha256)throw Error('Corrupt B18.5 asset: '+m.file);
}
const boardFile='src/match3/Match3Board.ts',artFile='src/ui/BonusArt214.ts';
let board=read(boardFile),art=read(artFile);
if(!board.includes('playPhoenixImpactB17')||!board.includes('bakedHunterFire'))throw Error('Missing retained B17 fallback');
const start=board.indexOf('public async flySnitch(');
if(start<0)throw Error('Missing live phoenix flight');
const end=board.indexOf('public async ',start+20);
if(end<0)throw Error('Missing flight boundary');
let fn=board.slice(start,end);
fn=replace(fn,'        const b = this.getViewPositionByGridPosition(to);',`        const b = this.getViewPositionByGridPosition(to);
        // B18.5: only visual flight. Target selection, combo reservation,
        // launch delay, damage and gravity remain owned by the existing caller.
        if (!reducedEffects() && getPhoenixB185(name)) {
            return playPhoenixB185({
                parent: this.match3, pieces: this.pieces, tile: this.tileSize,
                width: this.getWidth(), height: this.getHeight(), start: a, target: b,
                name, carry, extra: extraTravel, count: departure.count, station,
                active: () => epoch === this.animationEpoch && !this.match3.destroyed,
                wait: () => this.waitForSpecial(1, epoch),
                delta: () => this.getSpecialFrameDelta(),
                launch: () => feedback('flight', 1, Math.max(-1, Math.min(1, (from.column - 3) / 3))),
                land: () => {
                    this.specialVisual(name + '-land', to, []);
                    feedback('land', 1, Math.max(-1, Math.min(1, (to.column - 3) / 3)));
                },
            });
        }`,'primary flight entry');
board=board.slice(0,start)+fn+board.slice(end);
if(!board.includes("import { playPhoenixB185 }"))board="import { playPhoenixB185 } from '../ui/PhoenixB185Flight';\nimport { getPhoenixB185 } from '../ui/PhoenixB185Art';\n"+board;
art=replace(art,'loadPhoenixHunter()','loadPreferredPhoenixB185(loadPhoenixHunter)','compact primary preload');
if(!art.includes("import { loadPreferredPhoenixB185 }"))art="import { loadPreferredPhoenixB185 } from './PhoenixB185Art';\n"+art;
// Verify all inputs before writing generated files, leaving historical source intact.
for(const f of fs.readdirSync(path.join(here,'src')))write('src/ui/'+f,fs.readFileSync(path.join(here,'src',f)));
for(const colour of ['coral','aqua'])for(const m of [flight.variants[colour],impact.variants[colour]])write('public/adventure-crafted/bonuses/'+m.file,fs.readFileSync(path.join(assets,m.file)));
write('public/adventure-crafted/bonuses/phoenix-b185-flight.json',JSON.stringify(flight));
write('public/adventure-crafted/bonuses/phoenix-b185-impact.json',JSON.stringify(impact));
write(boardFile,board);write(artFile,art);
const test='scripts/phoenix-b185-regression.cjs',output='scripts/phoenix-b185-output.mjs';
for(const f of [test,output])write(f,fs.readFileSync(path.join(here,path.basename(f))));
const pkg=JSON.parse(read('package.json'));
for(const [name,cmd] of [['prebuild','node scripts/phoenix-b185-regression.cjs'],['test:build-output','node scripts/phoenix-b185-output.mjs']]){
 if(!pkg.scripts[name])throw Error('B18.5 gate not found: '+name);
 if(!pkg.scripts[name].includes(cmd))pkg.scripts[name]+=' && '+cmd;
}
write('package.json',JSON.stringify(pkg,null,2)+'\n');
console.log('Phoenix B18.5: compact primary flight, safe visual wind, independent contact tail, B17 fallback installed.');

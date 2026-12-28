// Run locally after current assembled game CI overlays. No network, no deploy.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(process.argv[2]??'puzzling-potions');
const manifest=JSON.parse(fs.readFileSync(path.join(here,'manifest.json'),'utf8'));
const hash=b=>createHash('sha256').update(b).digest('hex');
const staged=new Map();
const loader=path.join(root,'src/ui/PhoenixHunterArt.ts'),board=path.join(root,'src/match3/Match3Board.ts');
const before=fs.readFileSync(loader,'utf8'),replacement=fs.readFileSync(path.join(here,'PhoenixHunterArt.ts'),'utf8');
if(!before.includes('export const HUNTER_FRAMES = 80')||!before.includes('createHunterRig')||!(/v24|b16|b17/.test(before)))throw Error('Expected assembled Hunter V24/B16/B17 module; stop without changes.');
if(!replacement.includes('HUNTER_FRAMES = 80')||!replacement.includes("suffix: 'v24'")||!replacement.includes("suffix: 'b16'"))throw Error('Invalid B17 loader contract.');
for(const c of ['coral','aqua'])for(const group of [manifest,manifest.impact]){
 const m=group.variants[c],b=fs.readFileSync(path.join(here,m.file));
 if(b.length!==m.bytes||hash(b)!==m.sha256||b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WEBP'||b.toString('ascii',12,16)!=='VP8X'||!(b[20]&0x10)||b.readUIntLE(24,3)+1!==group.width||b.readUIntLE(27,3)+1!==group.height)throw Error('Invalid B17 atlas '+m.file);
 staged.set(path.join(root,'public/adventure-crafted/bonuses',m.file),b);
}
let code=fs.readFileSync(board,'utf8');
const once=(s,a,b)=>{if(s.includes(b))return s;if(s.split(a).length!==2)throw Error('B17 expected Match3Board anchor not unique; stop before writing: '+a);return s.replace(a,()=>b)};
const old='        const phoenix = createPhoenixFlight(name, size, reduced, carry, true);';
const fresh=old+'\n        const bakedHunterFire = "bakedFire" in phoenix && phoenix.bakedFire === true;';
code=once(code,old,fresh);
code=once(code,'if (!reduced && lighting.wakeAlpha > 0) {','if (!reduced && !bakedHunterFire && lighting.wakeAlpha > 0) {');
code=once(code,'aura.alpha = lighting.auraAlpha;','aura.alpha = bakedHunterFire ? lighting.auraAlpha * 0.45 : lighting.auraAlpha;');
const imp="import { playPhoenixImpactB17 } from '../ui/PhoenixImpactB17';";
code=once(code,"import { createPhoenixFlight } from '../ui/PhoenixFlightArt';","import { createPhoenixFlight } from '../ui/PhoenixFlightArt';\n"+imp);
const land="            this.specialVisual(name + '-land', to, []);";
const landExtra=[
'            // B17 fire is visual-only; the original hit and damage clock remain authoritative.',
'            if (!reduced && "b17Impact" in phoenix && phoenix.b17Impact === true) {',
'                void playPhoenixImpactB17(this.match3, name, this.tileSize, b.x, b.y, {',
'                    wait: () => this.waitForSpecial(1, epoch),',
'                    delta: () => this.getSpecialFrameDelta(),',
'                    active: () => epoch === this.animationEpoch && !this.match3.destroyed,',
"                }).catch(error => console.warn('Phoenix B17 impact visual fallback', error));",
'            }'
].join('\n');
code=once(code,land,land+'\n'+landExtra);
staged.set(loader,replacement);staged.set(board,code);
staged.set(path.join(root,'src/ui/PhoenixImpactB17.ts'),fs.readFileSync(path.join(here,'PhoenixImpactB17.ts')));
staged.set(path.join(root,'public/adventure-crafted/bonuses/phoenix-hunter-b17.json'),JSON.stringify(manifest,null,2)+'\n');
for(const [out,b] of staged){fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,b)}
console.log('B17 installed locally: 4 verified fire atlases, V24/B16 fallback; original 80 phases and game clock retained, B17 contact fire is visual-only.');

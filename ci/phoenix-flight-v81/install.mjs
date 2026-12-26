// V81 flight preview: authentic articulated 3D render, original mechanics untouched.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const here=path.dirname(fileURLToPath(import.meta.url)), root=path.resolve(here,'../../puzzling-potions');
const m=JSON.parse(fs.readFileSync(path.join(here,'manifest.json'),'utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const pending=new Map();
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const put=(p,b)=>pending.set(path.join(root,p),Buffer.isBuffer(b)?b:Buffer.from(b));
const replace=(s,a,b,label)=>{if(s.includes(b))return s;if(s.split(a).length!==2)throw Error('V81 flight anchor: '+label);return s.replace(a,()=>b)};
if(m.release!=='phoenix-flight-v81-1'||m.frameSize!==176||m.stride!==180||m.frames!==80||m.columns!==10||m.rows!==8)throw Error('Bad V81 flight manifest');
const prefix='public/adventure-crafted/bonuses/';
for(const colour of ['coral','aqua']){
 const model=m.models[colour],b=fs.readFileSync(path.join(here,model.file));
 if(model.file!=='phoenix-hunter-'+colour+'-v81-1.webp'||b.length!==model.bytes||b.length>=650000||sha(b)!==model.sha256||model.bounds.length!==80||model.bounds.some(([x,y,x2,y2])=>Math.min(x,y,176-x2,176-y2)<2))throw Error('Invalid V81 flight '+colour);
 put(prefix+model.file,b);
}
put(prefix+'phoenix-flight-v81-1.json',JSON.stringify(m,null,2)+'\n');
let src=read('src/ui/PhoenixHunterArt.ts');
src=replace(src,'const ready = new Map<HunterColour, Texture[]>();','const ready = new Map<HunterColour, Texture[]>();\nconst authoredV81 = new Set<HunterColour>();','ready flags');
src=replace(src,`                await Assets.load({
                    alias,
                    src: new URL('adventure-crafted/bonuses/phoenix-hunter-' + colour + '-2503.webp', document.baseURI).href,
                });
                const source = Texture.from(alias).source;`,`                let sourceAlias = alias;
                try {
                    await Assets.load({
                        alias,
                        src: new URL('adventure-crafted/bonuses/phoenix-hunter-' + colour + '-v81-1.webp', document.baseURI).href,
                    });
                    authoredV81.add(colour);
                } catch {
                    sourceAlias = alias + '-legacy';
                    await Assets.load({
                        alias: sourceAlias,
                        src: new URL('adventure-crafted/bonuses/phoenix-hunter-' + colour + '-2503.webp', document.baseURI).href,
                    });
                }
                const source = Texture.from(sourceAlias).source;`,'load new and legacy fallback');
src=replace(src,'    const frames = ready.get(colour);','    const frames = ready.get(colour);\n    const usesV81 = authoredV81.has(colour);','rig knows version');
src=replace(src,'            const reveal = smooth(clamp(Math.max(deployment / 0.74, attack)));',
'            const reveal = usesV81 ? smooth(clamp(frame / 4)) : smooth(clamp(Math.max(deployment / 0.74, attack)));','continuous original jewel unfolds');
src=replace(src,'            const scale = (0.72 + reveal * 0.28) * Math.max(0.62, Math.min(1, spanLimit));',
'            const scale = (usesV81 ? 1 : 0.72 + reveal * 0.28) * Math.max(0.62, Math.min(1, spanLimit));','true V81 proportion');
put('src/ui/PhoenixHunterArt.ts',src);
// Retain all old runtime test assertions, exercise a simultaneous absence of both
// generations when the fixture asks for a completely missing colour.
let old=read('scripts/ac2503-phoenix-hunter-regression.cjs');
old=replace(old,'if(a.alias===missing)throw Error(\'missing atlas\');','if(missing&&a.alias.startsWith(missing))throw Error(\'missing atlas\');','legacy missing fixture');
put('scripts/ac2503-phoenix-hunter-regression.cjs',old);
put('scripts/phoenix-flight-v81-regression.cjs',fs.readFileSync(path.join(here,'verify.cjs')));
const pkg=JSON.parse(read('package.json'));
for(const [key,flag] of [['prebuild',''],['test:build-output',' --dist']]){
 const command='node scripts/phoenix-flight-v81-regression.cjs'+flag;
 if(typeof pkg.scripts[key]!=='string')throw Error('No '+key);
 if(!pkg.scripts[key].includes(command))pkg.scripts[key]=command+' && '+pkg.scripts[key];
}
put('package.json',JSON.stringify(pkg,null,2)+'\n');
for(const [p,b] of pending){fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,b);if(sha(fs.readFileSync(p))!==sha(b))throw Error('V81 flight write failure');}
console.log('V81-FLIGHT: two authored 80-view models; original 3D geometry, unchanged targeting, flight timing and damage.');

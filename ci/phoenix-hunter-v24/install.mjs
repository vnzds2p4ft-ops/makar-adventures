// Hunter V24: late overlay for flight only. The separate V81 folded pieces,
// physics, target selection, timing, combos, fire and rewards remain unchanged.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../../puzzling-potions');
const manifest=JSON.parse(fs.readFileSync(path.join(here,'manifest.json'),'utf8'));
const hash=b=>createHash('sha256').update(b).digest('hex');
const pending=new Map(),stage=(f,b)=>pending.set(path.join(root,f),b);
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const once=(s,a,b,label)=>{
 if(s.includes(b))return s;
 if(s.split(a).length!==2)throw Error('Hunter V24 anchor mismatch: '+label);
 return s.replace(a,()=>b);
};
if(manifest.release!=='phoenix-hunter-v24'||manifest.frames!==80||manifest.frameSize!==176||manifest.stride!==180||manifest.columns!==10||manifest.rows!==8)throw Error('Invalid V24 geometry');
for(const colour of ['coral','aqua']){
 const m=manifest.models[colour],file='phoenix-hunter-'+colour+'-v24.webp',b=fs.readFileSync(path.join(here,file));
 if(m.file!==file||m.bytes!==b.length||b.length>=650000||hash(b)!==m.sha256||m.uniquePoses<75||
 b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WEBP'||b.toString('ascii',12,16)!=='VP8X'||!(b[20]&0x10)||
 b.readUIntLE(24,3)+1!==1800||b.readUIntLE(27,3)+1!==1440||m.width!==1800||m.height!==1440||
 m.bounds.length!==80||!m.bounds.every(([x,y,x2,y2])=>x>=1&&y>=1&&x2<176&&y2<176))throw Error('V24 flight atlas integrity: '+colour);
 stage('public/adventure-crafted/bonuses/'+file,b);
}
stage('public/adventure-crafted/bonuses/phoenix-hunter-v24.json',JSON.stringify(manifest,null,2)+'\n');
const art='src/ui/PhoenixHunterArt.ts';
stage(art,once(read(art),`                await Assets.load({
                    alias,
                    src: new URL('adventure-crafted/bonuses/phoenix-hunter-' + colour + '-2503.webp', document.baseURI).href,
                });
                const source = Texture.from(alias).source;`,`                // V24 is the complete independently rigged Golden Hunter,
                // including the flowing tail. Keep the old atlas as an isolated
                // fallback for a transient failure in either color.
                let sourceKey = alias;
                try {
                    await Assets.load({
                        alias,
                        src: new URL('adventure-crafted/bonuses/phoenix-hunter-' + colour + '-v24.webp', document.baseURI).href,
                    });
                } catch {
                    sourceKey = alias + '-legacy';
                    await Assets.load({
                        alias: sourceKey,
                        src: new URL('adventure-crafted/bonuses/phoenix-hunter-' + colour + '-2503.webp', document.baseURI).href,
                    });
                }
                const source = Texture.from(sourceKey).source;`,'flight only loader'));
const test='scripts/ac2503-phoenix-hunter-regression.cjs';
let t=read(test);
t=once(t,'const cache=new Map(),requests=[];let missing=\'\';','const cache=new Map(),requests=[],urls=[];let missing=\'\',primaryMissing=\'\';','mock state');
t=once(t,"requests.push(a.alias);if(a.alias===missing)throw Error('missing atlas');","requests.push(a.alias);urls.push(a.src);if((missing&&a.alias.startsWith(missing))||(primaryMissing&&a.alias===primaryMissing))throw Error('missing atlas');",'mock failures');
t=once(t,"check(requests.length===2,'both color atlases registered once');","check(requests.length===2,'both color atlases registered once');\n check(urls.slice(0,2).every(u=>u.endsWith('-v24.webp')),'V24 is the primary animated model for both colors');",'primary registration');
t=once(t,"['phoenix-hunter-'+color+'-2503.webp','rigid-phoenix-'+color+'-2501b.webp']","['phoenix-hunter-'+color+'-v24.webp','phoenix-hunter-'+color+'-2503.webp','rigid-phoenix-'+color+'-2501b.webp']",'both V24 atlas assets');
t=once(t," missing='ac-phoenix-hunter-2503-aqua';",` primaryMissing='ac-phoenix-hunter-2503-aqua';delete require.cache[require.resolve('../src/ui/PhoenixHunterArt.ts')];const old=require('../src/ui/PhoenixHunterArt.ts');await old.loadPhoenixHunter();
 check(!!old.createHunterRig('special-snitch-gold','folded',60)&&urls.some(u=>u.endsWith('phoenix-hunter-aqua-2503.webp')),'isolated legacy fallback for a failed V24 download');
 primaryMissing=''; missing='ac-phoenix-hunter-2503-aqua';`,'independent legacy fallback');
stage(test,t);
const output='scripts/ac2503-hunter-output.mjs';
let o=read(output);
o=once(o,"['phoenix-hunter-'+color+'-2503.webp','rigid-phoenix-'+color+'-2501b.webp']","['phoenix-hunter-'+color+'-v24.webp','phoenix-hunter-'+color+'-2503.webp','rigid-phoenix-'+color+'-2501b.webp']",'dist checks');
o=once(o,"js.includes('-2503.webp')","js.includes('-v24.webp')&&js.includes('-2503.webp')",'production includes both new and fallback');
o=once(o,"console.log('AC.25.03 output:","const manifest=JSON.parse(fs.readFileSync('public/adventure-crafted/bonuses/phoenix-hunter-v24.json','utf8'));\nfor(const m of Object.values(manifest.models))assert.equal(hash(path.join('dist/adventure-crafted/bonuses',m.file)),m.sha256,'V24 exact model bytes');\nconsole.log('AC.25.03 output:",'exact V24 output hash');
stage(output,o);
for(const [p,b] of pending){fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,b)}
console.log('HUNTER V24: 160 full-pose rendered frames, two pendant variants, fixed framing, old isolated fallback, no gameplay changes.');

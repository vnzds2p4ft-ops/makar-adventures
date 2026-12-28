/* Phoenix B17 Final Flight: install only after the last current overlay. */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,'../../puzzling-potions');
for(const layer of ['base','polish']) execFileSync(process.execPath,[path.join(here,layer,'install.mjs'),root],{stdio:'inherit'});
const get=f=>fs.readFileSync(path.join(root,f),'utf8');
const write=(f,s)=>fs.writeFileSync(path.join(root,f),s);
const once=(s,a,b,label)=>{if(s.includes(b))return s;if(s.split(a).length!==2)throw Error('Phoenix B17 integration anchor: '+label);return s.replace(a,()=>b);};
const art='src/ui/PhoenixHunterArt.ts';
// The previous branch has V24 and AC2503, not B16. Do not request absent
// B16 assets on a real download failure; preserve them if added later.
if(!['coral','aqua'].every(c=>fs.existsSync(path.join(root,'public/adventure-crafted/bonuses/phoenix-hunter-'+c+'-b16.webp')))){
 const line="        { suffix: 'b16', frames: 36, stride: 260, size: 256, columns: 6, pages: 1, framesPerPage: 36, baked: true, b17: false },";
 write(art,once(get(art),line,'        // B16 not installed in this build: fall through to the verified V24.','available fallback'));
}
// Extend the existing AC2503 gate; retain the motion, glare, hit, scan,
// payload and cleanup assertions, but sample the two new atlas pages.
const test='scripts/ac2503-phoenix-hunter-regression.cjs';
let t=get(test);
t=once(t,"const cache=new Map(),requests=[],urls=[];let missing='',primaryMissing='';","const cache=new Map(),requests=[],urls=[],unloaded=[];let shouldFail=()=>false;","mock state");
t=once(t,"if((missing&&a.alias.startsWith(missing))||(primaryMissing&&a.alias===primaryMissing))throw Error('missing atlas');cache.set(a.alias,{source:a.alias})","if(shouldFail(a))throw Error('missing atlas');cache.set(a.alias,{source:{alias:a.alias,width:1560,height:1560}})","mock load");
t=once(t,"cache.set(a.alias,{source:{alias:a.alias,width:1560,height:1560}})}}","cache.set(a.alias,{source:{alias:a.alias,width:1560,height:1560}})},unload:async alias=>{unloaded.push(alias);cache.delete(alias)}}","mock unload");
t=once(t,"await H.loadPhoenixHunter();await H.loadPhoenixHunter();","await Promise.all([H.loadPhoenixHunter(),H.loadPhoenixHunter()]);await H.loadPhoenixHunter();","simultaneous load");
t=once(t,"check(requests.length===2,'both color atlases registered once');\n check(urls.slice(0,2).every(u=>u.endsWith('-v24.webp')),'V24 is the primary animated model for both colors');",
"check(requests.length===6&&new Set(requests).size===6,'two pages and impact per color loaded once, including concurrent requests');\n check(urls.filter(u=>u.includes('phoenix-hunter-')).length===4&&urls.filter(u=>u.includes('phoenix-hunter-')).every(u=>/b17-polish-[12]\\.webp$/.test(u)),'B17 Final Flight is primary for both colors');","primary registration");
t=once(t,"check(frames.every((f,i)=>f.source==='ac-phoenix-hunter-2503-'+color&&f.frame.x===i%10*180+2&&f.frame.y===Math.floor(i/10)*180+2&&f.frame.width===176&&f.frame.height===176),'80 actual model frame rectangles '+color);",
"check(frames.every((f,i)=>{const k=Math.round(i*70/79),j=k%36;return f.source.alias==='ac-phoenix-hunter-b17-polish-'+color+'-'+(Math.floor(k/36)+1)&&f.frame.x===j%6*260+2&&f.frame.y===Math.floor(j/6)*260+2&&f.frame.width===256&&f.frame.height===256}),'80 phases map to exact B17 two-page rectangles '+color);\n  check(new Set(frames).size===71,'71 unique actual renders '+color);","actual texture positions");
t=once(t,"let prevFrame=-1;const seen=new Set();","let prevFrame=-1;const seen=new Set(),expected=new Set();","phase sample");
t=once(t,"seen.add(bird.texture);","seen.add(bird.texture);expected.add(Math.round(p.hunterFrame*70/79));","phase expected");
t=once(t,"check(seen.size>=50,'60 Hz uses many unique actual model poses');","check(seen.size===expected.size&&seen.size>=45,'60 Hz selects every expected distinct sampled pose');","render sampling");
const start=t.indexOf(" primaryMissing='ac-phoenix-hunter-2503-aqua';");
const end=t.indexOf(" console.log('AC.25.03:",start);
if(start<0||end<0)throw Error('B17 fallback fixture anchors');
t=t.slice(0,start)+` // Contact fire retains the original clock and independent per-color ownership.
 const {createPhoenixImpactB17,playPhoenixImpactB17,PHOENIX_IMPACT_MS}=require('../src/ui/PhoenixImpactB17.ts');
 check(PHOENIX_IMPACT_MS===330,'approved B17 impact duration');
 for(const name of ['special-snitch-green','special-snitch-gold']){
  const effect=createPhoenixImpactB17(name,50);check(!!effect&&effect.update(0)&&effect.frame===0,'contact starts at first frame');
  check(effect.update(329)&&effect.frame===15&&!effect.update(330),'contact atlas ends at 330ms');effect.destroy();
  const parent=new Container();let waits=0;
  await playPhoenixImpactB17(parent,name,50,20,30,{wait:async()=>{waits++;return waits<3},delta:()=>16,active:()=>true});
  check(waits===3&&!parent.children.length,'canceled contact tail clears only its sprite');
 }
 check(board.includes('bakedHunterFire')&&board.includes('playPhoenixImpactB17')&&board.includes("this.specialVisual(name + '-land', to, []);"),'contact decoration does not replace gameplay hit');
 const fresh=async()=>{delete require.cache[require.resolve('../src/ui/PhoenixHunterArt.ts')];const h=require('../src/ui/PhoenixHunterArt.ts');await h.loadPhoenixHunter();return h};
 shouldFail=a=>a.alias==='ac-phoenix-hunter-b17-polish-aqua-2';
 const old=await fresh();const aquaOld=old.createHunterRig('special-snitch-gold','folded',60),coralNew=old.createHunterRig('special-snitch-green','folded',60);
 check(!!aquaOld&&aquaOld.b17Impact&&!!coralNew&&new Set(Array.from({length:80},(_,i)=>cache.get('ac-phoenix-hunter-2503:aqua:'+i))).size===36,'second page failure falls to exact 36-frame B17, other color unchanged');
 check(unloaded.includes('ac-phoenix-hunter-b17-polish-aqua-1')&&new Set(Array.from({length:80},(_,i)=>cache.get('ac-phoenix-hunter-2503:coral:'+i))).size===71,'incomplete page released and other color remains polished');
 shouldFail=a=>a.alias.includes('-aqua')&&!a.alias.includes('-v24-')&&!a.alias.includes('-2503-');
 const v24=await fresh();const rig24=v24.createHunterRig('special-snitch-gold','folded',60);
 check(!!rig24&&!rig24.bakedFire&&!rig24.b17Impact&&urls.some(u=>u.endsWith('phoenix-hunter-aqua-v24.webp')),'verified V24 fallback keeps original trail');
 shouldFail=a=>a.alias.includes('-aqua')&&!a.alias.includes('-2503-');
 const legacy=await fresh();check(!!legacy.createHunterRig('special-snitch-gold','folded',60)&&urls.some(u=>u.endsWith('phoenix-hunter-aqua-2503.webp')),'AC2503 remains available');
 shouldFail=a=>a.alias.includes('-aqua');
 const fallback=await fresh();check(!fallback.createHunterRig('special-snitch-gold','folded',60)&&!!fallback.createHunterRig('special-snitch-green','folded',60),'independent total fallback for missing color');
`+t.slice(end);
write(test,t);
// Extend the published-build integrity gate with all eight exact B17 files,
// retaining the original V24 and AC2503 hash checks.
const out='scripts/ac2503-hunter-output.mjs';
let o=get(out);
o=once(o,"js.includes('-v24.webp')&&js.includes('-2503.webp')","js.includes('b17-polish')&&js.includes('v24')&&js.includes('2503')&&js.includes('phoenix-impact-')","bundled primary and legacy variants");
o=once(o,"console.log('AC.25.03 output:",`const b17=JSON.parse(fs.readFileSync('public/adventure-crafted/bonuses/phoenix-hunter-b17.json','utf8'));
const polish=JSON.parse(fs.readFileSync('public/adventure-crafted/bonuses/phoenix-hunter-b17-polish.json','utf8'));
for(const color of ['coral','aqua'])for(const m of [b17.variants[color],b17.impact.variants[color],...polish.variants[color].pages]){
 const rel=path.join('adventure-crafted','bonuses',m.file);
 assert.equal(hash(path.join('dist',rel)),m.sha256,'published B17 asset '+m.file);
 assert.equal(fs.statSync(path.join('dist',rel)).size,m.bytes,'published B17 byte count '+m.file);
}
assert.equal(polish.frames,71,'published 71 true frames');assert.equal(polish.pages,2,'two pages');
console.log('Phoenix B17 Final Flight: eight exact primary/fallback/contact asset hashes verified.');
console.log('AC.25.03 output:`,"published B17 hash verification");
write(out,o);
console.log('Phoenix B17 final overlay integrated: real game source, 80 phases, retained old hit clocks and expanded regression gates.');

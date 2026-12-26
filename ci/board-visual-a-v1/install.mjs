// Visual-only approved Gameplay Palette A and Atlantis Cool background.
// No board topology, chip art, obstacle state, animation, HUD or game rules are changed.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const file='atlantis-cool-v1.webp';
const hash='53dafbcba30ccb2de8329f583cdcfb687f6f3c742730a303da63ac4691a60ff7';
const palette=[
 ['backing','173e56','475966'],
 ['face','285970','6e818d'],
 ['alternate','245268','657985'],
 ['edge','122f45','405461'],
];
function once(text,regex,repl,label){
 assert.equal([...text.matchAll(new RegExp(regex.source,regex.flags.replace('g','')+'g'))].length,1,label+' anchor');
 return text.replace(regex,repl);
}
export function installPalette(s){
 for(const [key,old,next] of palette){
  const prev=new RegExp('(?<prefix>\\b'+key+'\\s*:\\s*)0x'+old+'\\b','ig');
  const post=new RegExp('\\b'+key+'\\s*:\\s*0x'+next+'\\b','ig');
  const a=[...s.matchAll(prev)],b=[...s.matchAll(post)];
  assert.equal(a.length+b.length,1,'exact '+key+' color');
  if(a.length)s=s.replace(prev,(_,prefix)=>prefix+'0x'+next);
 }
 return s;
}
export function installBackdrop(s){
 const next="new URL('adventure-crafted/field/' + name + (name === 'atlantis' ? '-cool-v1' : '') + '.webp', document.baseURI).href";
 if(s.includes(next))return s;
 return once(s,/new URL\(\s*['"]adventure-crafted\/field\/['"]\s*\+\s*name\s*\+\s*['"]\.webp['"]\s*,\s*document.baseURI\s*\)\.href/,next,'crafted background URL');
}
function installRegression(s){
 const marker='// Approved Gameplay Palette A and cold Atlantis art regression.';
 if(s.includes(marker))return s;
 const checks=`
${marker}
assert.deepEqual([p.backing,p.face,p.alternate,p.edge],[0x475966,0x6e818d,0x657985,0x405461]);
assert.equal(p.edgeAlpha,0.23);
const field=src('ui/AdventureCraftedField.ts');
assert.ok(field.includes("name === 'atlantis' ? '-cool-v1' : ''"),'only Atlantis uses the approved cold art');
const coldAsset=fs.readFileSync('public/adventure-crafted/field/atlantis-cool-v1.webp');
assert.ok(coldAsset.subarray(0,4).toString()==='RIFF'&&coldAsset.subarray(8,12).toString()==='WEBP');
assert.ok(fs.existsSync('public/adventure-crafted/field/atlantis.webp'),'original landscape stays available');
`;
 return once(s,/const\s+\{sapphireGoalSlot:slot,sapphireGameplay:p,sapphireIconAlpha:alpha,sapphireToolCanvas\}=art;/,m=>m+'\n'+checks,'existing sapphire regression');
}
export function install(root){
 const files=[
  ['src/ui/SapphireGameplayArt.ts',installPalette],
  ['src/ui/AdventureCraftedField.ts',installBackdrop],
  ['scripts/sapphire-game-regression.mjs',installRegression]
 ];
 const raw=fs.readFileSync(path.join(here,file));
 assert.equal(createHash('sha256').update(raw).digest('hex'),hash,'approved backdrop asset bytes');
 assert.ok(raw.subarray(0,4).toString()==='RIFF'&&raw.subarray(8,12).toString()==='WEBP');
 const base=path.join(root,'public/adventure-crafted/field');
 assert.ok(fs.existsSync(path.join(base,'atlantis.webp')),'original background asset missing');
 // Stage every change before writing; never silently fall back or replace source art.
 const changes=files.map(([rel,change])=>{
  const p=path.join(root,rel),old=fs.readFileSync(p,'utf8'),next=change(old);
  assert.equal(change(next),next,'idempotent '+rel);return [p,next];
 });
 for(const [p,next] of changes)fs.writeFileSync(p,next);
 fs.writeFileSync(path.join(base,file),raw);
 console.log('Gameplay Palette A: original cold Atlantis background, neutral slate cells, original chip art and gameplay preserved.');
}
install(process.argv.includes('--fixture')?path.resolve(process.argv[process.argv.indexOf('--fixture')+1]):path.resolve(here,'../../puzzling-potions'));

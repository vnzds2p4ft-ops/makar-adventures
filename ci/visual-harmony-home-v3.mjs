// Visual Harmony 1.3: replace only the approved merged Home character PNG.
// Keep dimensions, layout, water mask, contact shade, navigation and all gameplay unchanged.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root=process.argv[2]||'puzzling-potions';
const review=path.join(root,'public','atlantis-j-review');
const name='G_Makar_Character_Foreground/G01_R3_makar_coin_backpack.png';
const hash='8af54fce48cbd53027e0ec486ad7c59639a0fbb4ad33e243c3a98f2d47bea6d9';
const bytes=Buffer.concat(Array.from({length:5},(_,i)=>fs.readFileSync(new URL('./visual-harmony-home-v3/hero.part-'+String(i).padStart(2,'0'),import.meta.url))));
const digest=b=>createHash('sha256').update(b).digest('hex');
assert.equal(digest(bytes),hash,'approved Makar Home V3 hash');
assert.equal(bytes.readUInt32BE(16),696);assert.equal(bytes.readUInt32BE(20),1195);assert.equal(bytes[25],6);
const manifest=JSON.parse(fs.readFileSync(path.join(review,'layout.json'),'utf8'));
assert.equal(manifest.assets.filter(p=>p===name).length,1);
const hero=manifest.foreground.filter(e=>e.asset===name);
assert.equal(hero.length,1);
assert.deepEqual(hero[0].source_crop,[0,0,696,1195]);
assert.equal(hero[0].clip?.type,'waterline_alpha_fade');
assert.equal(hero[0].width,331);assert.equal(hero[0].height,523);
const target=path.join(review,'assets',name);
assert.ok(fs.statSync(target).size>0,'previous registered hero missing');
fs.writeFileSync(target,bytes);
const audit=path.join(root,'scripts','atlantis-j-live-output.mjs');
const check="\n// Visual Harmony Home V3: exact approved PNG must be in the published bundle.\nassert.equal((await import('node:crypto')).createHash('sha256').update(fs.readFileSync('dist/atlantis-j-review/assets/"+name+"')).digest('hex'),'"+hash+"');\nconsole.log('Visual Harmony Home V3: verified published character hash.');\n";
if(!fs.readFileSync(audit,'utf8').includes('Visual Harmony Home V3: exact approved PNG'))fs.appendFileSync(audit,check);
console.log('Visual Harmony Home V3: approved master character installed; all layout and gameplay untouched.');

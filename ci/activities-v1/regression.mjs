import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
import {menus,destinations,routeRows,placeMenu} from './model.mjs';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../../puzzling-potions'),pub=path.join(root,'public/adventure-crafted/activities-v1'),ui=path.join(root,'src/ui'),read=p=>fs.readFileSync(p,'utf8');
assert.deepEqual(menus.tasks.map(x=>x[0]),['daily','weekly','treasures']);assert.deepEqual(menus.events.map(x=>x[0]),['race','challenges','wheel','team','puzzle','island']);
assert.equal(Object.hasOwn(destinations,'wheel'),false);
const make=(id,period=3,pending=false)=>({id,period,pending,status:pending?'ready':'progress',coins:100});
const data={'tasks:chests':[make('quest'),make('treasure'),make('quest',2,true),make('treasure',2,true)],'treasures:chests':[make('chest15'),make('chest45'),make('first10')],'treasures:daily':[make('daily'),make('quest'),make('quest',2,true)],'tournament:chests':[make('race'),make('magic'),make('ascent'),make('race',2,true)],'events:chests':[make('team'),make('secret'),make('secret',2,true)]};
const readRows=(s,t)=>data[s+':'+t]??[];
assert.deepEqual(routeRows('daily',readRows).map(e=>[e.row.id,e.row.period]),[['quest',2],['quest',3]]);
assert.deepEqual(routeRows('weekly',readRows).map(e=>e.row.id),['treasure','treasure']);
assert.deepEqual(routeRows('treasures',readRows).map(e=>e.row.id),['chest15','chest45','first10']);
assert.deepEqual(routeRows('gift',readRows).map(e=>e.row.id),['daily']);
assert.deepEqual(routeRows('race',readRows).map(e=>e.row.id),['race','race']);
assert.deepEqual(routeRows('challenges',readRows).map(e=>[e.section,e.row.id]),[['events','secret'],['tournament','magic'],['tournament','ascent'],['events','secret']]);
assert.deepEqual(routeRows('team',readRows).map(e=>e.row.id),['team']);
const all=Object.keys(destinations).flatMap(id=>routeRows(id,readRows));const keys=all.map(e=>e.row.id+e.row.period);assert.equal(new Set(keys).size,keys.length);
for(const [w,h] of [[320,568],[375,667],[390,844],[420,912],[540,960],[844,390]]){
 for(const section of ['tasks','events']){const anchor={x:w*(section==='tasks'?.21:.77),y:h*.71},scale=Math.min(w,540)/420;
  const n=menus[section].length,menuH=Math.ceil(Math.max(30,Math.min(w,540)*.081)+n*Math.max(42,Math.min(w,540)*.103)+(n-1)*5+21);
  const box=placeMenu(anchor,w,h,(section==='tasks'?259:232)*scale,menuH,section);
  assert.ok(box.x>=10&&box.x+box.width<=w-10+1e-6&&box.top>=10&&box.top+box.height<=h-10+1e-6);
  assert.ok(box.arrow>=18&&box.arrow<=box.width-18+1e-6);
 }
}
const assets=JSON.parse(read(path.join(here,'assets.json')));assert.equal(assets.length,2);
for(const a of assets){const b=fs.readFileSync(path.join(pub,a.name));assert.equal(b.length,a.bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),a.sha256)}
const h=read(path.join(ui,'AdventureCraftedHome.ts')),hub=read(path.join(ui,'ActivityHubV1.ts')),css=read(path.join(pub,'activities-v1.css')),html=read(path.join(root,'index.html'));
assert.match(h,/openActivityHubV1\(name,\s*\(\)\s*=>\s*this\.activityV1Anchor\(name\)/);
assert.match(h,/this\.runtime\.setView\s*\?\s*\(target\)\s*=>\s*this\.openEventDestination\(target\)/);
assert.match(h,/eventRewardReady:\s*!!wallet\.rewards\s*&&\s*!!wallet\.events\s*&&\s*craftedActivityRows\(\s*wallet,\s*Date\.now\(\),\s*['"]events['"],\s*['"]chests['"],?\s*\)\s*\.some\(\s*\(?row\)?\s*=>\s*row\.status\s*===\s*['"]ready['"],?\s*\)/);
assert.match(h,/taskRewardReady:\s*!!wallet\.rewards\s*&&\s*!!wallet\.events\s*&&\s*craftedActivityRows\(\s*wallet,\s*Date\.now\(\),\s*['"]tasks['"],\s*['"]chests['"],?\s*\)\s*\.some\(\s*\(?row\)?\s*=>\s*row\.status\s*===\s*['"]ready['"],?\s*\)/);
assert.match(h,/state\.eventRewardReady\s*\|\|=\s*craftedActivityRows\(wallet,\s*now,\s*['"]tournament['"]/);
assert.match(h,/state\.taskRewardReady\s*\|\|=\s*craftedActivityRows\(wallet,\s*now,\s*['"]treasures['"]/);
assert.match(hub,/claimCraftedActivity\(economy,\s*Date\.now\(\),\s*e\.section,\s*e\.tab,\s*row\)/);
assert.match(hub,/if\s*\(id\s*===\s*['"]wheel['"]/);assert.match(hub,/b\.disabled\s*=\s*true/);
assert.match(hub,/routeRows\(route/);assert.match(hub,/clearInterval/);assert.match(hub,/navigate\?\.\(id\)/);assert.match(hub,/showModal/);
assert.match(css,/height:100dvh!important/);assert.match(css,/linear-gradient\(180deg,#6540a3/);assert.equal(html.split('activities-v1/activities-v1.css?v=1').length,2);
console.log('[Activities V1] All 7 live routes, pending claim origin, no duplicate reward rows, 6 responsive viewports, asset integrity and native integration: PASS');

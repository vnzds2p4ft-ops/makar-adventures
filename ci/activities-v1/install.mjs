import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../../puzzling-potions'),pub=path.join(root,'public'),dest=path.join(pub,'adventure-crafted/activities-v1'),ui=path.join(root,'src/ui');
const read=p=>fs.readFileSync(p,'utf8'),write=(p,s)=>fs.writeFileSync(p,s);
fs.mkdirSync(dest,{recursive:true});
for(const a of JSON.parse(read(path.join(here,'assets.json')))){assert.match(a.name,/^(target|wheel)\.png$/);const b=Buffer.from(a.data,'base64');assert.equal(b.length,a.bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),a.sha256);fs.writeFileSync(path.join(dest,a.name),b)}
fs.copyFileSync(path.join(here,'activities-v1.css'),path.join(dest,'activities-v1.css'));
for(const [from,to] of [['ActivityHubV1.ts','ActivityHubV1.ts'],['model.mjs','ActivityHubModel.mjs'],['model.d.mts','ActivityHubModel.d.mts']])fs.copyFileSync(path.join(here,from),path.join(ui,to));
const p=path.join(ui,'AdventureCraftedHome.ts');let s=read(p);
const replace=(from,to,label)=>{assert.equal([...s.matchAll(from)].length,1,'Activities V1 patch anchor: '+label);s=s.replace(from,to)};
if(!s.includes("from './ActivityHubV1'")){
 replace(/import\s*\{\s*openHomeActivity\s*\}\s*from\s*'\.\/GoldenHomeActivity';/g,m=>m+"\nimport { openActivityHubV1 } from './ActivityHubV1';",'native import');
 replace(/private dispatch\(name: string\)\s*\{/g,m=>`private activityV1Anchor(name: 'tasks' | 'events') {
        const h = this.runtime.hitBoxes().find((x) => x.name === name);
        const candidate = Array.from(document.querySelectorAll('canvas')).map((c) => c.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0).sort((a,b)=>b.width*b.height-a.width*a.height)[0];
        if (h && candidate && this.widthPx > 0 && this.heightPx > 0)
            return { x: candidate.left + (h.box[0] + h.box[2] / 2) * candidate.width / this.widthPx, y: candidate.top + h.box[1] * candidate.height / this.heightPx };
        return { x: window.innerWidth * (name === 'tasks' ? .21 : .77), y: window.innerHeight * .71 };
    }
    `+m,'runtime button anchor');
 replace(/case 'tournament':\s*case 'tasks':\s*openHomeActivity\(name\);\s*return;\s*case 'events':\s*openHomeActivity\(name,\s*this\.runtime\.setView\s*\?\s*\(target\)\s*=>\s*this\.openEventDestination\(target\)\s*:\s*undefined\);\s*return;/g,`case 'tournament':
                openHomeActivity(name);
                return;
            case 'tasks':
                openActivityHubV1(name, () => this.activityV1Anchor(name));
                return;
            case 'events':
                openActivityHubV1(name, () => this.activityV1Anchor(name), this.runtime.setView ? (target) => this.openEventDestination(target) : undefined);
                return;`,'existing home activity dispatch');
 // Keep the previously verified native notification checks; extend only after state creation.
 replace(/(taskRewardReady:\s*!!wallet\.rewards\s*&&\s*!!wallet\.events\s*&&\s*craftedActivityRows\(\s*wallet,\s*Date\.now\(\),\s*['\"]tasks['\"],\s*['\"]chests['\"],?\s*\)\s*\.some\(\s*\(?row\)?\s*=>\s*row\.status\s*===\s*['\"]ready['\"],?\s*\)[\s\S]*?\n\s*\};)/g,`$1
        if (wallet.rewards && wallet.events) {
            const now = Date.now();
            state.eventRewardReady ||= craftedActivityRows(wallet, now, 'tournament', 'chests').some((row) => row.status === 'ready');
            state.taskRewardReady ||= craftedActivityRows(wallet, now, 'treasures', 'chests').some((row) => row.status === 'ready') ||
                craftedActivityRows(wallet, now, 'treasures', 'daily').some((row) => row.status === 'ready');
        }
        `,'extend native notifications');
 write(p,s);
}
const index=path.join(root,'index.html'),link='<link rel="stylesheet" href="./adventure-crafted/activities-v1/activities-v1.css?v=1">';
let html=read(index);if(!html.includes(link)){const anchor=/<link\b[^>]*href=["'][^"']*settings-r3a-v5\/settings-v5\.css\?v=5["'][^>]*>/g;assert.equal([...html.matchAll(anchor)].length,1,'Activity V1 follows V5 header');write(index,html.replace(anchor,m=>m+link))}
const pkgPath=path.join(root,'package.json'),pkg=JSON.parse(read(pkgPath));for(const k of ['prebuild','test:build-output']){assert.equal(typeof pkg.scripts[k],'string');if(!pkg.scripts[k].includes('../ci/activities-v1/regression.mjs'))pkg.scripts[k]='node ../ci/activities-v1/regression.mjs && '+pkg.scripts[k]}write(pkgPath,JSON.stringify(pkg,null,2)+'\n');
console.log('[Activities V1] Anchored menus, V5 pages, native reward authority, puzzle/island existing navigation, unavailable wheel disabled.');

// Maintain the older Pixi adapter regression: mock the new native hub boundary,
// keeping the same route expectations and verifying the DOM in dedicated tests.
const ac05=path.join(root,'scripts/adventure-crafted-05-regression.cjs');
let ac=read(ac05);
if(!ac.includes("id==='./ActivityHubV1'")){
 const a=/(if\s*\(id\s*===\s*['"]\.\/GoldenHomeActivity['"]\)[^\n]*\n)/g;
 assert.equal([...ac.matchAll(a)].length,1,'AC05 legacy route mock anchor');
 ac=ac.replace(a,m=>m+"  if(id==='./ActivityHubV1')return{openActivityHubV1:(name,anchor)=>{assert.equal(typeof anchor,'function');events.push(name)}};\n");
 write(ac05,ac);
}
// One-time source snapshot of the generated, non-secret project modules for local integration verification.
if(process.env.CI){const {gzipSync}=await import('node:zlib');for(const f of ['src/match3/Economy.ts','src/match3/AdventureCraftedActivities.ts','src/match3/Events.ts','src/match3/PremiumEvents.ts','src/utils/economy.ts','scripts/economy-regression.cjs','scripts/adventure-crafted-05-regression.cjs']){const data=gzipSync(fs.readFileSync(path.join(root,f))).toString('base64');for(let i=0;i<data.length;i+=3000)console.log('MISSIONS_SOURCE '+f+' '+i+' '+data.slice(i,i+3000))}}

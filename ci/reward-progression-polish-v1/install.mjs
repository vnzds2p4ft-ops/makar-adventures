import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(dir,'../../puzzling-potions');
const read=file=>fs.readFileSync(path.join(root,file),'utf8'),write=(file,s)=>fs.writeFileSync(path.join(root,file),s);
function patch(file,from,to){const s=read(file);if(s.includes(to))return;assert.equal(s.split(from).length,2,'Reward polish anchor: '+file+' '+from);write(file,s.replace(from,to));}
// Prior stage: the real profile imports the motion module. Its isolated economy
// VM strips imports; supply the same no-motion fallback in that fixture.
const profileTest='scripts/economy-balance-13-regression.cjs';
patch(profileTest,"const bindings={...P,...core,economy:wallet,","const bindings={...P,...core,enterNavigationSurface:()=>{},nudgeNavigationContent:()=>{},leaveNavigationSurface:async()=>{},economy:wallet,");
const model='src/ui/RewardMotionModel.ts';
const old=read(model),start=old.indexOf('const clamp = (x: number) => Math.max(0, Math.min(1, x));');
assert.ok(start>=0);
if(!old.includes('export const rewardArrivalMs'))write(model,old.slice(0,start)+fs.readFileSync(path.join(dir,'pose.ts'),'utf8'));
fs.copyFileSync(path.join(dir,'RewardFlight.ts'),path.join(root,'src/ui/RewardFlight.ts'));
const activity='src/ui/AdventureCraftedActivityView.ts';
patch(activity,"    private fingerprint = '';","    private fingerprint = '';\n    private progressHistory = new Map<string, number>();\n    private nextProgress = new Map<string, number>();");
patch(activity,"    private progress(row: ActivityRow) {",`    private rowKey(row: ActivityRow) {
        return [row.id, row.period, !!row.pending].join(':');
    }
    private animateRewardElement(node: HTMLElement | null, frames: Keyframe[], duration: number) {
        if (!node || !this.mounted || this.disposed || document.hidden || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
        try { node.animate?.(frames, { duration, easing: 'cubic-bezier(.2,.75,.25,1)' }); } catch { /* static fallback */ }
    }
    private progress(row: ActivityRow) {`);
patch(activity,"        fill.style.width = (row.target ? Math.min(100, Math.max(0, (100 * row.value) / row.target)) : 0) + '%';",
 `        const percent = row.target ? Math.min(100, Math.max(0, (100 * row.value) / row.target)) : 0;
        fill.style.width = percent + '%';
        const key = this.rowKey(row), previous = this.progressHistory.get(key);
        this.nextProgress.set(key, percent);
        if (previous !== undefined && percent > previous && Number.isFinite(percent)) {
            this.animateRewardElement(fill, [{ transform: 'scaleX(' + previous / percent + ')', transformOrigin: 'left center' }, { transform: 'scaleX(1)', transformOrigin: 'left center' }], 270);
        }`);
patch(activity,`                try {
                    this.notice.textContent = claimCraftedActivity(economy, Date.now(), this.section, this.tab, row)
                        ? 'Награда получена'
                        : 'Награда пока недоступна';`,`                this.notice.dataset.rewardReceipt = 'false';
                let claimed = false;
                try {
                    claimed = claimCraftedActivity(economy, Date.now(), this.section, this.tab, row);
                    this.notice.textContent = claimed ? 'Награда получена' : 'Награда пока недоступна';`);
patch(activity,"                    this.busy = false;\n                    this.refresh(true);","                    this.busy = false;\n                    this.refresh(true);\n                    if (claimed) this.presentClaim(row);");
patch(activity,"    private card(row: ActivityRow) {",`    private presentClaim(row: ActivityRow) {
        // Acknowledge the real successful claim immediately. The authoritative
        // reward queue still controls the later currency flight on Home.
        this.notice.dataset.rewardReceipt = 'true';
        this.animateRewardElement(this.notice, [{ opacity: .55, scale: .96 }, { opacity: 1, scale: 1.025, offset: .72 }, { opacity: 1, scale: 1 }], 280);
        const card = Array.from(this.body.querySelectorAll<HTMLElement>('[data-reward-row]')).find(node => node.dataset.rewardRow === this.rowKey(row));
        if (card) {
            this.animateRewardElement(card.querySelector<HTMLElement>('.ac-activity-art, .ac-activity-banner'), [{ transform: 'scale(.94)' }, { transform: 'scale(1.055)', offset: .55 }, { transform: 'scale(1)' }], 330);
            this.animateRewardElement(card.querySelector<HTMLElement>('.ac-activity-claim'), [{ opacity: .65 }, { opacity: 1 }], 280);
        }
    }
    private markRewardCard(card: HTMLElement, row: ActivityRow) {
        card.dataset.rewardRow = this.rowKey(row);
        card.dataset.rewardStatus = row.status;
        return card;
    }
    private card(row: ActivityRow) {`);
patch(activity,"            return card;\n        }\n        if (this.section === 'tasks'","            return this.markRewardCard(card, row);\n        }\n        if (this.section === 'tasks'");
patch(activity,"            return card;\n        }\n        const card = el('article', 'ac-activity-frame ac-activity-compact')","            return this.markRewardCard(card, row);\n        }\n        const card = el('article', 'ac-activity-frame ac-activity-compact')");
patch(activity,"        return card;\n    }\n    private refresh(force = false)","        return this.markRewardCard(card, row);\n    }\n    private refresh(force = false)");
patch(activity,"        this.timerNodes = [];\n        this.body.replaceChildren();","        this.timerNodes = [];\n        this.nextProgress.clear();\n        this.body.replaceChildren();");
patch(activity,"        this.updateClocks(now);\n    }\n    dismiss()","        this.progressHistory = new Map(this.nextProgress);\n        this.updateClocks(now);\n    }\n    dismiss()");
patch(activity,"        this.mounted = false;\n        if (this.ticker !== undefined)","        this.mounted = false;\n        this.progressHistory.clear();\n        this.nextProgress.clear();\n        if (this.ticker !== undefined)");
// Keep the isolated activity DOM test compatible with the real dataset API.
patch('scripts/adventure-crafted-142-activities-regression.cjs',"this.tag=tag;this.children=[];this.attrs={};this.handlers={};this.style={};","this.tag=tag;this.children=[];this.attrs={};this.dataset={};this.handlers={};this.style={};");
const css='public/adventure-crafted/reward-progression-v1.css';
fs.copyFileSync(path.join(dir,'reward.css'),path.join(root,css));
const tag='<link rel="stylesheet" href="./adventure-crafted/reward-progression-v1.css?v=1">';
if(!read('index.html').includes(tag))patch('index.html','</head>',tag+'</head>');
const p=JSON.parse(read('package.json')),cmd='node ../ci/reward-progression-polish-v1/regression.cjs && ';
for(const name of ['prebuild','test:build-output'])if(!p.scripts[name].startsWith(cmd))p.scripts[name]=cmd+p.scripts[name];
write('package.json',JSON.stringify(p,null,2)+'\n');
console.log('[Reward & Progression Polish 1.0] installed, prior profile fixture compatibility restored');

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(dir,'../../puzzling-potions');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const write=(file,s)=>fs.writeFileSync(path.join(root,file),s);
function patch(file,from,to){
 const s=read(file);if(s.includes(to))return;
 assert.equal(s.split(from).length,2,'Navigation motion anchor: '+file+' '+from);
 write(file,s.replace(from,to));
}
function addImport(file,names,location){
 const line="import { "+names+" } from '"+location+"';\n";
 if(!read(file).includes(line.trim()))write(file,line+read(file));
}
const folder='public/adventure-crafted';
for(const ext of ['js','css'])fs.copyFileSync(path.join(dir,'motion.'+ext),path.join(root,folder,'navigation-motion-v1.'+ext));
fs.copyFileSync(path.join(dir,'NavigationMotion.ts'),path.join(root,'src/ui/NavigationMotion.ts'));
const tags='<link rel="stylesheet" href="./adventure-crafted/navigation-motion-v1.css?v=3"><script defer src="./adventure-crafted/navigation-motion-v1.js?v=3"></script>';
for(const f of ['index.html','public/campaign.html'])if(!read(f).includes(tags)){
 const old=tags.replaceAll('?v=3','?v=2');
 if(read(f).includes(old))patch(f,old,tags);else patch(f,'</head>',tags+'</head>');
}

const home='src/screens/HomeScreen.ts';
addImport(home,'enterNavigationSurface, leaveNavigationSurface','../ui/NavigationMotion');
patch(home,`            const dialog = this.categoryDialog(this.selected);
            if (dialog?.open) {
                dialog.close();
                dialog.remove();
            }`,`            const from = this.selected;
            const direction = i < from ? -1 : 1;
            const dialog = this.categoryDialog(from);
            if (dialog?.open) {
                if (this.referenceHome instanceof AdventureCraftedHome)
                    await leaveNavigationSurface(dialog, 'category', direction);
                if (dialog.open) dialog.close();
                dialog.remove();
                if (!this.ready || this.destroyed || this.launching || navigation.isScreenTransitioning) return;
            }`);
patch(home,"            if (i === 4) openPremiumShop();\n        } catch (e) {",
 "            if (i === 4) openPremiumShop();\n            if (this.referenceHome instanceof AdventureCraftedHome)\n                enterNavigationSurface(this.categoryDialog(i), 'category', direction);\n        } catch (e) {");

const settingsPopup='src/popups/SettingsPopup.ts';
addImport(settingsPopup,'enterNavigationSurface, leaveNavigationSurface','../ui/NavigationMotion');
patch(settingsPopup,"if (this.sapphireDialog) { this.window.visible = false; return; }","if (this.sapphireDialog) { enterNavigationSurface(this.sapphireDialog, 'modal'); this.window.visible = false; return; }");
patch(settingsPopup,"            this.sapphireDialog = null;\n            if (dialog.open) dialog.close();","            this.sapphireDialog = null;\n            if (dialog.open) await leaveNavigationSurface(dialog, 'modal');\n            if (dialog.open) dialog.close();");

const activity='src/ui/AdventureCraftedActivityView.ts';
addImport(activity,'enterNavigationSurface, leaveNavigationSurface, nudgeNavigationContent','./NavigationMotion');
patch(activity,"    private mounted = false;","    private mounted = false;\n    private closing?: Promise<void>;\n    private get motionKind(): 'modal' | 'page' { return this.section === 'tasks' || this.section === 'events' ? 'modal' : 'page'; }");
patch(activity,"        this.dialog.style.visibility = '';\n        close.focus();","        this.dialog.style.visibility = '';\n        enterNavigationSurface(this.dialog, this.motionKind);\n        close.focus();");
patch(activity,"                    this.refresh(true);\n                    this.tabs?.querySelector","                    this.refresh(true);\n                    nudgeNavigationContent(this.body, id === 'daily' ? 1 : -1);\n                    this.tabs?.querySelector");
patch(activity,"    destroy() {",`    dismiss() {
        if (this.disposed) return Promise.resolve();
        if (!this.closing) this.closing = (async () => {
            if (this.mounted && this.dialog.open) await leaveNavigationSurface(this.dialog, this.motionKind);
            this.destroy();
        })();
        return this.closing;
    }
    destroy() {`);
const golden='src/ui/GoldenHomeActivity.ts';
patch(golden,`            view.destroy();
            if (crafted === view) crafted = undefined;
        });`,`            void view.dismiss().finally(() => {
                if (crafted === view) crafted = undefined;
            });
        });`);
const rewards='src/popups/RewardsPopup.ts';
patch(rewards,"        if (this.crafted) {\n            this.crafted.destroy();\n            this.crafted = undefined;","        if (this.crafted) {\n            await this.crafted.dismiss();\n            this.crafted = undefined;");

const profile='src/ui/AdventureCraftedProfileView.ts';
addImport(profile,'enterNavigationSurface, leaveNavigationSurface, nudgeNavigationContent','./NavigationMotion');
patch(profile,"        document.body.append(this.root);\n        this.alive = true;","        document.body.append(this.root);\n        enterNavigationSurface(this.root, 'page');\n        this.alive = true;");
patch(profile,`            const b = button(title, () => {
                this.pendingFrame = undefined;
                this.tab = id;
                this.note.textContent = '';
                this.render();`,`            const b = button(title, () => {
                if (this.tab === id) return;
                const direction = tabs.findIndex(([key]) => key === id) < tabs.findIndex(([key]) => key === this.tab) ? -1 : 1;
                this.pendingFrame = undefined;
                this.tab = id;
                this.note.textContent = '';
                this.render();
                nudgeNavigationContent(this.body, direction);`);
patch(profile,"    destroy() {",`    async dismiss() {
        if (this.alive) await leaveNavigationSurface(this.root, 'page');
        this.destroy();
    }
    destroy() {`);
const events='src/popups/EventsPopup.ts';
patch(events,"        if (this.crafted) {\n            this.crafted.destroy();\n            this.crafted = undefined;","        if (this.crafted) {\n            await this.crafted.dismiss();\n            this.crafted = undefined;");

const shop='src/ui/PremiumShop.ts';
patch(shop,"        if (disposed) return;\n        tab = id;\n        confirm.clear();","        if (disposed) return;\n        const changed = tab !== id;\n        const direction = shopTabs.findIndex(([key]) => key === id) < shopTabs.findIndex(([key]) => key === tab) ? -1 : 1;\n        tab = id;\n        confirm.clear();");
patch(shop,"        if (crafted) body.scrollTop = 0;","        if (crafted) { body.scrollTop = 0; if (changed) (window as Window & { makarNavigationMotion?: { nudge: (node: HTMLElement, direction: number) => void } }).makarNavigationMotion?.nudge(body, direction); }");

const social='src/utils/socialAccount.ts';
for(const [cls,scroller] of [['rating-tab','scroll'],['team-tab','scroller']]){
 patch(social,`                if (!busy) {
                    section = s;
                    void refresh();
                }
            },
            '${cls}',`,`                if (!busy) {
                    const changed = section !== s;
                    const direction = sections.indexOf(s) < sections.indexOf(section) ? -1 : 1;
                    section = s;
                    void refresh();
                    if (crafted && changed) (window as Window & { makarNavigationMotion?: { nudge: (node: HTMLElement, direction: number) => void } }).makarNavigationMotion?.nudge(${scroller}, direction);
                }
            },
            '${cls}',`);
}

const map='public/adventure-crafted/map/chapter-gallery.mjs';
patch(map,"const close=button('mc-close','×',()=>sheet.close());","const close=button('mc-close','×',()=>void dismissSheet());");
patch(map," function closeSheet(){if(sheet.open)sheet.close()}",
 ` function closeSheet(){if(sheet.open)sheet.close();window.makarNavigationMotion?.reset(sheet)}
 let closingSheet;
 function dismissSheet(){
  if(closingSheet||!sheet.open||disposed)return closingSheet;
  const motion=window.makarNavigationMotion;
  closingSheet=Promise.resolve().then(()=>motion?.leave(sheet,'modal')).catch(()=>{}).then(()=>{if(!disposed&&sheet.open)closeSheet()}).finally(()=>{closingSheet=undefined});
  return closingSheet;
 }`);
patch(map,"if(!sheet.open){if(typeof sheet.showModal==='function')sheet.showModal();else sheet.setAttribute('open','')}","if(!sheet.open){if(typeof sheet.showModal==='function')sheet.showModal();else sheet.setAttribute('open','');window.makarNavigationMotion?.enter(sheet,'modal')}");
patch(map,"sheet.addEventListener('close',()=>{restoreAux();lastFocus?.focus?.();lastFocus=null});",
 "sheet.addEventListener('close',()=>{window.makarNavigationMotion?.reset(sheet);restoreAux();lastFocus?.focus?.();lastFocus=null});\n sheet.addEventListener('cancel',event=>{event.preventDefault();void dismissSheet()});");
patch(map,"event.clientY>b.bottom)closeSheet()","event.clientY>b.bottom)void dismissSheet()");
// The Pixi confirmations, pause and game windows already share MakarWindow.
 // Match the native dialog timing using independent veil and panel alpha; do
 // not animate its layout-owned scale or create another surface.
const pixi='src/ui/MakarWindow.ts';
patch(pixi,`    public async show() {
        this.fitHeading();
        gsap.killTweensOf(this.panel.pivot);
        gsap.killTweensOf(this);
        if (reducedEffects()) {
            this.alpha = 1;
            this.panel.pivot.y = 0;
            return;
        }
        this.alpha = 0;
        this.panel.pivot.y = -16;
        await Promise.all([
            gsap.to(this, { alpha: 1, duration: 0.18, ease: 'power1.out' }),
            gsap.to(this.panel.pivot, { y: 0, duration: 0.23, ease: 'power2.out' }),
        ]);
    }

    public async hide() {
        gsap.killTweensOf(this.panel.pivot);
        gsap.killTweensOf(this);
        if (reducedEffects()) {
            this.alpha = 0;
            this.panel.pivot.y = 0;
            return;
        }
        await Promise.all([
            gsap.to(this, { alpha: 0, duration: 0.15, ease: 'power1.in' }),
            gsap.to(this.panel.pivot, { y: -12, duration: 0.15, ease: 'power1.in' }),
        ]);
        this.panel.pivot.y = 0;
    }`,`    private stopWindowMotion() {
        gsap.killTweensOf(this);
        gsap.killTweensOf(this.veil);
        gsap.killTweensOf(this.panel);
        gsap.killTweensOf(this.panel.pivot);
    }
    public async show() {
        this.fitHeading();
        this.stopWindowMotion();
        this.alpha = 1;
        if (reducedEffects()) {
            this.veil.alpha = this.panel.alpha = 1;
            this.panel.pivot.y = 0;
            return;
        }
        this.veil.alpha = this.panel.alpha = 0;
        this.panel.pivot.y = -12;
        await Promise.all([
            gsap.to(this.veil, { alpha: 1, duration: 0.17, ease: 'power1.out' }),
            gsap.to(this.panel, { alpha: 1, duration: 0.18, ease: 'power1.out' }),
            gsap.to(this.panel.pivot, { y: 0, duration: 0.24, ease: 'back.out(1.12)' }),
        ]);
    }

    public async hide() {
        this.stopWindowMotion();
        if (!reducedEffects()) {
            await Promise.all([
                gsap.to(this.veil, { alpha: 0, duration: 0.15, ease: 'power1.in' }),
                gsap.to(this.panel, { alpha: 0, duration: 0.14, ease: 'power1.in' }),
                gsap.to(this.panel.pivot, { y: -8, duration: 0.14, ease: 'power1.in' }),
            ]);
        }
        this.alpha = 0;
        this.panel.pivot.y = 0;
        this.veil.alpha = this.panel.alpha = 1;
    }`);
// Preserve the existing full-route VM regression and assert the new handoff.
const routeTest='scripts/adventure-crafted-192-regression.cjs';
patch(routeTest,"const dialogs=new Map(),calls=[];","const dialogs=new Map(),calls=[],motionCalls=[];");
patch(routeTest,"navigation:{currentPopup:null,presentPopup:ctor=>calls.push(ctor.name)},console};","navigation:{currentPopup:null,presentPopup:ctor=>calls.push(ctor.name)},enterNavigationSurface:(d,kind,dir)=>{if(d){assert(d.open);motionCalls.push(['enter',kind,dir]);}},leaveNavigationSurface:async(d,kind,dir)=>{assert(d.open);motionCalls.push(['leave',kind,dir]);},console};");
patch(routeTest,"invokeAction('settings');await Promise.resolve();await Promise.resolve();assert(calls.includes('SettingsPopup'));","invokeAction('settings');for(let i=0;i<8;i++)await Promise.resolve();assert(calls.includes('SettingsPopup'));");
patch(routeTest,"assert.deepEqual(calls.slice(0,5),[0,1,3,4,2]);","assert.deepEqual(calls.slice(0,5),[0,1,3,4,2]);assert.ok(motionCalls.some(([op,kind,dir])=>op==='leave'&&kind==='category'&&dir===-1));assert.ok(motionCalls.some(([op,kind,dir])=>op==='enter'&&kind==='category'&&dir===1));");
const activityTest='scripts/adventure-crafted-142-activities-regression.cjs';
patch(activityTest,"document.body.children[0].handlers.cancel({preventDefault(){}});assert.equal(document.body.children.length,0);","document.body.children[0].handlers.cancel({preventDefault(){}});await new Promise(r=>setImmediate(r));assert.equal(document.body.children.length,0);");
patch('public/adventure-crafted/map/live-map.mjs',"./chapter-gallery.mjs?v=7","./chapter-gallery.mjs?v=8");
const p=JSON.parse(read('package.json')),cmd='node ../ci/navigation-popup-motion-v1/regression.cjs && ';
for(const field of ['prebuild','test:build-output'])if(!p.scripts[field].startsWith(cmd))p.scripts[field]=cmd+p.scripts[field];
write('package.json',JSON.stringify(p,null,2)+'\n');
console.log('[Navigation & Popup Motion 1.0] installed');

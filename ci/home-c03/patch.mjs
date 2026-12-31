import assert from 'node:assert/strict';
export function one(s,a,b,label=a.slice(0,80)){
 assert.equal(s.split(a).length-1,1,'Home C03 anchor: '+label);return s.replace(a,b);
}
export function patchRuntime(s){
 const r=(a,b)=>{s=one(s,a,b)};
 r('const REF_W=941,REF_H=1672;', "import {homeC03Layout,paintReferenceHome,paintHomeReturn,referenceLifeSpec} from './reference-home.mjs?v=1';\nconst REF_W=941,REF_H=1672;");
 r(` const list=[...fixed,...HUD_ASSETS,'scenes/'+world+'-landscape','scenes/'+world+'-foreground'];
 const assets=Object.fromEntries(await Promise.all(list.map(async key=>[key,await image(imageUrl(key)).catch(error=>{if(dockIconNames[key])return image(new URL('assets/'+key+'.webp',import.meta.url).href);throw error;})])));`,` const coreList=[...fixed.filter(k=>!k.startsWith('actions/sapphire-')),...HUD_ASSETS,'scenes/'+world+'-landscape'];
 const load=async list=>Promise.all(list.map(async key=>[key,await image(imageUrl(key)).catch(error=>{if(dockIconNames[key])return image(new URL('assets/'+key+'.webp',import.meta.url).href);throw error;})]));
 const [core,reference,badge]=await Promise.all([load(coreList),image(new URL('assets/home-c03/scene.webp?v=1',import.meta.url).href).catch(()=>null),image(new URL('assets/home-c03/task-badge.png?v=1',import.meta.url).href).catch(()=>null)]);
 const fallback=reference?[]:[...fixed.filter(k=>k.startsWith('actions/sapphire-')),'scenes/'+world+'-foreground'];
 const list=[...coreList,...fallback],assets=Object.fromEntries([...core,...await load(fallback)]);`);
 r(" const tones=terrainTones(assets['scenes/'+world+'-foreground'],world);", " if(!reference){\n const tones=terrainTones(assets['scenes/'+world+'-foreground'],world);");
 r(" let view='home',l,viewport,state,last='',dirty=true,disposed=false,lost=false,profile={};"," }\n let view='home',l,viewport,state,last='',dirty=true,disposed=false,lost=false,profile={};");
 r("  if(view==='island'){island.paint(ctx,l,state.showDock!==false);}\n  else {","  if(view==='island'){island.paint(ctx,l,state.showDock!==false);}\n  else if(view==='home'&&reference)paintReferenceHome(ctx,reference,badge,l,state,paintEventRewardBadge);\n  else {");
 r("   paintPageButtons(ctx,l,state,view);\n   if(view==='home'){const surface='sapphire';", "   if(view!=='home')paintHomeReturn(ctx,l,state,paintHudV4Button);\n   if(!reference){if(view==='home'){const surface='sapphire';");
 r("paintPlay(ctx,assets,l,state,surface);}\n   if(view==='puzzle')","paintPlay(ctx,assets,l,state,surface);}}\n   if(view==='puzzle')");
 r("const next=hudLayoutV4(layout(w,h,safe,world)),q=", "const next=homeC03Layout(hudLayoutV4(layout(w,h,safe,world)),!!reference),q=");
 r("   if(lifeSpecLayout!==l){\n    const bg=assets['scenes/'+world+'-landscape'];","   if(lifeSpecLayout!==l){\n    if(l.referenceScene){lifeSpecCache=referenceLifeSpec(l);lifeSpecLayout=l;return lifeSpecCache;}\n    const bg=assets['scenes/'+world+'-landscape'];");
 r("l.gear,l.toggle,l.bar,l.lens,puzzleSummaryBox(l)","l.gear,l.backHome,l.bar,l.lens,puzzleSummaryBox(l)");
 return s;
}
export function patchHome(s){
 const r=(a,b)=>{s=one(s,a,b)};
 r("home-v3/runtime.mjs?v=38","home-v3/runtime.mjs?v=39");
 r("    eventRewardReady: boolean;","    eventRewardReady: boolean;\n    taskRewardReady: boolean;");
 // The real wallet row projection remains authoritative; no new save record.
 const ready=/([ \t]+)eventRewardReady: !!wallet\.rewards && !!wallet\.events && craftedActivityRows\(wallet, Date\.now\(\), 'events', 'chests'\)\.some\(\(row\) => row\.status === 'ready'\),/;
 assert.equal([...s.matchAll(new RegExp(ready.source,'g'))].length,1,'C03 task notification projection');
 s=s.replace(ready,(line,indent)=>line+"\n"+indent+"taskRewardReady: !!wallet.rewards && !!wallet.events && craftedActivityRows(wallet, Date.now(), 'tasks', 'chests').some((row) => row.status === 'ready'),");
 // Match the existing dispatch group, retaining the original task/tournament handlers.
 const route=/case 'tournament':\s*case 'tasks':\s*case 'events':\s*openHomeActivity\(name\);\s*return;/;
 assert.equal([...s.matchAll(new RegExp(route.source,'g'))].length,1,'C03 home events route');
 s=s.replace(route,"case 'tournament':\n            case 'tasks':\n                openHomeActivity(name);\n                return;\n            case 'events':\n                openHomeActivity(name, this.runtime.setView ? (target) => this.openEventDestination(target) : undefined);\n                return;\n            case 'backHome':\n                this.returnToHome();\n                return;");
 r("    public returnToHome() {", `    private openEventDestination(target: 'puzzle' | 'island') {
        if (this.disposed || !this.visible || !this.parent?.interactiveChildren ||
            navigation.currentPopup || document.querySelector('dialog[open]')) return;
        if (this.runtime.setView?.(target)) this.texture.source.update();
        this.syncIslandInputMode();
    }
    public returnToHome() {`);
 r("private islandHomeControls: Container[] = [];","private islandHomeControls: Container[] = [];\n    private homeBackControl?: Container;");
 r("this.islandHomeControls.length = 0;","this.islandHomeControls.length = 0;\n            this.homeBackControl = undefined;");
 const loop=/if \(\['play', 'tasks', 'events'\]\.includes\((\w+)\.name\)\) \{([\s\S]*?)\}\s*this\.hits\.addChild\((\w+)\);/g;
 assert.equal([...s.matchAll(loop)].length,1,'C03 back-control registration');
 s=s.replace(loop,(_,hit,body,node)=>`if (['play', 'tasks', 'events'].includes(${hit}.name)) {${body}}
                if (${hit}.name === 'backHome') {
                    this.homeBackControl = ${node};
                    ${node}.eventMode = this.runtime.isMainActive?.() === false ? 'static' : 'none';
                }
                this.hits.addChild(${node});`);
 r("        for (const node of this.islandHomeControls)","        if (this.homeBackControl) this.homeBackControl.eventMode = this.runtime.isMainActive?.() === false ? 'static' : 'none';\n        for (const node of this.islandHomeControls)");
 return s;
}
export function patchActivity(s){
 const r=(a,b)=>{s=one(s,a,b)};
 r("export class AdventureCraftedActivityView {",`export type HomeEventDestination = 'puzzle' | 'island';
export function homeEventTabs(navigate: (target: HomeEventDestination) => void) {
    const tabs = el('div', 'ac-activity-tabs ac-event-hub-tabs');
    tabs.setAttribute('aria-label', 'Разделы событий');
    let chosen = false;
    const events = button('События', () => undefined);
    events.setAttribute('aria-pressed', 'true');
    tabs.append(events);
    for (const [id, title] of [['puzzle', 'Пазлы'], ['island', 'Остров']] as const) {
        const tab = button(title, () => {
            if (chosen || !tab.isConnected) return;
            chosen = true;
            navigate(id);
        });
        tab.setAttribute('aria-pressed', 'false');
        tabs.append(tab);
    }
    return tabs;
}
export class AdventureCraftedActivityView {`);
 r("        private readonly onClose: () => void,","        private readonly onClose: () => void,\n        private readonly navigateHome?: (target: HomeEventDestination) => void,");
 r("        this.body.replaceChildren();",`        this.body.replaceChildren();
        if (this.section === 'events' && this.navigateHome)
            this.body.append(homeEventTabs(this.navigateHome));`);
 return s;
}
export function patchGolden(s){
 const r=(a,b)=>{s=one(s,a,b)};
 r("import { AdventureCraftedActivityView, craftedActivitiesRequested } from './AdventureCraftedActivityView';","import { AdventureCraftedActivityView, craftedActivitiesRequested, homeEventTabs, type HomeEventDestination } from './AdventureCraftedActivityView';");
 r("export function openHomeActivity(section: Section) {","export function openHomeActivity(section: Section, navigate?: (target: HomeEventDestination) => void) {");
 r("        const view = new AdventureCraftedActivityView(section, () => {","        let switching = false;\n        const view: AdventureCraftedActivityView = new AdventureCraftedActivityView(section, () => {");
 r("                if (crafted === view) crafted = undefined;\n            });\n        });",`                if (crafted === view) crafted = undefined;
            });
        }, section === 'events' && navigate ? (target) => {
            if (switching || crafted !== view) return;
            switching = true;
            void view.dismiss().then(() => {
                if (crafted !== view) return;
                crafted = undefined;
                navigate(target);
            }).catch((error) => console.warn('[Home C03] event navigation', error));
        } : undefined);`);
 // Both calls are needed: legacy mode and failed CSS/mount fallback.
 assert.equal(s.split('openLegacyHomeActivity(section);').length-1,2,'C03 legacy events routes');
 s=s.replaceAll('openLegacyHomeActivity(section);','openLegacyHomeActivity(section, navigate);');
 r("function openLegacyHomeActivity(section: Section) {","function openLegacyHomeActivity(section: Section, navigate?: (target: HomeEventDestination) => void) {");
 r("    d.append(title, close, clock, notice, body);",`    d.append(title, close);
    if (section === 'events' && navigate) {
        d.append(homeEventTabs((target) => {
            if (!d.open) return;
            d.addEventListener('close', () => navigate(target), { once: true });
            d.close();
        }));
    }
    d.append(clock, notice, body);`);
 return s;
}
export function patchLife(s){
 return one(s,"const zones: Record<string, Zone[]> = {",`const zones: Record<string, Zone[]> = {
    'home-c03': [
        {kind:'waterfall',box:[.555,.283,.033,.075],count:3},
        {kind:'waterfall',box:[.929,.396,.048,.061],count:2},
        {kind:'ripple',box:[.925,.496,.065,.051],count:2},
    ],`);
}

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(dir,'../../puzzling-potions');
const read=f=>fs.readFileSync(path.join(root,f),'utf8'),write=(f,s)=>fs.writeFileSync(path.join(root,f),s);
function patch(f,from,to){
 const s=read(f);if(s.includes(to))return;
 assert.equal(s.split(from).length,2,'Interface QA anchor: '+f+' '+from.slice(0,100));write(f,s.replace(from,to));
}
const home='src/screens/HomeScreen.ts';
patch(home,'    private dockSwitching = false;','    private dockSwitching = false;\n    private queuedDockTab?: number;\n    private dockEpoch = 0;');
patch(home,"            void this.openDockTab(2).then(() => {\n                if (action === 'profile')", "            void this.openDockTab(2).then((opened) => {\n                if (!opened || this.selected !== 2 || !this.ready || this.destroyed || navigation.currentScreen !== this || navigation.isScreenTransitioning) return;\n                if (action === 'profile')");
patch(home,"                if (controller.signal.aborted) return;\n                if (!release) throw Error('Map surface unavailable');","                if (controller.signal.aborted || !d.open || host.isConnected === false) {\n                    if (typeof release === 'function') release();\n                    return;\n                }\n                if (!release) throw Error('Map surface unavailable');");
patch(home,"                if (controller.signal.aborted) return;\n                console.warn('[AC map] inline surface failed', error);","                if (controller.signal.aborted || !d.open || host.isConnected === false) return;\n                console.warn('[AC map] inline surface failed', error);");
const newNav=fs.readFileSync(path.join(dir,'openDockTab.ts'),'utf8').trimEnd();
{
 const s=read(home);
 if(!s.includes(newNav)){
  const start=s.indexOf('    private async openDockTab(i: number) {'),end=s.indexOf('    private selectTab(i: number) {',start);
  assert.ok(start>=0&&end>start&&s.slice(start,end).includes("await leaveNavigationSurface(dialog, 'category', direction)"),'Dock method anchor');
  write(home,s.slice(0,start)+newNav+'\n'+s.slice(end));
 }
}
patch(home,'if (i !== 2) void this.openDockTab(i);','if (i !== 2) void this.openDockTab(i, true);');
patch(home,'    public async hide() {\n        if (!playtestActive())','    public async hide() {\n        this.dockEpoch++;\n        this.queuedDockTab = undefined;\n        this.ready = false;\n        if (!playtestActive())');
// The dock's current selection is a valid intent during the outgoing motion.
// In standalone mode, clicking the current route still does nothing.
const dock='public/shared-dock.js';
patch(dock,'function select(i){if(!valid(i)||pending||active===i)return;if(onSelect)onSelect(i);else go(i);}','function select(i){if(!valid(i)||pending)return;if(onSelect)onSelect(i);else if(active!==i)go(i);}');
// Retain the real chapter gallery on a back/forward cache freeze; do not
// destroy the only instance on pagehide when the document is retained.
const gallery='public/adventure-crafted/map/chapter-gallery.mjs';
patch(gallery,' function destroy(){\n  if(disposed)return;disposed=true;if(frame)cancelAnimationFrame(frame);window.removeEventListener(\'storage\',refresh);window.removeEventListener(\'pagehide\',destroy);signal?.removeEventListener(\'abort\',destroy);',
" function onPageHide(event){if(event.persisted){closeSheet();return;}destroy()}\n function onPageShow(event){if(event.persisted&&!disposed)refresh()}\n function destroy(){\n  if(disposed)return;disposed=true;if(frame)cancelAnimationFrame(frame);window.removeEventListener('storage',refresh);window.removeEventListener('pagehide',onPageHide);window.removeEventListener('pageshow',onPageShow);signal?.removeEventListener('abort',destroy);");
patch(gallery,"window.addEventListener('pagehide',destroy,{once:true});signal?.addEventListener('abort',destroy,{once:true});","window.addEventListener('pagehide',onPageHide);window.addEventListener('pageshow',onPageShow);signal?.addEventListener('abort',destroy,{once:true});");
// Same lifecycle rule for the older route renderer, if that fallback is used.
const map='public/adventure-crafted/map/live-map.mjs';
patch(map," function destroy(){if(disposed)return;disposed=true;clearInterval(timer);"," function onPageHide(event){if(event.persisted){if(dialog.open)dialog.close();return;}destroy()}\n function onPageShow(event){if(event.persisted&&!disposed)refresh()}\n function destroy(){if(disposed)return;disposed=true;clearInterval(timer);");
patch(map,"window.removeEventListener('pagehide',destroy);signal?.removeEventListener('abort',destroy);","window.removeEventListener('pagehide',onPageHide);window.removeEventListener('pageshow',onPageShow);signal?.removeEventListener('abort',destroy);");
patch(map,"window.addEventListener('pagehide',destroy,{once:true});","window.addEventListener('pagehide',onPageHide);window.addEventListener('pageshow',onPageShow);");
// Real owners can cancel a loading activity instead of leaving a hidden
// top-layer dialog and its CSS timeout waiting after it has been removed.
const activity='src/ui/AdventureCraftedActivityView.ts';
patch(activity,'    private css?: HTMLLinkElement;','    private css?: HTMLLinkElement;\n    private finishStyleLoad?: () => void;');
patch(activity,'            if (this.mounted) this.onClose();','            if (!this.disposed) this.onClose();');
patch(activity,`            const timeout = window.setTimeout(() => reject(Error('Activity style timeout')), 4000);
            css.onload = () => {
                window.clearTimeout(timeout);
                resolve();
            };
            css.onerror = () => {
                window.clearTimeout(timeout);
                reject(Error('Activity style unavailable'));
            };`,`            const timeout = window.setTimeout(() => finish(Error('Activity style timeout')), 4000);
            let settled = false;
            const finish = (error?: Error) => {
                if (settled) return;
                settled = true;
                window.clearTimeout(timeout);
                this.finishStyleLoad = undefined;
                css.onload = css.onerror = null;
                if (error) reject(error);
                else resolve();
            };
            this.finishStyleLoad = () => finish();
            css.onload = () => finish();
            css.onerror = () => finish(Error('Activity style unavailable'));`);
patch(activity,'        this.disposed = true;\n        this.mounted = false;','        this.disposed = true;\n        this.finishStyleLoad?.();\n        this.mounted = false;');
// Update the pre-existing VM fixture for the new guard, and keep its original
// five-tab/DOM/map-abort assertions. It deliberately uses actual class methods.
const fixture='scripts/adventure-crafted-192-regression.cjs';
patch(fixture,'baseURI:\'https://example.net/\',getElementById:id=>dialogs.get(id)};','baseURI:\'https://example.net/\',getElementById:id=>dialogs.get(id),querySelector:()=>null};');
patch(fixture,'Object.assign(host,{selected:2,ready:true,','Object.assign(host,{selected:2,ready:true,dockEpoch:0,dockSwitching:false,');
patch(fixture,' await host.openDockTab(0);\n const map=',' ctx.navigation.currentScreen=host;\n await host.openDockTab(0);\n const map=');
const actFixture='scripts/adventure-crafted-142-activities-regression.cjs';
patch(actFixture,"if(n.tag==='link')queueMicrotask(()=>n.onload());","if(n.tag==='link')queueMicrotask(()=>n.onload?.());");
const p=JSON.parse(read('package.json')),cmd='node ../ci/interface-integration-qa-v1/regression.cjs && ';
for(const n of ['prebuild','test:build-output']){
 assert.equal(typeof p.scripts[n],'string','Missing test script '+n);
 if(!p.scripts[n].startsWith(cmd))p.scripts[n]=cmd+p.scripts[n];
}
write('package.json',JSON.stringify(p,null,2)+'\n');
console.log('[Interface Integration QA 1.0] dock intent, route ownership, map restore and loading-modal lifetime hardened');

// Last-pass island gameplay integration. Touch target is behind the existing
// HUD targets, not part of their registered hit rectangles.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,'../../puzzling-potions');
const source=n=>path.join(here,'source',n);
const out=path.join(root,'public/adventure-crafted/home-v3');
const expected=new Set(['island-terrain-v2.webp','island-buildings-v1.webp','island-actors-v2.webp','island-makar-walk-v2.webp','island-buddy-walk-v2.webp','island-ocean-v3.webp','island-terrain-core-v3.webp','island-pirate-ship-v3.webp','island-sea-actors-v3.webp']);
const manifest=JSON.parse(fs.readFileSync(source('island-assets.json'),'utf8'));
const assetOut=path.join(out,'assets/island');fs.mkdirSync(assetOut,{recursive:true});
for(const f of manifest){
 if(!expected.delete(f.name)||!Array.isArray(f.parts)||f.parts.length<1||f.parts.some(p=>!/^island-[a-z-]+-v[123]\.part-\d{2}\.bin$/.test(p)))throw Error('Invalid island asset manifest');
 const bytes=Buffer.concat(f.parts.map(p=>fs.readFileSync(source('island-art/'+p))));
 if(bytes.length!==f.bytes||createHash('sha256').update(bytes).digest('hex')!==f.sha256||bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP')throw Error('Island asset integrity '+f.name);
 fs.writeFileSync(path.join(assetOut,f.name),bytes);
}
if(expected.size)throw Error('Missing island art');
fs.copyFileSync(source('island-development.mjs'),path.join(out,'island-development.mjs'));
function one(s,pattern,change,label){
 const count=[...s.matchAll(new RegExp(pattern.source,pattern.flags.includes('g')?pattern.flags:pattern.flags+'g'))].length;
 if(count!==1)throw Error('Island integration: expected one '+label+', got '+count);
 return s.replace(pattern,change);
}
export function patchHomeIsland(s){
 s=one(s,/(setView\?:\s*\(view:\s*'puzzle'\s*\|\s*'island'\)\s*=>\s*boolean;)/,`$1
    isIslandActive?: () => boolean;
    islandPointer?: (phase: 'down' | 'move' | 'up' | 'cancel', id: number, x: number, y: number) => boolean;
    islandWheel?: (x: number, y: number, delta: number) => boolean;`,'runtime contract');
 s=one(s,/(\n[ \t]*)(for\s*\(const\s+\w+\s+of\s+this\.runtime\.hitBoxes\(\)\)\s*\{)/,
 (_,indent,loop)=>indent+`this.islandHomeControls.length = 0;
            this.islandGesture = undefined;
            if (this.runtime.islandPointer) {
                const islandGesture = new Container();
                islandGesture.hitArea = new Rectangle(0, 0, this.widthPx, this.heightPx);
                islandGesture.eventMode = this.runtime.isIslandActive?.() ? 'static' : 'none';
                this.islandGesture = islandGesture;
                const forward = (phase: 'down' | 'move' | 'up' | 'cancel', event: { pointerId: number; global: { x: number; y: number } }) => {
                    if (this.disposed || !this.visible || !this.showDock || !this.parent?.interactiveChildren || document.querySelector('dialog[open]')) return;
                    const point = this.toLocal(event.global);
                    if (this.runtime.islandPointer?.(phase, event.pointerId, point.x, point.y)) this.texture.source.update();
                };
                islandGesture.on('pointerdown', event => forward('down', event));
                islandGesture.on('globalpointermove', event => forward('move', event));
                islandGesture.on('pointerup', event => forward('up', event));
                islandGesture.on('pointerupoutside', event => forward('cancel', event));
                islandGesture.on('pointercancel', event => forward('cancel', event));
                islandGesture.on('wheel', event => {
                    if (this.disposed || !this.visible || !this.showDock || !this.parent?.interactiveChildren || document.querySelector('dialog[open]')) return;
                    const point = this.toLocal(event.global);
                    if (this.runtime.islandWheel?.(point.x, point.y, event.deltaY)) {
                        event.preventDefault();
                        this.texture.source.update();
                    }
                });
                this.hits.addChild(islandGesture);
            }`+indent+loop,'terrain gesture layer');
 // The normal Home target containers remain available on the puzzle view.
 // Disable them in island mode so invisible targets cannot swallow panning.
 s=one(s,/(for\s*\(const\s+(\w+)\s+of\s+this\.runtime\.hitBoxes\(\)\)\s*\{[\s\S]*?)(this\.hits\.addChild\((\w+)\);)/,
 (_,prefix,hit,add,node)=>prefix+`if (['play', 'tasks', 'events'].includes(${hit}.name)) {
                    this.islandHomeControls.push(${node});
                    ${node}.eventMode = this.runtime.isIslandActive?.() ? 'none' : 'static';
                }
                `+add,'island hidden home targets');
 s=one(s,/(\n[ \t]*)((?:private\s+|public\s+)?setPressed\()/,
 (_,indent,method)=>indent+`private islandGesture?: Container;
    private islandHomeControls: Container[] = [];
    private syncIslandInputMode() {
        const island = this.runtime.isIslandActive?.() === true;
        if (this.islandGesture) this.islandGesture.eventMode = island ? 'static' : 'none';
        for (const node of this.islandHomeControls) node.eventMode = island ? 'none' : 'static';
    }`+indent+method,'gesture field');
 s=one(s,/(if\s*\(this\.runtime\.setView\?\.\(name\s*===\s*'puzzleView'\s*\?\s*'puzzle'\s*:\s*'island'\)\)\s*this\.texture\.source\.update\(\);)/,
 "$1\n                this.syncIslandInputMode();",'view gesture activation');
 s=one(s,/(\n[ \t]*)((?:private\s+|public\s+)?renderLatest\(\)\s*(?::\s*void\s*)?\{)/,
 (_,indent,method)=>indent+method+"\n        this.syncIslandInputMode();",'automatic puzzle gesture deactivation');
 return s;
}
const home=path.join(root,'src/ui/AdventureCraftedHome.ts');
fs.writeFileSync(home,patchHomeIsland(fs.readFileSync(home,'utf8')));
const style=path.join(root,'public/golden-home-polish.css');
fs.appendFileSync(style,"\n/* ISLAND_BUILD_V1 */\n.makar-island-build-v1::backdrop{background:rgba(12,33,49,.52);backdrop-filter:blur(2px)}\n.makar-island-build-v1 button:focus-visible{outline:2px solid #ffdd86;outline-offset:2px}\n");
fs.copyFileSync(source('island-regression.mjs'),path.join(root,'scripts/island-regression.mjs'));
const pkgFile=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(pkgFile,'utf8'));
const hook='node scripts/island-regression.mjs';
if(!pkg.scripts.prebuild.includes(hook))pkg.scripts.prebuild=hook+' && '+pkg.scripts.prebuild;
fs.writeFileSync(pkgFile,JSON.stringify(pkg,null,2)+'\n');
console.log('Island V2.2: expanded ocean, island overview, decorative pirate ship and dolphin activity; all existing construction state preserved.');


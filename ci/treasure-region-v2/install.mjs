import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_TREASURE_REGION_V2',pending=new Map();
function once(s,old,next,label){
 const matches=typeof old==='string'?s.split(old).length-1:[...s.matchAll(new RegExp(old.source,old.flags.includes('g')?old.flags:old.flags+'g'))].length;
 assert.equal(matches,1,'Treasure Region V2 source mismatch: '+label);return s.replace(old,next);
}
function edit(p,fn){const target=path.join(root,p),s=fs.readFileSync(target,'utf8');if(!s.includes(marker))pending.set(target,marker+'\n'+fn(s));}
edit('src/match3/ObstacleField2508.ts',s=>{
 s="import { isTreasureRegion, treasureRegionCells, treasureRegionContains, treasureQuota } from './TreasureRegionV2';\n"+s;
 s=once(s,/\/\*\* Independent random edge colors/,'zoneWidth?: number;\n        zoneHeight?: number;\n        /** Independent random edge colors','zone params');
 s=once(s,'export type FieldChange = Readonly<{','export type FieldChange = Readonly<{\n    treasureMatches?: readonly FieldCell[];\n    treasureReleased?: readonly FieldCell[];','events');
 s=once(s,'export function seekerCanCollect(o: FieldObstacle): boolean {','export function seekerCanCollect(o: FieldObstacle): boolean {\n    if (isTreasureRegion(o)) return false;','seeker');
 s=once(s,/const upper = charging && o.kind !== 'seekerBird' \? limit - 1 : limit;/,`if (o.kind !== 'gemChest' && (o.zoneWidth !== undefined || o.zoneHeight !== undefined)) throw Error('Unexpected treasure region data');
            const upper = isTreasureRegion(o) ? treasureQuota(o.zoneWidth,o.zoneHeight) : charging && o.kind !== 'seekerBird' ? limit - 1 : limit;`,'quota');
 s=once(s,'// A solid object cannot simultaneously',`for (const zone of next.values()) if (isTreasureRegion(zone)) {
            for (const p of treasureRegionCells(zone)) {
                if(!valid(p) || !this.active(p) || this.blockedByLegacy(p)) throw Error('Treasure region outside playable field');
                for (const other of next.values()) if(other!==zone && (isTreasureRegion(other) ? treasureRegionContains(other,p) : key(other)===key(p))) throw Error('Treasure region overlaps obstacle');
            }
        }
        // A solid object cannot simultaneously`,'validate region');
 s=once(s,'private readonly entries = new Map<string, FieldObstacle>();','private readonly entries = new Map<string, FieldObstacle>();\n    private readonly treasureBlocked=new Set<string>();','fast cell lookup');
 s=once(s,'this.entries.clear();',`this.treasureBlocked.clear();
        for(const zone of next.values())if(isTreasureRegion(zone))for(const p of treasureRegionCells(zone))this.treasureBlocked.add(key(p));
        this.entries.clear();`,'initialize blocked lookup');
 s=once(s,'public isBlocked(p: FieldCell) {',`public treasureAreaCells(): FieldCell[] { return [...this.entries.values()].filter(isTreasureRegion).flatMap(treasureRegionCells); }
    public isBlocked(p: FieldCell) {
        if (this.treasureBlocked.has(key(p))) return true;`,'reserve model');
 s=once(s,/for \(const o of before\) \{\s*if \(o.kind === 'magicWater' \|\| o.kind === 'treasury'\) continue;/,`const treasureMatched = !special && event.color ? targets.filter(p=>!this.isBlocked(p)) : [];
        for (const o of before) {
            if(isTreasureRegion(o)) {
                if(!special && event.color===o.color && targets.length>=3 && treasureMatched.length>0) {
                    const picked=treasureMatched.slice(0,o.value), after=o.value-picked.length;
                    if(after) this.entries.set(this.slot(o,o.kind),{...o,value:after});
                    else {this.entries.delete(this.slot(o,o.kind));for(const p of treasureRegionCells(o))this.treasureBlocked.delete(key(p));}
                    result.push({cell:{row:o.row,column:o.column},kind:o.kind,before:o.value,after,action:after?'charge':'collect',color:o.color,treasureMatches:picked,...(after?{}:{treasureReleased:treasureRegionCells(o)})});
                }
                continue;
            }
            if (o.kind === 'magicWater' || o.kind === 'treasury') continue;`,'match collector');
 return s;
});
edit('src/match3/ObstaclePreview2509.ts',s=>{
 s="import { isTreasureRegion, makeTreasureRegion } from './TreasureRegionV2';\n"+s;
 s=once(s,/const chest = \[object\('gemChest',\s*3,\s*2,\s*3,\s*'coral'\),\s*object\('gemChest',\s*5,\s*4,\s*3,\s*'aqua'\)\];/,"const chest = [makeTreasureRegion(0,0,3,3,'gold'),makeTreasureRegion(5,4,3,3,'aqua')];",'chest layout');
 s=once(s,'mixed2: [chest[0],',"mixed2: [makeTreasureRegion(0,2,4,3,'coral'),",'medium region');
 s=once(s,/public priority\(p: FieldCell, useful: \(kind: FieldObstacleKind\) => boolean\) \{[\s\S]*?o.kind !== 'magicWater' &&/,(m)=>m.replace("o.kind !== 'magicWater' &&","!isTreasureRegion(o) && o.kind !== 'magicWater' &&"),'priority');
 return s;
});
edit('src/match3/ObstacleCampaign.ts',s=>{
 s="import { isTreasureRegion, makeTreasureRegion } from './TreasureRegionV2';\n"+s;
 s=once(s,/column:\s*6\s*-\s*o.column/,'column: isTreasureRegion(o) ? 7-o.column-o.zoneWidth : 6-o.column','mirror');
 s=once(s,/const items = template\.items\.map\(\(?o\)?\s*=>\s*\(?\s*!entry\.intro && id % 2 === 0 \? mirror\(o\) : \{\s*\.\.\.o\s*\}\)?\);/,`const items = template.items.map((original,index)=>{
        const o=entry.mode==='chest'&&id>=100&&index===0&&isTreasureRegion(original)?makeTreasureRegion(original.row,original.column,4,4,'gold'):original;
        return !entry.intro&&id%2===0?mirror(o):{...o};
    });`,'large chest');
 s=once(s,'Собирай фишки цвета самоцвета рядом с сундуком или попадай по нему бонусами.','Собирай фишки нужного цвета в любом месте поля. Когда счётчик сундука станет нулём, откроется закрытая область.','tutorial');
 return s;
});
edit('src/match3/LevelBalanceV1.ts',s=>once(once(s,/['"]chest['"],\s*20,\s*15,/, "'chest',20,22,",'intro moves'),/['"]chest['"],\s*19,\s*12,/,"'chest',19,27,",'late moves'));
edit('src/match3/DifficultyCurveV1.ts',s=>{
 s=once(s,/\[['"]normal['"],\s*15,\s*15\],\s*\/\/ 34\b/,"['normal',22,22], // 34",'difficulty chest intro');
 s=once(s,/\[['"]normal['"],\s*12,\s*12\],\s*\/\/ 158\b/,"['normal',27,27], // 158",'difficulty large chest');
 return s;
});
edit('src/match3/Match3Board.ts',s=>{
 s="import { TreasureGridReserve } from './TreasureRegionV2';\n"+s;
 s=once(s,'export class Match3Board {',`export class Match3Board {
    public treasureAreaCells?:()=>readonly Match3Position[];
    private readonly treasureReserve=new TreasureGridReserve();
    public releaseTreasureCells(cells:readonly Match3Position[]){return this.treasureReserve.release(this.grid,cells);}`,'board reserve');
 s=once(s,'this.grid = match3CreateGrid(this.rows, this.columns, this.commonTypes, config.mask);',`this.grid = match3CreateGrid(this.rows, this.columns, this.commonTypes, config.mask);
        this.treasureReserve.reserve(this.grid,this.treasureAreaCells?.()??[]);`,'initial void');
 s=once(s,'public reset() {','public reset() {\n        this.treasureReserve?.reset();','reset reserve');
 return s;
});
edit('src/screens/GameScreen.ts',s=>{
 s=once(s,/board.onV2Match = modeV2 \? \(cells,\s*batch,\s*chipName\) => v2.match\(cells,\s*batch,\s*chipName\) : undefined;/,(m)=>m+'\n        board.treasureAreaCells=modeV2?()=>v2.field.treasureAreaCells():undefined;','connect region');
 s=once(s,'this.match3.board.onV2Match = undefined;','this.match3.board.onV2Match = undefined;\n        this.match3.board.treasureAreaCells=undefined;','disconnect region');
 return s;
});
edit('src/ui/ObstaclePreviewArt2509.ts',s=>{
 s="import { loadTreasureRegionArt, treasureRegionTexture } from './TreasureRegionArt';\n"+s;
 s=once(s,/return Promise.all\(\[loading,\s*loading2510\]\).then\(\(\) => undefined\);/,"return Promise.all([loading,loading2510,...(mode==='chest'||mode==='mixed2'?[loadTreasureRegionArt()]:[])]).then(()=>undefined);",'lazy loading');
 s=once(s,/if \(kind === 'gemChest'\) return v2Texture\(kind,\s*0,\s*'coral'\) \?\? Texture.EMPTY;/,"if(kind==='gemChest') return treasureRegionTexture('gold')??v2Texture(kind,0,'coral')??Texture.EMPTY;",'goal icon');
 return s;
});
edit('src/ui/ObstaclePreviewLayer2509.ts',s=>{
 s="import { isTreasureRegion } from '../match3/TreasureRegionV2';\nimport { TreasureRegionVisual, TreasureCollectionFx } from './TreasureRegionArt';\n"+s;
 s=once(s,/altarGems\?: Map<FieldColor,\s*Sprite>\s*;?/,'altarGems?: Map<FieldColor, Sprite>; treasure?: TreasureRegionVisual;','visual type');
 s=once(s,'private readonly crateFx = new CrateDestructionV2(this);','private readonly crateFx = new CrateDestructionV2(this);\n    private readonly treasureFx=new TreasureCollectionFx(this);','fx owner');
 s=once(s,'private clearArt() {','private clearArt() {\n        this.treasureFx.clear();','fx cleanup');
 s=once(s,'private draw(o: FieldObstacle, register = true) {',`private draw(o: FieldObstacle, register = true) {
        if(isTreasureRegion(o)){
            const s=this.board.tileSize,p=this.board.getViewPositionByGridPosition(o);
            const art=new TreasureRegionVisual(o,s,v2Texture('gemChest',3,o.color));
            art.position.set(p.x+(o.zoneWidth-1)*s/2,p.y+(o.zoneHeight-1)*s/2);
            this.addChild(art);
            const mark:Mark={art,treasure:art};
            if(register)this.marks.set(markKey(o,o.kind),mark);
            return mark;
        }`,'render full zone');
 s=once(s,/const id = markKey\(change.cell,\s*change.kind\),\s*old = this.marks.get\(id\);/,(m)=>m+`
            if(change.kind==='gemChest' && change.treasureMatches){
                if(old?.treasure){
                    old.treasure.setRemaining(change.after);
                    if(!reducedEffects()&&change.color){
                        const name=fieldChipForColor(change.color),tex=Texture.from(rigidChipAlias(name)??surfaceTile44(name));
                        this.treasureFx.collect(tex,change.treasureMatches,p=>this.board.getViewPositionByGridPosition(p),{x:old.art.x,y:old.art.y},this.board.tileSize);
                    }
                }
                if(change.treasureReleased){
                    this.board.releaseTreasureCells?.(change.treasureReleased);
                    if(old){this.marks.delete(id);old.treasure?.open();this.retire(old,!reducedEffects());}
                    const goal=creditedGoal(change);
                    if(goal)this.onGoal?.(goal,change);
                }
                continue;
            }`,'change renderer');
 s=once(s,'public tick(dt: number) {',`public tick(dt: number) {
        if(reducedEffects())this.treasureFx.clear();else this.treasureFx.tick(dt);`,'fx ticks');
 return s;
});
edit('scripts/ac2509-obstacle-preview-regression.cjs',s=>{
 s=once(s,/const \{a,changes\}=fixture\('chest'\),c=p\(3,2\);[\s\S]*?eq\(changes.filter\(c=>creditedGoal\(c\)===v2Goal\('gemChest'\)\).length,1\);/,`const {a,changes}=fixture('chest'),c=p(0,0),cells=[p(4,1),p(4,2),p(4,3)];
 a.match(cells,new Set(),'piece-frog');eq(at(a,c,'gemChest').value,12);
 a.match(cells,new Set(),'piece-snake');eq(at(a,c,'gemChest').value,9);
 a.hit(c,true);eq(at(a,c,'gemChest').value,9);
 for(let i=0;i<3;i++)a.match(cells,new Set(),'piece-snake');
 eq(changes.filter(c=>creditedGoal(c)===v2Goal('gemChest')).length,1);
 eq(a.field.isBlocked(p(2,2)),false);eq(a.field.isBlocked(p(6,5)),true);`,'update chest test');
 s=once(s,'class Graphics extends Container{}','class Text extends Container{constructor(opts){super();this.text=opts.text;this.anchor={set(){}};}}\nclass Graphics extends Container{}','mock text');
 s=once(s,'return {Container,Graphics,Sprite,Rectangle,Texture,Assets:','return {Container,Graphics,Sprite,Text,Rectangle,Texture,Assets:','mock export');
 s=once(s,"layer.reset('mixed2');layer.refresh();const before=layer.children.length;",`layer.reset('chest');layer.refresh();
 const chestStart=goals,chestMark=layer.marks.get('0:0:gemChest'),chestCells=[p(4,0),p(4,1),p(4,2)];
 let released=[];board.releaseTreasureCells=cells=>{released.push(...cells);};
 eq(chestMark.treasure.count.text,'12');
 layer.adapter.match(chestCells,new Set(),'piece-snake');eq(chestMark.treasure.count.text,'9');
 for(let i=0;i<3;i++)layer.adapter.match(chestCells,new Set(),'piece-snake');
 eq(released.length,9);eq(goals,chestStart+1);eq(layer.marks.has('0:0:gemChest'),false);eq(chestMark.treasure.count.visible,false);
 layer.adapter.match(chestCells,new Set(),'piece-snake');eq(released.length,9);
 layer.reset();eq(layer.children.length,0);
 layer.reset('mixed2');layer.refresh();const before=layer.children.length;`,'render counter and release');
 const start=s.indexOf("await loadV2ObstacleArt('mixed2')");assert(start>=0);
 return s.slice(0,start)+s.slice(start).replace(/eq\(loads,(\d+)/g,(_,n)=>'eq(loads,'+(+n+8));
});
edit('scripts/difficulty-curve-v1-regression.cjs',s=>{
 s=once(s,'let last=-1,changed=0,','const revisedIds=new Set([31,33,34,41,46,107,158]);const changedAltarIds=new Set([31,33,41,107]);let last=-1,changed=0,','historical difficulty distinction');
 s=once(s,'const p=plan[id-1],old=prior[id-1],e=evidence[id-1],oe=priorEvidence[id-1],raw=definition(id),mode=raw.encounter?.mode;',`const p=structuredClone(plan[id-1]),old=prior[id-1],e=evidence[id-1],oe=priorEvidence[id-1],raw=definition(id),mode=raw.encounter?.mode;
 if(changedAltarIds.has(id))for(const g of p.goals)if(g.name==='obstacle-v2-ancientAltar')g.count=1;
 if(id===34){p.previousMoves=22;p.moves=22;}if(id===158){p.previousMoves=27;p.moves=27;}`,'current difficulty goals');
 s=once(s,'assert.equal(e.moves,p.moves);','if(id!==34&&id!==158)assert.equal(e.moves,p.moves);','old budgets only unchanged');
 s=once(s,'if(mode)assert.equal(hash(raw.encounter.items),e.v2ItemsHash);','if(mode&&!revisedIds.has(id))assert.equal(hash(raw.encounter.items),e.v2ItemsHash);','historical layouts');
 s=once(s,'const selected=e.followup||e.initial;',`if(revisedIds.has(id))continue; // changed layouts need fresh screening
 const selected=e.followup||e.initial;`,'screening distinction');
 s=once(s,'(not human pass rates), QA isolation','(not human pass rates; seven revised layouts excluded), QA isolation','report distinction');
 return s;
});
edit('scripts/level-balance-v1-regression.cjs',s=>{
 // The old evidence belonged to earlier mechanics; validate current overrides without claiming old simulated win rates.
 s=once(s,'let encounters=0,adjustedMoves=0,', "const revisedIds=new Set([31,33,34,41,46,107,158]);const changedAltarIds=new Set([31,33,41,107]);let encounters=0,adjustedMoves=0,", 'historical balance distinction');
 s=once(s,'const p=plan[id-1],e=evidence.levels[id-1],d=definition(id);', `const p=structuredClone(plan[id-1]),e=evidence.levels[id-1],d=definition(id);
 if(changedAltarIds.has(id))for(const goals of [p.beforeGoals,p.goals])for(const goal of goals)if(goal.name==='obstacle-v2-ancientAltar')goal.count=1;
 if(id===34)p.moves=22;if(id===158)p.moves=27;`, 'expected current balance');
 s=once(s,"assert.equal(hash(d.encounter.items),e.v2ItemsHash,'field layout changed '+id);","if(!revisedIds.has(id))assert.equal(hash(d.encounter.items),e.v2ItemsHash,'field layout changed '+id);", 'unchanged layout evidence');
 s=once(s,'const stats=e.finalParrot||e.followup||e.holdout;', `if(revisedIds.has(id))continue; // revised altar/chest layouts require new screening
 const stats=e.finalParrot||e.followup||e.holdout;`,'avoid claiming stale results');
 s=once(s,'assert.equal(adjustedMoves,168);assert.equal(adjustedGoals,15);', 'assert.equal(adjustedMoves,168);assert.equal(adjustedGoals,15);','retain unchanged adjustment totals');
 s=once(s,"' capped/unresolved (not human win rates).'","' capped/unresolved (not human win rates; seven revised layouts excluded from historical screening).'","honest output");
 return s;
});
for(const [target,value] of pending)fs.writeFileSync(target,value);
for(const [source,target] of [['TreasureRegionV2.ts','src/match3/TreasureRegionV2.ts'],['TreasureRegionArt.ts','src/ui/TreasureRegionArt.ts'],['treasure-region-regression.cjs','scripts/treasure-region-regression.cjs']])fs.copyFileSync(path.join(here,source),path.join(root,target));
const dir=path.join(root,'public/adventure-crafted/treasure-region-v2');fs.mkdirSync(dir,{recursive:true});
for(const name of fs.readdirSync(here).filter(n=>n.endsWith('.webp')))fs.copyFileSync(path.join(here,name),path.join(dir,name));
const packagePath=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(packagePath,'utf8'));
for(const [key,flag] of [['prebuild',''],['test:build-output',' --dist']])if(!pkg.scripts[key].includes('treasure-region-regression'))pkg.scripts[key]='node scripts/treasure-region-regression.cjs'+flag+' && '+pkg.scripts[key];
fs.writeFileSync(packagePath,JSON.stringify(pkg,null,2)+'\n');
console.log('Treasure Chest 2.0 installed');

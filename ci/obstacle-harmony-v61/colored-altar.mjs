import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../../puzzling-potions'),marker='// MAKAR_COLOR_ALTAR_V1';
const pending=new Map(),colors=['coral','aqua','leaf','gold'];
function once(s,old,next,label){
 const n=typeof old==='string'?s.split(old).length-1:[...s.matchAll(new RegExp(old.source,old.flags.includes('g')?old.flags:old.flags+'g'))].length;
 assert.equal(n,1,'Color altar source mismatch: '+label);return s.replace(old,()=>next);
}
function edit(p,fn){const target=path.join(root,p),s=fs.readFileSync(target,'utf8');if(!s.includes(marker))pending.set(target,marker+'\n'+fn(s));}
edit('src/match3/ObstacleRules2508.ts',s=>once(s,"ancientAltar: rule('solid', 'near', 3),","ancientAltar: rule('solid', 'match-adjacent', 3),",'only adjacent colored matches'));
edit('src/match3/ObstacleField2508.ts',s=>{
 s=once(s,'        /** The three independent rune cells already activated, as a bitmask. */',`        /** Independent random edge colors, in top/left/right order; the fourth belongs to the center. */
        altarOrder?: readonly FieldColor[];
        /** A set bit means the corresponding edge stone is still lit. */
        altarLit?: number;
        /** The three independent rune cells already activated, as a bitmask. */`,'altar state');
 s=once(s,'const runeCount = (mask: number) => [1, 2, 4].filter((bit) => mask & bit).length;',`const runeCount = (mask: number) => [1, 2, 4].filter((bit) => mask & bit).length;
export function shuffleAltarColors(input: readonly FieldColor[], random = Math.random): FieldColor[] {
    const out=[...input];
    for(let i=out.length-1;i>0;i--){
        const j=Math.max(0,Math.min(i,Math.floor(random()*(i+1))));
        [out[i],out[j]]=[out[j],out[i]];
    }
    return out;
}
export function altarCenterColor(order: readonly FieldColor[] | undefined): FieldColor | undefined {
    return order?.length===3 ? fieldColors.find(color=>!order.includes(color)) : undefined;
}`,'shuffle and missing color');
 s=once(s,'const next = new Map<string, FieldObstacle>();','const next = new Map<string, FieldObstacle>();\n        let altarBag: FieldColor[] = [];','independent bag without repeats');
 s=once(s,/            next\.set\(\s*slot,/,`            if (o.kind === 'ancientAltar') {
                let order=o.altarOrder;
                if(!order) {
                    if(!altarBag.length) altarBag=shuffleAltarColors(fieldColors);
                    const omitted=altarBag.pop()!;
                    order=shuffleAltarColors(fieldColors.filter(c=>c!==omitted));
                }
                const lit=o.altarLit ?? (7 & ~((1<<o.value)-1));
                if(order.length!==3 || new Set(order).size!==3 || !order.every(c=>fieldColors.includes(c)) ||
                    !Number.isInteger(lit) || lit<1 || lit>7 || 3-runeCount(lit)!==o.value)
                    throw Error('Invalid colored altar');
                next.set(slot,{...o,altarOrder:Object.freeze([...order]),altarLit:lit});
                continue;
            } else if(o.altarOrder!==undefined || o.altarLit!==undefined) throw Error('Unexpected altar state');
            next.set(
                slot,`,'assign random trio and validate');
 s=once(s,"            const altar = o.kind === 'ancientAltar',",`            if(o.kind==='ancientAltar'){
                const index=event.color===undefined?-1:(o.altarOrder??[]).indexOf(event.color);
                const bit=index<0?0:1<<index,lit=o.altarLit??0;
                if(special || !bit || !(lit&bit)) continue;
                const remaining=lit&~bit;
                if(remaining)this.entries.set(slot,{...o,value:o.value+1,altarLit:remaining});
                else this.entries.delete(slot);
                result.push({cell,kind:o.kind,before:o.value,after:remaining?o.value+1:0,
                    color:event.color,action:remaining?'charge':'damage'});
                continue;
            }
            const altar = false,`,'extinguish unique colored stone once, destroy on third');
 // No repeatable relic mechanic remains in the altar-specific branch.
 return s;
});
edit('src/match3/ObstaclePreview2509.ts',s=>{
 s=once(s,/\s*: kind === 'ancientAltar'\s*\? 3\s*: kind === 'pairedRune'/,"\n                : kind === 'pairedRune'",'one goal per destruction');
 s=once(s,"                    o.kind !== 'magicWater' &&","                    o.kind !== 'magicWater' &&\n                    o.kind !== 'ancientAltar' &&",'avoid unchargeable phoenix target');
 return s;
});
edit('src/match3/ObstacleCampaign.ts',s=>once(s,'Заряжай алтарь комбинациями рядом с ним. Три попадания дают одну награду цели.','Собирай рядом с алтарём фишки трёх цветов, которые светятся на стенках. Центральный цвет не нужен. Погаси все три камня, чтобы разрушить алтарь.','tutorial'));
edit('src/match3/LevelBalanceV1.ts',s=>{
 const old=/\[(['"])obstacle-v2-ancientAltar\1,\s*3,\s*3\]/g;assert.equal([...s.matchAll(old)].length,4,'altar balance roster');
 return s.replace(old,"['obstacle-v2-ancientAltar', 1, 1]");
});
edit('src/ui/ObstaclePreviewArt2509.ts',s=>{
 s=once(s,"    'ancientAltar-0',",`    'ancientAltar-0',
    ...fieldColors.flatMap(color=>['altar-base-'+color,'altar-gem-'+color]),`,'preload all eight reusable assets');
 s=once(s,'export function v2Texture(', `export function coloredAltarBase(color: FieldColor | undefined) {
    return color ? textures.get('altar-base-'+color) ?? textures.get('ancientAltar-0') : textures.get('ancientAltar-0');
}
export function coloredAltarGem(color: FieldColor) {return textures.get('altar-gem-'+color);}
export function v2Texture(`,'modular texture selectors');
 s=once(s,"if (kind === 'ancientAltar') return v2RelicTexture() ?? Texture.EMPTY;","if (kind === 'ancientAltar') return coloredAltarBase('aqua') ?? Texture.EMPTY;",'goal shows actual altar');
 return s;
});
edit('src/ui/ObstaclePreviewLayer2509.ts',s=>{
 s=once(s,'    fieldDirections,','    fieldDirections,\n    altarCenterColor,\n    type FieldColor,','color helpers');
 s=once(s,/\bharmony61Front,/,'harmony61Front, coloredAltarBase, coloredAltarGem,','art helpers');
 s=once(s,/type Mark = \{ art: Container; badge\?: Container; sprite\?: Sprite; front\?: Container \};/,'type Mark = { art: Container; badge?: Container; sprite?: Sprite; front?: Container; altarGems?: Map<FieldColor,Sprite> };','owned colored stones');
 s=once(s,/const texture\s*=\s*o\.kind === 'regeneratingCrystal'\s*\? v2RegeneratingTexture\(o\.value, o\.regenWait \?\? 0\)/,`            const texture = o.kind==='ancientAltar'
                ? coloredAltarBase(altarCenterColor(o.altarOrder))
                : o.kind === 'regeneratingCrystal'
                ? v2RegeneratingTexture(o.value, o.regenWait ?? 0)`,'center not required');
 s=once(s,'        const mark: Mark = { art, badge, sprite, front };',`        let altarGems: Map<FieldColor,Sprite> | undefined;
        if(o.kind==='ancientAltar' && o.altarOrder){
            altarGems=new Map();
            const positions = [[0,-.335],[ -.348,0],[.348,0]];
            o.altarOrder.forEach((color,i)=>{
                if(!((o.altarLit??0)&(1<<i))) return;
                const tex=coloredAltarGem(color);
                if(!tex)return;
                const stone=new Sprite(tex);
                stone.anchor.set(.5);
                stone.position.set(s*positions[i][0],s*positions[i][1]);
                stone.scale.set(s*.238/Math.max(1,tex.width));
                stone.rotation=i===0?0:Math.PI/2;
                art.addChild(stone);
                altarGems!.set(color,stone);
            });
        }
        const mark: Mark = { art, badge, sprite, front, altarGems };`,'three separate lit edge slots');
 s=once(s,"            const iceHit = change.kind === 'iceV2' && change.action === 'damage';",`            const iceHit = change.kind === 'iceV2' && change.action === 'damage';
            if(change.kind==='ancientAltar' && change.color && change.action!=='reject'){
                const gem=old?.altarGems?.get(change.color);
                if(gem){gem.destroy();old?.altarGems?.delete(change.color);}
            }`,'extinguish corresponding gem immediately');
 s=once(s,"this.retire(old, animate && !crateHit && !iceHit && change.kind !== 'rotatingDisc');", "this.retire(old, animate && !crateHit && !iceHit && change.kind !== 'rotatingDisc' && !(change.kind==='ancientAltar' && change.action==='charge'));",'intermediate altar stays fixed');
 s=once(s,'if (animate && !iceHit && this.motions.length < 96) {',"if (animate && !iceHit && change.kind!=='ancientAltar' && this.motions.length < 96) {",'no flickering base on charge');
 return s;
});
edit('scripts/ac2508-obstacle-regression.cjs',s=>{
 const start=s.indexOf(" const f=field([at(p,'ancientAltar',0)]);"),end=s.indexOf("\n}\n",start);
 assert.ok(start>=0&&end>start,'altar legacy regression block');
 return s.slice(0,start)+` const order=['gold','coral','leaf'],f=field([{...at(p,'ancientAltar',0),altarOrder:order,altarLit:7}]);
 eq(f.isBlocked(p),true);
 eq(f.apply({id:'diagonal',type:'match',cells:[cell(1,1)],color:'gold'}).length,0);
 eq(f.apply({id:'ignored',type:'match',cells:[q],color:'aqua'}).length,0);
 eq(f.apply({id:'bonus',type:'bonus',cells:[p]}).length,0);
 for(let i=0;i<3;i++){
   const e=f.apply({id:'charge'+i,type:'match',cells:[q,cell(3,2),q],color:order[i]});
   eq(e.length,1);eq(e[0].after,i===2?0:i+1);eq(e[0].action,i===2?'damage':'charge');
   eq(f.apply({id:'repeat'+i,type:'match',cells:[q],color:order[i]}).length,0);
 }
 eq(f.isBlocked(p),false);
 const {altarCenterColor}=require('../src/match3/ObstacleField2508.ts');
 const random=field([at(cell(1,1),'ancientAltar',0),at(cell(1,2),'ancientAltar',0),at(cell(1,3),'ancientAltar',0),at(cell(1,4),'ancientAltar',0)]);
 eq(new Set(random.snapshot().map(o=>altarCenterColor(o.altarOrder))).size,4);
 for(const o of random.snapshot()){eq(new Set(o.altarOrder).size,3);eq(o.altarLit,7);}`+s.slice(end);
});
edit('scripts/ac2509-obstacle-preview-regression.cjs',s=>{
 s=once(s,"'magicWater-front-1','moss-front-1','moss-front-2','moss-1'",`'magicWater-front-1','moss-front-1','moss-front-2','altar-base-coral','altar-base-aqua','altar-base-leaf','altar-base-gold','altar-gem-coral','altar-gem-aqua','altar-gem-leaf','altar-gem-gold','moss-1'`,'all asset bytes');
 s=s.replace(/eq\(loads,(\d+)(?=[,)])/g,(_,v)=>'eq(loads,'+(Number(v)+8));
 const start=s.indexOf(" const {a,changes}=fixture('altar'),c=p(2,3);"),end=s.indexOf("\n}\n",start);
 assert.ok(start>=0&&end>start);
 s=s.slice(0,start)+` const {a,changes}=fixture('altar'),c=p(2,3),order=['gold','coral','leaf'];
 a.field.reset([{...c,kind:'ancientAltar',value:0,altarOrder:order,altarLit:7}]);
 eq(a.field.isBlocked(c),true);
 a.match([p(2,2),p(2,4),p(3,3)],new Set(),'piece-frog');eq(at(a,c,'ancientAltar').value,0);
 a.match([p(2,2),p(2,4),p(3,3)],new Set(),'piece-snake');eq(at(a,c,'ancientAltar').altarLit,6);
 a.match([p(2,2),p(2,4),p(3,3)],new Set(),'piece-snake');eq(at(a,c,'ancientAltar').altarLit,6);
 a.hit(c,true,new Set());eq(at(a,c,'ancientAltar').altarLit,6);
 a.match([p(2,2),p(2,4),p(3,3)],new Set(),'piece-dragon');eq(at(a,c,'ancientAltar').altarLit,4);
 a.match([p(1,3),p(1,2),p(1,1)],new Set(),'piece-newt');eq(at(a,c,'ancientAltar'),undefined);
 eq(a.field.isBlocked(c),false);eq(changes.filter(x=>creditedGoal(x)===v2Goal('ancientAltar')).length,1);`+s.slice(end);
 const old="layer.reset('altar');layer.refresh();for(let i=0;i<9;i++)layer.adapter.hit(p(2,3),true,new Set());for(let i=0;i<24;i++)layer.tick(25);";
 s=once(s,old,`layer.reset('altar');layer.refresh();
 const ap=p(2,3),ak='2:3:ancientAltar',ao=layer.adapter.field.snapshot().find(o=>o.kind==='ancientAltar').altarOrder;
 eq(layer.marks.get(ak).altarGems.size,3);
 for(let i=0;i<3;i++){
   layer.adapter.match([p(2,2),p(2,1),p(2,0)],new Set(),fieldChipForColor(ao[i]));
   if(i<2)eq(layer.marks.get(ak).altarGems.size,2-i);
   else eq(layer.marks.has(ak),false);
 }
 eq(layer.adapter.field.isBlocked(ap),false);
 for(let i=0;i<24;i++)layer.tick(25);`,'renderer three stones and destruction');
 return s;
});
edit('scripts/ac2521-field-audit.cjs',s=>once(s,"'magicWater','ancientAltar','rayIdol'","'magicWater','rayIdol'",'altar is a finite goal'));
for(const color of colors)for(const part of ['base','gem']){
 const n='altar-'+part+'-'+color+'.webp',bytes=fs.readFileSync(path.join(here,n));
 assert.equal(bytes.toString('ascii',0,4),'RIFF');
 pending.set(path.join(root,'public/adventure-crafted/obstacles2509',n),bytes);
}
for(const [target,value] of pending){fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,value);}
console.log('Color altar: randomized distinct omitted colors per board, three modular lit stones, color match extinction and final destruction.');

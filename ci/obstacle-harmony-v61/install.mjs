import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_OBSTACLE_HARMONY_V61';
const assets=['magicWater-1','magicWater-front-1','moss-1','moss-2','moss-front-1','moss-front-2','ancientAltar-0','ancientAltar-1','ancientAltar-2','ancientAltar-3'];
const pending=new Map();
function once(s,old,next,label){
 const matches=typeof old==='string'?s.split(old).length-1:[...s.matchAll(new RegExp(old.source,old.flags.includes('g')?old.flags:old.flags+'g'))].length;
 assert.equal(matches,1,'Harmony 6.1 source mismatch: '+label);
 return s.replace(old,()=>next);
}
function edit(p,fn){const target=path.join(root,p),s=fs.readFileSync(target,'utf8');if(!s.includes(marker))pending.set(target,marker+'\n'+fn(s));}
edit('src/ui/ObstaclePreviewArt2509.ts',s=>{
 s=once(s, "'magicWater-1',", "'magicWater-1',\n    'magicWater-front-1',\n    'moss-front-1',\n    'moss-front-2',", 'load all layered textures');
 s=once(s,'export function v2Texture(', `/** Ground fronts are distinct authored textures, not masks or gameplay carriers. */
export function harmony61Front(kind: FieldObstacleKind, stage: number) {
    if (kind==='magicWater') return textures.get('magicWater-front-1');
    if (kind==='moss' && stage>0) return textures.get('moss-front-'+Math.min(2,stage));
    return undefined;
}
export function v2Texture(`, 'front texture selector');
 return s;
});
edit('src/ui/ObstaclePreviewLayer2509.ts',s=>{
 s=once(s,/\bv2Texture,/,'v2Texture, harmony61Front,','import layer textures');
 s=once(s,/type Mark\s*=\s*\{ art: Container; badge\?: Container; sprite\?: Sprite \};/,'type Mark = { art: Container; badge?: Container; sprite?: Sprite; front?: Container };','owned foreground');
 s=once(s,'    private clearArt() {', `    private destroyHarmonyMark(mark: Mark) {
        mark.front?.destroy({children:true});
        mark.art.destroy({children:true});
    }
    private syncHarmonyFront(mark: Mark) {
        if (!mark.front) return;
        mark.front.alpha=mark.art.alpha;
        mark.front.scale.set(mark.art.scale.x,mark.art.scale.y);
    }
    private clearArt() {`, 'paired cleanup');
 s=once(s,'for (const mark of all) mark.art.destroy({ children: true });','for (const mark of all) this.destroyHarmonyMark(mark);','clear/reset owned fronts');
 s=once(s,/(sprite\.y\s*=\s*ground\s*\|\|\s*o\.kind\s*===\s*'iceV2'\s*\|\|\s*\(o\.kind\s*===\s*'crate'\s*&&\s*harmonyCrate\(o\.value\)\)\s*\?\s*0\s*:\s*-s\s*\*\s*0\.035;)/,"sprite.y = ground || o.kind === 'ancientAltar' || o.kind === 'iceV2' || (o.kind === 'crate' && harmonyCrate(o.value)) ? 0 : -s * 0.035;",'square altar centered');
 s=once(s,'const mark = { art, badge, sprite };',`const frontTexture = register && ground ? harmony61Front(o.kind,o.value) : undefined;
        let front: Container | undefined;
        if(frontTexture){
            front=new Container();
            front.eventMode='none';
            front.position.set(p.x,p.y);
            const edge=new Sprite(frontTexture);
            edge.anchor.set(.5);
            edge.scale.set(s*1.02/Math.max(1,frontTexture.width,frontTexture.height));
            front.addChild(edge);
            this.addChild(front);
            // Lowest foreground layer: beneath locks, covers and solid objects but above live chips.
            this.setChildIndex?.(front,0);
        }
        const mark: Mark = { art, badge, sprite, front };`,'water and moss rims');
 s=once(s,/mark\.art\.destroy\(\{ children: true \}\);\s*return;\s*\}\s*this\.motions\.push\(\{ mark, elapsed: 0, fadeOut: true, water: false, duration: 150 \}\);/,`this.destroyHarmonyMark(mark);
            return;
        }
        this.motions.push({ mark, elapsed: 0, fadeOut: true, water: false, duration: 150 });`,'instant retirement');
 s=once(s, "const discTurn = change.kind === 'rotatingDisc' ? change.after : undefined;", "this.syncHarmonyFront(mark);\n                    const discTurn = change.kind === 'rotatingDisc' ? change.after : undefined;",'initial tween pose');
 s=once(s,'if (m.fadeOut) m.mark.art.destroy({ children: true });','if (m.fadeOut) this.destroyHarmonyMark(m.mark);','retire expired');
 s=once(s,'if (t >= 1) {\n                this.motions.splice(i, 1);','this.syncHarmonyFront(m.mark);\n            if (t >= 1) {\n                this.motions.splice(i, 1);','synchronized fade');
 s=once(s,'if (m.crateImpact) m.mark.art.rotation = 0;','if (m.crateImpact) m.mark.art.rotation = 0;\n                    this.syncHarmonyFront(m.mark);','final tween pose');
 return s;
});
edit('scripts/ac2509-obstacle-preview-regression.cjs',s=>{
 s=once(s,"'magicWater-1','moss-1'","'magicWater-1','magicWater-front-1','moss-front-1','moss-front-2','moss-1'",'check front files and dist bytes');
 s=s.replace(/eq\(loads,(\d+)(?=[,)])/g,(_,v)=>'eq(loads,'+(Number(v)+3));
 const before="reduced=true;layer.reset('moss');layer.refresh();layer.adapter.hit(p(6,3),true);layer.adapter.hit(p(6,3),true);layer.reset();eq(layer.ground.children.length,0);";
 s=once(s,before,`reduced=true;layer.reset('moss');layer.refresh();
 const mcell=p(6,3),mkey='6:3:moss';
 const dense=layer.marks.get(mkey);ok(dense.front,'dense moss has authored top front');eq(dense.art.parent,layer.ground);eq(dense.front.parent,layer);
 layer.adapter.hit(mcell,true);const thin=layer.marks.get(mkey);ok(thin.front,'thin moss retains top front');ok(dense.front.destroyed);eq(thin.front.parent,layer);
 layer.adapter.hit(mcell,true);eq(layer.marks.has(mkey),false);ok(thin.front.destroyed);layer.reset();eq(layer.ground.children.length,0);eq(layer.children.length,0);
 layer.reset('water');layer.refresh();const wet=[...layer.marks.values()][0];ok(wet.front,'water surface and foreground ripple are distinct');eq(wet.art.parent,layer.ground);eq(wet.front.parent,layer);layer.reset();ok(wet.front.destroyed);eq(layer.children.length,0);`, 'live layered hit cleanup');
 return s;
});
for(const n of assets){
 const bytes=fs.readFileSync(path.join(here,n+'.webp'));
 assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');
 pending.set(path.join(root,'public/adventure-crafted/obstacles2509',n+'.webp'),bytes);
}
for(const [target,value] of pending){fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,value);}
console.log('Obstacle Harmony 6.1: matte water and moss back/front, four square altar stages; existing rules preserved.');

await import("./colored-altar.mjs");

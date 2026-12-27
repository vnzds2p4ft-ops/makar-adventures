/* Obstacle Polish 1.0 — bounded presentation + indexed cell lookups, no rule changes. */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=process.env.OBSTACLE_POLISH_ROOT||path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_OBSTACLE_POLISH_V1';
const pending=new Map();
const flex=s=>new RegExp(s.trim().split(/\s+/).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('\\s*'),'g');
function one(s,a,b){const r=typeof a==='string'?flex(a):new RegExp(a.source,a.flags.includes('g')?a.flags:a.flags+'g');assert.equal([...s.matchAll(r)].length,1,String(a));return s.replace(r,b);}
function many(s,a,b,count){const r=typeof a==='string'?flex(a):new RegExp(a.source,a.flags.includes('g')?a.flags:a.flags+'g');assert.equal([...s.matchAll(r)].length,count,String(a));return s.replace(r,b);}
function edit(file,fn){const target=path.join(root,file),s=fs.readFileSync(target,'utf8');if(!s.includes(marker))pending.set(target,marker+'\n'+fn(s));}
edit('src/match3/ObstacleField2508.ts',s=>{
 s=one(s,'public snapshot(): FieldObstacle[] {',`/** Index by the same layer slot used for every update; never clone the whole field for one cell. */
 public obstacleAt(p: FieldCell, kind: FieldObstacleKind): FieldObstacle | undefined {
   const entry = this.entries.get(this.slot(p,kind));
   return entry?.kind===kind ? { ...entry } : undefined;
 }
 public obstaclesAt(p: FieldCell): FieldObstacle[] {
   const prefix = key(p)+':';
   const out: FieldObstacle[]=[];
   for(const layer of ['solid','cover','ground']) {
     const entry=this.entries.get(prefix+layer);
     if(entry)out.push({...entry});
   }
   return out;
 }
 public hasObstacleAt(p: FieldCell): boolean {
   const prefix=key(p)+':';
   return this.entries.has(prefix+'solid')||this.entries.has(prefix+'cover')||this.entries.has(prefix+'ground');
 }
 public hasSolidAt(p: FieldCell): boolean { return this.entries.has(key(p)+':solid'); }
 public snapshot(): FieldObstacle[] {`);
 s=one(s,/return\s+this\.idolBeams\(\)\s*\.flatMap\(\(?r\)?\s*=>\s*r\.cells\)\s*\.filter\(\(?c\)?\s*=>\s*c\.column\s*===\s*from\.column\s*&&\s*c\.row\s*>\s*from\.row\s*&&\s*c\.row\s*<=\s*to\.row\)\s*\.sort\(\(a,\s*b\)\s*=>\s*a\.row\s*-\s*b\.row\)\[0\];/,`let nearest: FieldCell | undefined;
 for(const o of this.entries.values()){
   if(o.kind!=='rayIdol'||o.row<=from.row||o.row>to.row||(nearest&&o.row>=nearest.row))continue;
   for(const cell of fieldRay(o,o.direction!,this.active))
     if(cell.column===from.column){nearest=cell;break;}
 }
 return nearest;`);
 s=one(s,/!\[\.\.\.this\.entries\.values\(\)\]\.some\(\(?o\)?\s*=>\s*key\(o\)\s*===\s*key\(p\)\)/,'!this.hasObstacleAt(p)');
 s=one(s,'return this.snapshot().flatMap((o) => isHazard(o) && o.phase === \'warning\'', 'return [...this.entries.values()].flatMap((o) => isHazard(o) && o.phase === \'warning\'');
 return s;
});
edit('src/match3/ObstaclePreview2509.ts',s=>{
 s=one(s,"!this.field.snapshot().some((o) => o.kind === 'magicWater' && key(o) === key(origin))","!this.field.obstacleAt(origin,'magicWater')");
 s=one(s,'this.field.snapshot().some((o) => key(o) === key(p))','this.field.hasObstacleAt(p)');
 s=one(s,/const\s+direct\s*=\s*this\.field\s*\.snapshot\(\)\s*\.find\(\(?o\)?\s*=>\s*key\(o\)\s*===\s*key\(p\)\s*&&\s*\['rayIdol',\s*'turtle',\s*'dinoEgg'\]\.includes\(o\.kind\)\);/,`const local = this.field.obstaclesAt(p);
 const direct=local.find((o)=>['rayIdol','turtle','dinoEgg'].includes(o.kind));`);
 s=one(s,/return this\.field\s*\.snapshot\(\)\s*\.some\(\s*\(o\) =>\s*!isTreasureRegion\(o\)/,'return local.some((o)=>!isTreasureRegion(o)');
 return s;
});
edit('src/ui/ObstaclePreviewLayer2509.ts',s=>{
 s=one(s,'for (const o of this.adapter.field.snapshot()) this.draw(o); for (const o of this.adapter.field.snapshot()) this.syncPiece(o);',`const items=this.adapter.field.snapshot();
 for (const o of items) this.draw(o);
 for (const o of items) this.syncPiece(o);`);
 s=one(s,/const set = this\.adapter\.field\.snapshot\(\)\.filter\(\(o\) => o\.row === p\.row && o\.column === p\.column\);\s*const solid = set\.some\(\(o\) => obstacleRule\(o\.kind\)\.layer === 'solid'\);/,`const field=this.adapter.field;
 const solid=field.hasSolidAt(p);`);
 s=one(s,/const\s+crate\s*=\s*set\.find\(\(?o\)?\s*=>\s*o\.kind\s*===\s*'crate'\);/,"const crate=field.obstacleAt(p,'crate');");
 s=one(s,'} else if (piece.isLocked()) { piece.visible = true; piece.unlock();','} else if (piece.isLocked() && !this.board.isFrozen?.(p)) { piece.visible = true; piece.unlock();');
 s=one(s,/const\s+item\s*=\s*this\.adapter\.field\s*\.snapshot\(\)\s*\.find\(\(?o\)?\s*=>\s*o\.kind\s*===\s*'turtle'\s*&&\s*markKey\(o,\s*o\.kind\)\s*===\s*markKey\(to,\s*'turtle'\)\);/,"const item=this.adapter.field.obstacleAt(to,'turtle');");
 s=one(s,'const item = this.adapter.field.snapshot().find((o) => markKey(o, o.kind) === markKey(to, change.kind));','const item=this.adapter.field.obstacleAt(to,change.kind);');
 s=many(s,'const item = this.adapter.field.snapshot().find((o) => markKey(o, o.kind) === id);','const item=this.adapter.field.obstacleAt(change.cell,change.kind);',2);
 // No badge or arrow crosses the cell outline at rest. Preserve size and authored textures.
 s=one(s,"badge.y = o.kind === 'gemChest' ? -s * 0.28 : s * 0.38;",`badge.y = o.kind === 'gemChest' ? -s * 0.28 : o.kind==='chameleon' ? -s*0.30 : s*0.32;
 if(o.kind==='chameleon')badge.x=s*0.30;`);
 s=one(s,'.circle(0, 0, s * 0.17)','.circle(0, 0, s * 0.135)');
 s=one(s,'chip.scale.set((s * 0.28) / Math.max(1, tex.width, tex.height));','chip.scale.set((s * 0.235) / Math.max(1, tex.width, tex.height));');
 s=one(s,'badge.scale.set(1 + Math.sin(t * Math.PI) * 0.17);','badge.scale.set(1 + Math.sin(t * Math.PI) * 0.10);');
 s=one(s,'mark.badge.x = Math.sin(t * Math.PI * 4) * Math.sin(t * Math.PI) * this.board.tileSize * 0.055;',`mark.badge.x = (mark.badgeBaseX??0)
 + Math.sin(t*Math.PI*4)*Math.sin(t*Math.PI)*this.board.tileSize*0.032;`);
 // Preserve each badge anchor independently of rejection animation.
 s=one(s,'badge?: Container; sprite?: Sprite;','badge?: Container; badgeBaseX?: number; sprite?: Sprite;');
 s=one(s,'const mark: Mark = { art, badge, sprite, front, altarGems };','const mark: Mark = { art, badge, badgeBaseX:badge?.x, sprite, front, altarGems };');
 s=one(s,'if (next >= 250) this.rejections.delete(mark); else this.rejections.set(mark, next);',`if(next>=250){
   if(mark.badge){mark.badge.x=mark.badgeBaseX??0;mark.badge.scale.set(1);}
   this.rejections.delete(mark);
 } else this.rejections.set(mark,next);`);
 s=one(s,'g.position.set(step.column * s * 0.3, step.row * s * 0.3);','g.position.set(step.column * s * 0.265, step.row * s * 0.265);');
 s=one(s,'sprite.scale.set((s * 1.01) / Math.max(1, texture.width, texture.height));','sprite.scale.set(s / Math.max(1, texture.width, texture.height));');
 // Reserve a consumed chip's identity before any asynchronous animation or refill.
 s=one(s,'this.board.grid[target.row][target.column] = 0; if (!reducedEffects()) {','this.board.grid[target.row][target.column]=0; piece.row=-1; piece.column=-1; if (!reducedEffects()) {');
 // One normalized delta even for a resumed tab, invalid timestamps or large frames.
 s=one(s,'public tick(dt: number) { if (reducedEffects()) this.treasureFx.clear(); else this.treasureFx.tick(dt); if (!this.active) return; const delta = Math.min(50, Math.max(0, dt));',`public tick(dt:number){
 const delta=Number.isFinite(dt)?Math.min(50,Math.max(0,dt)):0;
 if(reducedEffects())this.treasureFx.clear();
 else this.treasureFx.tick(delta);
 if(!this.active)return;`);
 return s;
});
edit('src/match3/Match3Board.ts',s=>{
 s=one(s,'await piece.animatePop(true, true); if (epoch === this.animationEpoch) this.disposePiece(piece);',`try{await piece.animatePop(true,true);}
 catch(error){console.warn('[Obstacle Polish] Statue pop fallback',error);}
 finally{if(epoch===this.animationEpoch)this.disposePiece(piece);}`);
 return s;
});
edit('scripts/ac2509-obstacle-preview-regression.cjs',s=>{
 s=one(s,'this.scale={set:()=>{}};','this.scale={x:1,y:1,set:(x=1,y=x)=>{this.scale.x=x;this.scale.y=y;}};');
 s=one(s,"eq(cam.isLocked(),true);eq(cam.visible,false);eq(live.marks.get('3:2:chameleon').sprite.texture,v2Texture('chameleon',3,'leaf'));",`
 eq(cam.isLocked(),true);eq(cam.visible,false);eq(live.marks.get('3:2:chameleon').sprite.texture,v2Texture('chameleon',3,'leaf'));
 // Real renderer: independent upper-right color badge and lower HP marks,
 // bounded rejection motion, invalid frame time, and exact reset to its anchor.
 const camMark=live.marks.get('3:2:chameleon'),camBadge=camMark.badge,baseBadge=fake.tileSize*.30;
 eq(camBadge.x,baseBadge);eq(camBadge.y,-baseBadge);
 ok(camBadge.x/fake.tileSize+.135+.013<.5);
 live.adapter.match([p(3,1)],new Set(),'piece-dragon');
 live.tick(NaN);eq(Number.isFinite(camBadge.x),true);eq(Number.isFinite(camBadge.scale.x),true);
 live.tick(100000);ok(live.rejections.has(camMark));
 for(let i=0;i<5;i++)live.tick(50);
 eq(camBadge.x,baseBadge);eq(camBadge.scale.x,1);eq(live.rejections.has(camMark),false);
 `);
 return s;
});
for(const [file,s] of pending)fs.writeFileSync(file,s);
fs.copyFileSync(path.join(here,'obstacle-polish-regression.cjs'),path.join(root,'scripts/obstacle-polish-regression.cjs'));
const pkg=path.join(root,'package.json'),data=JSON.parse(fs.readFileSync(pkg,'utf8'));
for(const key of ['prebuild','test:build-output'])
 if(!data.scripts[key].includes('obstacle-polish-regression'))data.scripts[key]='node scripts/obstacle-polish-regression.cjs && '+data.scripts[key];
fs.writeFileSync(pkg,JSON.stringify(data,null,2)+'\n');
console.log('Obstacle Polish 1.0: indexed field reads, badge bounds, safe fall/consume, bounded frame time.');

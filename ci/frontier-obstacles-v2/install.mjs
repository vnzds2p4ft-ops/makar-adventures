import {patchPreview,patchFieldAudit,patchBalanceAudit,patchDifficultyAudit} from './test-patches.mjs';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)), root=process.env.FRONTIER_ROOT||path.resolve(here,'../../puzzling-potions');
const marker='// MAKAR_FRONTIER_OBSTACLES_V2',pending=new Map();
function flex(s){return new RegExp(s.trim().split(/\s+/).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('\\s*'),'g')}
function one(s,a,b,label){const re=typeof a==='string'?flex(a):new RegExp(a.source,a.flags.includes('g')?a.flags:a.flags+'g');assert.equal([...s.matchAll(re)].length,1,label||String(a));return s.replace(re,b)}
function edit(file,fn){const target=path.join(root,file),s=fs.readFileSync(target,'utf8');if(!s.includes(marker))pending.set(target,marker+'\n'+fn(s))}
edit('src/match3/ObstacleRules2508.ts',s=>s.replace("rayIdol: rule('solid', 'adjacent', 3)","rayIdol: rule('solid', 'bonus', 2)").replace("dinoEgg: rule('solid', 'near', 3)","dinoEgg: rule('solid', 'near', 2)").replace("turtle: rule('solid', 'near', 3)","turtle: rule('solid', 'none', 1)"));
edit('src/match3/ObstacleField2508.ts',s=>{
 s=one(s,'from?: FieldCell;', 'from?: FieldCell; path?: readonly FieldCell[];');
 s=one(s,"o.kind === 'magicCrystal' || o.kind === 'rayIdol' || o.kind === 'atlantisHeart'","o.kind === 'magicCrystal' || o.kind === 'atlantisHeart'");
 s=one(s,"if ((o.kind === 'rayIdol' || o.kind === 'windTotem') && !fieldRay(o, o.direction!, this.active).length)",`if(o.kind==='rayIdol' && ((o.direction!=='left'&&o.direction!=='right') || this.active(fieldStep(o,opposite(o.direction)))))throw Error('Idol must face inward from a horizontal edge');
            if(o.kind==='turtle' && o.direction!=='left' && o.direction!=='right')throw Error('Turtle moves horizontally');
            if ((o.kind === 'rayIdol' || o.kind === 'windTotem') && !fieldRay(o, o.direction!, this.active).length)`);
 s=one(s,"'sand', 'dinoEgg', 'turtle', 'coconut',","'sand', 'coconut',");
 s=one(s,"public isBlocked(p: FieldCell) {",`public turtleAt(p:FieldCell){return this.entries.get(key(p)+':solid')?.kind==='turtle';}
    public idolBeams(){return this.snapshot().filter(o=>o.kind==='rayIdol').map(o=>({origin:{row:o.row,column:o.column},direction:o.direction!,cells:fieldRay(o,o.direction!,this.active)}));}
    public idolCrossing(from:FieldCell,to:FieldCell):FieldCell|undefined{
      if(from.column!==to.column||to.row<=from.row)return undefined;
      return this.idolBeams().flatMap(r=>r.cells).filter(c=>c.column===from.column&&c.row>from.row&&c.row<=to.row).sort((a,b)=>a.row-b.row)[0];
    }
    public fallTurtle(from:FieldCell,to:FieldCell,bottom:boolean):FieldChange|undefined {
      const turtle=this.entries.get(this.slot(from,'turtle'));
      if(turtle?.kind!=='turtle'||from.column!==to.column||to.row<=from.row||!this.active(to)||this.isBlocked(to))return;
      this.entries.delete(this.slot(from,'turtle'));
      if(!bottom)this.entries.set(this.slot(to,'turtle'),{...turtle,...to});
      return {from,cell:to,kind:'turtle',before:1,after:bottom?0:1,action:bottom?'collect':'move',direction:turtle.direction};
    }
    public advanceDinoEggs():FieldChange[]{
      return this.snapshot().filter(o=>o.kind==='dinoEgg').map(o=>{
        const after=3-o.value;this.entries.set(this.slot(o,o.kind),{...o,value:after});
        return {cell:{row:o.row,column:o.column},kind:o.kind,before:o.value,after,action:'phase'};
      });
    }
    public isBlocked(p: FieldCell) {`);
 s=one(s,"const from = { row: o.row, column: o.column }, to = fieldStep(from, o.direction);",`const from = { row: o.row, column: o.column }, to = fieldStep(from, o.direction);
            if(o.kind==='turtle'){
              const path:FieldCell[]=[];let at=from,direction=o.direction;
              for(let i=0;i<3;i++){
                const next=fieldStep(at,direction);
                if(!valid(next)||!this.active(next)||occupied.has(key(next))||this.isBlocked(next)||!canEnter(from,next,o.kind)){direction=opposite(direction);break;}
                path.push(next);occupied.add(key(next));at=next;
              }
              if(path.length===3 && (!valid(fieldStep(at,direction))||!this.active(fieldStep(at,direction))))direction=opposite(direction);
              this.entries.delete(this.slot(from,o.kind));this.entries.set(this.slot(at,o.kind),{...o,...at,direction});
              result.push({cell:at,from,kind:o.kind,before:1,after:1,action:path.length?'move':'turn',direction,path});
              continue;
            }`);
 s=one(s,"if (o.kind === 'ancientAltar') { const index = event.color",`if(o.kind==='rayIdol'){
                if(!special||event.confirmedSpecial===false||event.device)continue;
                const after=o.value-1;
                if(after)this.entries.set(slot,{...o,value:after});else this.entries.delete(slot);
                result.push({cell,kind:o.kind,before:o.value,after,action:'damage',direction:o.direction});continue;
            }
            if(o.kind==='dinoEgg'){
                if(o.value!==2||(special&&(event.confirmedSpecial===false||event.device)))continue;
                this.entries.delete(slot);result.push({cell,kind:o.kind,before:o.value,after:0,action:'collect'});continue;
            }
            if (o.kind === 'ancientAltar') { const index = event.color`);
 s=one(s,"idol = o.kind === 'rayIdol',", '');
 s=one(s,"((idol || wind) && special)",'(wind && special)');
 s=one(s,"const fired = idol && o.value === 2;",'');
 s=one(s,"altar || idol || wind ?",'altar || wind ?');
 s=one(s,"!altar && !crystal && !idol && !wind",'!altar && !crystal && !wind');
 s=one(s,/:\s*fired\s*\?\s*'beam'\s*:/,':');
 s=one(s,"altar || crystal || idol || wind",'altar || crystal || wind');
 return s;
});
edit('src/match3/ObstaclePreview2509.ts',s=>{
 s=one(s,"const idol = [object('rayIdol', 2, 1, 0, undefined, 'right'), object('rayIdol', 5, 5, 0, undefined, 'left')];","const idol = [object('rayIdol', 2, 0, 2, undefined, 'right'), object('rayIdol', 5, 6, 2, undefined, 'left')];");
 s=one(s,"const egg = [object('dinoEgg', 3, 1, 1), object('dinoEgg', 5, 1, 2), object('dinoEgg', 5, 5, 3)];","const egg = [object('dinoEgg', 3, 1, 2), object('dinoEgg', 5, 1, 1), object('dinoEgg', 5, 5, 2)];");
 s=one(s,"const turtle = [object('turtle', 3, 2, 3, undefined, 'right'), object('turtle', 6, 4, 2, undefined, 'left')];","const turtle = [object('turtle', 3, 2, 1, undefined, 'right'), object('turtle', 6, 4, 1, undefined, 'left')];");
 s=one(s,"kind === 'rayIdol' || kind === 'windTotem' ||","kind === 'windTotem' ||");
 s=one(s,'private turnPending = false;','private turnPending = false; private eggPending=false;');
 s=s.replace(/this\.turnPending\s*=\s*false;/g,'this.turnPending = false; this.eggPending=false;');
 // Only completeTurn owns its own settled flag; preserve the egg clock across movement-induced cascades.
 s=one(s,'if (this.mode) this.turnPending = true;', 'if(this.mode){this.turnPending=true;this.eggPending=true;}');
 s=one(s,'if (!this.mode || !this.turnPending) return false; this.turnPending = false; this.eggPending=false;',`if(!this.mode)return false;
        const settleEgg=()=>{if(this.eggPending){this.eggPending=false;this.emit(this.field.advanceDinoEggs());}};
        if(!this.turnPending){settleEgg();return false;}
        this.turnPending=false;`);
 s=one(s,"return changes.some((c) => c.action === 'move' || c.action === 'absorb');",`const moved=changes.some(c=>c.action==='move'||c.action==='absorb');
        if(!moved)settleEgg();return moved;`);
 s=one(s,"public priority(p: FieldCell, useful: (kind: FieldObstacleKind) => boolean) {",`public priority(p: FieldCell, useful: (kind: FieldObstacleKind) => boolean) {
        const direct=this.field.snapshot().find(o=>key(o)===key(p)&&['rayIdol','turtle','dinoEgg'].includes(o.kind));
        if(direct?.kind==='rayIdol')return 10000+direct.value;
        if(direct?.kind==='turtle'||(direct?.kind==='dinoEgg'&&direct.value===1))return -10000;`);
 return s;
});
edit('src/match3/ObstacleCampaign.ts',s=>s.replace('Три комбинации рядом с идолом запускают его луч. Следи за направлением!','Лучи идола уничтожают падающие бонусы. Два прямых попадания бонусом разрушат идол.').replace('Собирай фишки рядом с яйцом, чтобы постепенно расколоть скорлупу.','Разбей яйцо комбинацией рядом или бонусом только тогда, когда из него выглядывает динозаврик.').replace('Черепашки перемещаются по полю. Собирай комбинации рядом с ними или направляй бонусы.','Черепашка ползёт по три клетки каждый ход и уничтожает фишки и бонусы. Убирай фишки под ней, чтобы опустить её на дно.'));
edit('src/match3/Match3Utility.ts',s=>{
 s=one(s,'bypass: (p: Match3Position) => boolean = () => false, ) { const rows = grid.length;',`bypass: (p: Match3Position) => boolean = () => false,
    mobile: (p:Match3Position)=>boolean=()=>false,
    transition?: (from:Match3Position,to:Match3Position,type:Match3Type)=>{to:Match3Position;consume:boolean}|undefined,
) { const rows = grid.length;`);
 s=one(s,'const changes: Match3Position[][] = [];','const changes: [Match3Position,Match3Position,boolean?][] = [];');
 s=one(s,'grid[r][c] <= 0 || fixed(from)','grid[r][c] <= 0 || (fixed(from)&&!mobile(from))');
 s=one(s,'if (bypass(below)) continue;','if (bypass(below)&&!mobile(from)) continue;');
 s=one(s,'if (position !== from) changes.push([from, position]);',`if(position!==from){
      const effect=transition?.(from,position,grid[position.row][position.column]);
      if(effect?.consume){grid[position.row][position.column]=0;changes.push([from,effect.to,true]);}
      else changes.push([from,position]);
    }`);
 return s;
});
edit('src/match3/Match3Board.ts',s=>one(s,'public settleV2Turn?: () => Promise<boolean>;',`public settleV2Turn?: () => Promise<boolean>;
    public mobileObstacle?: (p:Match3Position)=>boolean;
    public gravityObstacleTransition?: (from:Match3Position,to:Match3Position,type:Match3Type)=>{to:Match3Position;consume:boolean}|undefined;
    public onGravityBurn?: (p:Match3Position)=>void;`));
edit('src/match3/Match3Process.ts',s=>{
 s=one(s,'(p) => !!this.match3.board.gravityBypass?.(p), );',`(p) => !!this.match3.board.gravityBypass?.(p),
            (p)=>!!this.match3.board.mobileObstacle?.(p),
            this.match3.board.gravityObstacleTransition,
        );`);
 s=one(s,'moving.add(piece); piece.row = to.row;',`moving.add(piece);
            if(change[2]){
                const board=this.match3.board,epoch=board.getAnimationEpoch(),dest=board.getViewPositionByGridPosition(to),wasVisible=piece.visible;
                piece.row=-1;piece.column=-1;
                animPromises.push((async()=>{try{await piece.animateFall(dest.x,dest.y,formation.get(to.column));
                  if(epoch===board.getAnimationEpoch()&&wasVisible)board.onGravityBurn?.(to);
                }catch(error){console.warn('[Frontier gravity]',error);}
                finally{if(epoch===board.getAnimationEpoch()&&board.pieces.includes(piece))board.disposePiece(piece);}})());
                continue;
            }
            piece.row = to.row;`);
 s=one(s,'animPromises.push(piece.animateFall(newPosition.x, newPosition.y, formation.get(to.column)));',`animPromises.push(piece.animateFall(newPosition.x,newPosition.y,formation.get(to.column)).then(()=>{if(this.match3.board.mobileObstacle?.(to)&&this.match3.board.getPieceByPosition(to)===piece)piece.lock();}));`);
 return s;
});
edit('src/screens/GameScreen.ts',s=>{
 s=one(s,'this.match3.board.targetPriority = (type, position) => {',`this.match3.board.targetPriority = (type, position) => {
            if(position&&this.obstaclesV2.active){const direct=this.obstaclesV2.adapter.priority(position,()=>false);if(Math.abs(direct)>=10000)return direct;}`);
 s=one(s,'board.treasureAreaCells = modeV2 ? () => v2.field.treasureAreaCells() : undefined;',`board.treasureAreaCells = modeV2 ? () => v2.field.treasureAreaCells() : undefined;
        board.mobileObstacle=modeV2?(p)=>v2.field.turtleAt(p):undefined;
        board.gravityObstacleTransition=modeV2?(from,to,type)=>{
            if(v2.field.turtleAt(from)){
                const bottom=board.grid.slice(to.row+1).every(row=>row[to.column]===-1);
                return this.obstaclesV2.turtleGravity(from,to,bottom);
            }
            const crossing=this.match3.special.isSpecial(type)?v2.field.idolCrossing(from,to):undefined;
            return crossing?{to:crossing,consume:true}:undefined;
        }:undefined;
        board.onGravityBurn=modeV2?p=>this.obstaclesV2.burnAt(p):undefined;`);
 s=one(s,"modeV2 === 'turtle' || modeV2 === 'mixed3' || hazards","modeV2 === 'turtle' || modeV2 === 'egg' || modeV2 === 'mixed3' || hazards");
 s=one(s,"this.level.outcome() === 'playing' ? this.obstaclesV2.completeTurn() : Promise.resolve(false)","(this.level.outcome() === 'playing'||(this.level.outcome()==='loss'&&(modeV2==='turtle'||modeV2==='mixed3'||modeV2==='egg'))) ? this.obstaclesV2.completeTurn() : Promise.resolve(false)");
 s=one(s,'this.match3.board.treasureAreaCells = undefined;',`this.match3.board.treasureAreaCells = undefined;
    this.match3.board.mobileObstacle=undefined;this.match3.board.gravityObstacleTransition=undefined;this.match3.board.onGravityBurn=undefined;`);
 return s;
});
edit('src/match3/PhoenixTargeting.ts',s=>{
 s=one(s,"const available = cells.filter((t) => !reserved.has(key(t.position)));","const available = cells.filter((t) => !reserved.has(key(t.position))&&priority(t)>-10000);");
 // Hard precedence over payload coverage, and one planned flight per remaining idol HP.
 s=one(s,"if ((payload === 'special-blast' || payload === 'special-tnt') && count > 1) {",`const urgent=footprints.filter(f=>priority(f.target)>=10000).sort((a,b)=>priority(b.target)-priority(a.target)||distance(origin,a.target.position)-distance(origin,b.target.position));
    if(urgent.length && count>0){
      const targets:Target[]=[],coverage=new Set<string>();
      for(const f of urgent){for(let hp=0;hp<Math.max(1,Math.min(2,priority(f.target)-10000))&&targets.length<count;hp++)targets.push(f.target);
        for(const k of f.cells)if(!reserved.has(k))coverage.add(k);
        if(targets.length===count)break;
      }
      const rest=planPhoenixTargets(candidates,count-targets.length,payload,origin,priority,common,new Set([...reserved,...coverage]));
      const allTargets=[...targets,...rest.targets],allCoverage=new Set([...coverage,...rest.coverage]);
      if(payload && allTargets.length<count){
        const chosen=new Set([...reserved,...allTargets.map(t=>key(t.position))]);
        // The urgent strike may cover the entire small board. Still deliver remaining birds
        // to distinct real cells, without stealing cells reserved by another volley.
        const extras=planPhoenixTargets(candidates,count-allTargets.length,payload,origin,priority,common,chosen);
        allTargets.push(...extras.targets);for(const k of extras.coverage)allCoverage.add(k);
      }
      return {targets:allTargets,coverage:allCoverage};
    }
    if ((payload === 'special-blast' || payload === 'special-tnt') && count > 1) {`);
 return s;
});
edit('src/ui/ObstaclePreviewArt2509.ts',s=>{
 s="import { loadFrontierArt, frontierTexture } from './FrontierObstacleArt';\n"+s;
 s=one(s,'return Promise.all([loading, loading2511]).then(() => undefined);','return Promise.all([loading, loading2511, loadFrontierArt()]).then(() => undefined);');
 s=one(s,"if (kind === 'sealedAmphora') { const waterAmphora",`const frontier=frontierTexture(kind,stage);if(frontier)return frontier;
    if (kind === 'turtle')stage=3;
    if (kind === 'sealedAmphora') { const waterAmphora`);
 return s;
});
edit('src/ui/ObstaclePreviewLayer2509.ts',s=>{
 s="import { frontierTexture } from './FrontierObstacleArt';\n"+s;
 s=one(s,'private readonly crawls: Crawl[] = [];',`private readonly crawls: Crawl[] = [];
    private idolLight?:Graphics;
    private turtleFalls: {mark:Mark;from:{x:number;y:number};to:{x:number;y:number};elapsed:number;duration:number;exit:boolean}[]=[];
    private syncIdolLight(){
      this.idolLight?.destroy();this.idolLight=undefined;
      const beams=this.adapter.field.idolBeams();if(!beams.length)return;
      const g=new Graphics(),s=this.board.tileSize;
      for(const b of beams){if(!b.cells.length)continue;
        const from=this.board.getViewPositionByGridPosition(b.origin),end=this.board.getViewPositionByGridPosition(b.cells[b.cells.length-1]),dir=b.direction==='right'?1:-1;
        for(const [width,alpha,color] of [[.24,.22,0x31e3c9],[.10,.74,0x60f2db],[.035,.96,0xd9fff4]])g.moveTo(from.x+dir*s*.4,from.y).lineTo(end.x+dir*s*.46,end.y).stroke({width:s*width,alpha,color});
      }
      this.addChild(g);this.idolLight=g;
    }
    public burnAt(p:FieldCell){this.burst({cell:p,kind:'rayIdol',before:1,after:0,action:'damage'});}
    public turtleGravity(from:FieldCell,to:FieldCell,bottom:boolean){
      const change=this.adapter.field.fallTurtle(from,to,bottom);if(!change)return undefined;
      const old=this.marks.get(markKey(from,'turtle'));
      if(old){
        this.turtleFalls=this.turtleFalls.filter(f=>f.mark!==old);
        this.marks.delete(markKey(from,'turtle'));
        const start=this.board.getViewPositionByGridPosition(from),end=this.board.getViewPositionByGridPosition(to);
        if(!bottom)this.marks.set(markKey(to,'turtle'),old);
        if(reducedEffects()){old.art.position.set(end.x,end.y);if(bottom)this.destroyHarmonyMark(old);}
        else this.turtleFalls.push({mark:old,from:start,to:end,elapsed:0,duration:Math.min(420,160+(to.row-from.row)*55),exit:bottom});
      }
      if(bottom){const goal=creditedGoal(change);if(goal)this.onGoal?.(goal,change);}
      return {to,consume:bottom};
    }
    private crawlTurtle(change:FieldChange){
      const from=change.from!,to=change.cell,carrier=this.board.getPieceByPosition(from);
      if(!carrier)return;
      const grid=this.board.grid,epoch=this.board.getAnimationEpoch(),old=this.marks.get(markKey(from,'turtle'));
      const eaten=(change.path??[]).map(p=>({p,piece:this.board.getPieceByPosition(p)}));
      // Reserve the entire path synchronously before any tweens or refills.
      grid[from.row][from.column]=0;
      for(const {p,piece} of eaten){grid[p.row][p.column]=0;if(piece){piece.row=-1;piece.column=-1;}}
      grid[to.row][to.column]=carrier.type;carrier.row=to.row;carrier.column=to.column;
      const end=this.board.getViewPositionByGridPosition(to);carrier.position.set(end.x,end.y);carrier.lock();
      if(old){this.turtleFalls=this.turtleFalls.filter(f=>f.mark!==old);this.marks.delete(markKey(from,'turtle'));this.marks.set(markKey(to,'turtle'),old);}
      const settle=()=>{if(epoch!==this.board.getAnimationEpoch())return;
        if(old){this.retire(old,false);this.marks.delete(markKey(to,'turtle'));}
        const item=this.adapter.field.snapshot().find(o=>o.kind==='turtle'&&markKey(o,o.kind)===markKey(to,'turtle'));if(item)this.draw(item);
      };
      const work=async()=>{
        for(const {p,piece} of eaten){
          const dest=this.board.getViewPositionByGridPosition(p);
          if(old&&!reducedEffects()&&this.board.waitForSpecial){
            const start={x:old.art.x,y:old.art.y};
            const crawl={mark:old,elapsed:0,x:start.x,y:start.y,toX:dest.x,toY:dest.y};this.crawls.push(crawl);
            const active=await this.board.waitForSpecial(180,epoch);
            const index=this.crawls.indexOf(crawl);if(index>=0)this.crawls.splice(index,1);
            if(!active||epoch!==this.board.getAnimationEpoch())return;
            old.art.position.set(dest.x,dest.y);old.art.scale.set(1);
          }
          if(epoch!==this.board.getAnimationEpoch())return;
          if(piece){if(!reducedEffects())this.burst({cell:p,kind:'turtle',before:1,after:0,action:'damage'});this.board.disposePiece(piece);}
        }
        settle();
      };
      this.turns.push(work());
    }`);
 s=one(s,'private clearArt() {',`private clearArt() {
        this.idolLight?.destroy();this.idolLight=undefined;
        for(const fall of this.turtleFalls)if(fall.exit)this.destroyHarmonyMark(fall.mark);
        this.turtleFalls.length=0;`);
 s=one(s,'this.syncRunes(); this.syncStrikeMarks(); }','this.syncRunes(); this.syncStrikeMarks(); this.syncIdolLight(); }');
 s=one(s,'sprite.scale.set(scale); // Ground meshes',`sprite.scale.set(scale);
            if((o.kind==='rayIdol'||o.kind==='turtle')&&o.direction==='left'&&frontierTexture(o.kind,o.value))sprite.scale.set(-scale,scale);
            // Ground meshes`);
 s=one(s,"if (o.direction && register && o.phase !== 'cooldown') {","if (o.direction && register && o.phase !== 'cooldown' && !((o.kind==='rayIdol'||o.kind==='turtle')&&frontierTexture(o.kind,o.value))) {");
 s=one(s,'const a = this.board.getPieceByPosition(from), b = this.board.getPieceByPosition(to); return (',`const a = this.board.getPieceByPosition(from), b = this.board.getPieceByPosition(to);
        if(kind==='turtle')return !!a&&a.isLocked()&&!!b&&!b.isLocked()&&!this.board.isFrozen?.(to)&&!this.board.isProtectedBonus?.(to)&&b.type===this.board.getTypeByPosition(to);
        return (`);
 s=one(s,"if (change.action === 'move') { this.moveTurtle(change);","if (change.action === 'move') { if(change.kind==='turtle')this.crawlTurtle(change);else this.moveTurtle(change);");
 s=one(s,"const animate = !reducedEffects();",`const animate = !reducedEffects();
            if((change.kind==='rayIdol'||change.kind==='dinoEgg'||change.kind==='coconut')&&old?.sprite&&frontierTexture(change.kind,change.after)){
                if(change.after>0){old.sprite.texture=frontierTexture(change.kind,change.after)!;}
                else{this.marks.delete(id);this.retire(old,false);this.syncPiece(change.cell);
                  const fragment=this.draw({...change.cell,kind:change.kind,value:0,direction:change.direction},false);
                  if(animate){const q=this.board.getViewPositionByGridPosition(change.cell);
                    this.turtleFalls.push({mark:fragment,from:q,to:{x:q.x,y:q.y+this.board.tileSize*.65},elapsed:0,duration:390,exit:true});}
                  else this.retire(fragment,false);
                  this.burst(change);const goal=creditedGoal(change);if(goal)this.onGoal?.(goal,change);
                }
                if(change.kind==='rayIdol')this.syncIdolLight();continue;
            }`);
 s=one(s,'if (changes.length) { this.syncHazards();',`if (changes.length) {
            if(changes.some(c=>c.kind==='rayIdol'))this.syncIdolLight();
            this.syncHazards();`);
 s=one(s,'const delta = Math.min(50, Math.max(0, dt));',`const delta = Math.min(50, Math.max(0, dt));
        for(let i=this.turtleFalls.length-1;i>=0;i--){
            const f=this.turtleFalls[i];f.elapsed+=delta;
            const t=reducedEffects()?1:Math.min(1,f.elapsed/f.duration),q=t*t;
            f.mark.art.position.set(f.from.x+(f.to.x-f.from.x)*q,f.from.y+(f.to.y-f.from.y)*q+(f.exit?Math.max(0,t-.65)*this.board.tileSize*2:0));
            if(f.exit)f.mark.art.alpha=1-Math.max(0,(t-.65)/.35);
            if(t>=1){this.turtleFalls.splice(i,1);if(f.exit)this.destroyHarmonyMark(f.mark);}
        }`);
 return s;
});
edit('src/match3/LevelBalanceV1.ts',s=>{
 const pattern=/(['"])obstacle-v2-rayIdol\1,\s*([24]),\s*([24])/g;
 assert.equal([...s.matchAll(pattern)].length,3,'three historical idol budgets');
 return s.replace(pattern,(_,quote,before,after)=>quote+'obstacle-v2-rayIdol'+quote+', '+Number(before)/2+', '+Number(after)/2);
});
edit("scripts/ac2509-obstacle-preview-regression.cjs",patchPreview);
edit("scripts/ac2521-field-audit.cjs",patchFieldAudit);
edit("scripts/level-balance-v1-regression.cjs",patchBalanceAudit);
edit("scripts/difficulty-curve-v1-regression.cjs",patchDifficultyAudit);
for(const [target,value] of pending)fs.writeFileSync(target,value);
fs.copyFileSync(path.join(here,'FrontierObstacleArt.ts'),path.join(root,'src/ui/FrontierObstacleArt.ts'));
const dir=path.join(root,'public/adventure-crafted/frontier-obstacles-v2');fs.mkdirSync(dir,{recursive:true});fs.copyFileSync(path.join(here,'atlas.webp'),path.join(dir,'atlas.webp'));
fs.copyFileSync(path.join(here,'frontier-regression.cjs'),path.join(root,'scripts/frontier-regression.cjs'));
const packagePath=path.join(root,'package.json'),pkg=JSON.parse(fs.readFileSync(packagePath,'utf8'));
for(const [key,flag] of [['prebuild',''],['test:build-output',' --dist']])if(!pkg.scripts[key].includes('frontier-regression'))pkg.scripts[key]='node scripts/frontier-regression.cjs'+flag+' && '+pkg.scripts[key];
fs.writeFileSync(packagePath,JSON.stringify(pkg,null,2)+'\n');
console.log('Frontier obstacles V2 installed: permanent idol beam, turn-phased egg and gravity collecting turtle.');

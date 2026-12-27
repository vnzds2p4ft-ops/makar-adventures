import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../../puzzling-potions');
const pending=new Map(),marker='// MAKAR_PHOENIX_EATER_V12';
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
function subst(s,regex,fn,label){
 const flags=regex.flags.includes('g')?regex.flags:regex.flags+'g';
 assert.equal([...s.matchAll(new RegExp(regex.source,flags))].length,1,'Phoenix Eater source mismatch: '+label);
 return s.replace(regex,fn);
}
function edit(p,fn){const s=read(p);if(!s.includes(marker))pending.set(p,marker+'\n'+fn(s));}
edit('src/match3/Campaign.ts',s=>{
 s=subst(s,/export type ObstacleKind = \(typeof legacyObstacleKinds\)\[number\];/,()=> "export type ObstacleKind = (typeof legacyObstacleKinds)[number] | 'phoenixEater';",'live kind, archived generator untouched');
 return subst(s,/    generator: \{ title: 'Генераторы', mark: '⚙', color: 0x74d6e5 \},/,()=> "    generator: { title: 'Пожиратель фениксов', mark: '✦', color: 0x74d6e5 },\n    phoenixEater: { title: 'Пожиратель фениксов', mark: '✦', color: 0x74d6e5 },",'metadata');
});
edit('src/match3/ObstacleRules2508.ts',s=>subst(s,/    generator: rule\('solid', 'none'\),/,m=>m+"\n    phoenixEater: rule('solid', 'near'),",'three live HP, adjacent match/direct bonus'));
edit('src/ui/PremiumObstacleArt.ts',s=>{
 s=subst(s,/    generator: 'beta7-device',/,m=>m+"\n    phoenixEater: 'beta7-device',",'safe fallback texture');
 return subst(s,/    generator: 'device',/,m=>m+"\n    phoenixEater: 'object',",'safe fallback layout');
});
edit('src/match3/LiveTutorial.ts',s=>subst(s,/    generator: \{ title: 'Генераторы', text: 'Генератор создаёт новые фишки в доступных местах после хода\.' \},/,()=>`    generator: { title: 'Пожиратель фениксов', text: 'Поглощает фениксов обоих цветов. Собери комбинации рядом или попади другим бонусом прямо в него трижды — все фениксы освободятся и атакуют цели.' },
    phoenixEater: { title: 'Пожиратель фениксов', text: 'Разрушь его тремя попаданиями, чтобы освободить фениксов.' },`,'updated lesson'));
edit('src/match3/Match3Board.ts',s=>{
 s=subst(s,/    public beforeGravity\?: \(\) => Promise<void>;/,m=>m+"\n    public capturePhoenixForEater?: (position:Match3Position,type:Match3Type)=>boolean;\n    public beforeCascadeGravity?: ()=>Promise<void>;\n    public hasPendingEaterFlights?: ()=>boolean;",'live callbacks');
 s=subst(s,/        if \(special\) feedback\('create'\);/,m=>m+"\n        if(special&&this.capturePhoenixForEater?.(position,pieceType))return;",'reserve newly spawned phoenix before interaction/activation');
 return subst(s,/        const isSpecial = this.match3.special.isSpecial\(type\);\s*if \(causedBySpecial && this.repeatV2HeldHit/,m=>m.replace(/\s*if \(causedBySpecial && this.repeatV2HeldHit/,"\n        if(isSpecial&&!coveredAtStart&&!this.isFrozen?.(position)&&this.capturePhoenixForEater?.(position,type))return;\n        if (causedBySpecial && this.repeatV2HeldHit"),'uncovered existing bird swallowed before firing');
});
edit('src/match3/Match3Process.ts',s=>{
 s=subst(s,/                await this.match3.board.beforeGravity\?\.\(\);\s*\}/,m=>m+"\n            if(!this.processing||!this.match3.isPlaying()||roundEpoch!==this.match3.board.getAnimationEpoch())return;\n            await this.match3.board.beforeCascadeGravity?.();",'release before gravity on every cascade');
 return subst(s,/        if \(newMatches.length \|\| emptySpaces.length\) \{/,()=> "        if (newMatches.length || emptySpaces.length || this.match3.board.hasPendingEaterFlights?.()) {",'refill and resume queued large volleys');
});
edit('src/ui/ObstacleLayer.ts',s=>{
 s=subst(s,/import type \{ Match3Board \} from '\.\.\/match3\/Match3Board';/,m=>m+"\nimport { livePhoenixEaters, PhoenixEaterVault, isEatenPhoenix, releaseEatenPhoenixes, canReleaseEatenPhoenixes } from '../match3/PhoenixEaterState';\nimport { PhoenixEaterFx, eaterTexture, eaterIcon } from './PhoenixEaterArt';\nimport { obstacleAcceptsHit } from '../match3/ObstacleState';",'imports');
 s=subst(s,/private readonly obstacleEffects = new Container\(\);/,m=>m+"\n    private readonly eaterFx=new PhoenixEaterFx(this.obstacleEffects);\n    private readonly eaters=new PhoenixEaterVault();",'per-level private ledger');
 s=subst(s,/public override destroy\(options\?: Parameters<Container\['destroy'\]>\[0\]\) \{/,m=>m+"\n        this.eaterFx.clear();this.eaters.clear();",'dispose');
 s=subst(s,/reset\(items: ObstacleSpec\[\]\) \{/,m=>m+"\n        this.eaterFx.clear();this.eaters.clear();",'reset');
 s=subst(s,/        this.state.reset\(items\);/,()=> "        this.state.reset(livePhoenixEaters(items));",'replace legacy generator only on live board');
 s=subst(s,/    public refreshHarmony5Art\(\) \{/,m=>`    public refreshPhoenixEaterArt(){
        for(const o of this.state.cells){
            if(o.kind!=='phoenixEater'||!eaterTexture(o.hp))continue;
            const old=this.markers.get(this.key(o));
            if(old){this.cancelTransition(old);this.markers.delete(this.key(o));old.destroy({children:true});}
            this.draw(o);
        }
    }
    public capturePhoenix(p:Cell,type:number):boolean{
        const board=this.board,name=board.typesMap[type];
        if(!isEatenPhoenix(name)||board.isFrozen?.(p)||board.grid[p.row]?.[p.column]!==type)return false;
        const piece=board.getPieceByPosition(p);
        if(!piece||piece.type!==type)return false;
        const target=this.eaters.capture(this.state.cells,p,name);
        if(!target)return false;
        // Commit removal synchronously. No pop/stat/goal, bonus activation, or ordinary damage.
        board.grid[p.row][p.column]=0;
        board.disposePiece(piece);
        const mark=this.markers.get(this.key(target));
        if(!reducedEffects())this.eaterFx.capture(name,board.getViewPositionByGridPosition(p),
            board.getViewPositionByGridPosition(target),board.tileSize,mark,mark&&this.markerIcons.get(mark));
        return true;
    }
    public sweepPhoenixes(initial=false){
        if(!this.state.cells.some(o=>o.kind==='phoenixEater'))return;
        const board=this.board;
        for(let row=0;row<board.grid.length;row++)for(let column=0;column<board.grid[row].length;column++){
            const p={row,column},type=board.grid[row][column];
            if(board.isProtectedBonus?.(p)||!this.capturePhoenix(p,type))continue;
            if(initial){
                // Initial test/start-up bonuses occur before gravity starts. Keep the board full.
                const safe=board.commonTypes.find(t=>[[-1,0],[0,-1]].every(([dr,dc])=>
                    !(board.grid[row+dr]?.[column+dc]===t&&board.grid[row+2*dr]?.[column+2*dc]===t)))??board.commonTypes[0];
                if(safe){board.grid[row][column]=safe;board.createPiece(p,safe);}
            }
        }
    }
    private eaterTarget(p:Cell){
        if(!this.board.getPieceByPosition(p))return false;
        if(!this.board.isFrozen?.(p))return true;
        return this.state.cells.some(o=>o.row===p.row&&o.column===p.column&&obstacleAcceptsHit(o.kind,0,true));
    }
    public hasPendingEaterFlights(){return canReleaseEatenPhoenixes(this.board,this.eaters,p=>this.eaterTarget(p));}
    public async advanceEater(capture=true){
        if(capture)this.sweepPhoenixes();
        await releaseEatenPhoenixes(this.board,this.eaters,p=>this.eaterTarget(p));
    }
`+m,'capture and release checkpoints');
 s=subst(s,/            if \(isOrganicKind\(o.kind\)\s*&&\s*harmony5Texture\(o.kind,\s*o.hp\s*\+\s*1\)\) \{/,m=>`            if(o.kind==='phoenixEater'){
                if(mark){this.eaterFx.cancel(mark);mark.destroy({children:true});}
                if(o.hp>0)this.draw(o);
                if(!reducedEffects())this.eaterFx.impact(this.board.getViewPositionByGridPosition(o),this.board.tileSize,o.hp===0);
                continue;
            }
`+m,'exact damage art and falling fragments');
 s=subst(s,/        for \(const o of result.destroyed\) \{/,m=>m+"\n            if(o.kind==='phoenixEater')this.eaters.destroy(o);",'exactly once queue on final hit');
 s=subst(s,/            !this.freeze.armed &&/,m=>m+"\n            !this.eaters?.hasPending() &&",'do not allow parallel local actions during pending flights');
 s=subst(s,/return this.state.cells.some\(\(o\) => \['portal', 'generator', 'fountain'\].includes\(o.kind\)\);/,()=> "return this.eaters.hasPending()||this.state.cells.some(o=>['portal','generator','fountain','phoenixEater'].includes(o.kind));",'disable early refill for active eater or release');
 s=subst(s,/const \{ transfers, spawns \} = planDevices\(\s*board.grid,\s*this.state.cells,/,m=>m.replace('this.state.cells',"this.state.cells.filter(o=>o.kind!=='generator')"),'never emit random chips from legacy generator');
 s=subst(s,/    tick\(dt: number\) \{/,m=>m+"\n        if(reducedEffects())this.eaterFx.clear();else this.eaterFx.tick(dt);",'capture/debris owned by gameplay ticker');
 return subst(s,/        const organic\s*=\s*harmony5Texture\(o.kind,\s*o.hp\);/,m=>`        const eater=o.kind==='phoenixEater'?eaterTexture(o.hp):undefined;
        if(eater){
            const icon=eaterIcon(eater,s);this.markerIcons.set(c,icon);this.markerHp.set(c,o.hp);
            this.coverPiece(o);c.addChild(icon);this.addChildAt(c,this.getChildIndex(this.obstacleEffects));this.markers.set(this.key(o),c);return c;
        }
`+m,'approved original RGBA art, no count');
});
edit('src/screens/GameScreen.ts',s=>{
 s=subst(s,/import \{ loadObstacleHarmonyArt, harmonyGoal, type HarmonyKind \} from '\.\.\/ui\/ObstacleHarmonyV4';/,m=>m+"\nimport { loadPhoenixEaterArt } from '../ui/PhoenixEaterArt';",'preload import');
 s=subst(s,/        this.match3.board.beforeGravity = \(\) => this.obstacles.advanceDevices\(\);/,m=>m+"\n        this.match3.board.capturePhoenixForEater=(position,type)=>!this.finished&&this.obstacles.capturePhoenix(position,type);\n        this.match3.board.beforeCascadeGravity=()=>this.obstacles.advanceEater(!this.finished);\n        this.match3.board.hasPendingEaterFlights=()=>this.obstacles.hasPendingEaterFlights();",'wire live board, disable finale capture');
 s=subst(s,/    public async show\(\) \{/,m=>m+"\n        const eaterLoading=this.level.spec.obstacles.some(o=>o.kind==='generator')?loadPhoenixEaterArt():undefined;",'load only on eater levels');
 return subst(s,/        setCuePause\(false\);\s*void playCampaignMusic\(this.level.spec.id\);/,m=>`        if(eaterLoading){await eaterLoading;this.obstacles.refreshPhoenixEaterArt();this.obstacles.sweepPhoenixes(true);}
`+m,'capture existing initial phoenixes without leaving holes');
});
edit('scripts/premium-obstacle-art-regression.cjs',s=>subst(s,/assert.equal\(Object.keys\(premiumObstacleTextures\).length, obstacleKinds.length\);/,()=> "assert.equal(Object.keys(premiumObstacleTextures).length, obstacleKinds.length+1);assert.equal(premiumObstacleTextures.phoenixEater,'beta7-device');",'runtime art alias'));
for(const [src,dest] of [
 ['PhoenixEaterState.ts','src/match3/PhoenixEaterState.ts'],
 ['PhoenixEaterArt.ts','src/ui/PhoenixEaterArt.ts'],
 ['phoenix-eater-regression.cjs','scripts/phoenix-eater-regression.cjs'],
 ...['closed.webp','open.webp','damaged.webp','critical.webp'].map(n=>[n,'public/adventure-crafted/phoenix-eater-v12/'+n])
])pending.set(dest,fs.readFileSync(path.join(here,src)));
const pkg=JSON.parse(read('package.json'));
for(const [k,command] of [['prebuild','node scripts/phoenix-eater-regression.cjs'],['test:build-output','node scripts/phoenix-eater-regression.cjs --dist']])
 if(!pkg.scripts[k].includes(command))pkg.scripts[k]=command+' && '+pkg.scripts[k];
pending.set('package.json',JSON.stringify(pkg,null,2)+'\n');
for(const [p,b] of pending){fs.mkdirSync(path.dirname(path.join(root,p)),{recursive:true});fs.writeFileSync(path.join(root,p),b);}
console.log('Phoenix Eater V1.2: 3 HP, both native phoenix colors, private inventory, actual native target release, matte 2D art, legacy generator disabled in live levels.');

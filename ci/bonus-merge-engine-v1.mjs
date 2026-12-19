import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
// Bonus Merge Engine 1.0 — no exchange of adjacent special bonuses.
const base=path.resolve(process.argv[2]||'puzzling-potions');
const hash=s=>createHash('sha256').update(s).digest('hex');
const patches={
  "scripts/disco-combo-regression.cjs": {
    "before": "866bcf8342cf10755439f2b0358126a829a7362e9f13533596444cfdbd030d80",
    "after": "1042596d7f1e915eca071568b16d6669d37ae3e32643bed1d4471efd8df62cf1",
    "edits": [
      [
        8,
        1,
        ""
      ],
      [
        44,
        16,
        " // Source convergence and lifetime are exercised with production methods in bonus-merge-regression.cjs.\n"
      ]
    ]
  },
  "src/match3/Match3.ts": {
    "before": "47a9c748bc28cd9536c27a39b204635c1814e6d2a536513d8fafd66ef27c623d",
    "after": "b44af3eac995d028a9d655e9d28a8b7d2113ca4bac816ebbefbdce252bb0a673",
    "edits": [
      [
        31,
        0,
        "    /** Original cell consumed as part of a single merged combo, not a separate activation. */\n    mergedSource?: boolean;\n"
      ]
    ]
  },
  "src/match3/Match3Actions.ts": {
    "before": "3ffb52a1dc5c68066620352131c38f6ee635334f0d47953b59a26d184abcc3d1",
    "after": "15833417ab7b3120387ee04c2eb523a57491bb4ee8eee69dcb315f306fd304a2",
    "edits": [
      [
        251,
        0,
        "        // The gesture is still one accepted move, but adjacent bonuses meet\n        // in the destination cell rather than exchanging places.\n        if (valid && !tool && this.match3.special.isSpecial(pieceA.type) && this.match3.special.isSpecial(pieceB.type)) {\n            const a = pieceA.type, b = pieceB.type;\n            this.match3.special.preferredPositions = [positionB, positionA];\n            return await board.mergeBonusSources(pieceA, pieceB, () => new Match3Combo(this.match3).trigger(a, b, positionB));\n        }\n\n"
      ],
      [
        278,
        19,
        ""
      ]
    ]
  },
  "src/match3/Match3Board.ts": {
    "before": "3f04b6482f0aa9ba6d505c6f4f81f16e53ae3b8e3fdf46fb20fc28104124adda",
    "after": "861da7c48c3d9273b38fd2f96f4b988b3dcc8a3e3cc62eceafa6420548f39222",
    "edits": [
      [
        410,
        0,
        "    /** Join two bonus sprites at the destination, consume the original cells\n     * together and resolve a single combo. No swap, no independent activation. */\n    public async mergeBonusSources(moving: Match3Piece, receiver: Match3Piece, trigger: () => Promise<void>): Promise<boolean> {\n        const from = moving.getGridPosition(), to = receiver.getGridPosition();\n        const a = this.getTypeByPosition(from), b = this.getTypeByPosition(to);\n        if (Math.abs(from.row-to.row)+Math.abs(from.column-to.column)!==1 ||\n            !this.match3.special.isSpecial(a) || !this.match3.special.isSpecial(b) ||\n            this.getPieceByPosition(from)!==moving || this.getPieceByPosition(to)!==receiver ||\n            moving.isLocked() || receiver.isLocked() || this.isFrozen?.(from) || this.isFrozen?.(to)) return false;\n        const epoch = this.animationEpoch;\n        const active = () => this.animationEpoch === epoch;\n        const point = this.getViewPositionByGridPosition(to);\n        const sphere = moving.name === 'special-colour' || receiver.name === 'special-colour';\n        const mergedArt = sphere ? 'special-colour' : receiver.name;\n        let consumed = false;\n        let movingReleased = false;\n        moving.lock();\n        receiver.lock();\n        this.bringToFront(moving);\n        try {\n            try { await moving.animateMergeInto(point.x, point.y); }\n            catch (error) {\n                // Visual failure cannot invalidate an already accepted move.\n                if (!active()) return false;\n                moving.x=point.x;moving.y=point.y;\n                console.warn('[Match3] Merge travel fallback',error);\n            }\n            if (!active()) return false;\n            // Clear both logical cells before notifying anything that can cause an effect.\n            match3SetPieceType(this.grid, from, 0);\n            match3SetPieceType(this.grid, to, 0);\n            consumed = true;\n            this.onCellHit?.(from, true);\n            this.onCellHit?.(to, true);\n            const combo = this.match3.process.getProcessRound();\n            for (const [piece,type] of [[moving,a],[receiver,b]] as const) {\n                const data = {piece,type,combo,isSpecial:true,causedBySpecial:true,mergedSource:true};\n                this.match3.stats.registerPop(data);\n                this.match3.onPop?.(data);\n            }\n            this.disposePiece(moving);\n            movingReleased = true;\n            // The receiver becomes a visual-only focal object; it can no longer be\n            // found by cell lookup, including during chained bonuses.\n            receiver.row = -1;\n            receiver.column = -1;\n            this.bringToFront(receiver);\n            try { await receiver.animateMergedBonus(mergedArt); }\n            catch (error) { console.warn('[Match3] Merged art fallback',error); }\n            if (!active()) return false;\n            const fade = async () => {\n                try { await receiver.animatePop(false); }\n                catch (error) { console.warn('[Match3] Merge fade fallback',error); }\n            };\n            if (sphere) {\n                await trigger();\n                if (!active()) return false;\n                await fade();\n            } else {\n                await Promise.all([fade(), trigger()]);\n            }\n            return active();\n        } finally {\n            // Reset owns release after an epoch change. Never touch recycled sprites.\n            if (active()) {\n                if (consumed) {\n                    if (!movingReleased && this.pieces.includes(moving)) this.disposePiece(moving);\n                    if (this.pieces.includes(receiver)) this.disposePiece(receiver);\n                } else {\n                    const original = this.getViewPositionByGridPosition(from);\n                    moving.x=original.x;moving.y=original.y;moving.alpha=1;moving.scale.set(1);\n                    moving.unlock();receiver.unlock();\n                }\n            }\n        }\n    }\n\n"
      ]
    ]
  },
  "src/match3/Match3Piece.ts": {
    "before": "ba206605e4992973f709cebbd3cf54bcc76602c4eaca50ad27b4a0cdc94171d5",
    "after": "edf8c97090d1b3fc8bf5c7a70c1ac4fd632fd2a6db50f220e9b06087350e1ad7",
    "edits": [
      [
        219,
        0,
        "    /** The moving bonus approaches the stationary receiver; its logical cell stays unchanged. */\n    public async animateMergeInto(x: number, y: number) {\n        this.resetFeel();\n        this.lock();\n        resolveAndKillTweens(this);\n        resolveAndKillTweens(this.scale);\n        const duration = reducedEffects() ? .10 : .18;\n        await Promise.all([\n            gsap.to(this, { x, y, alpha: .25, duration, ease: 'power2.in' }),\n            gsap.to(this.scale, { x: .73, y: .73, duration, ease: 'sine.in' }),\n        ]);\n    }\n\n    /** One focal illustration, at the destination, until the combined effect starts.\n     * Existing art is temporary; each pair can replace this illustration independently. */\n    public async animateMergedBonus(name: string) {\n        this.resetFeel();\n        this.lock();\n        this.highlight.visible = false;\n        this.image.rotation = 0;\n        this.image.texture = Texture.from(name);\n        this.image.width = this.shadowSize * pieceArtScale(name);\n        this.image.height = this.image.width;\n        this.scale.set(.98);\n        const size = reducedEffects() ? 1.12 : 1.34;\n        await gsap.to(this.scale, { x: size, y: size, duration: reducedEffects() ? .08 : .14, ease: 'sine.out' });\n    }\n\n"
      ]
    ]
  },
  "src/screens/GameScreen.ts": {
    "before": "4020001ab940fa9688eacfc177d5fc52ebbaa28b74258cc0b0534a74406cbc02",
    "after": "1c28f286d2166609cafd6039330248687f0e38d7f2ea7e9006dfe2c16e0ef2ac",
    "edits": [
      [
        909,
        1,
        "            if(cue&&!data.mergedSource) feedback(cue,1,Math.max(-1,Math.min(1,(data.piece.column-3)/3)));\n"
      ]
    ]
  }
};
for(const [relative,p] of Object.entries(patches)){
 const file=path.join(base,relative),old=fs.readFileSync(file,'utf8');
 if(hash(old)===p.after)continue;
 if(hash(old)!==p.before)throw Error('Bonus merge: unexpected source '+relative);
 const lines=old.match(/[^\n]*\n|[^\n]+$/g)||[];
 for(const [i,n,content] of [...p.edits].reverse())lines.splice(i,n,content);
 const next=lines.join('');
 if(hash(next)!==p.after)throw Error('Bonus merge: patch mismatch '+relative);
 fs.writeFileSync(file,next);
}
const test="// Production action, board merge and combo; only render, clocks and target resolution are doubled.\nconst assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module'),ts=require(process.env.TYPESCRIPT_PATH||'typescript');\nconst transpile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;\nModule._extensions['.ts']=(m,f)=>m._compile(transpile(fs.readFileSync(f,'utf8')),f);\nconst original=Module._load;\nlet feedback=[];\nModule._load=function(request,parent,main){if(request.endsWith('/utils/gameFeedback'))return {feedback:(name)=>feedback.push(name)};return original.call(this,request,parent,main);};\nconst {Match3Actions}=require('../src/match3/Match3Actions.ts');\nconst {match3SetPieceType}=require('../src/match3/Match3Utility.ts');\nfunction method(file,cls,name,bindings){\n const source=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true);\n const c=source.statements.find(x=>ts.isClassDeclaration(x)&&x.name?.text===cls);\n const m=c.members.find(x=>ts.isMethodDeclaration(x)&&x.name.getText(source)===name);\n return new Function(...Object.keys(bindings),transpile('async function run('+m.parameters.map(p=>p.getText(source)).join(',')+') '+m.body.getText(source))+';return run;')(...Object.values(bindings));\n}\nconst merge=method('src/match3/Match3Board.ts','Match3Board','mergeBonusSources',{match3SetPieceType});\nconst typesMap={6:'special-row',7:'special-column',8:'special-snitch-green',9:'special-snitch-gold',10:'special-blast',11:'special-colour'};\nconst same=(a,b)=>a.row===b.row&&a.column===b.column;\nconst gate=()=>{let resolve;const promise=new Promise(r=>resolve=r);return{resolve,promise};};\nlet checks=0;function check(value,msg){assert.ok(value,msg);checks++;}\nfunction fixture(a,b,from,to,options={}){\n const events=[],grid=[[1,2,3],[2,3,1],[3,1,2]],pieces=[];\n let epoch=1;grid[from.row][from.column]=a;grid[to.row][to.column]=b;\n const create=(t,p,id)=>({type:t,name:typesMap[t],row:p.row,column:p.column,x:p.column,y:p.row,alpha:1,locked:false,scale:{set(){}},getGridPosition(){return{row:this.row,column:this.column};},isLocked(){return this.locked;},lock(){this.locked=true;},unlock(){this.locked=false;},\n  async animateMergeInto(x,y){events.push(['travel',id,x,y]);check(this.locked,'traveller locked');if(options.gate)await options.gate.promise;this.x=x;this.y=y;},\n  async animateMergedBonus(art){events.push(['merged',id,art,this.x,this.y]);if(options.failArt)throw Error('art failed');},\n  async animatePop(){events.push(['fade',id]);},\n  async animateSwap(x,y){events.push(['swap',id,x,y]);this.x=x;this.y=y;}});\n const A=create(a,from,'A'),B=create(b,to,'B');pieces.push(A,B);\n const get=p=>grid[p.row]?.[p.column]??0;\n const board={grid,pieces,typesMap,commonTypes:[1,2,3],colourBeamMs:150,animationEpoch:epoch,getAnimationEpoch(){return this.animationEpoch;},getTypeByPosition:get,getPieceByPosition:p=>pieces.find(x=>same(x.getGridPosition(),p))??null,isFrozen:p=>!!options.frozen&&same(p,to),getViewPositionByGridPosition:p=>({x:p.column,y:p.row}),bringToFront(){},\n  mergeBonusSources:merge,disposePiece(p){check(pieces.includes(p),'no duplicate dispose');events.push(['dispose',p===A?'A':'B']);pieces.splice(pieces.indexOf(p),1);},\n  onCellHit(p){check(!get(from)&&!get(to),'both cells reserved before obstacle hit');events.push(['cell',p]);},\n  specialVisual(name,origin,ps){events.push(['visual',name,origin,ps]);},\n  waitForSpecial:async()=>board.animationEpoch===epoch,\n  popPieces:async ps=>{events.push(['effect',ps]);for(const p of ps)grid[p.row][p.column]=0;},\n  popPiece:async p=>{events.push(['target',p]);grid[p.row][p.column]=0;},\n  spawnPiece:async(p,t)=>{events.push(['spawn',p,t]);grid[p.row][p.column]=t;if(options.reuse&&!pieces.includes(A)){A.row=p.row;A.column=p.column;A.type=t;pieces.push(A);}},\n  flySnitch:async(_,origin,p)=>{events.push(['flight',origin,p]);return true;}\n };\n const game={board,special:{isSpecial:t=>t>=6,preferredPositions:[],trigger:async(t,p)=>events.push(['carry',t,p])},stats:{registerPop:d=>events.push(['score',d.type])},process:{isProcessing:()=>false,getProcessRound:()=>1,start:()=>events.push(['process'])},onMove:d=>events.push(['move',d]),onPop:d=>events.push(['pop',d.type,d.mergedSource]),isPlaying:()=>true};\n board.match3=game;const actions=new Match3Actions(game);\n return{A,B,board,game,actions,events,grid};\n}\n(async()=>{\n const directions=[[{row:1,column:0},{row:1,column:1}],[{row:1,column:1},{row:1,column:0}],[{row:0,column:1},{row:1,column:1}],[{row:1,column:1},{row:0,column:1}]];\n for(const a of Object.keys(typesMap).map(Number))for(const b of Object.keys(typesMap).map(Number))for(const [from,to] of directions){\n  feedback=[];const f=fixture(a,b,from,to,{reuse:a===11||b===11});\n  await f.actions.actionMove(from,to);\n  const e=f.events,n=e.map(x=>x[0]),count=k=>n.filter(x=>x===k).length;\n  check(count('move')===1&&e.find(x=>x[0]==='move')[1].valid,'one accepted move');\n  check(!count('swap')&&count('travel')===1&&e.find(x=>x[0]==='travel')[1]==='A','only moving source travels');\n  check(e.find(x=>x[0]==='travel').slice(2).join(',')===[to.column,to.row].join(','),'travel ends at destination');\n  check(count('merged')===1&&e.find(x=>x[0]==='merged').slice(1).join(',')===['B',a===11||b===11?'special-colour':typesMap[b],to.column,to.row].join(','),'one focal object at stationary target');\n  check(count('cell')===2&&count('score')===2&&count('pop')===2,'source accounting exactly once');\n  check(e.filter(x=>x[0]==='pop').every(x=>x[2]===true),'separate activation cues suppressed');\n  check(count('dispose')===2&&n.indexOf('dispose')<n.indexOf('merged'),'moving consumed before merge swell');\n  check(n.indexOf('merged')<n.indexOf('visual')&&same(e.find(x=>x[0]==='visual')[2],to),'combo starts from the destination only');\n  check(feedback.filter(x=>x==='combo').length===1&&count('process')===1,'one combo and gravity processing');\n  check(!f.board.getTypeByPosition(from)&&!f.board.getTypeByPosition(to),'source cells remain empty');\n  if(a===11||b===11)check(n.indexOf('fade')>n.lastIndexOf('effect'),'sphere remains visible through effect');\n  if(a===11!== (b===11))check(f.board.pieces.includes(f.A),'reused pool object survives final cleanup');\n }\n const [from,to]=directions[0];\n const g=gate(),f=fixture(10,11,from,to,{gate:g});\n const pending=f.actions.actionMove(from,to);await Promise.resolve();\n await f.actions.actionMove(from,to);\n check(f.events.filter(e=>e[0]==='move').length===1,'rapid repeated gesture coalesced');\n check(f.board.getTypeByPosition(from)===10&&f.board.getTypeByPosition(to)===11,'no logical exchange while approaching');\n f.board.animationEpoch++;g.resolve();await pending;\n check(!f.events.some(e=>['merged','visual','process','dispose'].includes(e[0])),'reset epoch prevents combo, gravity and stale disposal');\n const blocked=fixture(10,11,from,to,{frozen:true});await blocked.actions.actionMove(from,to);check(!blocked.events.length,'frozen destination not consumed');\n const art=fixture(10,11,from,to,{failArt:true});await art.actions.actionMove(from,to);check(!art.board.pieces.length&&art.events.filter(e=>e[0]==='process').length===1&&art.events.some(e=>e[0]==='visual'),'failed focal art still resolves one combo and releases sources');\n // Existing ordinary swap still exchanges both cells and animates both occupants.\n const common=fixture(1,2,from,to);common.actions.freeMoves=true;await common.actions.actionMove(from,to);\n check(common.board.getTypeByPosition(from)===2&&common.board.getTypeByPosition(to)===1&&common.events.filter(e=>e[0]==='swap').length===2,'ordinary swap unchanged');\n console.log(`${checks} bonus merge assertions passed (144 directed pair/direction combinations, reset, rapid input, pooling, ordinary swap).`);\n})().catch(e=>{console.error(e);process.exitCode=1});\n";
fs.writeFileSync(path.join(base,'scripts/bonus-merge-regression.cjs'),test);
console.log('Bonus Merge Engine 1.0: one destination, one combo, preserved regular swaps.');

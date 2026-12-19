import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const base=path.resolve(process.argv[2]||'puzzling-potions');
const hash=s=>createHash('sha256').update(s).digest('hex');
const patches={
  "scripts/bonus-merge-regression.cjs": {
    "before": "e3cbf908b1e84979deef4b07f2a41d0fb00ff634046670b087219fc633e9fb68",
    "after": "d24d051c00994c83121717de37eccbb7fb9cdce6cf9ac3513823a743ac6db5b8",
    "edits": [
      [
        60,
        1,
        "  if(a===11&&b===11)check(n.indexOf('fade')<n.lastIndexOf('effect'),'double sphere vanishes at detonation');\n  else if(a===11||b===11)check(n.indexOf('fade')>n.lastIndexOf('effect'),'mixed sphere remains visible through effect');\n"
      ]
    ]
  },
  "scripts/disco-combo-regression.cjs": {
    "before": "1042596d7f1e915eca071568b16d6669d37ae3e32643bed1d4471efd8df62cf1",
    "after": "b61f3efe8c7a630de815c02853d78439722cc20d83c9e6316cc50c5815b88dee",
    "edits": [
      [
        24,
        1,
        "  if(b===11){\n    const batches=f.events.filter(e=>e[0]==='batch');\n    check(hits===0&&!names.some(x=>x.includes('mark')),'double sphere never marks targets');\n    check(names[0]==='special-combo-disco-disco','one radial visual before damage');\n    check(batches.length>1&&batches.flatMap(e=>e[1]).length===8,'several outward waves cover field once');\n    const distances=batches.flatMap(e=>e[1].map(p=>Math.ceil(Math.hypot(p.row,p.column)*2)));\n    check(distances.every((d,i)=>!i||d>=distances[i-1]),'wave travels outward');\n    check(!names.includes('spawn'),'double sphere clears without transformation');\n    continue;\n  }\n  check(hits===3,'correct target count');\n"
      ],
      [
        35,
        5,
        ""
      ],
      [
        42,
        1,
        " for(const [a,b] of [[11,11],[11,6],[11,10]]){const f=model(2);await new Match3Combo({board:f.board}).trigger(a,b,origin);check(b===11?f.events.filter(e=>e[0]==='batch').length===1:!f.events.some(e=>e[0]==='batch'||e[0]==='special-colour-release'),'cancel prevents further damage or release');check(f.events.filter(e=>e[0]==='spawn').length===(b===11?0:1),'cancel prevents any subsequent conversion');}\n"
      ]
    ]
  },
  "src/match3/ColourVolley.ts": {
    "before": "9499a889113007e4b7b55deda207b029f39d67e771a3f3e0f596f9ff2911b363",
    "after": "112ba678f99a7a2308436141105b33f2a81b9add8dacc8e04f5eeeeb38e594fd",
    "edits": [
      [
        13,
        1,
        "    popPieces(positions: Match3Position[], causedBySpecial?: boolean, gatherAt?: Match3Position, absorbed?: boolean): Promise<void>;\n"
      ],
      [
        124,
        1,
        "                const hit = board.popPieces([target.position],true,undefined,true);\n"
      ],
      [
        174,
        1,
        "                await board.popPieces([target], true,undefined,true);\n"
      ],
      [
        191,
        0,
        "\n/** Two spheres release a single outward wave. No targeting marks or individual beams. */\nexport async function radialSphereWave(board: VolleyBoard, origin: Match3Position, targets: Target[]) {\n    const epoch = board.getAnimationEpoch();\n    const active = () => board.getAnimationEpoch() === epoch;\n    const seen = new Set<string>();\n    const shells = new Map<number, Target[]>();\n    let extent = 0;\n    for (const target of targets) {\n        const p = target.position, key = `${p.row}:${p.column}`;\n        if (!target.type || seen.has(key) || board.getTypeByPosition(p) !== target.type) continue;\n        seen.add(key);\n        const distance = Math.hypot(p.row-origin.row,p.column-origin.column);\n        const shell = Math.ceil(distance * 2);\n        extent = Math.max(extent, shell);\n        const list = shells.get(shell) ?? [];\n        list.push(target);\n        shells.set(shell, list);\n    }\n    if (!seen.size) return;\n    const duration = Math.min(420, Math.max(160, extent * 24));\n    board.specialVisual('special-combo-disco-disco', origin, [...shells.values()].flat().map(t=>t.position), false, duration);\n    const hits: Promise<void>[] = [];\n    let previous = 0;\n    try {\n        for (const [shell, list] of [...shells.entries()].sort((a,b)=>a[0]-b[0])) {\n            const at = Math.round(duration * shell / Math.max(1,extent));\n            if (!(await board.waitForSpecial(at-previous,epoch)) || !active()) break;\n            previous = at;\n            const positions = list.filter(t=>board.getTypeByPosition(t.position)===t.type).map(t=>t.position);\n            if (positions.length) hits.push(board.popPieces(positions,true));\n        }\n    } finally {\n        await Promise.all(hits);\n    }\n}\n"
      ]
    ]
  },
  "src/match3/LiveSwap.ts": {
    "before": "be957bea1d9e09fb573ebeda5ec92f5e0e133ce5a5e62b0f6f6aef858e42c0ee",
    "after": "d4f5caba937a38d35d2e7598fe9116b0f2b1100380a7bf05118c3c91d54ac9a3",
    "edits": [
      [
        15,
        0,
        "\n/** Fully known area bonus footprint; reject a chain or any unstable target.\n * Global, targeting and mixed effects retain exclusive execution. */\nexport function localBonusFootprint(grid:Match3Grid, common:Match3Type[], origin:Match3Position, name:string,\n    stable:(p:Match3Position)=>boolean): Match3Position[] | undefined {\n    if (!['special-blast','special-row','special-column'].includes(name) || !stable(origin)) return;\n    const cells:Match3Position[]=[];\n    for(let row=0;row<grid.length;row++)for(let column=0;column<grid[row].length;column++){\n        const type=grid[row][column];\n        if(type<0)continue;\n        const same=row===origin.row&&column===origin.column;\n        const affected=name==='special-row'?row===origin.row:name==='special-column'?column===origin.column:\n            Math.abs(row-origin.row)<=1&&Math.abs(column-origin.column)<=1;\n        if(!affected)continue;\n        const p={row,column};\n        if(!stable(p)||(!same&&!common.includes(type)))return;\n        cells.push(p);\n    }\n    return cells.length?cells:undefined;\n}\n"
      ]
    ]
  },
  "src/match3/Match3.ts": {
    "before": "4fec934c43e497479ed1a7a82f9445f84489233b50812d3d45912b31b0e2e538",
    "after": "7973379b5310a34f1e3c2d1a50ebfa75fb633ade660fa66bb92d36fbdebe004b",
    "edits": [
      [
        35,
        0,
        "    /** The sphere consumes this chip as dust rather than breaking it. */\n    absorbed?: boolean;\n"
      ]
    ]
  },
  "src/match3/Match3Actions.ts": {
    "before": "a3d52e81b1a8af965f73283dad97da855a21bc8524cb0e6549e2cf7f94ac05f3",
    "after": "06b47691687d523e69a14f39483c1da786a11c5e08357a4d111ffb393343b63f",
    "edits": [
      [
        0,
        1,
        "import { canLiveSwap, localBonusFootprint } from './LiveSwap';\n"
      ],
      [
        32,
        0,
        "    private localWindow?: {epoch:number;cells:Match3Position[];pending?:Promise<void>};\n    public allowParallelLocal?: () => boolean;\n\n    private liveStable(p:Match3Position, reserved:Match3Position[]=[]) {\n        const board=this.match3.board;\n        const piece=board.getPieceByPosition(p);\n        return !!piece&&!piece.isLocked()&&!board.isFrozen?.(p)&&!match3IncludesPosition(reserved,p);\n    }\n\n    private tryLocalWindow(run:(epoch:number)=>Promise<void>) {\n        const window=this.localWindow;\n        if(!window||window.pending||window.epoch!==this.match3.board.getAnimationEpoch())return false;\n        window.pending=run(window.epoch).catch(error=>console.warn(\"[Match3] Parallel action fallback\",error));\n        return true;\n    }\n"
      ],
      [
        115,
        0,
        "        this.localWindow = undefined;\n"
      ],
      [
        125,
        1,
        "        if (!this.match3.isPlaying()) return;\n        if (this.busy) {\n            const window=this.localWindow;\n            if(!window||!this.allowParallelLocal?.()||!this.allowLiveSwap?.())return;\n            const board=this.match3.board;\n            const stable=(p:Match3Position)=>this.liveStable(p,window.cells);\n            if(!canLiveSwap(board.grid,board.commonTypes,from,to,stable,p=>!!board.isFrozen?.(p)))return;\n            const a=board.getPieceByPosition(from),b=board.getPieceByPosition(to);\n            if(!a||!b)return;\n            this.tryLocalWindow(async epoch=>{\n                await this.swapPieces(a,b);\n                if(epoch===board.getAnimationEpoch())await this.match3.process.resolveLiveSwap(from,to,epoch,true);\n            });\n            return;\n        }\n"
      ],
      [
        176,
        1,
        "        if (!this.match3.isPlaying()) return;\n        const liveBoard=this.match3.board;\n        if(this.busy||this.match3.process.isProcessing()){\n            if(!this.allowParallelLocal?.()||!this.allowLiveSwap?.())return;\n            const window=this.localWindow;\n            if(this.busy&&!window)return;\n            const piece=liveBoard.getPieceByPosition(position);\n            if(!piece||!this.match3.special.isSpecial(piece.type))return;\n            const cells=localBonusFootprint(liveBoard.grid,liveBoard.commonTypes,position,piece.name,p=>this.liveStable(p,window?.cells));\n            if(!cells)return;\n            const run=async(epoch:number)=>{\n                this.match3.onMove?.({from:position,to:position,valid:true});\n                await liveBoard.popPiece(position);\n                if(epoch!==liveBoard.getAnimationEpoch())return;\n            };\n            if(window)this.tryLocalWindow(run);\n            else {\n                const epoch=liveBoard.getAnimationEpoch();\n                this.match3.process.tryDuringFall(async()=>{\n                    this.busy=true;\n                    try{await run(epoch);}finally{if(epoch===liveBoard.getAnimationEpoch())this.busy=false;}\n                });\n            }\n            return;\n        }\n"
      ],
      [
        190,
        0,
        "        // Only obstacle-free, chain-free standalone bombs open a parallel action window.\n        const reserved=piece.name==='special-blast'&&this.allowParallelLocal?.()?\n            localBonusFootprint(board.grid,board.commonTypes,position,piece.name,p=>this.liveStable(p)):undefined;\n        const window: {epoch:number;cells:Match3Position[];pending?:Promise<void>}|undefined=reserved?{epoch,cells:reserved}:undefined;\n        this.localWindow=window;\n"
      ],
      [
        194,
        0,
        "            if(this.localWindow===window)this.localWindow=undefined;\n            await window?.pending;\n"
      ],
      [
        198,
        0,
        "                this.localWindow=undefined;\n"
      ]
    ]
  },
  "src/match3/Match3Board.ts": {
    "before": "7311c89b44e0eabb500638ebf163ba904c6712da59323a87c22b451013f32728",
    "after": "db9b52a8c3747aa6c7f9ffe67f86c043fb6f3e72f6e7e7326466b63d3ffac898",
    "edits": [
      [
        54,
        1,
        "    public readonly colourBeamMs = 95;\n"
      ],
      [
        425,
        0,
        "        const doubleSphere = moving.name === 'special-colour' && receiver.name === 'special-colour';\n"
      ],
      [
        459,
        1,
        "            try { await receiver.animateMergedBonus(mergedArt, doubleSphere); }\n"
      ],
      [
        466,
        1,
        "            if (sphere && !doubleSphere) {\n"
      ],
      [
        494,
        1,
        "    public async popPiece(position: Match3Position, causedBySpecial = false, suppressSpecial = false, combinedEffect?: () => Promise<void>, obstacleBatch?: Set<string>, gatherAt?: Match3Position, absorbed = false) {\n"
      ],
      [
        528,
        1,
        "        const popData = { piece, type, combo, isSpecial, causedBySpecial, formingBonus:ordinaryMatch&&!!gatherAt, absorbed:absorbed&&!isSpecial };\n"
      ],
      [
        550,
        1,
        "            await piece.animatePop(!isSpecial,ordinaryMatch||absorbed);\n"
      ],
      [
        561,
        1,
        "    public async popPieces(positions: Match3Position[], causedBySpecial = false, gatherAt?: Match3Position, absorbed = false) {\n"
      ],
      [
        565,
        1,
        "            animPromises.push(this.popPiece(position, causedBySpecial, false, undefined, obstacleBatch, gatherAt, absorbed));\n"
      ]
    ]
  },
  "src/match3/Match3Combo.ts": {
    "before": "cfadc57eadf2d1e876bca9b415227a706d5472c8a599e89f31b05312fcb87c51",
    "after": "36c30a54d779beddb34d66e8956f538639059e4be21676d373449a30ff49a17e",
    "edits": [
      [
        1,
        1,
        "import { radialSphereWave, colourTransformVolley } from './ColourVolley';\n"
      ],
      [
        34,
        2,
        "            await radialSphereWave(board, origin, cells());\n"
      ]
    ]
  },
  "src/match3/Match3Piece.ts": {
    "before": "d79d4114caa97eacba0f1a803bb3761d34fd60375fd623e69eb24460ea4a2e2d",
    "after": "20dab08c79a6b37a76b70381d878e981d8cf32ec451ff5d490a7207ee9426238",
    "edits": [
      [
        2,
        1,
        "import { BOMB_CHARGE_SECONDS, bombChargeFrame } from './MatteBombVfx';\n"
      ],
      [
        250,
        1,
        "    public async animateMergedBonus(name: string, doubleSphere = false) {\n"
      ],
      [
        259,
        1,
        "        const size = doubleSphere ? (reducedEffects() ? 1.35 : 1.92) : reducedEffects() ? 1.12 : 1.34;\n"
      ],
      [
        317,
        1,
        "                await gsap.to(this.scale, { x: 1.35, y: 1.35, duration: BOMB_CHARGE_SECONDS, ease: 'none', onUpdate: draw });\n"
      ]
    ]
  },
  "src/match3/Match3Process.ts": {
    "before": "47b3a57ab53f14450761023c9c1e7751f34cb8fb3ed2f82df800126c9ba98bf5",
    "after": "8a2d03cf5f11375fb78fbdb24c586139cc5de49f3aefeed4432c9c395122652e",
    "edits": [
      [
        48,
        1,
        "    public async resolveLiveSwap(from: Match3Position, to: Match3Position, epoch: number, duringLocalAction = false) {\n"
      ],
      [
        50,
        1,
        "        const active = () => (this.processing||duringLocalAction) && epoch === board.getAnimationEpoch();\n"
      ]
    ]
  },
  "src/match3/MatteBombVfx.ts": {
    "before": "0d8835b8a7ce76e198be14a40ccc51df17911ec5f70eb7977ff01f6d7df9a8fd",
    "after": "ff9017e9453c72ac3d777f963520382931f0b9eb6eea720ec7afe9906a83686a",
    "edits": [
      [
        7,
        0,
        "export const BOMB_CHARGE_SECONDS = .185;\n"
      ]
    ]
  },
  "src/match3/specials/Match3SpecialBlast.ts": {
    "before": "1e395b3caec8eca89c23afff3cede43cb92556e19c606f2ac0f9feb4a3f56043",
    "after": "1f0bc508842a2f15893d8fe67f82c61d09c5d289385ecd654786c6d20e048a95",
    "edits": [
      [
        109,
        1,
        "            if (await board.waitForSpecial(distance*45,epoch)) await board.popPiece(p,true);\n"
      ]
    ]
  },
  "src/screens/GameScreen.ts": {
    "before": "1c28f286d2166609cafd6039330248687f0e38d7f2ea7e9006dfe2c16e0ef2ac",
    "after": "c7003ca967664cdcf907aed30046cada1013f2cbccb4b0e27ed35e008f3c93f2",
    "edits": [
      [
        189,
        0,
        "        this.match3.actions.allowParallelLocal = () => this.obstacles.supportsParallelLocalActions();\n"
      ]
    ]
  },
  "src/ui/GameEffects.ts": {
    "before": "9009cfebaec1d7d09d184e3d5d318bc26cc308bdcbea31cff92af605166f3744",
    "after": "d6cb938e5d9b2948e3c64df891db5ccf468ea5391ee5d562edee3249f3bcfb65",
    "edits": [
      [
        33,
        1,
        "type Pulse = { x: number; y: number; colour: number; age: number; life: number; radius: number; strength: number; radial?: boolean };\n"
      ],
      [
        324,
        0,
        "        if (name === 'special-combo-disco-disco') {\n            const extent = Math.max(tile, ...points.map(p=>Math.hypot(p.x-source.x,p.y-source.y)));\n            const life = durationMs ?? 360;\n            this.pulse(source, 0xd1b7f4, extent+tile*.35, .8, life);\n            const wave = this.pulses[this.pulses.length-1];\n            if (wave) wave.radial = true;\n            this.soft(source,0xbba5dc,tile*2.3,180,.38,true);\n            this.shakePower=Math.max(this.shakePower,3.8);this.shakeAge=220;\n            if(!enhancedFeedbackAvailable()) throttle('makar-special-vfx',95,()=>sfx.play('common/sfx-special.wav',{volume:.55}));\n            return;\n        }\n"
      ],
      [
        462,
        0,
        "                if (p.radial) {\n                    const r=Math.max(1,p.radius*t);\n                    g.circle(p.x,p.y,r).stroke({color:p.colour,width:Math.max(1,8*(1-t)),alpha:.56*(1-t*.8)});\n                    g.circle(p.x,p.y,r*.94).stroke({color:0x9987b6,width:Math.max(1,4*(1-t)),alpha:.25*(1-t)});\n                    continue;\n                }\n"
      ],
      [
        562,
        1,
        "        if (!data.isSpecial && data.absorbed) {\n            const tile=this.game.match3.board.tileSize;\n            this.soft(boardPoint,colour,tile*.74,180,.42,true);\n            for(let i=0;i<(reducedEffects()?3:8);i++){\n                const angle=i*Math.PI*2/8;\n                const radius=tile*(.08+.13*(i%3));\n                this.soft({x:boardPoint.x+Math.cos(angle)*radius,y:boardPoint.y+Math.sin(angle)*radius},\n                    colour,tile*.17,150+i*12,.34,false,0,Math.cos(angle)*18,Math.sin(angle)*18);\n            }\n        } else if (!data.isSpecial && !data.formingBonus) {\n"
      ]
    ]
  },
  "src/ui/ObstacleLayer.ts": {
    "before": "636e15f838e7ef328be61992acb035fa14605fa90d348abf4f11bfbdedf049ee",
    "after": "b3bf1a49449298e6c7636058334e456d0cef7777357b81d5b5e0f1ececeb0002",
    "edits": [
      [
        81,
        0,
        "    public supportsParallelLocalActions() { return !this.state.cells.length && !this.freeze.armed; }\n"
      ]
    ]
  }
};
for(const [relative,p] of Object.entries(patches)){
 const file=path.join(base,relative),old=fs.readFileSync(file,'utf8');
 if(hash(old)===p.after)continue;
 if(hash(old)!==p.before)throw Error('Gameplay tempo: unexpected source '+relative);
 const lines=old.match(/[^\n]*\n|[^\n]+$/g)||[];
 for(const [i,n,content] of [...p.edits].reverse())lines.splice(i,n,content);
 const next=lines.join('');
 if(hash(next)!==p.after)throw Error('Gameplay tempo: patch mismatch '+relative);
 fs.writeFileSync(file,next);
}
fs.writeFileSync(path.join(base,'scripts/parallel-local-regression.cjs'),"const assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module');\nconst ts=require(process.env.TYPESCRIPT_PATH||'typescript');\nModule._extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);\nconst load=Module._load;Module._load=function(r,p,m){if(r.endsWith('/utils/gameFeedback'))return {feedback(){}};return load.call(this,r,p,m)};\nconst {Match3Actions}=require('../src/match3/Match3Actions.ts');\nconst {localBonusFootprint}=require('../src/match3/LiveSwap.ts');\nconst pos=(row,column)=>({row,column});\nconst gate=()=>{let release;const promise=new Promise(r=>release=r);return {promise,release}};\nconst names={6:'special-blast',7:'special-column',8:'special-colour'};\nlet n=0;const check=(v,m)=>{assert.ok(v,m);n++};\nfunction fixture(){\n const grid=[[6,2,3,4,1,2],[2,3,4,1,2,3],[3,4,1,2,3,4],[4,1,2,3,4,1],[1,2,3,1,1,2],[2,3,4,2,3,1]];\n const pieces=grid.flatMap((r,i)=>r.map((type,j)=>({type,name:names[type]||'common',row:i,column:j,isLocked:()=>false,getGridPosition(){return pos(this.row,this.column)},animateSwap:async()=>{}})));\n const first=gate(),second=gate(),events=[];let epoch=1;\n const board={grid,typesMap:names,commonTypes:[1,2,3,4],getAnimationEpoch:()=>epoch,getPieceByPosition:p=>pieces.find(q=>q.row===p.row&&q.column===p.column),getTypeByPosition:p=>grid[p.row]?.[p.column],getViewPositionByGridPosition:p=>({x:p.column,y:p.row}),bringToFront(){},popPiece:async p=>{events.push(['pop',p.row,p.column]);grid[p.row][p.column]=0;await (p.row===0?first:second).promise;}};\n const game={board,isPlaying:()=>true,special:{isSpecial:t=>t>=6,preferredPositions:[]},process:{isProcessing:()=>false,start(){events.push(['start']);},async resolveLiveSwap(a,b,e,local){events.push(['resolve',local]);await second.promise;}},onMove:d=>events.push(['move',d])};\n const actions=new Match3Actions(game);actions.allowLiveSwap=()=>true;actions.allowParallelLocal=()=>true;\n return {grid,pieces,board,game,actions,first,second,events,reset:()=>{epoch++;actions.setup({freeMoves:false})}};\n}\n(async()=>{\n const f=fixture(),origin=pos(0,0),a=pos(4,5),b=pos(5,5);\n check(localBonusFootprint(f.grid,f.board.commonTypes,origin,'special-blast',()=>true).length===4,'edge blast footprint');\n check(!localBonusFootprint(f.grid,f.board.commonTypes,origin,'special-colour',()=>true),'global effect stays exclusive');\n const main=f.actions.actionTap(origin);check(f.events.filter(x=>x[0]==='move').length===1,'primary move recorded');\n await f.actions.actionMove(a,b);\n check(f.events.filter(x=>x[0]==='move').length===2,'independent match accepted during charge');\n await f.actions.actionMove(a,b);check(f.events.filter(x=>x[0]==='move').length===2,'duplicate action blocked');\n f.first.release();await Promise.resolve();await Promise.resolve();check(!f.events.some(x=>x[0]==='start'),'gravity waits for parallel action');\n f.second.release();await main;check(f.events.filter(x=>x[0]==='start').length===1,'one settlement after both');\n const t=fixture();t.grid[5][5]=6;Object.assign(t.pieces.find(p=>p.row===5&&p.column===5),{type:6,name:'special-blast'});\n const primary=t.actions.actionTap(origin);await t.actions.actionTap(pos(5,5));check(t.events.filter(x=>x[0]==='pop').length===2,'independent local bonus activates during primary');\n t.first.release();t.second.release();await primary;\n const c=fixture();c.grid[1][1]=6;Object.assign(c.pieces.find(p=>p.row===1&&p.column===1),{type:6,name:'special-blast'});\n check(!localBonusFootprint(c.grid,c.board.commonTypes,origin,'special-blast',()=>true),'chain prevents local reservation');\n const chained=c.actions.actionTap(origin);await c.actions.actionMove(a,b);check(c.events.filter(x=>x[0]==='move').length===1,'chained blast remains exclusive');c.first.release();await chained;\n const r=fixture();const old=r.actions.actionTap(origin);r.reset();r.first.release();await old;check(!r.events.some(x=>x[0]==='start'),'old epoch cannot start gravity');\n const d=fixture();d.actions.allowParallelLocal=()=>false;const single=d.actions.actionTap(origin);await d.actions.actionMove(a,b);check(d.events.filter(x=>x[0]==='move').length===1,'devices or obstacles retain serial action');d.first.release();await single;\n console.log(n+' parallel local action assertions passed.');\n})().catch(e=>{console.error(e);process.exitCode=1});\n");
console.log('Gameplay Tempo 1.0: faster charge, radial sphere wave, absorption dust and bounded parallel actions.');

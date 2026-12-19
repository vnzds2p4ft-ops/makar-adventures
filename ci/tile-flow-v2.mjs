import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
// Tile Flow 2.0 and Bonus Birth 1.1 — visual work no longer blocks gravity.
const base=path.resolve(process.argv[2]||'puzzling-potions');
const hash=s=>createHash('sha256').update(s).digest('hex');
const patches={
  "scripts/bonus-birth-regression.cjs": {
    "before": "d0fb87865b881c39471d85eaa52fa0ecd33162192e7343b83375040c3c3dd502",
    "after": "e19cf513e0f4ba644054d78975f9d5ac3690f414e327c36828ef3e4bdccec933",
    "edits": [
      [
        10,
        1,
        "const gsap={async to(art,opts){\n"
      ],
      [
        12,
        3,
        "  art.alpha=.2+.8*t;opts.onUpdate();\n  frames.push([art.position.x,art.position.y,art.scale.x]);\n  if(cancel&&t===.4){current.stopBirth();return;}\n"
      ],
      [
        18,
        2,
        "const birth=method('src/match3/Match3Piece.ts','Match3Piece','animateBonusBirth',{gsap,reducedEffects:()=>reduced});\nconst fixture=()=>({birthVersion:1,birthActive:false,shadowSize:50,row:3,column:2,x:100,y:150,scale:point(),birthArt:{position:point(),scale:point(),alpha:1,rotation:0},stopBirth(){this.birthVersion++;this.birthActive=false;this.birthArt.position.set(0);this.birthArt.scale.set(1);this.birthArt.alpha=1;}});\n"
      ],
      [
        25,
        2,
        " check(frames.at(-1).slice(0,2).every(v=>Math.abs(v)<1e-8),'orbit converges to centre');\n check(Math.max(...frames.map(f=>f[2]))>1.1,'formation briefly exceeds normal size');\n check(current.row===3&&current.column===2&&current.x===100&&current.y===150&&!current.birthActive,'logical coordinates unchanged');\n"
      ],
      [
        30,
        1,
        " check(!current.birthActive&&current.birthArt.position.x===0&&current.birthArt.scale.x===1,'stale completion does not affect recycled piece');\n"
      ],
      [
        32,
        1,
        " check(!current.birthActive&&current.birthArt.scale.x===1&&current.birthArt.position.x===0,'visual failure settles cleanly');\n"
      ],
      [
        34,
        2,
        " let resolveBirth;const birthGate=new Promise(r=>resolveBirth=r);\n const host={grid,match3:{special:{isSpecial:t=>t>=6}},getPieceByPosition:()=>null,createPiece:()=>({animateBonusBirth:async()=>{events.push('birth');await birthGate;events.push('birth-end');},animateSpawn:async()=>events.push('normal')})};\n await spawn.call(host,{row:0,column:0},6,true);check(grid[0][0]===6&&events.join(',')==='feedback,birth','logical birth returns before visual completion so gravity may start');\n resolveBirth();await Promise.resolve();check(events.includes('birth-end'),'formation completes independently');\n"
      ]
    ]
  },
  "src/match3/Match3.ts": {
    "before": "b44af3eac995d028a9d655e9d28a8b7d2113ca4bac816ebbefbdce252bb0a673",
    "after": "4fec934c43e497479ed1a7a82f9445f84489233b50812d3d45912b31b0e2e538",
    "edits": [
      [
        33,
        0,
        "    /** Matched artwork travels into the newly formed bonus instead of shattering independently. */\n    formingBonus?: boolean;\n"
      ]
    ]
  },
  "src/match3/Match3Actions.ts": {
    "before": "2d45b90cee51a0ff38ec0e0a369a671c9592a6e9d31f7ba48c4edfb0f1a14e67",
    "after": "a3d52e81b1a8af965f73283dad97da855a21bc8524cb0e6549e2cf7f94ac05f3",
    "edits": [
      [
        318,
        1,
        "                await board.popPieces(group.cells,false,type!==undefined?at:undefined);\n"
      ]
    ]
  },
  "src/match3/Match3Board.ts": {
    "before": "d20122ae14fa9b94fc032043a9dd6697c248d35675a1981f9ba52277b9698a7c",
    "after": "7311c89b44e0eabb500638ebf163ba904c6712da59323a87c22b451013f32728",
    "edits": [
      [
        408,
        1,
        "        if (fromMatch && special) void piece.animateBonusBirth();\n"
      ],
      [
        494,
        1,
        "    public async popPiece(position: Match3Position, causedBySpecial = false, suppressSpecial = false, combinedEffect?: () => Promise<void>, obstacleBatch?: Set<string>, gatherAt?: Match3Position) {\n"
      ],
      [
        518,
        1,
        "        const ordinaryMatch=!isSpecial&&!causedBySpecial;\n        if (ordinaryMatch) {\n            try {\n                if(gatherAt){\n                    const target=this.getViewPositionByGridPosition(gatherAt);\n                    await piece.animateMatchGather(target.x,target.y);\n                }else await piece.animateMatchAnticipation();\n            } catch(error){console.warn('[Match3] Match animation fallback',error);}\n            if(epoch!==this.animationEpoch)return;\n        }\n        const popData = { piece, type, combo, isSpecial, causedBySpecial, formingBonus:ordinaryMatch&&!!gatherAt };\n"
      ],
      [
        540,
        1,
        "            await piece.animatePop(!isSpecial,ordinaryMatch);\n"
      ],
      [
        551,
        1,
        "    public async popPieces(positions: Match3Position[], causedBySpecial = false, gatherAt?: Match3Position) {\n"
      ],
      [
        555,
        1,
        "            animPromises.push(this.popPiece(position, causedBySpecial, false, undefined, obstacleBatch, gatherAt));\n"
      ]
    ]
  },
  "src/match3/Match3Piece.ts": {
    "before": "45255d0f633a441f0f3b42635c8c87acc134691010cdb2d3fcc785ca5021c75d",
    "after": "d79d4114caa97eacba0f1a803bb3761d34fd60375fd623e69eb24460ea4a2e2d",
    "edits": [
      [
        54,
        0,
        "    // A separate presentation layer lets formation run concurrently with gravity.\n    private readonly birthArt=new Container();\n    private birthActive=false;\n    private birthVersion=0;\n    private stopBirth(){\n        this.birthVersion++;this.birthActive=false;\n        resolveAndKillTweens(this.birthArt);\n        this.birthArt.position.set(0);this.birthArt.scale.set(1);this.birthArt.alpha=1;this.birthArt.rotation=0;\n    }\n"
      ],
      [
        127,
        1,
        "        this.birthArt.addChild(this.image);\n        this.feelArt.addChild(this.birthArt);\n"
      ],
      [
        162,
        0,
        "        this.image.tint = 0xffffff;\n"
      ],
      [
        214,
        0,
        "        // A muted highlight is attached to the moving chip, not a target circle.\n        const previousTint=this.image.tint;\n        const glow=!reducedEffects()&&!this.name.startsWith('special-');\n        if(glow){this.image.tint=0xfff3df;this.highlight.visible=true;this.highlight.alpha=.24;}\n"
      ],
      [
        215,
        0,
        "        if(version===this.animationVersion){this.image.tint=previousTint;if(glow){this.highlight.visible=false;this.highlight.alpha=0;}}\n"
      ],
      [
        268,
        0,
        "        this.stopBirth();\n"
      ],
      [
        321,
        0,
        "        this.stopBirth();\n"
      ],
      [
        329,
        1,
        "    public async animatePop(shatter = false, immediate = false) {\n        this.stopBirth();\n"
      ],
      [
        340,
        0,
        "            if (immediate) return;\n"
      ],
      [
        350,
        2,
        "    /** Tiny anticipation before an ordinary match shatters. */\n    public async animateMatchAnticipation() {\n        this.lock();this.resetFeel();\n        resolveAndKillTweens(this.scale);\n        await gsap.to(this.scale,{x:.40,y:.40,duration:reducedEffects()?.035:.075,ease:'sine.in'});\n    }\n\n    /** Only the visuals travel to the bonus origin; their cells were already reserved. */\n    public async animateMatchGather(x:number,y:number) {\n        this.lock();this.resetFeel();\n        resolveAndKillTweens(this);\n        resolveAndKillTweens(this.scale);\n        const duration=reducedEffects()?.06:.13;\n        await Promise.all([\n            gsap.to(this,{x,y,alpha:.65,duration,ease:'sine.in'}),\n            gsap.to(this.scale,{x:.33,y:.33,duration,ease:'power2.in'}),\n        ]);\n    }\n\n    /** Formation is independent from position and falling tweens. It never delays gravity. */\n"
      ],
      [
        353,
        4,
        "        this.stopBirth();\n        const version=this.birthVersion;\n"
      ],
      [
        358,
        1,
        "        this.birthActive=true;\n        this.birthArt.alpha=.20;\n        this.birthArt.scale.set(.38);\n"
      ],
      [
        361,
        3,
        "            if(version!==this.birthVersion)return;\n            const t=Math.max(0,Math.min(1,(this.birthArt.alpha-.20)/.80));\n            const radius=reduced?0:this.shadowSize*.24*(1-t)**1.45;\n"
      ],
      [
        365,
        1,
        "            const size=t<.62?.38+.82*(t/.62):1.20-.20*((t-.62)/.38);\n            this.birthArt.scale.set(reduced?.65+.35*t:size);\n            this.birthArt.position.set(Math.cos(angle)*radius,Math.sin(angle)*radius*.8-(reduced?0:this.shadowSize*.13*(1-t)));\n            this.birthArt.rotation=reduced?0:Math.sin(t*Math.PI*2)*.20*(1-t);\n"
      ],
      [
        369,
        1,
        "            await gsap.to(this.birthArt,{alpha:1,duration:reduced?.12:.39,ease:'none',onUpdate:draw});\n"
      ],
      [
        373,
        2,
        "            if(version===this.birthVersion){\n                this.birthArt.position.set(0);this.birthArt.scale.set(1);this.birthArt.alpha=1;this.birthArt.rotation=0;\n                this.birthActive=false;\n"
      ],
      [
        410,
        1,
        "            this.highlight.alpha = this.name.startsWith('special-') ? 0 : this.feelMotion?.kind==='swap' ? .24 : 0.10 + Math.sin(app.ticker.lastTime * 0.005) * 0.04;\n"
      ],
      [
        434,
        0,
        "        pauseTweens(this.birthArt);\n"
      ],
      [
        444,
        0,
        "        resumeTweens(this.birthArt);\n"
      ],
      [
        460,
        1,
        "        return !this.interactiveChildren || this.birthActive;\n"
      ]
    ]
  },
  "src/match3/Match3Process.ts": {
    "before": "421b50d6d52ee0097893f23c9acf889c39dec30417006237e462d72cb8f19179",
    "after": "47b3a57ab53f14450761023c9c1e7751f34cb8fb3ed2f82df800126c9ba98bf5",
    "edits": [
      [
        68,
        1,
        "            await board.popPieces(group.cells,false,type!==undefined?[group.at,...group.cells].find(p=>!board.isFrozen?.(p)):undefined);\n"
      ],
      [
        250,
        1,
        "                    await board.popPieces(group.cells,false,type!==undefined?[group.at,...group.cells].find(p=>!board.isFrozen?.(p)):undefined);\n"
      ]
    ]
  },
  "src/match3/Match3Special.ts": {
    "before": "bac349aa90a86684d2f29aae7f5add3cf1f1c2293376e3f85ed5e2918fd70b1d",
    "after": "562eefee31910ba2beb4b120511cc0272bec234d4a1e5cf96927d5a66f64a11b",
    "edits": [
      [
        94,
        1,
        "            await board.popPieces(group.cells,false,[group.at,...group.cells].find(p=>!board.isFrozen?.(p)));\n"
      ]
    ]
  },
  "src/ui/GameEffects.ts": {
    "before": "3ce872a09268167245eb809883996a2b15a1930a07e36baac28c957bd194f2d0",
    "after": "9009cfebaec1d7d09d184e3d5d318bc26cc308bdcbea31cff92af605166f3744",
    "edits": [
      [
        562,
        5,
        "        if (!data.isSpecial && !data.formingBonus) {\n            const tile=this.game.match3.board.tileSize;\n            if(data.causedBySpecial){\n                this.pulse(boardPoint, colour, tile * 0.58, .75, 240);\n                this.soft(boardPoint, colour, tile * 1.1, 175, .58);\n            }else{\n                // A small translucent air puff, while fragments outlive the logical tile.\n                this.soft(boardPoint,0xffefd3,tile*.85,160,.42,true);\n            }\n            this.breakTile(data.piece.name, boardPoint, tile);\n"
      ]
    ]
  }
};
for(const [relative,p] of Object.entries(patches)){
 const file=path.join(base,relative),old=fs.readFileSync(file,'utf8');
 if(hash(old)===p.after)continue;
 if(hash(old)!==p.before)throw Error('Tile flow: unexpected source '+relative);
 const lines=old.match(/[^\n]*\n|[^\n]+$/g)||[];
 for(const [i,n,content] of [...p.edits].reverse())lines.splice(i,n,content);
 const next=lines.join('');
 if(hash(next)!==p.after)throw Error('Tile flow: patch mismatch '+relative);
 fs.writeFileSync(file,next);
}
const test="const fs=require('node:fs'),assert=require('node:assert/strict'),ts=require(process.env.TYPESCRIPT_PATH||'typescript');\nconst transpile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;\nfunction method(file,cls,name,bindings){\n const source=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true);\n const c=source.statements.find(x=>ts.isClassDeclaration(x)&&x.name?.text===cls),m=c.members.find(x=>ts.isMethodDeclaration(x)&&x.name.getText(source)===name);\n return new Function(...Object.keys(bindings),transpile('async function run('+m.parameters.map(p=>p.getText(source)).join(',')+') '+m.body.getText(source))+';return run;')(...Object.values(bindings));\n}\nconst pop=method('src/match3/Match3Board.ts','Match3Board','popPiece',{match3GetPieceType:(g,p)=>g[p.row][p.column],match3SetPieceType:(g,p,t)=>g[p.row][p.column]=t});\nconst p={row:0,column:0},target={row:1,column:1};\nconst gate=()=>{let resolve;const promise=new Promise(r=>resolve=r);return{resolve,promise};};\nlet n=0;function check(v,m){assert.ok(v,m);n++;}\nfunction fixture({frozen=false,epochCancel=false,specialHit=false,gather=false}={}){\n const events=[],animation=gate(),grid=[[1]],piece={name:'piece-dragon',async animateMatchAnticipation(){events.push('shrink');await animation.promise;},async animateMatchGather(x,y){events.push(['gather',x,y]);await animation.promise;},async animatePop(shatter,immediate){events.push(['hide',shatter,immediate]);}};\n const board={grid,animationEpoch:1,isProtectedBonus:()=>false,isFrozen:()=>frozen,getPieceByPosition:()=>piece,getViewPositionByGridPosition:p=>({x:p.column*40,y:p.row*40}),onCellHit:()=>events.push('hit'),disposePiece:()=>events.push('dispose'),match3:{special:{isSpecial:()=>false},process:{getProcessRound:()=>1},stats:{registerPop:()=>events.push('score')},onPop:d=>events.push(['vfx',d.formingBonus])}};\n return {board,events,animation,grid,run:()=>pop.call(board,p,specialHit,false,undefined,new Set(),gather?target:undefined),epochCancel};\n}\n(async()=>{\n for(const gather of [false,true]){\n  const f=fixture({gather});const pending=f.run();\n  check(f.grid[0][0]===0,'cell reserved before anticipation');\n  check(f.events[0]==='hit'&&(gather?f.events[1].join(',')==='gather,40,40':f.events[1]==='shrink'),'correct motion follows logical hit');\n  check(!f.events.some(e=>Array.isArray(e)&&e[0]==='vfx'),'no explosion before anticipation');\n  f.animation.resolve();await pending;\n  check(f.events.some(e=>Array.isArray(e)&&e[0]==='vfx'&&e[1]===gather),'one visual event with formation flag');\n  check(f.events.some(e=>Array.isArray(e)&&e[0]==='hide'&&e[1]&&e[2]),'no extra invisible animation delay');\n  check(f.events.at(-1)==='dispose'&&f.events.filter(e=>e==='score').length===1,'dispose and single scoring before next gravity');\n }\n const reset=fixture();const pending=reset.run();reset.board.animationEpoch++;reset.animation.resolve();await pending;\n check(!reset.events.some(e=>e==='dispose'||e==='score'),'reset prevents late credit or disposal');\n const frozen=fixture({frozen:true});await frozen.run();check(frozen.grid[0][0]===1&&frozen.events.join(',')==='hit','frozen target retains existing hit rules');\n const hit=fixture({specialHit:true});await hit.run();check(hit.events.some(e=>Array.isArray(e)&&e[0]==='hide'&&e[1]&&!e[2])&&!hit.events.includes('shrink'),'bonus damage keeps original cadence');\n const effects=fs.readFileSync('src/ui/GameEffects.ts','utf8');check(effects.includes('!data.isSpecial && !data.formingBonus'),'formation chips avoid independent shattering');\n console.log(n+' tile flow assertions passed (reservation, convergence, no extra delay, effects, reset and frozen cells).');\n})().catch(e=>{console.error(e);process.exitCode=1});\n";
fs.writeFileSync(path.join(base,'scripts/tile-flow-regression.cjs'),test);
console.log('Tile Flow 2.0 and Bonus Birth 1.1: concurrent visual formation and gravity, soft match effects.');

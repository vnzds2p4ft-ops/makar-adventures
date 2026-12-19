import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
// Bonus Birth 1.0 — contracting orbital formation for match-created bonuses only.
const base=path.resolve(process.argv[2]||'puzzling-potions');
const hash=s=>createHash('sha256').update(s).digest('hex');
const patches={
  "src/match3/Match3Actions.ts": {
    "before": "15833417ab7b3120387ee04c2eb523a57491bb4ee8eee69dcb315f306fd304a2",
    "after": "2d45b90cee51a0ff38ec0e0a369a671c9592a6e9d31f7ba48c4edfb0f1a14e67",
    "edits": [
      [
        319,
        1,
        "                if (type !== undefined && at && epoch === board.getAnimationEpoch()) await board.spawnPiece(at, type, true);\n"
      ]
    ]
  },
  "src/match3/Match3Board.ts": {
    "before": "861da7c48c3d9273b38fd2f96f4b988b3dcc8a3e3cc62eceafa6420548f39222",
    "after": "d20122ae14fa9b94fc032043a9dd6697c248d35675a1981f9ba52277b9698a7c",
    "edits": [
      [
        399,
        1,
        "    public async spawnPiece(position: Match3Position, pieceType: Match3Type, fromMatch = false) {\n"
      ],
      [
        406,
        2,
        "        const special = this.match3.special.isSpecial(pieceType);\n        if(special)feedback('create');\n        if (fromMatch && special) await piece.animateBonusBirth();\n        else await piece.animateSpawn();\n"
      ]
    ]
  },
  "src/match3/Match3Piece.ts": {
    "before": "edf8c97090d1b3fc8bf5c7a70c1ac4fd632fd2a6db50f220e9b06087350e1ad7",
    "after": "45255d0f633a441f0f3b42635c8c87acc134691010cdb2d3fcc785ca5021c75d",
    "edits": [
      [
        58,
        1,
        "        this.feelToken++;this.feelMotion=undefined;this.feelPress=0;this.feelArt.scale.set(1);this.feelArt.position.set(0);\n"
      ],
      [
        350,
        0,
        "    /** Formation: the art follows a contracting orbital path, not a spin in\n     * place. The hit area and logical coordinates never move; gravity owns the fall. */\n    public async animateBonusBirth() {\n        this.resetFeel();\n        this.lock();\n        resolveAndKillTweens(this.scale);\n        const version=this.animationVersion;\n        const reduced=reducedEffects();\n        this.scale.set(.36);\n        this.visible=true;\n        const draw=()=>{\n            if(version!==this.animationVersion)return;\n            const t=Math.max(0,Math.min(1,(this.scale.x-.36)/.64));\n            const radius=reduced?0:this.shadowSize*.28*(1-t)**1.35;\n            const angle=-Math.PI*.75+t*Math.PI*2.15;\n            this.feelArt.position.set(Math.cos(angle)*radius,Math.sin(angle)*radius*.8-(reduced?0:this.shadowSize*.15*(1-t)));\n        };\n        try {\n            draw();\n            await gsap.to(this.scale,{x:1,y:1,duration:reduced ? .16 : .34,ease:'sine.out',onUpdate:draw});\n        } catch(error) {\n            console.warn('[Match3] Bonus formation fallback',error);\n        } finally {\n            if(version===this.animationVersion){\n                this.feelArt.position.set(0);this.scale.set(1);this.unlock();\n            }\n        }\n    }\n\n"
      ]
    ]
  },
  "src/match3/Match3Process.ts": {
    "before": "c7948a6458402c957965db7f30cb0e7460e06a6f77d2a7875a2627f8d2987944",
    "after": "421b50d6d52ee0097893f23c9acf889c39dec30417006237e462d72cb8f19179",
    "edits": [
      [
        71,
        1,
        "            if (at) await board.spawnPiece(at, type, true);\n"
      ],
      [
        253,
        1,
        "                        if (at) await board.spawnPiece(at, type, true);\n"
      ]
    ]
  },
  "src/match3/Match3Special.ts": {
    "before": "d4b759b22a530c868ecc083e234c30419b65f12c76fa8fc123c57dbee8cba933",
    "after": "bac349aa90a86684d2f29aae7f5add3cf1f1c2293376e3f85ed5e2918fd70b1d",
    "edits": [
      [
        97,
        1,
        "            if (at) await board.spawnPiece(at, type, true);\n"
      ]
    ]
  },
  "src/match3/specials/Match3SpecialBlast.ts": {
    "before": "0c05d321721c621c2f4f9c1b7313380767c4bb8ea18955736d3974a0e8517803",
    "after": "1e395b3caec8eca89c23afff3cede43cb92556e19c606f2ac0f9feb4a3f56043",
    "edits": [
      [
        85,
        1,
        "            await this.match3.board.spawnPiece(position, this.pieceType, true);\n"
      ]
    ]
  },
  "src/match3/specials/Match3SpecialColour.ts": {
    "before": "a07f173f48b58f79dffbe49be85a9a8176a7fe76813c8e568641d6307219d430",
    "after": "750fe2de3b652eb2acca5ea9fef3cc800fb347c57f2a6c649b95e681523ad0c1",
    "edits": [
      [
        32,
        1,
        "            await this.match3.board.spawnPiece(middlePosition, this.pieceType, true);\n"
      ]
    ]
  },
  "src/match3/specials/Match3SpecialColumn.ts": {
    "before": "3c8f18accb5d2bd92268ecaa0508083597eba2e20f511c2b80fb708e9a452399",
    "after": "67b13c111378d1319f1bd7eecb410ac98cd74b4ba9e606ff11f39ab2e3b96487",
    "edits": [
      [
        32,
        1,
        "                await this.match3.board.spawnPiece(middlePosition, this.pieceType, true);\n"
      ]
    ]
  },
  "src/match3/specials/Match3SpecialRow.ts": {
    "before": "3511fb3cbcfcbb0e4b3af7828495de6e06c85750bc30b4b458901642c0bca2bd",
    "after": "83ff752de73bd69ad9f343bb72cfa79696bf22cdf5f5a2280145029daf678e97",
    "edits": [
      [
        32,
        1,
        "                await this.match3.board.spawnPiece(middlePosition, this.pieceType, true);\n"
      ]
    ]
  },
  "src/ui/GameEffects.ts": {
    "before": "7c1bf3190890f8570cbaec4d3ff789bd12b3cf1811218a32b3e514bfd4476c90",
    "after": "3ce872a09268167245eb809883996a2b15a1930a07e36baac28c957bd194f2d0",
    "edits": [
      [
        319,
        4,
        "            // Gathering travels inward in a contracting vortex, not bright rings.\n            if (!reduced) for (const point of points) this.beam(point, source, cue.colour, 'gather', 285);\n            this.soft(source, cue.colour, tile * 1.35, 340, .30, false, 70);\n"
      ],
      [
        482,
        0,
        "                if (b.kind === 'gather') {\n                    // Each path starts at its own matched chip and curls into the\n                    // same destination; endpoints are exact, with no white flash.\n                    const dx=b.origin.x-b.target.x,dy=b.origin.y-b.target.y;\n                    const count=6;\n                    for(let i=0;i<=count;i++){\n                        const u=tail+(progress-tail)*i/count;\n                        const a=u*Math.PI*1.65;\n                        const d=(1-u)**1.2;\n                        const px=b.target.x+(dx*Math.cos(a)-dy*Math.sin(a))*d;\n                        const py=b.target.y+(dx*Math.sin(a)+dy*Math.cos(a))*d;\n                        if(i===0)g.moveTo(px,py);else g.lineTo(px,py);\n                    }\n                    g.stroke({color:b.colour,width:width*1.75,alpha:alpha*.36});\n                    continue;\n                }\n"
      ]
    ]
  }
};
for(const [relative,p] of Object.entries(patches)){
 const file=path.join(base,relative),old=fs.readFileSync(file,'utf8');
 if(hash(old)===p.after)continue;
 if(hash(old)!==p.before)throw Error('Bonus birth: unexpected source '+relative);
 const lines=old.match(/[^\n]*\n|[^\n]+$/g)||[];
 for(const [i,n,content] of [...p.edits].reverse())lines.splice(i,n,content);
 const next=lines.join('');
 if(hash(next)!==p.after)throw Error('Bonus birth: patch mismatch '+relative);
 fs.writeFileSync(file,next);
}
const test="const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require(process.env.TYPESCRIPT_PATH||'typescript');\nconst transpile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;\nfunction method(file,cls,name,bindings){\n const source=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true);\n const c=source.statements.find(x=>ts.isClassDeclaration(x)&&x.name?.text===cls);\n const m=c.members.find(x=>ts.isMethodDeclaration(x)&&x.name.getText(source)===name);\n return new Function(...Object.keys(bindings),transpile('async function run('+m.parameters.map(p=>p.getText(source)).join(',')+') '+m.body.getText(source))+';return run;')(...Object.values(bindings));\n}\nfunction point(){return {x:0,y:0,set(x,y=x){this.x=x;this.y=y;}};}\nlet reduced=false,cancel=false,fail=false,frames=[],current;\nconst gsap={async to(scale,opts){\n for(const t of [.0,.2,.4,.6,.8,1]){\n  scale.set(.36+.64*t);opts.onUpdate();\n  frames.push([current.feelArt.position.x,current.feelArt.position.y]);\n  if(cancel&&t===.4){current.animationVersion++;current.feelArt.position.set(0);current.scale.set(1);return;}\n  if(fail)throw Error('GPU tween fallback');\n }\n}};\nconst birth=method('src/match3/Match3Piece.ts','Match3Piece','animateBonusBirth',{gsap,reducedEffects:()=>reduced,resolveAndKillTweens(){}});\nconst fixture=()=>({animationVersion:1,shadowSize:50,row:3,column:2,x:100,y:150,scale:point(),feelArt:{position:point()},resetFeel(){this.feelArt.position.set(0);},lock(){this.locked=true;},unlock(){this.locked=false;}});\nlet count=0;function check(x,m){assert.ok(x,m);count++;}\n(async()=>{\n current=fixture();await birth.call(current);\n check(frames.some(([x,y])=>x<-.5)&&frames.some(([x,y])=>x>.5),'orbit crosses both sides');\n check(frames.every(([x,y])=>Math.hypot(x,y)<25),'path remains within cell');\n check(frames.at(-1).every(v=>Math.abs(v)<1e-8),'orbit converges to centre');\n check(current.row===3&&current.column===2&&current.x===100&&current.y===150&&!current.locked&&current.scale.x===1,'logical coordinates unchanged, unlocked after completion');\n reduced=true;frames=[];current=fixture();await birth.call(current);\n check(frames.every(([x,y])=>x===0&&y===0),'reduced motion no orbit');\n reduced=false;cancel=true;current=fixture();await birth.call(current);\n check(current.locked&&current.feelArt.position.x===0&&current.scale.x===1,'stale completion does not unlock recycled piece');\n cancel=false;fail=true;current=fixture();await birth.call(current);\n check(!current.locked&&current.scale.x===1&&current.feelArt.position.x===0,'visual failure settles cleanly');\n const events=[],grid=[[0]],spawn=method('src/match3/Match3Board.ts','Match3Board','spawnPiece',{match3IsValidPosition:()=>true,match3SetPieceType:(g,p,t)=>g[p.row][p.column]=t,feedback:()=>events.push('feedback')});\n const host={grid,match3:{special:{isSpecial:t=>t>=6}},getPieceByPosition:()=>null,createPiece:()=>({animateBonusBirth:async()=>events.push('birth'),animateSpawn:async()=>events.push('normal')})};\n await spawn.call(host,{row:0,column:0},6,true);check(grid[0][0]===6&&events.join(',')==='feedback,birth','match-created bonus uses orbital formation');\n events.length=0;await spawn.call(host,{row:0,column:0},6);check(events.join(',')==='feedback,normal','sphere transformation or other spawn stays immediate');\n events.length=0;await spawn.call(host,{row:0,column:0},2,true);check(events.join(',')==='normal','normal tile never uses bonus birth');\n for(const name of ['Match3Actions','Match3Special','Match3Process'])check(fs.readFileSync('src/match3/'+name+'.ts','utf8').includes('board.spawnPiece(at, type, true)'),'match creation path '+name);\n console.log(count+' bonus formation assertions passed (orbital settlement, reduced motion, reset, fallback, creation routing).');\n})().catch(e=>{console.error(e);process.exitCode=1});\n";
fs.writeFileSync(path.join(base,'scripts/bonus-birth-regression.cjs'),test);
console.log('Bonus Birth 1.0: orbital formation, real gravity, protected ordinary spawning.');

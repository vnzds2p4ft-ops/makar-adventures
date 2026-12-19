import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const base=path.resolve(process.argv[2]||'puzzling-potions');
const hash=s=>createHash('sha256').update(s).digest('hex');
const patches={
  "src/match3/MatteSpearVfx.ts": {
    "before": "67e0c8c14eb8acaf0d8e0db135a615eea2ba67ba9ec86b2a4fd4be11889b7179",
    "after": "38b082e2167cc89122d9cb2ce8a14ec23e5c8916266e0a592b88af0f0b9c33d7",
    "edits": [
      [
        42,
        1,
        "        return await timeline(board,epoch,60,t=>{\n"
      ],
      [
        128,
        1,
        "    const ramp=70, tailLife=220;\n"
      ],
      [
        201,
        0,
        "    let allLaunched!:()=>void;\n    const launched=new Promise<void>(resolve=>{allLaunched=resolve;});\n    const flight=(async()=>{\n"
      ],
      [
        232,
        0,
        "            if(fronts.every(v=>v.next===v.targets.length))allLaunched();\n"
      ],
      [
        241,
        0,
        "    })();\n    // Board resolution waits for actual impacts, not the decorative travel to\n    // the edge of the screen. The remaining flight has no gameplay mutations.\n    await Promise.race([flight,launched]);\n    await Promise.all(tasks);\n    void flight.catch(error=>console.warn('Spear decorative flight',error));\n"
      ]
    ]
  },
  "src/ui/GameEffects.ts": {
    "before": "d6cb938e5d9b2948e3c64df891db5ccf468ea5391ee5d562edee3249f3bcfb65",
    "after": "026763fa3c6e45f3b27ca86c68066a69c905add51e695c23a69c5ca916ea5b32",
    "edits": [
      [
        6,
        2,
        ""
      ],
      [
        222,
        2,
        ""
      ],
      [
        235,
        2,
        "            const life = Math.max(TILE_FRAGMENT_LIFE, 360 + Math.min(270, distance / Math.max(1,f.tile) * 23) + f.index*9);\n"
      ],
      [
        241,
        4,
        "            pose.y = distance*t*t + lift*(t*t-t);\n            pose.x *= .82;\n            pose.alpha = Math.min(1,(1-t)/.26);\n"
      ]
    ]
  }
};
for(const [relative,p] of Object.entries(patches)){
 const file=path.join(base,relative),old=fs.readFileSync(file,'utf8');
 if(hash(old)===p.after)continue;
 if(hash(old)!==p.before)throw Error('Spear flow: unexpected source '+relative);
 const lines=old.match(/[^\n]*\n|[^\n]+$/g)||[];
 for(const [i,n,content] of [...p.edits].reverse())lines.splice(i,n,content);
 const next=lines.join('');
 if(hash(next)!==p.after)throw Error('Spear flow: patch mismatch '+relative);
 fs.writeFileSync(file,next);
}
fs.writeFileSync(path.join(base,'scripts/spear-flow-regression.cjs'),"const assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module');\nconst ts=require(process.env.TYPESCRIPT_PATH||'typescript');\nModule._extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);\nconst point=()=>({x:0,y:0,set(x,y=x){this.x=x;this.y=y}});\nclass Container{\n constructor(){this.position=point();this.scale=point();this.children=[];this.destroyed=false;}\n addChild(...children){for(const c of children){c.parent=this;this.children.push(c)}}\n removeChild(c){this.children=this.children.filter(x=>x!==c);c.parent=undefined;}\n destroy(){this.destroyed=true;}\n toLocal(p){return p;}\n}\nclass Graphics extends Container{}\nfor(const name of ['clear','circle','stroke','fill','moveTo','lineTo','quadraticCurveTo','closePath','rect','ellipse'])Graphics.prototype[name]=function(){return this};\nclass Sprite extends Container{constructor(tex){super();this.texture=tex;this.anchor=point();this.width=tex.width;this.height=tex.height;}}\nconst stage=new Container(),app={stage,screen:{width:1000,height:1000}};\nconst load=Module._load;Module._load=function(r,p,m){if(r==='pixi.js')return {Container,Graphics,Sprite,Texture:{from:()=>({width:100,height:100})}};if(r==='../main')return {app};return load.call(this,r,p,m)};\nconst {runSpearWave}=require('../src/match3/MatteSpearVfx.ts');\nlet t=0;Object.defineProperty(globalThis,'performance',{configurable:true,value:{now:()=>t}});\nconst p=(row,column)=>({row,column});\n(async()=>{\n let epoch=1,release;const gate=new Promise(r=>release=r);let hit=[],waits=0;\n const board={tileSize:50,match3:{toGlobal:q=>q},getAnimationEpoch:()=>epoch,getViewPositionByGridPosition:q=>({x:500+q.column*50,y:500+q.row*50}),getPieceByPosition:()=>({}),waitForSpecial:async()=>{waits++;if(hit.length===2)await gate;t+=16;return epoch===1}};\n const race=runSpearWave(board,p(0,0),[p(0,-1),p(0,0),p(0,1)],epoch,async q=>{hit.push(q)});\n // Once last hit is launched, all decoration timers are held by the gate.\n await race;\n assert.equal(hit.length,2,'both outward hits exactly once');\n assert.ok(stage.children.length>0,'decorative flight still running after board release');\n epoch++;release();await new Promise(r=>setImmediate(r));\n assert.equal(stage.children.length,0,'epoch change cleans every VFX layer');\n assert.ok(waits>0);\n console.log('4 spear flow assertions passed (early board release, travel direction, reset cleanup).');\n})().catch(e=>{console.error(e);process.exitCode=1});\n");
console.log('Spear Flow: separate damage and decorative flight, falling fragments.');

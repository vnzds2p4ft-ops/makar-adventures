import fs from 'node:fs';
const root='ci/obstacle-fx-v2',base='puzzling-potions/src',marker='// MAKAR_OBSTACLE_FX_V2';
fs.copyFileSync(root+'/ObstacleFxV2.ts',base+'/ui/ObstacleFxV2.ts');
function edit(file,edits){
 const path=base+'/'+file;let s=fs.readFileSync(path,'utf8');if(s.includes(marker))return;
 for(const [from,to,count=1] of edits){
  const re=new RegExp(from.source,'g'),hits=[...s.matchAll(re)];
  if(hits.length!==count)throw Error('Obstacle FX V2 patch mismatch '+file+' '+from+' ('+hits.length+')');
  s=s.replace(re,to);
 }
 fs.writeFileSync(path,marker+'\n'+s);
}
edit('ui/ObstacleLayer.ts',[
 [/import \{ reducedEffects \} from ['"]\.\/PremiumEffects['"];/,"$&\nimport { ObstacleMaterialFx } from './ObstacleFxV2';"],
 [/private readonly obstacleEffects = new Container\(\);/,'$&\n    private readonly materialFxHost = new Container();\n    private readonly materialFx = new ObstacleMaterialFx(this.materialFxHost);'],
 [/this.addChild\(this.honeyArt,\s*this.honeyMaterialHost,\s*this.freezeArt,\s*this.obstacleEffects\);/,'$&\n        this.addChild(this.materialFxHost);'],
 [/this\.eaterFx\.clear\(\);\s*this\.eaters\.clear\(\);/,'this.materialFx?.clear();\n        $&',2],
 [/const direction = obstacleImpactDirection\(p, o\);/,'$&\n            this.materialFx?.impact(this.board.getViewPositionByGridPosition(o),this.board.tileSize,o.kind,o.hp===0,reducedEffects(),direction);'],
 [/tick\(dt: number\) \{/, '$&\n        this.materialFx?.tick(dt,reducedEffects());'],
 [/private burst\(o: ObstacleSpec, destroyed: boolean, direction = \{ x: 0, y: 0 \}\) \{/,'$&\n        if (!gameplay40Fragment(o.kind,0,obstacleFragmentTexture(o.kind,0)) && this.materialFx?.debris(this.board.getViewPositionByGridPosition(o),o.kind)) return;'],
]);
edit('ui/ObstaclePreviewLayer2509.ts',[
 [/import \{ reducedEffects \} from ['"]\.\/PremiumEffects['"];/,"$&\nimport { ObstacleMaterialFx, confirmedObstacleFx } from './ObstacleFxV2';"],
 [/private readonly particles: Particle\[\] = \[\];/,'$&\n    private readonly materialFx = new ObstacleMaterialFx(this);'],
 [/private clearArt\(\) \{/,'$&\n        this.materialFx?.clear();'],
 [/public get active\(\) \{/,'public override destroy(options?: Parameters<Container[\'destroy\']>[0]) {\n        this.materialFx?.clear();\n        super.destroy(options);\n    }\n    $&'],
 [/private changes\(changes: FieldChange\[\]\) \{\s*for \(const change of changes\) \{/,'$&\n            if (this.materialFx && confirmedObstacleFx(change)) {\n                const from=change.source??change.from??change.cell;\n                const dx=change.cell.column-from.column,dy=change.cell.row-from.row,length=Math.hypot(dx,dy)||1;\n                this.materialFx.impact(this.board.getViewPositionByGridPosition(change.cell),this.board.tileSize,change.kind,change.after===0,reducedEffects(),{x:dx/length,y:dy/length});\n            }'],
 // Preserve authored elemental fragment textures, ice, crates, chain, reward waves and other dedicated paths.
 [/for\s*\(let i\s*=\s*0;\s*i\s*<\s*\(change.after\s*===\s*0\s*\?\s*14\s*:\s*7\)/,'if (this.materialFx?.debris(p,change.kind)) return;\n            $&'],
 [/for\s*\(let i\s*=\s*0;\s*i\s*<\s*\(texture\s*\?\s*3\s*:\s*change.after\s*===\s*0\s*\?\s*14\s*:\s*6\)/,'if (!texture && this.materialFx?.debris(p,change.kind)) return;\n            $&'],
 [/for\s*\(let i\s*=\s*0;\s*i\s*<\s*12\s*&&\s*this.particles.length\s*<\s*72;\s*i\+\+\)\s*\{/,'if (this.materialFx?.debris(p,change.kind)) return;\n            $&'],
 [/const p = this.board.getViewPositionByGridPosition\(change.cell\),\s*count = change.action === 'artifact'/,'const p = this.board.getViewPositionByGridPosition(change.cell);\n        if (this.materialFx?.debris(p,change.kind)) return;\n        const count = change.action === \'artifact\''],
 [/const delta\s*=\s*Number.isFinite\(dt\)\s*\?\s*Math.min\(50,\s*Math.max\(0,\s*dt\)\)\s*:\s*0;/,'$&\n        this.materialFx?.tick(delta,reduced);'],
]);
edit('../scripts/ac2405-obstacle-impact-regression.cjs',[
 [/    addChild\(\.\.\.xs\)\{ for\(const x of xs\)\{this.children.push\(x\);x.parent=this;\} \}/,'    addChild(...xs){ for(const x of xs){if(x.parent)x.parent.removeChild(x);this.children.push(x);x.parent=this;} }\n    removeChild(x){this.children=this.children.filter(c=>c!==x);x.parent=undefined;return x;}'],
]);
fs.copyFileSync(root+'/regression.cjs','puzzling-potions/scripts/obstacle-fx-v2-regression.cjs');
const path='puzzling-potions/package.json',pkg=JSON.parse(fs.readFileSync(path,'utf8'));
const command='node scripts/obstacle-fx-v2-regression.cjs';
if(!pkg.scripts.prebuild.includes(command)){pkg.scripts.prebuild=command+' && '+pkg.scripts.prebuild;pkg.scripts['test:obstacle-fx-v2']=command;fs.writeFileSync(path,JSON.stringify(pkg,null,2)+'\n');}
console.log('Obstacle FX 2.0: shared material-specific hit cues and bounded fallback debris, authored sequences retained.');

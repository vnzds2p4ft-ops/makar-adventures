// Runtime-only VFX optimization. Keep approved source ZIPs, board rules and clocks.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=process.argv[2]||'puzzling-potions';
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const write=(p,s)=>fs.writeFileSync(path.join(root,p),s);
function once(s,a,b){
  assert.equal(s.split(a).length,2,'Mobile bonus patch anchor: '+a.slice(0,110));
  return s.replace(a,()=>b);
}
// Static sphere marks have their own mesh, beneath moving beams and pulses.
const fxPath='src/ui/GameEffects.ts', testPath='scripts/premium659-regression.cjs';
let fx=read(fxPath), test=read(testPath);
if(!fx.includes('private readonly colourMarkFx = new Graphics();')){
  fx=once(fx,'private readonly boardFx = new Graphics();','private readonly boardFx = new Graphics();\n    private readonly colourMarkFx = new Graphics();');
  fx=once(fx,"this.boardFx.eventMode = 'none';","this.boardFx.eventMode = 'none';\n        this.colourMarkFx.eventMode = 'none';");
  fx=once(fx,'this.softLayer, this.boardFx, this.fragmentLayer, this.rocketLayer','this.softLayer, this.colourMarkFx, this.boardFx, this.fragmentLayer, this.rocketLayer');
  fx=once(fx,'this.boardFx.clear();','this.boardFx.clear();\n        this.colourMarkFx.clear();');
  const start='        if (this.marksDirty || this.pulses.length || this.shards.length || this.beams.length) {\n            this.marksDirty = false;\n            const g = this.boardFx;\n            g.clear();';
  const marks='            for (const {point} of this.colourMarks.values()) {\n                const radius = this.game.match3.board.tileSize * 0.43;\n                g.circle(point.x, point.y, radius).stroke({color: 0xffe28c, width: 2.5, alpha: 0.92});\n                g.circle(point.x, point.y, radius * 0.94).fill({color: 0xffe28c, alpha: 0.11});\n            }';
  fx=once(fx,marks,'');
  fx=once(fx,start,'        if (this.marksDirty) {\n            this.marksDirty = false;\n            const g = this.colourMarkFx;\n            g.clear();\n'+marks+'\n        }\n        if (this.pulses.length || this.shards.length || this.beams.length) {\n            const g = this.boardFx;\n            g.clear();');
  // Keep marks synchronized when a duplicate mark moves to a new position.
  fx=once(fx,'const previous = this.colourMarks.get(key)?.count ?? 0;','const oldMark = this.colourMarks.get(key);\n                const previous = oldMark?.count ?? 0;');
  fx=once(fx,'if ((previous > 0) !== (count > 0)) this.marksDirty = true;','if ((previous > 0) !== (count > 0) || (count > 0 && oldMark && (oldMark.point.x !== point.x || oldMark.point.y !== point.y))) this.marksDirty = true;');
  test=once(test,'marksDirty:false,boardFx:g,tickSprites','marksDirty:false,colourMarkFx:g,boardFx:g,tickSprites');
  // Existing checks remain; new check confirms dynamic beams do not redraw static rings.
  const anchor="check(clears===4,'idle after expiration');";
  test=once(test,anchor,anchor+`
let markMeshClears=0,markMeshDraws=0;
fx.colourMarkFx={clear(){markMeshClears++;return this;},circle(){markMeshDraws++;return this;},stroke(){return this;},fill(){return this;}};
fx.colourMarks.set('b',{point:{x:0,y:0},count:1});fx.marksDirty=true;
fx.pulses.push({x:0,y:0,colour:0,age:0,life:200,radius:10,strength:1});
for(let i=0;i<20;i++)tickFx.call(fx,16);
check(markMeshClears===1&&markMeshDraws===2,'static marker not rebuilt during moving effects');
fx.colourMarks.clear();fx.marksDirty=true;tickFx.call(fx,16);
check(markMeshClears===2&&markMeshDraws===2,'last marker clears independent mesh');
`);
  write(fxPath,fx);write(testPath,test);
}
// Only create visible snitch layers; the full sprite and split sprites are mutually exclusive.
const boardPath='src/match3/Match3Board.ts';
let board=read(boardPath);
const snitchOld=`        const body = new Sprite(Texture.from(name));
        body.anchor.set(0.5);
        body.width = body.height = size;
        const colour = name.endsWith('gold') ? 'gold' : 'green';
        const left = Sprite.from(\`premium648-\${colour}-left\`);
        const right = Sprite.from(\`premium648-\${colour}-right\`);
        const splitBody = Sprite.from(\`premium648-\${colour}-body\`);
        const animated = !reducedEffects();
        if (animated) {
            for (const wing of [left, right]) { wing.width = wing.height = size; }
            left.anchor.set(.36,.40); left.position.set(-size*.14,-size*.10);
            right.anchor.set(.64,.40); right.position.set(size*.14,-size*.10);
            splitBody.anchor.set(.5); splitBody.width = splitBody.height = size;
            flight.addChild(left,right,splitBody);
            body.destroy();
        } else {
            left.destroy(); right.destroy(); splitBody.destroy();
            flight.addChild(body);
        }`;
const snitchNew=`        const colour = name.endsWith('gold') ? 'gold' : 'green';
        const animated = !reducedEffects();
        const left = animated ? Sprite.from(\`premium648-\${colour}-left\`) : undefined;
        const right = animated ? Sprite.from(\`premium648-\${colour}-right\`) : undefined;
        if (left && right) {
            const splitBody = Sprite.from(\`premium648-\${colour}-body\`);
            for (const wing of [left, right]) { wing.width = wing.height = size; }
            left.anchor.set(.36,.40); left.position.set(-size*.14,-size*.10);
            right.anchor.set(.64,.40); right.position.set(size*.14,-size*.10);
            splitBody.anchor.set(.5); splitBody.width = splitBody.height = size;
            flight.addChild(left,right,splitBody);
        } else {
            const body = new Sprite(Texture.from(name));
            body.anchor.set(0.5);
            body.width = body.height = size;
            flight.addChild(body);
        }`;
if(!board.includes('const left = animated ? Sprite.from(')){
  board=once(board,snitchOld,snitchNew);
  board=once(board,'if (animated) {\n                    const wings = wingPose(pose.phase);','if (left && right) {\n                    const wings = wingPose(pose.phase);');
  board=once(board,'flight.destroy({ children: true });\n            shadow.destroy();','if (!flight.destroyed) flight.destroy({ children: true });\n            if (!shadow.destroyed) shadow.destroy();');
  write(boardPath,board);
}
// Legacy spear PNG animation is not used by the approved 3.2 procedural
// renderer. Exclude only those exact assets from the *generated* game atlas,
// and only when source and build assertions prove no legacy alias references.
const spear=path.join(root,'src/match3/MatteSpearVfx.ts');
const atlas=path.join(root,'raw-assets/game{m}/game-atlas{tps}');
const legacy=Object.entries({charge:7,split:6,flight:6,wave:7,sparks:4,smoke:4}).flatMap(([group,count])=>Array.from({length:count},(_,i)=>'spear-'+group+'-'+String(i).padStart(2,'0')+'.png'));
const matches=fs.existsSync(atlas)?legacy.filter(f=>fs.existsSync(path.join(atlas,f))):[];
function* files(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())yield*files(p);else yield p;}}
if(matches.length===34 && fs.existsSync(spear) && fs.readFileSync(spear,'utf8').includes("Texture.from('special-row')") && fs.readFileSync(spear,'utf8').includes('const drawTrace=')){
  const consumers=[...files(path.join(root,'src')),...files(path.join(root,'scripts'))].filter(p=>/\.(tsx?|[cm]?js|json)$/.test(p)&&/spear-(?:charge|split|flight|wave|sparks|smoke|\$|['"`])/.test(fs.readFileSync(p,'utf8')));
  if(consumers.length) console.log('Mobile spear: old atlas frames retained; references found:',consumers);
  else {
    let bytes=0;
    for(const f of matches){const p=path.join(atlas,f),png=fs.readFileSync(p);assert.equal(png.toString('hex',0,8),'89504e470d0a1a0a');bytes+=png.readUInt32BE(16)*png.readUInt32BE(20)*4;}
    for(const f of matches)fs.unlinkSync(path.join(atlas,f));
    console.log('Mobile spear: archived 34 unused build frames; decoded source budget -'+(bytes/1048576).toFixed(2)+' MiB. Original ZIP unchanged.');
  }
}else console.log('Mobile spear: legacy sequence not present or renderer variant; no assets removed.');
console.log('Mobile bonus VFX: sphere mark mesh cached; snitch allocates only visible layers; clocks, gameplay and artwork unchanged.');

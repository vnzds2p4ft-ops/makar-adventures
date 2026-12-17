// J.13 approved background and partial HUD: runtime-only texture overlay.
// No gameplay or service configuration changes. Preserves existing sprite sizes.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const sprites=path.join(path.dirname(fileURLToPath(import.meta.url)),'atlantis-j13');
const review=process.argv[2] || 'puzzling-potions/public/atlantis-j-review';
const overlay=JSON.parse(fs.readFileSync(path.join(sprites,'manifest.json'),'utf8'));
const layoutPath=path.join(review,'layout.json'), rendererPath=path.join(review,'atlantis-home.mjs');
const layout=JSON.parse(fs.readFileSync(layoutPath,'utf8'));
const assets=path.join(review,'assets'), records=Object.entries(overlay.resources);
const sha=b=>createHash('sha256').update(b).digest('hex');
const dims=b=>{assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');return [b.readUInt32BE(16),b.readUInt32BE(20)]};
assert.equal(overlay.format,1);assert.equal(records.length,17);assert.equal(layout.assets.length,86);
assert.equal(records.filter(([,s])=>s.new).length,3);
const ready=records.map(([a,s])=>{
 assert.ok(!a.startsWith('/')&&!a.split('/').includes('..')&&!a.includes('\\'),a);
 const b=fs.readFileSync(path.join(sprites,a));assert.equal(sha(b),s.sha256,a);
 assert.deepEqual(dims(b),s.size,a);assert.equal(b[25],6,a);
 if(s.new){assert.ok(!layout.assets.includes(a),a);}
 else{assert.ok(layout.assets.includes(a),a);assert.deepEqual(dims(fs.readFileSync(path.join(assets,a))),s.size,'Existing runtime sprite geometry changed: '+a);}
 return [a,s,b];
});
let renderer=fs.readFileSync(rendererPath,'utf8');
function once(a,b){assert.equal(renderer.split(a).length,2,'Renderer marker: '+a.slice(0,80));renderer=renderer.replace(a,b);}
once(' drawEntry(ctx,manifest.environment[6],-sideShift);drawEntry(ctx,manifest.environment[7],sideShift);ctx.restore();',` // J.13: three original separate scenery decorations at marked coordinates.
 const decor=manifest.decorations;
 drawEntry(ctx,decor.rightLeaves,sideShift);
 contactShade(decor.starRock.x+decor.starRock.width/2,decor.starRock.y+decor.starRock.height-4,decor.starRock.width*.46,7,.20,'5,48,58');
 drawEntry(ctx,decor.starRock);
 const cx=bottomStar.x+bottomStar.width/2,cy=bottomStar.y+bottomStar.height/2;
 contactShade(cx,cy+8,21,5,.40,'40,25,18');
 ctx.save();ctx.translate(cx,cy);ctx.rotate(bottomStar.rotation);ctx.translate(-cx,-cy);drawEntry(ctx,bottomStar);ctx.restore();
 contactShade(decor.spiralStone.x+decor.spiralStone.width/2,decor.spiralStone.y+decor.spiralStone.height-4,decor.spiralStone.width*.40,8,.22,'5,48,58');
 drawEntry(ctx,manifest.environment[7],sideShift);
 drawEntry(ctx,decor.spiralStone);
 ctx.save();ctx.beginPath();ctx.rect(658+sideShift,decor.spiralStone.y-64,709,decor.spiralStone.height+90);ctx.clip();drawEntry(ctx,manifest.environment[7],sideShift);ctx.restore();
 drawEntry(ctx,manifest.environment[6],-sideShift);ctx.restore();`);
const start=renderer.indexOf(' // J.11.7: the embedded rock shares');
const end=renderer.indexOf(' for(const e of manifest.environment.slice(8))',start);
assert.ok(start>=0&&end>start);renderer=renderer.slice(0,start)+renderer.slice(end);
layout.decorations=overlay.decorations;
for(const entry of Object.values(overlay.decorations)){const s=overlay.resources[entry.asset];assert.ok(s?.new);assert.deepEqual(entry.source_crop,[0,0,...s.size]);}
const star=layout.foreground.find(e=>e.component==='starfish');assert.ok(star);
assert.equal(star.asset,overlay.starfish.asset);
Object.assign(star,overlay.starfish);
for(const [asset,s,b] of ready){
 const dst=path.join(assets,asset);fs.mkdirSync(path.dirname(dst),{recursive:true});
 const t=dst+'.j13tmp';fs.writeFileSync(t,b);fs.renameSync(t,dst);
 if(s.new)layout.assets.push(asset);
}
assert.equal(layout.assets.length,89);
layout.notes=Array.isArray(layout.notes)?[...layout.notes,'J.13 approved background and HUD through #51']:String(layout.notes)+' / J.13 approved background and HUD through #51';
fs.writeFileSync(layoutPath,JSON.stringify(layout,null,2)+'\n');
fs.writeFileSync(rendererPath,renderer);
const mobileInfoPath=path.join(review,'mobile-optimization.json');
const mobileInfo=JSON.parse(fs.readFileSync(mobileInfoPath,'utf8'));
mobileInfo.review_decoded_rgba_bytes=layout.assets.reduce((sum,a)=>{const [w,h]=dims(fs.readFileSync(path.join(assets,a)));return sum+w*h*4},0);
mobileInfo.asset_count=layout.assets.length;
mobileInfo.quality+=' / J.13 approved background, three decorations and HUD #43, #45–51';
fs.writeFileSync(mobileInfoPath,JSON.stringify(mobileInfo,null,2)+'\n');
console.log('Atlantis J.13: applied '+records.length+' approved optimized PNGs, '+layout.assets.length+' total; decoded RGBA estimate '+(mobileInfo.review_decoded_rgba_bytes/1048576).toFixed(2)+' MiB.');

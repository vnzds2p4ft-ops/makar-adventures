import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=process.argv[2]||'puzzling-potions';
const dir=path.join(root,'public/atlantis-j-review');
const file=path.join(dir,'atlantis-home.mjs');
let source=fs.readFileSync(file,'utf8');
function edit(a,b){assert.equal(source.split(a).length,2,'Home performance anchor: '+a.slice(0,90));source=source.replace(a,()=>b);}
if(!source.includes('const ownedCanvases=new Set();')){
 edit(' const images=new Map();',` const images=new Map();
 // The shared DOM dock already owns these assets. Keep any artwork that is
 // also referenced by the scene; standalone review continues to load all.
 const navAssets=new Set(manifest.navigation.flat().map(e=>e.asset));
 const sceneAssets=new Set();
 const register=value=>{if(typeof value==='string')sceneAssets.add(value);else if(Array.isArray(value))value.forEach(register);else if(value&&typeof value==='object')Object.values(value).forEach(register);};
 for(const [name,value] of Object.entries(manifest))if(name!=='assets'&&name!=='navigation')register(value);
 const requestedAssets=externalDock?manifest.assets.filter(p=>!navAssets.has(p)||sceneAssets.has(p)):manifest.assets;
 const ownedCanvases=new Set();
 const allocate=(w,h)=>{const c=canvasContext(w,h);ownedCanvases.add(c.canvas);return c;};
 const release=c=>{if(ownedCanvases.delete(c)){c.width=1;c.height=1;}};
`);
 edit('for(let i=0;i<manifest.assets.length;i+=5)await Promise.all(manifest.assets.slice(i,i+5)', 'for(let i=0;i<requestedAssets.length;i+=5)await Promise.all(requestedAssets.slice(i,i+5)');
 // All private backing stores are associated with this Home instance.
 const start=source.indexOf(' const pz=manifest.puzzle'),end=source.indexOf(' function destroy()');
 assert.ok(start>0&&end>start);
 source=source.slice(0,start)+source.slice(start,end).replaceAll('canvasContext(','allocate(')+source.slice(end);
 edit(',palace=allocate(pw,ph)',''); // legacy unused duplicate of the palace, no longer sampled
 edit(' drawEntry(palace,ePalace,-px,-py);','');
 assert.ok(!source.includes('palace.canvas'),'palace is still used');
 edit(' archShadow.putImageData(shadowImage,0,0);',' archShadow.putImageData(shadowImage,0,0);release(archMask.canvas);');
 edit('warped.drawImage(coverage.canvas,0,0);warped.restore();','warped.drawImage(coverage.canvas,0,0);warped.restore();release(coverage.canvas);');
 edit('function destroy(){disposed=true;cancelAnimationFrame(raf);images.clear();canvas.width=1;canvas.height=1;}',
      'function destroy(){if(disposed)return;disposed=true;cancelAnimationFrame(raf);animation=null;images.clear();for(const c of ownedCanvases)release(c);playLighting.clear();hudCaches.clear();canvas.width=1;canvas.height=1;}');
 fs.writeFileSync(file,source);
}
const manifest=JSON.parse(fs.readFileSync(path.join(dir,'layout.json'),'utf8'));
const nav=new Set(manifest.navigation.flat().map(e=>e.asset));
const used=new Set();const visit=v=>{if(typeof v==='string')used.add(v);else if(Array.isArray(v))v.forEach(visit);else if(v&&typeof v==='object')Object.values(v).forEach(visit);};
for(const [k,v] of Object.entries(manifest))if(k!=='assets'&&k!=='navigation')visit(v);
const skipped=manifest.assets.filter(p=>nav.has(p)&&!used.has(p));
let bytes=0;for(const p of skipped){const b=fs.readFileSync(path.join(dir,'assets',p));assert.equal(b.toString('ascii',1,4),'PNG');bytes+=b.readUInt32BE(16)*b.readUInt32BE(20)*4;}
assert.ok(skipped.length>0);
console.log('Home performance V1: shared dock skips '+skipped.length+' redundant PNGs ('+(bytes/1048576).toFixed(2)+' MiB decoded RGBA estimate); unused and disposed canvases released. No texture changes.');

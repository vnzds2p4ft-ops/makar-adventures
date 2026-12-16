// Atlantis J staged integration. Run after the legacy build overlays.
// Run from repository root with all six small package parts. Default mode is read-only.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const repo=process.cwd();
const archives=Array.from({length:6},(_,i)=>path.join(repo,'makar-atlantis-j-small-'+String(i+1).padStart(2,'0')+'.zip'));
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'makar-atlantis-j-'));
const apply=process.argv.includes('--apply-on-build-checkout');
const root=path.join(repo,'puzzling-potions');
const sha=b=>createHash('sha256').update(b).digest('hex');
try{
  const seen=new Set();
  for(const archive of archives){
    assert.ok(fs.existsSync(archive),'Missing package part '+path.basename(archive));
    execFileSync('unzip',['-tq',archive],{stdio:'inherit'});
    const entries=execFileSync('unzip',['-Z1',archive],{encoding:'utf8'}).trim().split(/\r?\n/);
    for(const entry of entries){
      assert.ok(entry.startsWith('atlantis-j-integration/')&&!entry.split('/').includes('..')&&!entry.includes('\\'),'Unexpected archive entry '+entry);
      assert.ok(!seen.has(entry),'Duplicate package entry '+entry);seen.add(entry);
    }
    execFileSync('unzip',['-oq',archive,'-d',tmp],{stdio:'inherit'});
  }
  const dir=path.join(tmp,'atlantis-j-integration');
  const manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
  assert.equal(manifest.format,1);
  for(const [name,hash] of Object.entries(manifest.files)){
    assert.ok(seen.has('atlantis-j-integration/'+name),'Missing '+name);
    assert.equal(sha(fs.readFileSync(path.join(dir,name))),hash,'Asset checksum mismatch: '+name);
  }
  const layout=JSON.parse(fs.readFileSync(path.join(dir,'runtime/layout.json'),'utf8'));
  assert.equal(layout.assets.length,89);assert.equal(layout.puzzle.mask_paths.length,25);
  for(const name of layout.assets)assert.ok(manifest.files['runtime/assets/'+name],'Missing layout asset '+name);
  console.log('Atlantis package validated:',Object.keys(manifest.files).length,'hashed files;',layout.assets.length,'Home assets.');
  console.log('Original Home RGBA upper estimate:',Math.round(manifest.home_decoded_rgba_bytes_upper_estimate/1048576),'MiB; no activation before mobile optimization.');
  if(!apply){console.log('Read-only preflight complete; no game files changed.');}
  else{
    assert.ok(fs.existsSync(path.join(root,'src/ui/GoldenReferenceHome.ts')),'Run existing archive and CI overlay chain first.');
    assert.ok(fs.existsSync(path.join(root,'src/match3/MatteSpearVfx.ts')),'Preserve the existing spear installation first.');
    // Campaign already has exactly four colors. Do not change mode IDs, goals,
    // saved attempts, special registrations or any Match3 logic.
    const config=fs.readFileSync(path.join(root,'src/match3/Match3Config.ts'),'utf8');
    assert.match(config,/campaignTileNames\s*=\s*\['piece-dragon',\s*'piece-frog',\s*'piece-newt',\s*'piece-snake'\]/,'Existing four campaign colors');
    const pieceManifest=JSON.parse(fs.readFileSync(path.join(dir,'pieces/piece_manifest.json'),'utf8'));
    const atlas=path.join(root,'raw-assets/game{m}/game-atlas{tps}');
    const expected={diamond:'piece-frog',strawberry:'piece-dragon',leaf:'piece-newt',banana:'piece-snake'};
    const writes=[];
    for(const [name,id] of Object.entries(expected)){
      const spec=pieceManifest[name];assert.equal(spec.texture,id);
      const bytes=fs.readFileSync(path.join(dir,'pieces/assets/pieces',id+'.png'));
      assert.equal(sha(bytes),spec.runtime_sha256);
      assert.equal(bytes.readUInt32BE(16),224);assert.equal(bytes.readUInt32BE(20),224);
      assert.equal(bytes[25],6);
      writes.push([id+'.png',bytes]);
      assert.equal(spec.fragments.length,name==='diamond'?0:5);
      for(const [i,fragment] of spec.fragments.entries()){
        const b=fs.readFileSync(path.join(dir,'pieces',fragment));
        assert.equal(b.readUInt32BE(16),256);assert.equal(b.readUInt32BE(20),256);assert.equal(b[25],6);
        writes.push([id+'-fragment-'+i+'.png',b]);
      }
    }
    for(const [name] of writes)assert.ok(fs.existsSync(path.join(atlas,name)),'Missing existing texture '+name);
    for(const [name,b] of writes)fs.writeFileSync(path.join(atlas,name),b);
    console.log('Atlantis J: four approved pieces and fifteen fragments installed. Existing diamond debris retained pending approval.');
    execFileSync(process.execPath,[path.join(dir,'supertools-v1/install.mjs'),root],{stdio:'inherit'});
    // Stage only a review endpoint, not the production HomeScreen.
    const review=path.join(root,'public','atlantis-j-review');
    fs.cpSync(path.join(dir,'runtime'),review,{recursive:true});
    // Optimize only the derivative preview. Original source archives remain immutable.
    const deps=path.join(tmp,'python-deps');
    let env=process.env;
    try{execFileSync('python3',['-c','from PIL import Image'],{stdio:'ignore'});}
    catch{
      execFileSync('python3',['-m','pip','install','--disable-pip-version-check','--only-binary=:all:','--target',deps,'Pillow==11.3.0'],{stdio:'inherit'});
      env={...process.env,PYTHONPATH:deps};
    }
    execFileSync('python3',[path.join(repo,'ci/atlantis-j-mobile.py'),review],{stdio:'inherit',env});
    const font=path.join(root,'public','fonts','makar-ultra-puffy22.woff2');
    assert.ok(fs.existsSync(font),'Existing approved font must be generated by the existing build chain.');
    fs.mkdirSync(path.join(review,'fonts'),{recursive:true});
    fs.copyFileSync(font,path.join(review,'fonts','makar-ultra-puffy22.woff2'));
    console.log('Staged pieces, supertools and isolated Home preview. Full build/regression and iPhone review still required. Build and device verification required.');
  }
}finally{fs.rmSync(tmp,{recursive:true,force:true});}

// Final, mandatory overlay after all legacy installers. Never silently fall back to old artwork.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),base=path.resolve(here,'../../puzzling-potions');
const manifest=JSON.parse(fs.readFileSync(path.join(here,'manifest.json'),'utf8'));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
if(manifest.release!=='AC.19.1'||!manifest.parts.length||!manifest.files.length)throw Error('Wrong Adventure Crafted release');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'makar-ac19-')),archive=path.join(tmp,'adventure-crafted.zip');
try {
 const fd=fs.openSync(archive,'w'),hash=createHash('sha256');let size=0;
 try { for(const item of manifest.parts){
  if(!/^part-\d{3}\.bin$/.test(item.name))throw Error('Invalid package part');
  const bytes=fs.readFileSync(path.join(here,item.name));
  if(bytes.length!==item.bytes||digest(bytes)!==item.sha256)throw Error('Damaged Adventure Crafted asset part: '+item.name);
  fs.writeFileSync(fd,bytes);hash.update(bytes);size+=bytes.length;
 } } finally { fs.closeSync(fd); }
 if(size!==manifest.archiveBytes||hash.digest('hex')!==manifest.archiveSha256)throw Error('Wrong Adventure Crafted archive checksum');
 const expected=new Set(manifest.files.map(f=>f.name));
 const list=execFileSync('unzip',['-Z1',archive],{encoding:'utf8'}).trimEnd().split('\n');
 if(list.length!==expected.size||list.some(n=>!expected.has(n)||path.isAbsolute(n)||n.split('/').includes('..')))throw Error('Unexpected overlay entries');
 execFileSync('unzip',['-tq',archive],{stdio:'inherit'});
 execFileSync('unzip',['-oq',archive,'-d',base],{stdio:'inherit'});
 for(const f of manifest.files)if(digest(fs.readFileSync(path.join(base,f.name)))!==f.sha256)throw Error('Overlay extraction mismatch: '+f.name);
 console.log('Adventure Crafted '+manifest.release+': '+manifest.files.length+' verified files installed AFTER legacy installers.');
} finally {fs.rmSync(tmp,{recursive:true,force:true});}

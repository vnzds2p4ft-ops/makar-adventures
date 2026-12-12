// Ultra Puffy 2.2 — exact original contour generator, preserve Sapphire fallback.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const root='puzzling-potions',dest=path.join(root,'public','fonts');
const source=gunzipSync(Buffer.from(fs.readFileSync(new URL('./makar-ultra-puffy22.py.gz.b64',import.meta.url),'utf8').trim(),'base64'));
assert.equal(createHash('sha256').update(source).digest('hex'),'b6782f03843399fe7a02b3010600c1ed41ee63c3baefdddfea4c36d2db2d77e7','Exact approved prototype source');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'makar-puffy-'));
try{
 const deps=path.join(tmp,'deps'),script=path.join(tmp,'font.py');
 fs.writeFileSync(script,source);
 execFileSync('python3',['-m','pip','install','--disable-pip-version-check','--only-binary=:all:','--target',deps,'fonttools==4.63.0','shapely==2.1.2','brotli==1.2.0','numpy==2.3.5'],{stdio:'inherit'});
 const env={...process.env,PYTHONPATH:deps};
 execFileSync('python3',[script,tmp],{stdio:'inherit',env});
 execFileSync('python3',['-c',[
   'from fontTools.ttLib import TTFont',
   'import sys',
   'f=TTFont(sys.argv[1]); assert len(f.getBestCmap())==245',
   'f.flavor="woff2"; f.save(sys.argv[2])',
   'g=TTFont(sys.argv[2]); assert g.getBestCmap()==f.getBestCmap()',
   'assert g["name"].getDebugName(1)=="Makar Adventure Ultra Puffy"'
 ].join('\n'),path.join(tmp,'adventure22.ttf'),path.join(dest,'makar-ultra-puffy22.woff2')],{stdio:'inherit',env});
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
const family='Makar Adventure Ultra Puffy';
const css=path.join(dest,'makar-rounded.css');
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);}
const oldFamily='Makar Sapphire Soft';
function prefer(s){return s.replaceAll('Makar Sapphire Soft,','Makar Adventure Ultra Puffy, Makar Sapphire Soft,').replaceAll('"Makar Sapphire Soft",','"Makar Adventure Ultra Puffy","Makar Sapphire Soft",').replaceAll("'Makar Sapphire Soft',","'Makar Adventure Ultra Puffy','Makar Sapphire Soft',");}
for(const file of walk(path.join(root,'src')).filter(p=>p.endsWith('.ts'))){
 let s=prefer(fs.readFileSync(file,'utf8'));
 if(file.endsWith('/main.ts')){
   const marker='await document.fonts.load(\'900 20px "Makar Sapphire Soft"\'';
   assert.ok(s.includes(marker),'Existing font load hook');
   s=s.replace(marker,'await document.fonts.load(\'900 20px "Makar Adventure Ultra Puffy"\', \'ABCDEFGHIJKLMNOPQRSTUVWXYZ Русский Українська Ąę Łł Äö Éç Ñã 0123456789\').catch(()=>[]);\n            '+marker);
 }
 fs.writeFileSync(file,s);
}
for(const file of [path.join(root,'index.html'),...walk(path.join(root,'public')).filter(p=>/\.(html|css)$/.test(p))]){
 fs.writeFileSync(file,prefer(fs.readFileSync(file,'utf8')));
}
fs.writeFileSync(css,'@font-face{font-family:"'+family+'";font-style:normal;font-weight:900;font-display:swap;src:url("./makar-ultra-puffy22.woff2") format("woff2");}\n'+fs.readFileSync(css,'utf8'));
// Keep original role sizes, layout and body styles. Use Pixi's existing outline/shadow
// interface, with a deeper shadow for display titles and light depth on buttons.
const typography=path.join(root,'src/ui/GameTypography.ts');
let t=fs.readFileSync(typography,'utf8');
const mark='const width = role === "badge" ? 1.6 : role === "hint" ? 1.5 : Math.max(2, Math.min(3.6, size * .09));';
assert.equal(t.split(mark).length,2);
t=t.replace(mark,'const width = role === "badge" ? 1.6 : role === "hint" ? 1.5 : Math.max(1.5, Math.min(3.2, size * .075));');
const shadow='distance: role === "badge" ? .8 : Math.max(1, size * .045), blur: .35';
assert.equal(t.split(shadow).length,2);
t=t.replace(shadow,'distance: role === "badge" ? .8 : Math.max(1, size * (role === "heading" ? .085 : .055)), blur: .5');
fs.writeFileSync(typography,t);
const style=fs.readFileSync(new URL('./ultra-puffy22.css.txt',import.meta.url),'utf8');
fs.appendFileSync(path.join(root,'public','premium-type.css'),'\n'+style);
fs.copyFileSync(new URL('./ultra-puffy22-preview.html.txt',import.meta.url),path.join(root,'public','font-preview.html'));
const font=fs.readFileSync(path.join(dest,'makar-ultra-puffy22.woff2'));
assert.equal(font.toString('ascii',0,4),'wOF2');assert.equal(font.readUInt32BE(8),font.length);
assert.ok(fs.readFileSync(typography,'utf8').includes('Makar Adventure Ultra Puffy, Makar Sapphire Soft'));
assert.ok(fs.readFileSync(css,'utf8').includes('makar-ultra-puffy22.woff2'));
console.log('Ultra Puffy 2.2: 245 codepoints, exact prototype source, existing fallback, CSS volume and Pixi shadow.');

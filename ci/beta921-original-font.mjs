// BETA 9.2.1 — original Sapphire Soft font, generated reproducibly from custom stroke outlines.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const root='puzzling-potions';
const dest=path.join(root,'public','fonts');
const source=gunzipSync(Buffer.from(fs.readFileSync(new URL('./makar-sapphire-source.py.gz.b64',import.meta.url),'utf8').trim(),'base64'));
assert.equal(createHash('sha256').update(source).digest('hex'),'e1607bbdb5308266740b0a0c9f42fa3d93d36ca97e714b34b585cbbbd6077c34','Original font source checksum');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'makar-original-font-'));
try {
    const deps=path.join(tmp,'deps'),script=path.join(tmp,'font.py');
    fs.writeFileSync(script,source);
    execFileSync('python3',['-m','pip','install','--disable-pip-version-check','--only-binary=:all:','--target',deps,'fonttools==4.63.0','shapely==2.1.2','brotli==1.2.0'],{stdio:'inherit'});
    execFileSync('python3',[script,dest],{stdio:'inherit',env:{...process.env,PYTHONPATH:deps}});
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
const css=path.join(dest,'makar-rounded.css');
const original=fs.readFileSync(css,'utf8');
fs.writeFileSync(css,'@font-face { font-family: "Makar Sapphire Soft"; font-style: normal; font-weight: 900; font-display: swap; src: url("./makar-sapphire-soft.woff2") format("woff2"), url("./makar-sapphire-soft.woff") format("woff"); }\n'+original+'\nbody,button,input,select,textarea{font-family:"Makar Sapphire Soft","M PLUS Rounded 1c",system-ui,sans-serif;}\n');
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);}
for(const file of walk(path.join(root,'src')).filter(p=>p.endsWith('.ts'))){
    let s=fs.readFileSync(file,'utf8');
    s=s.replaceAll('M PLUS Rounded 1c,','Makar Sapphire Soft, M PLUS Rounded 1c,');
    s=s.replace(/fontFamily:\s*(['"])(Arial[^'"\n]*|system-ui[^'"\n]*)\1/g,(_,q,f)=>'fontFamily: '+q+'Makar Sapphire Soft, M PLUS Rounded 1c, '+f+q);
    if(file.endsWith('/main.ts')){
       const marker='await document.fonts.load(\'900 20px "M PLUS Rounded 1c"\'';
       assert.ok(s.includes(marker),'Original font loading hook');
       s=s.replace(marker,'await document.fonts.load(\'900 20px "Makar Sapphire Soft"\', \'ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz Русский Українська 0123456789\');\n            '+marker);
    }
    fs.writeFileSync(file,s);
}
for(const file of [path.join(root,'index.html'),...walk(path.join(root,'public')).filter(p=>/\.(html|css)$/.test(p)&&p!==css)]){
    const s=fs.readFileSync(file,'utf8').replaceAll('"M PLUS Rounded 1c",','"Makar Sapphire Soft","M PLUS Rounded 1c",').replaceAll("'M PLUS Rounded 1c',","'Makar Sapphire Soft','M PLUS Rounded 1c',");
    fs.writeFileSync(file,s);
}
// Sapphire window ink intentionally changed from old purple to approved blue in 9.0.
// Retain the original readable text and layout checks, updating the intentional palette expectation.
const legacy=path.join(root,'scripts','premium658-regression.cjs');
const ls=fs.readFileSync(legacy,'utf8');
assert.ok(ls.includes('normal.fill===0x42234f&&normal.lineHeight>=size'));
fs.writeFileSync(legacy,ls.replace('normal.fill===0x42234f&&normal.lineHeight>=size','normal.fill===0x102452&&normal.lineHeight>=size'));
fs.writeFileSync(path.join(root,'scripts','sapphire-original-font-regression.cjs'),[
"const assert=require('node:assert/strict'),fs=require('node:fs');",
"const font=fs.readFileSync('public/fonts/makar-sapphire-soft.woff2');",
"assert.equal(font.toString('ascii',0,4),'wOF2');assert.equal(font.readUInt32BE(8),font.length);",
"const css=fs.readFileSync('public/fonts/makar-rounded.css','utf8');assert.ok(css.includes('Makar Sapphire Soft')&&css.includes('makar-sapphire-soft.woff2')&&css.includes('M PLUS Rounded 1c'));",
"const typography=fs.readFileSync('src/ui/GameTypography.ts','utf8');assert.ok(typography.includes('Makar Sapphire Soft, M PLUS Rounded 1c'));",
"console.log('Original Sapphire Soft font headers, family integration and fallback verified (glyph coverage checked by generator).');"
].join('\n'));
console.log('BETA 9.2.1: original Makar Sapphire Soft 1.0, 351 Unicode codepoints');

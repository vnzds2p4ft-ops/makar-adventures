// BETA 8.2: bold multilingual typography and approved HUD spacing corrections.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
const root='puzzling-potions';
const font='M PLUS Rounded 1c';
const family=font+', Arial Rounded MT Bold, Arial Black, system-ui, sans-serif';
const subsets=['latin','latin-ext','cyrillic','cyrillic-ext'];
const version='5.2.10';
const dest=path.join(root,'public','fonts');
fs.mkdirSync(path.join(dest,'files'),{recursive:true});
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'makar-font-'));
try {
    // Fontsource package is pinned; npm verifies the package integrity.
    execFileSync('npm',['pack','@fontsource/m-plus-rounded-1c@'+version,'--ignore-scripts','--pack-destination',tmp,'--silent'],{stdio:'inherit'});
    const archive=fs.readdirSync(tmp).find(name=>name.endsWith('.tgz'));
    assert.ok(archive,'Font package not downloaded');
    const entries=['package/900.css','package/LICENSE'];
    for(const subset of subsets)for(const ext of ['woff2','woff'])entries.push('package/files/m-plus-rounded-1c-'+subset+'-900-normal.'+ext);
    execFileSync('tar',['-xzf',path.join(tmp,archive),'-C',tmp,...entries],{stdio:'inherit'});
    const css=fs.readFileSync(path.join(tmp,'package','900.css'),'utf8');
    const blocks=(css.match(/@font-face\s*\{[^}]+\}/g)||[]).filter(block=>subsets.some(subset=>block.includes('m-plus-rounded-1c-'+subset+'-900-normal.woff2')));
    assert.equal(blocks.length,4,'Expected four font subsets');
    for(const subset of subsets){
        const block=blocks.find(x=>x.includes('m-plus-rounded-1c-'+subset+'-900-normal.woff2'));
        assert.ok(block?.includes('unicode-range:'),'Missing Unicode range '+subset);
        for(const ext of ['woff2','woff']){
            const file='m-plus-rounded-1c-'+subset+'-900-normal.'+ext;
            fs.copyFileSync(path.join(tmp,'package','files',file),path.join(dest,'files',file));
        }
    }
    fs.copyFileSync(path.join(tmp,'package','LICENSE'),path.join(dest,'OFL.txt'));
    const sample='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789ÁÉÍÓÚÜÑáéíóúüñÀÂÆÇÈÊËÎÏÔŒÙÛŸàâæçèêëîïôœùûÿÃÕãõÄÖÜäöüßĞİŞÇÖÜğışçöüÊêÌìÒòÈèÙùАБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюяҐЄІЇґєії';
    const ranges=blocks.flatMap(block=>(block.match(/unicode-range:\s*([^;]+)/)?.[1]||'').split(',')).map(range=>{
        const x=range.trim().replace(/^U\+/i,'');
        const [a,b]=x.split('-');
        return [parseInt(a.replace(/\?/g,'0'),16),parseInt((b||a).replace(/\?/g,'F'),16)];
    });
    for(const char of sample)assert.ok(ranges.some(([a,b])=>char.codePointAt(0)>=a&&char.codePointAt(0)<=b),'Missing font range: '+char);
    fs.writeFileSync(path.join(dest,'makar-rounded.css'),blocks.join('\n')+'\nbody, button, input, select, textarea { font-family: "'+font+'", system-ui, sans-serif; font-weight: 900; }\n');
} finally {fs.rmSync(tmp,{recursive:true,force:true});}
function edit(rel,fn){const file=path.join(root,rel),old=fs.readFileSync(file,'utf8'),next=fn(old);if(next!==old)fs.writeFileSync(file,next);}
function one(s,a,b){assert.equal(s.split(a).length,2,'Expected unique source: '+a);return s.replace(a,b);}
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);}
let changed=0;
for(const file of walk(path.join(root,'src')).filter(f=>f.endsWith('.ts'))){
    const old=fs.readFileSync(file,'utf8');
    let s=old.replace(/fontFamily:\s*(['"])(?:Arial[^'"\n]*|system-ui[^'"\n]*)\1/g,()=> 'fontFamily: '+JSON.stringify(family));
    if(s!==old){
        s=s.replace(/fontWeight:\s*(['"])(?:normal|bold|[1-8]00)\1/g,"fontWeight: '900'");
        fs.writeFileSync(file,s);changed++;
    }
}
edit('src/ui/Label.ts',s=>one(s,"align: 'center',","align: 'center',\n    fontWeight: '900',"));
edit('src/ui/Label.ts',s=>one(s,'style = { ...defaultLabelStyle, ...style };',"style = { ...defaultLabelStyle, ...style, fontWeight: '900' };"));
edit('src/main.ts',s=>one(s,'await initAssets();',[
    'await initAssets();',
    '    // Load all supported glyph ranges before creating Pixi labels.',
    '    if (document.fonts) {',
    '        try {',
    '            await document.fonts.load(\'900 20px "M PLUS Rounded 1c"\', \'English Español Français Italiano Português Deutsch Türkçe Українська Русский ҐЄІЇ Ё 0123456789\');',
    '        } catch (error) {',
    "            console.warn('[Makar] Font loading failed; using fallback', error);",
    '        }',
    '    }'
].join('\n')));
edit('index.html',s=>one(s,'<meta name="theme-color" content="#4c0b92" />','<meta name="theme-color" content="#0d4dac" />\n    <link rel="stylesheet" href="./fonts/makar-rounded.css" />').replaceAll('#4c0b92','#0d4dac').replaceAll('font:16px system-ui','font:900 16px "M PLUS Rounded 1c", system-ui').replaceAll('font:18px system-ui','font:900 18px "M PLUS Rounded 1c", system-ui'));
// Keep inline HTML style quotes valid by using unquoted family fallback in these two attributes.
edit('index.html',s=>s.replaceAll('font:900 16px "M PLUS Rounded 1c", system-ui',"font:900 16px 'M PLUS Rounded 1c', system-ui").replaceAll('font:900 18px "M PLUS Rounded 1c", system-ui',"font:900 18px 'M PLUS Rounded 1c', system-ui"));
edit('public/manifest.webmanifest',s=>s.replaceAll('#4c0b92','#0d4dac'));
edit('src/utils/navigation.ts',s=>s.replaceAll('#4c0b92','#0d4dac'));
for(const page of ['campaign.html','story.html','editor.html']){
    edit('public/'+page,s=>s.replace(/<\/head>/i,'<link rel="stylesheet" href="./fonts/makar-rounded.css" /></head>').replaceAll('font-family:system-ui,sans-serif','font-family:"M PLUS Rounded 1c",system-ui,sans-serif'));
}
edit('public/premium-map/map.css',s=>s.replace(/font-family:"Arial Rounded MT Bold","Arial Black",[^;}]+/g,'font-family:"M PLUS Rounded 1c","Arial Rounded MT Bold",sans-serif'));
// Preserve all gameplay coordinates except the three approved HUD improvements.
edit('src/ui/PremiumHudComposition.ts',s=>{
    s=one(s,'goalIconY: 76','goalIconY: 69');
    s=one(s,'goalCountY: 91','goalCountY: 92');
    return one(s,'goalIconSize: 34','goalIconSize: 31');
});
edit('src/screens/GameScreen.ts',s=>one(s,'goalX(index, this.level.spec.goals.length)+9, hc.goalCountY','goalX(index, this.level.spec.goals.length), hc.goalCountY'));
edit('src/ui/PremiumGameplayLayout.ts',s=>one(s,'boardY: (top + bottom) / 2','boardY: (top + bottom) / 2 - Math.max(0, bottom - top - (boardHeight + Math.max(12, framePadding?.vertical ?? 0)) * boardScale) * 0.4'));
console.log('BETA 8.2: font families updated:',changed,'; four font ranges, HUD and sapphire theme installed');

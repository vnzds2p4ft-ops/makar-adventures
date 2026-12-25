// Final sapphire material for both current and legacy shared Pixi modals.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(dir,'../../puzzling-potions');
const marker='// Sapphire Popups V1';
function once(s,re,replacement,label){
 const matches=[...s.matchAll(new RegExp(re.source,re.flags.includes('g')?re.flags:re.flags+'g'))];
 assert.equal(matches.length,1,'Sapphire popup anchor: '+label);
 return s.replace(re,replacement);
}
function crafted(s){
 if(s.includes(marker))return s;
 // The crafted module returns Texture.from(alias(name)); insert a visual-only
 // override while leaving preloads, original asset keys and availability intact.
 s=once(s,/Texture\.from\(\s*([A-Za-z_$][\w$]*\(\s*([A-Za-z_$][\w$]*)\s*\))\s*\)/,
 (all,alias,arg)=>'sapphirePopupTexture('+arg+') ?? '+all,'crafted texture selector');
 return marker+'\nimport { sapphirePopupTexture } from "./SapphirePopupArt";\n'+s;
}
function author(s){
 if(s.includes(marker))return s;
 s=once(s,/=>\s*textures\.has\(name\)/,'=> !!sapphirePopupTexture(name) || textures.has(name)','author availability');
 s=once(s,/return textures\.get\(name\) \?\? Texture\.from\(fallback\)/,'return sapphirePopupTexture(name) ?? textures.get(name) ?? Texture.from(fallback)','author texture');
 s=once(s,/const t = textures\.get\(name\) \?\?/,'const t = sapphirePopupTexture(name) ?? textures.get(name) ??','author sprite texture');
 s=once(s,/sprite\.visible=!!textures\.get\(name\)\|\|!!fallback;/,'sprite.visible=t!==Texture.EMPTY;','author sprite visibility');
 return marker+'\nimport { sapphirePopupTexture } from "./SapphirePopupArt";\n'+s;
}
function window(s){
 if(s.includes(marker))return s;
 s=once(s,/const authorPopupFont\s*=\s*['"][^'"]+['"];/,
 'const authorPopupFont="Makar Sapphire Soft, M PLUS Rounded 1c, system-ui, sans-serif";','sapphire typeface');
 s=once(s,/export const windowInk\s*=\s*0x56321b\s*;/i,'export const windowInk = 0xfff0d5;','legible body text');
 // Both authored header branches and the shared action label.
 assert.ok(/0x61391c/i.test(s)&&/0x58341a/i.test(s),'old heading/button tones');
 s=s.replaceAll(/0x61391c/gi,'0x193c53').replaceAll(/0x58341a/gi,'0x294b43');
 return marker+'\n'+s;
}
function tutorial(s){
 if(s.includes(marker))return s;
 assert.ok(s.includes('drawRecipe'),'tutorial recipe');
 // Raised blue tile sockets, pale arrow against the new dark background.
 for(const [old,next] of [['285d52','28576e'],['d4a850','739aaf'],['8f5928','d6e8ed']]){
  const re=new RegExp('0x'+old,'gi');assert.ok(re.test(s),'tutorial color '+old);
  s=s.replaceAll(re,'0x'+next);
 }
 // The two existing Phoenix examples get a larger, clearer rendering only.
 s=s.replace(/(this\.drawRecipe\([^\n;]*?['"]special-snitch-(?:green|gold)['"]\s*,\s*-?\d+\s*,\s*)18(\s*\))/g,(all,before,after)=>before+'23'+after);
 return marker+'\n'+s;
}
function write(target,transform){
 const p=path.join(root,target),s=fs.readFileSync(p,'utf8'),next=transform(s);
 assert.equal(transform(next),next,'idempotence '+target);fs.writeFileSync(p,next);
}
if(process.argv.includes('--self-test')){
 assert.match(crafted('export const foo=(name:string)=>Texture.from(alias(name));'),/sapphirePopupTexture\(name\) \?\? Texture.from/);
 assert.match(window("const authorPopupFont='old';\nexport const windowInk = 0x56321b;\n0x61391c 0x58341a"),/0xfff0d5/);
 const sample="drawRecipe() { const a = 0x285d52, b=0xd4a850, c=0x8f5928; this.drawRecipe(['11','11'],'special-snitch-green',-72,18);}";
 assert.match(tutorial(sample),/-72,23\)/);
 console.log('Sapphire popup installer checks passed');
}else{
 fs.copyFileSync(path.join(dir,'SapphirePopupArt.ts'),path.join(root,'src/ui/SapphirePopupArt.ts'));
 write('src/ui/AdventureCraftedPopups.ts',crafted);
 write('src/ui/AuthorPopupArt.ts',author);
 write('src/ui/MakarWindow.ts',window);
 // Live tutorial can be housed in a popup or ui module depending on overlay.
 const find=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?find(path.join(d,e.name)):e.name.endsWith('.ts')?[path.join(d,e.name)]:[]);
 const matches=find(path.join(root,'src')).filter(p=>{const s=fs.readFileSync(p,'utf8');return s.includes('drawRecipe')&&s.includes('special-snitch-green')&&s.includes('0x285d52');});
 assert.equal(matches.length,1,'live tutorial module');
 write(path.relative(root,matches[0]),tutorial);
 console.log('Sapphire Popups V1: final shared chrome, readable tutorial and unchanged victory/reward logic.');
}

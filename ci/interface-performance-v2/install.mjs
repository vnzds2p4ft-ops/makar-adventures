import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {buildDock} from './dock-build.mjs';
const dir=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(dir,'../../puzzling-potions');
const read=f=>fs.readFileSync(path.join(root,f),'utf8'),write=(f,s)=>fs.writeFileSync(path.join(root,f),s);
function patch(f,from,to){
 const s=read(f);if(s.includes(to))return;
 assert.equal(s.split(from).length,2,'Interface Performance anchor: '+f+' '+from.slice(0,100));
 write(f,s.replace(from,to));
}
function changeMethod(s,name,change){
 const head=new RegExp('^[ \\t]*(?:private |public |protected )?(?:async )?'+name+'\\([^\\n]*?\\)\\s*(?::[^\\n{]+)?\\s*\\{','m');
 const m=head.exec(s);assert(m,'Method missing: '+name);
 const start=m.index, tail=s.slice(start+m[0].length);
 const next=/^    (?:private |public |protected )?(?:async )?[A-Za-z_][A-Za-z_0-9]*\([^\n]*\)\s*(?::[^\n{]+)?\s*\{/m.exec(tail);
 const end=next?start+m[0].length+next.index:s.length;
 const method=s.slice(start,end);
 return s.slice(0,start)+change(method)+s.slice(end);
}
function once(s,re,replacement,label){
 const hits=[...s.matchAll(new RegExp(re.source,re.flags.includes('g')?re.flags:re.flags+'g'))];
 assert.equal(hits.length,1,label);return s.replace(re,replacement);
}
const home='src/screens/HomeScreen.ts',crafted='src/ui/AdventureCraftedHome.ts';
const marker='const coveredByDock = this.referenceHome instanceof AdventureCraftedHome';
let s=read(home);
if(!s.includes(marker)){
 s=changeMethod(s,'syncReferenceHome',method=>{
  // Keep visibility bookkeeping (the authored home is still the owner),
  // but do not render or refresh the large WebGL sprite behind an opaque DOM tab.
  return once(method,/([ \t]*)this\.referenceHome\.resize\([\s\S]*?\);\s*this\.referenceHome\.refresh\([^;]*\);/, (block,indent)=>[
   indent+'const coveredByDock = this.referenceHome instanceof AdventureCraftedHome && this.selected !== 2 && !!this.sharedDock();',
   indent+'if (this.referenceHome instanceof AdventureCraftedHome) this.referenceHome.renderable = !coveredByDock;',
   indent+'if (!coveredByDock) {',
   block.split('\n').map(x=>'    '+x).join('\n'),
   indent+'}',
  ].join('\n'),'covered home resize/refresh');
 });
 s=changeMethod(s,'selectTab',method=>once(method,/([ \t]*)this\.subFade\s*=\s*this\.motion\s*\?\s*0\s*:\s*1;/,(line,indent)=>[
  line,
  indent+'// The HTML dock already owns the active indicator. Do not run its old Pixi tween too.',
  indent+'if (this.referenceHome instanceof AdventureCraftedHome && this.sharedDock()) {',
  indent+'    this.currentRaise = [0, 1, 2, 3, 4].map(tab => tab === this.selected ? 1 : 0);',
  indent+'    this.subFade = 1;',
  indent+'}',
 ].join('\n'),'dock legacy tween'));
 s=changeMethod(s,'openInitialDockTab',method=>once(method,/([ \t]*)this\.syncSharedDock\(\);/,(line,indent)=>line+'\n'+indent+"if (this.referenceHome instanceof AdventureCraftedHome) (window as Window & { makarNavigationMotion?: { warmShop?: () => void } }).makarNavigationMotion?.warmShop?.();",'idle prewarm'));
 write(home,s);
}
let c=read(crafted);
if(!c.includes('if (!this.renderable) return; // covered by a native category')){
 c=changeMethod(c,'advanceMotion',method=>once(method,/^(\s*(?:private |public |protected )?advanceMotion\([^\n]*\)\s*(?::[^\n{]+)?\s*\{)/,m=>m+'\n        if (!this.renderable) return; // covered by a native category','inactive motion'));
 write(crafted,c);
}
// Paint and encode the five authored dock variants once during build, not on tap.
await buildDock(path.join(root,'public'));
const dock='public/shared-dock.js';
patch(dock,`   const src=new URL('adventure-crafted/controls/dock-'+tabs[i]+'.png',document.baseURI).href;
   art.src=src;
   const selected=i;
   void import(new URL('adventure-crafted/controls/dock-art.mjs',document.baseURI).href).then(async({smoothDockRaster})=>{
    const raster=new Image();raster.src=src;await raster.decode();
    if(active===selected&&art.src===src)art.src=smoothDockRaster(raster,selected).toDataURL('image/png');
   }).catch(()=>{});
   if(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)art.animate?.([{opacity:.88},{opacity:1}],{duration:170,easing:'ease-out'});`,
`   const src=new URL('adventure-crafted/controls/dock-'+tabs[i]+'-smooth.png',document.baseURI).href;
   art.onerror=()=>{art.onerror=null;art.src=new URL('adventure-crafted/controls/dock-'+tabs[i]+'.png',document.baseURI).href;};
   art.src=src;`);
// Keep every original AC.05 dock routing and geometry assertion. The active
// raster is now generated at build time; exercise the original art fallback too.
patch('scripts/adventure-crafted-05-dock.cjs',
 "assert(img.src.endsWith('dock-'+names[i]+'.png'))",
 "assert(img.src.endsWith('dock-'+names[i]+'-smooth.png'));assert.equal(typeof img.onerror,'function');img.onerror();assert(img.src.endsWith('dock-'+names[i]+'.png'));assert.equal(img.onerror,null)");
for(const page of ['index.html','public/campaign.html'])patch(page,'src="./shared-dock.js"','src="./shared-dock.js?v=2"');
const rel='public/adventure-crafted/interface-finish-v2.css';
fs.copyFileSync(path.join(dir,'finish.css'),path.join(root,rel));
const tag='<link rel="stylesheet" href="./adventure-crafted/interface-finish-v2.css?v=1">';
for(const page of ['index.html','public/campaign.html'])if(!read(page).includes(tag))patch(page,'</head>',tag+'</head>');
const p=JSON.parse(read('package.json')),cmd='node ../ci/interface-performance-v2/regression.cjs && ';
for(const n of ['prebuild','test:build-output'])if(!p.scripts[n].startsWith(cmd))p.scripts[n]=cmd+p.scripts[n];
write('package.json',JSON.stringify(p,null,2)+'\n');
console.log('[Interface Performance 2.0] opaque category bypasses Pixi Home work; selected tab feedback; bounded idle shop preload; expedition enamel');

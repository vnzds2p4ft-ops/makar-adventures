// BETA 10.3.7 — lower menu DOM overhead and coalesce resize bursts. Preserve all gameplay assets.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
const root='puzzling-potions/';
const frozen=['src/screens/GameScreen.ts','src/ui/PremiumHud.ts','src/ui/ReferenceHomeLayout.ts','src/ui/PremiumShop.ts','src/utils/socialAccount.ts','src/match3/Economy.ts','src/match3/Campaign.ts','public/campaign-regions.mjs',...['home/reference','map/reference','rating','team','shop'].map(x=>'public/premium-'+x+'/approved-reference.png')];
const hash=p=>createHash('sha256').update(fs.readFileSync(root+p)).digest('hex'),before=frozen.map(hash);
function edit(file,a,b){const p=root+file,s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Performance patch mismatch '+file+' / '+a);fs.writeFileSync(p,s.replace(a,b));}
const home='src/screens/HomeScreen.ts';
edit(home,'    private dockSwitching=false;','    private dockSwitching=false;\n    private dockSyncAt=-Infinity;\n    private readonly dockSelect=(i:number)=>{void this.openDockTab(i);};');
edit(home,'dock.mount(this.selected,i=>void this.openDockTab(i));','dock.mount(this.selected,this.dockSelect);');
// Explicit tab switching still calls sync immediately; only the ticker fallback is rate-limited.
edit(home,'if(!this.ready)return;this.syncSharedDock();const now=performance.now();','if(!this.ready)return;const now=performance.now();if(now-this.dockSyncAt>=100||now<this.dockSyncAt){this.dockSyncAt=now;this.syncSharedDock();}');
const dock='public/shared-dock.js';
edit(dock,'nav.hidden=false;if(!pending)setActive(i);','if(nav.hidden)nav.hidden=false;if(!pending)setActive(i);');
edit(dock,'function hide(){if(nav)nav.hidden=true;}','function hide(){if(nav&&!nav.hidden)nav.hidden=true;}');
// Resize once per animation frame; initial resize remains synchronous.
const main='src/main.ts';
edit(main,"window.addEventListener('resize', resize);", "let resizePending=false;\n    window.addEventListener('resize',()=>{if(resizePending)return;resizePending=true;window.requestAnimationFrame(()=>{resizePending=false;resize();});});");
// Four adjacent root-level CSS files have identical URL bases. Keep exact order and bytes.
const names=['premium-ui-harmony.css','premium-mobile.css','premium-smooth.css','premium-windows.css'];
const parts=names.map(n=>fs.readFileSync(root+'public/'+n,'utf8'));
for(const s of parts)assert.ok(!/@(?:import|charset|namespace)\b/i.test(s),'CSS requires separate handling');
const bundle=parts.join('\n');
fs.writeFileSync(root+'public/premium-menu.css',bundle);
const links=names.map(n=>'<link rel="stylesheet" href="./'+n+'">').join('');
for(const p of ['index.html','public/campaign.html'])edit(p,links,'<link rel="stylesheet" href="./premium-menu.css">');
// Actual dock controller: repeated mounts must not write hidden state or ARIA attributes.
class E{
 constructor(){this.children=[];this.dataset={};this.style={};this.attrs={};this.writes=0;this.visibilityWrites=0;this._hidden=false;this.classList={contains:()=>false};}
 get hidden(){return this._hidden;}set hidden(v){this._hidden=v;this.visibilityWrites++;}
 append(...x){this.children.push(...x);}setAttribute(k,v){this.attrs[k]=v;this.writes++;}removeAttribute(k){delete this.attrs[k];this.writes++;}
}
const body=new E(),selected=[],urls=[],location={search:'',assign:u=>urls.push(u)},window={matchMedia:()=>({matches:true}),addEventListener(){}};window.parent=window;
vm.runInNewContext(fs.readFileSync(root+dock,'utf8'),{window,location,URL,URLSearchParams,document:{body,createElement:()=>new E()},setTimeout:f=>f()});
const controller=window.makarDock,cb=i=>{selected.push(i);controller.setActive(i);};
controller.mount(2,cb);
const nav=body.children[0],inner=nav.children[0],tabs=inner.children.slice(1),writes=()=>tabs.reduce((n,b)=>n+b.writes,0)+nav.visibilityWrites;
let checks=0;const eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
let n=writes();for(let i=0;i<600;i++)controller.mount(2,cb);eq(writes(),n);
for(const i of [0,3,1,4,2]){controller.select(i);eq(nav.dataset.active,String(i));eq(tabs.filter(b=>b.attrs['aria-current']==='page').length,1);}
controller.hide();n=writes();for(let i=0;i<120;i++)controller.hide();eq(writes(),n);controller.mount(2,cb);eq(nav.hidden,false);
eq(selected,[0,3,1,4,2]);eq(urls,[]);
// Verify the exact new resize listener source in a minimal event/RAF double.
const code=fs.readFileSync(root+main,'utf8'),start=code.indexOf('let resizePending=false;'),end=code.indexOf('\n',code.indexOf("window.addEventListener('resize',()=>",start));
assert.ok(start>=0&&end>start);
let resizeCount=0,listener,queue=[];
vm.runInNewContext(code.slice(start,end),{window:{addEventListener:(k,f)=>{listener=f;},requestAnimationFrame:f=>queue.push(f)},resize:()=>resizeCount++});
for(let i=0;i<100;i++)listener();eq(queue.length,1);queue.shift()();eq(resizeCount,1);listener();eq(queue.length,1);queue.shift()();eq(resizeCount,2);
eq(fs.readFileSync(root+'public/premium-menu.css','utf8'),parts.join('\n'));
for(let i=0;i<frozen.length;i++)eq(hash(frozen[i]),before[i]);
console.log('BETA 10.3.7 '+checks+' controller, resize, CSS order and frozen-file checks passed; performance on device not measured.');

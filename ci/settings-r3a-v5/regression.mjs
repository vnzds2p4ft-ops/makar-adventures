import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import vm from 'node:vm';import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../../puzzling-potions'),pub=path.join(root,'public'),dest=path.join(pub,'adventure-crafted/settings-r3a-v5');
const read=f=>fs.readFileSync(f,'utf8'),css=read(path.join(dest,'settings-v5.css')),js=read(path.join(dest,'settings-v5.js'));
const assets=JSON.parse(read(path.join(here,'assets.json')));assert.equal(assets.length,22);
for(const a of assets){const b=fs.readFileSync(path.join(dest,a.name));assert.equal(b.length,a.bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),a.sha256);assert.ok(css.includes(a.name)||a.name==='row.png');}
for(const file of [path.join(root,'index.html'),path.join(pub,'campaign.html')]){
 const h=read(file);assert.equal(h.split('settings-r3a-v5/settings-v5.css?v=5').length,2);assert.ok(h.indexOf('settings-v5.css?v=5')<h.indexOf('rating-r3a/rating-r3a.css'));
 assert.equal(h.split('settings-r3a-v5/settings-v5.js?v=5').length,file.endsWith('index.html')?2:1);
}
for(const selector of ['#makar-premium-rankings','.rating-header','#makar-premium-teams','.team-header','#makar-premium-shop','.shop-header','.mc-expedition .mc-header','.sm-header'])assert.ok(css.includes(selector));
assert.match(css,/width:100%!important;max-width:none!important;height:calc\(var\(--v5-safe\)/);assert.match(css,/height:100dvh!important/);assert.match(css,/\[hidden\]\[hidden\]\{display:none!important\}/);
// Small native-dialog fixture: moves the real control nodes, not clones. All events go to original callbacks.
let focused;class N{
 constructor(tag,cls='',txt=''){this.tag=tag;this.className=cls;this.textContent=txt;this.children=[];this.dataset={};this.attrs={};this.events={};this.nodeType=1;this.hidden=false;this.open=false;this.disabled=false;this.classList={add:(...c)=>{this.className=[...new Set([...this.className.split(/\s+/).filter(Boolean),...c])].join(' ')}}}
 setAttribute(k,v){this.attrs[k]=String(v)}getAttribute(k){return this.attrs[k]??null}
 remove(){if(this.parent){this.parent.children.splice(this.parent.children.indexOf(this),1);this.parent=null}}
 append(...ns){for(const n of ns){n.remove();n.parent=this;this.children.push(n)}}
 prepend(n){n.remove();n.parent=this;this.children.unshift(n)}
 focus(){focused=this}
 addEventListener(k,fn){(this.events[k]??=[]).push(fn)}
 dispatchEvent(e){for(const f of this.events[e.type]??[])f(e)}
 click(){if(!this.disabled)this.dispatchEvent({type:'click'})}
 matches(s){if(s.includes(' '))return false;const tag=s.match(/^[a-z][a-z0-9-]*/)?.[0];if(tag&&tag!==this.tag)return false;for(const c of [...s.matchAll(/\.([\w-]+)/g)].map(m=>m[1]))if(!this.className.split(' ').includes(c))return false;if(s.includes('[open]')&&!this.open)return false;if(s.includes('[type=range]')&&this.type!=='range')return false;if(s.includes(':first-child')&&this.parent?.children[0]!==this)return false;return true}
 querySelectorAll(s){const parts=s.split(' '),last=parts.pop(),r=[];const visit=n=>{for(const c of n.children){if(c.matches(last)&&(!parts.length||(()=>{let p=c.parent;while(p&&p!==this){if(p.matches(parts[0]))return true;p=p.parent}return false})()))r.push(c);visit(c)}};visit(this);return r}
 querySelector(s){return this.querySelectorAll(s)[0]??null}
}
const body=new N('body');let observer;const document={body,createElement:t=>new N(t),querySelectorAll:s=>body.querySelectorAll(s)};
let levels=[80,37,64],effect=true,closed=0,tested=0,toggles=0;const buildNative=()=>{
 const d=new N('dialog','sapphire-settings');d.open=true;
 const h=new N('header','sm-header'),title=new N('h1','','Настройки'),close=new N('button','sm-close','×');close.addEventListener('click',()=>{closed++;d.open=false;d.remove()});h.append(title,close);
 const content=new N('section','sm-content'),group=new N('div','sm-volume-group'),switches=new N('div','sm-switches'),actions=new N('div','sm-actions'),ranges=[];
 levels.forEach((v,i)=>{const row=new N('div','sm-slider'),input=new N('input');input.type='range';input.value=String(v);input.addEventListener('input',()=>{levels[i]=Number(input.value)});row.append(new N('label'),input);group.append(row);ranges.push(input)});
 const native=[];for(let i=0;i<2;i++){const wrap=new N('div','sm-toggle-wrap'),label=new N('span','',i?'Эффекты':'Вибрация'),b=new N('button','sm-switch'),st=new N('span','sm-state',i?'Вкл.':'Недоступно');b.disabled=!i;b.setAttribute('aria-checked',String(!!i&&effect));b.addEventListener('click',()=>{toggles++;effect=!effect;b.setAttribute('aria-checked',String(effect));st.textContent=effect?'Вкл.':'Выкл.'});wrap.append(label,b,st);switches.append(wrap);native.push(b)}
 const test=new N('button','sm-action secondary','Тест');test.addEventListener('click',()=>tested++);actions.append(test,new N('button','sm-action','Готово'));content.append(group,switches,actions);d.append(h,content);body.append(d);return {d,title,close,group,ranges,native,test,actions,switches};
};
let a=buildNative();vm.runInNewContext(js,{document,Event:class{constructor(type){this.type=type}},MutationObserver:class{constructor(fn){observer=fn}observe(){}}});
assert.equal(a.d.dataset.settingsV5,'true');assert.equal(a.d.dataset.settingsPage,'main');assert.equal(a.d.querySelector('.sv5-volume').hidden,true);
const round=a.d.querySelectorAll('.sv5-round');assert.equal(round.length,4);assert.equal(round[2],a.native[0]);assert.equal(round[3],a.native[1]);assert.equal(round[2].disabled,true);
round[0].click();assert.equal(levels[1],0);assert.equal(round[0].getAttribute('aria-checked'),'false');
round[0].click();assert.equal(levels[1],37);round[1].click();assert.equal(levels[2],0);
round[2].click();assert.equal(toggles,0);round[3].click();assert.equal(effect,false);assert.equal(toggles,1);
const entry=a.d.querySelector('.sv5-volume-entry');entry.click();assert.equal(a.title.textContent,'Громкость');assert.equal(a.d.querySelector('.sv5-main').hidden,true);const back=a.d.querySelector('.sv5-back');assert.equal(focused,back);assert.equal(a.group.parent,a.d.querySelector('.sv5-volume'));
a.ranges[1].value='42';a.ranges[1].dispatchEvent({type:'input'});assert.equal(levels[1],42);
back.click();assert.equal(a.title.textContent,'Настройки');assert.equal(focused,entry);assert.equal(back.hidden,true);
assert.equal(a.d.querySelectorAll('.sv5-future').length,4);assert.ok(a.d.querySelectorAll('.sv5-future').every(b=>b.disabled));
assert.equal(a.d.querySelector('.sv5-test'),a.test);a.test.click();assert.equal(tested,1);a.close.click();assert.equal(closed,1);
a=buildNative();observer([{addedNodes:[a.d]}]);assert.equal(a.d.dataset.settingsV5,'true');a.d.querySelectorAll('.sv5-round')[1].click();assert.equal(levels[2],64);assert.equal(a.d.querySelectorAll('.sv5-round')[0].getAttribute('aria-checked'),'true');
console.log('[Settings V5] 22 asset checks, shared header linkage, real audio mute/restore, sliders, haptics/effect availability, test, back and close: PASS');

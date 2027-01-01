import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import assert from 'node:assert/strict';import vm from 'node:vm';import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),pub=path.resolve(process.argv[2]||'public'),dir=path.join(pub,'adventure-crafted/shop-r3a-v1'),read=p=>fs.readFileSync(p,'utf8');
const js=read(path.join(dir,'shop-v1.js')),css=read(path.join(dir,'shop-v1.css'));
for(const f of ['shop-v1.js','shop-v1.css'])assert.equal(read(path.join(dir,f)),read(path.join(here,f)));
for(const a of JSON.parse(read(path.join(here,'assets.json')))){const b=fs.readFileSync(path.join(dir,a.name));assert.equal(b.length,a.bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),a.sha256)}
assert(!/\b(fetch|localStorage|sessionStorage|XMLHttpRequest|WebSocket|\.buy\(|claimDaily)\b/.test(js));
assert(css.includes('@layer makar-shop-v1')&&css.includes('shop-v1-packs')&&css.includes('shop-v1-life')&&css.includes('shop-price'));
const html=read(path.resolve('index.html'));assert(html.includes('shop-r3a-v1/shop-v1.css?v=1')&&html.includes('shop-r3a-v1/shop-v1.js?v=1'));
class Node{
 constructor(tag,cls='',txt=''){this.tagName=tag;this.className=cls;this.textContent=txt;this.children=[];this.attrs={};this.dataset={};this.id='';this.src='';this.nodeType=1;this.disabled=false;this.classList={contains:c=>this.className.split(' ').includes(c),add:c=>{if(!this.classList.contains(c))this.className+=' '+c}}}
 setAttribute(k,v){this.attrs[k]=String(v)}
 getAttribute(k){return this.attrs[k]??null}
 append(...nodes){for(const n of nodes){n.remove();n.parentNode=this;this.children.push(n)}}
 remove(){if(this.parentNode){let a=this.parentNode.children;a.splice(a.indexOf(this),1);this.parentNode=null}}
 before(n){const p=this.parentNode;n.remove();n.parentNode=p;p.children.splice(p.children.indexOf(this),0,n)}
 get previousElementSibling(){const a=this.parentNode?.children;return a?.[a.indexOf(this)-1]||null}
 replaceChildren(...nodes){for(const n of [...this.children])n.remove();this.append(...nodes)}
 matches(q){
  if(q.includes(':not(')){let m=q.match(/^(.*):not\((.*)\)$/);return this.matches(m[1])&&!this.matches(m[2])}
  const tag=q.match(/^[a-z][a-z0-9-]*/)?.[0];if(tag&&tag!==this.tagName)return false;
  const id=q.match(/#([\w-]+)/)?.[1];if(id&&id!==this.id)return false;
  for(const c of q.matchAll(/\.([\w-]+)/g))if(!this.classList.contains(c[1]))return false;
  for(const a of q.matchAll(/\[data-([\w-]+)="([^"]+)"\]/g))if(this.dataset[a[1]]!==a[2])return false;
  return true;
 }
 querySelectorAll(q){
  if(q.startsWith(':scope > '))return this.children.filter(n=>n.matches(q.slice(9)));
  if(q.includes('>')){const [a,b]=q.split('>');return this.querySelectorAll(a.trim()).flatMap(n=>n.children.filter(x=>x.matches(b.trim())))}
  if(q.includes(' ')){const i=q.lastIndexOf(' ');return this.querySelectorAll(q.slice(0,i)).flatMap(n=>n.querySelectorAll(q.slice(i+1)))}
  return this.children.flatMap(n=>[...(n.matches(q)?[n]:[]),...n.querySelectorAll(q)])
 }
 querySelector(q){return this.querySelectorAll(q)[0]||null}
 closest(q){return this.matches(q)?this:this.parentNode?.closest(q)||null}
 click(){if(!this.disabled)this.onclick?.()}
}
const body=new Node('body'),d=new Node('dialog','ac-shop');d.id='makar-premium-shop';body.append(d);
const add=(p,t,c='',v='')=>{let n=new Node(t,c,v);p.append(n);return n};
const wallet=add(d,'div','shop-wallet');for(const k of ['coin','gem','heart','star']){const r=add(wallet,'div','shop-resource');r.dataset.resource=k;add(r,'img');add(r,'strong','','—')}
const tabs=Array.from({length:5},(_,i)=>{const n=add(d,'button','shop-tab');n.setAttribute('aria-pressed',i===0?'true':'false');return n});
const content=add(d,'section','shop-content');
const card=(parent,cl,title)=>{const row=add(parent,'article','shop-card '+cl);add(row,'img','shop-art');const info=add(row,'div','shop-card-info');add(info,'h3','',title);return{row,info}};
const featured=add(content,'article','shop43-featured');add(featured,'img','shop-art');const featureBtn=add(featured,'button','shop-button','Предложения');
const catalog=add(content,'section','shop43-quick');for(const k of ['chests','coins','crystals']){const row=add(catalog,'article','shop43-product');row.dataset.product=k;add(row,'img');add(row,'button','shop-button','Смотреть')}
const gift=card(content,'ac-shop-daily','Ежедневный подарок');const giftBtn=add(gift.info,'button','shop-button','Забрать 50 монет');
const packs=[];for(const title of ['Супер-набор','Эпический набор','Легендарный набор']){const x=card(content,'harmony41-pack',title);const b=add(x.info,'button','shop-button','Скоро');b.disabled=true;packs.push(b)}
let observer,calls=0;class MO{constructor(fn){observer=fn}observe(){}}
const document={body,baseURI:'https://example.invalid/',querySelector:q=>body.querySelector(q),createElement:t=>new Node(t)};
vm.runInNewContext(js,{document,URL,MutationObserver:MO,queueMicrotask:f=>f()});
const refresh=()=>observer([{target:content,addedNodes:[]}]);refresh();
assert.equal(d.dataset.shopV1,'true');assert.equal(d.dataset.shopView,'offers');assert.equal(content.querySelectorAll('.shop-v1-packs').length,1);assert.equal(content.querySelectorAll('.shop-v1-catalog-title').length,1);assert(packs.every(b=>b.disabled));assert.equal(giftBtn.textContent,'Забрать 50 монет');giftBtn.onclick=()=>calls++;giftBtn.click();assert.equal(calls,1);
assert(featured.querySelector('img').src.endsWith('featured-chest.webp'));assert(catalog.querySelector('img').src.endsWith('category-chest.webp'));
content.replaceChildren();tabs[0].setAttribute('aria-pressed','false');tabs[3].setAttribute('aria-pressed','true');
const prices=['90 монет','300 монет','400 монет','750 монет','10 кристаллов','18 кристаллов'];const lifeButtons=[];
for(const [i,v] of prices.entries()){const {row,info}=card(content,'',i<2?['Одна жизнь','Пополнить жизни'][i]:'Безлимит 30 мин');add(info,'p','shop-muted','Играй без расхода жизней');const p=add(info,'div','shop-price');add(p,'img');add(p,'strong','',v);const b=add(info,'button','shop-button shop-buy',i<2?'Жизни полные':'Купить');b.disabled=i<2;lifeButtons.push(b)}
refresh();refresh();assert.equal(d.dataset.shopView,'lives');assert.equal(content.querySelectorAll('.shop-v1-life').length,6);assert.deepEqual(content.querySelectorAll('.shop-price strong').map(v=>v.textContent),prices);assert.deepEqual(content.querySelectorAll('.shop-price strong').map(v=>v.dataset.shortPrice),['90','300','400','750','10','18']);assert(lifeButtons[0].disabled&&lifeButtons[1].disabled);lifeButtons[2].onclick=()=>calls++;lifeButtons[2].click();assert.equal(calls,2);
console.log('Shop V1 PASS — five verified matte textures; real native price text, disabled packs and life constraints preserved across redraw; native button identity and callbacks retained.');

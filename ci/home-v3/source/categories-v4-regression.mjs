import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {galleryModel,mountChapterGallery} from '../public/adventure-crafted/map/chapter-gallery.mjs';
import {worlds,activeLimit} from '../public/painting-collection-data.mjs';
assert.equal(worlds.length,6);
const progressAt=n=>({unlocked:n,completed:Array.from({length:n-1},(_,i)=>i+1),finished:false});
for(let n=1;n<=activeLimit;n++){
 const p=progressAt(n),before=JSON.stringify(p),cards=galleryModel(p);
 assert.equal(cards.length,6);assert.equal(cards.filter(c=>c.current).length,1);
 for(const c of cards){
  assert.equal(c.ready,p.unlocked>=c.first);assert.equal(c.finished,p.unlocked>c.last);assert.equal(c.count,Math.max(0,Math.min(c.last,n-1)-c.first+1));
  for(const layer of ['backgrounds','foreground'])assert(fs.existsSync('public/adventure-crafted/home-v3/assets/'+layer+'/'+c.art+'.webp'));
 }
 assert.equal(JSON.stringify(p),before);
}
const finished=galleryModel({unlocked:activeLimit,completed:Array.from({length:activeLimit},(_,i)=>i+1),finished:true});
assert(finished.every(c=>c.finished&&!c.current));
const testCards=galleryModel({unlocked:activeLimit,completed:[],finished:false},{level:77});
assert(testCards.every(c=>c.ready&&!c.finished));assert.equal(testCards.find(c=>c.current).chapter,3);
// Minimal DOM fixture executes the real gallery, not a separate mock of its
// business logic. Tests card order, links, locking, test mode and cleanup.
function fixture(){
 class Element{
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.dataset={};this.attrs={};this.events={};this.style={};this.open=false;this.scrollTop=0;this.clientHeight=500;this.offsetHeight=400;this.textContent=''}
  append(...nodes){for(const n of nodes){n.remove();n.parentNode=this;this.children.push(n)}}
  remove(){if(this.parentNode){const a=this.parentNode.children;a.splice(a.indexOf(this),1);this.parentNode=null}}
  replaceChildren(...nodes){for(const n of [...this.children])n.remove();this.append(...nodes)}
  setAttribute(k,v){this.attrs[k]=v}
  getAttribute(k){return this.attrs[k]}
  addEventListener(k,f){this.events[k]=f}
  click(){if(!this.disabled)this.events.click?.({target:this})}
  showModal(){this.open=true}
  close(){if(this.open){this.open=false;this.events.close?.({target:this})}}
  focus(){}
  getBoundingClientRect(){return {top:0,bottom:500,left:0,right:390}}
  scrollTo(v){this.scrollTop=v.top}
  contains(n){return n===this||this.children.some(c=>c.contains(n))}
  get firstElementChild(){return this.children[0]}
  querySelector(q){return this.querySelectorAll(q)[0]}

 }
 // Use an explicit predicate for the fixture's limited query selectors.
 Element.prototype.querySelectorAll=function(q){const match=n=>q.startsWith('.')?!!n.className?.split(' ').includes(q.slice(1)):q==='[data-current="true"]'?n.dataset.current==='true':n.tagName.toLowerCase()===q;return this.children.flatMap(n=>[...(match(n)?[n]:[]),...n.querySelectorAll(q)])};
 const host=new Element('main'),body=new Element('body'),old=new Element('p');host.append(old);body.append(host);
 globalThis.document={createElement:t=>new Element(t),querySelector:()=>host,body,activeElement:null};
 globalThis.window={addEventListener(){},removeEventListener(){},matchMedia:()=>({matches:false})};
 globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};
 return {host,old};
}
function realSnapshot(n){return {progress:progressAt(n),wallet:{bestStars:{}}}}
const levelFor=(n,p)=>({open:n<=p.unlocked,href:n<=p.unlocked?'./?game=1&level='+n:null});
{
 const {host}=fixture(),snapshot=realSnapshot(77),called=[];
 const stop=mountChapterGallery({providedHost:host,getSnapshot:()=>snapshot,levelFor:(n,p,w)=>{called.push(n);assert.equal(p,snapshot.progress);return levelFor(n,p,w)}});
 assert.equal(typeof stop,'function');const cards=host.querySelectorAll('.mc-chapter');assert.deepEqual(cards.map(c=>+c.dataset.chapter),[1,2,3,4,5,6]);
 assert.equal(cards[3].dataset.state,'locked');assert.equal(cards[3].querySelector('.mc-picture-hit'),undefined);
 const current=cards[2];assert.equal(current.dataset.state,'current');assert.equal(current.querySelector('.mc-chapter-unlock').textContent,'Уровень 61');
 assert(cards[3].querySelector('.mc-lock').src.endsWith('sapphire-lock.webp?v=7'));assert.equal(cards[3].querySelector('.mc-lock').alt,'Глава закрыта');
 current.querySelector('.mc-action').click();
 assert(current.querySelector('.mc-picture-hit'),'existing picture action remains wired');
 assert.equal(host.querySelector('.mc-continue').href,'./?game=1&level=77');
 const levelButtons=host.querySelectorAll('.mc-level');assert.equal(levelButtons.length,30);assert.equal(levelButtons.filter(x=>x.disabled).length,13);
 assert.equal(levelButtons.find(x=>x.textContent==='77').href,'./?game=1&level=77');
 assert.equal(JSON.stringify(snapshot),JSON.stringify(realSnapshot(77)));stop();assert.equal(host.querySelector('.mc-gallery'),undefined);
}
{
 const {host}=fixture();let selected=0;const stop=mountChapterGallery({providedHost:host,getSnapshot:()=>realSnapshot(1),qa:{level:77,select:n=>selected=n,picker(){},exit(){}},levelFor:()=>{throw Error('QA must not use production launch URLs')}});
 const cards=host.querySelectorAll('.mc-chapter');assert(cards.every(c=>c.dataset.state!=='locked'));
 cards[2].querySelector('.mc-picture-hit').click();host.querySelector('.mc-continue').click();assert.equal(selected,77);
 cards[5].querySelector('.mc-picture-hit').click();
 const levels=host.querySelectorAll('.mc-level');assert.equal(levels.length,50);assert(levels.every(n=>!n.href&&!n.disabled));levels.at(-1).click();assert.equal(selected,200);stop();
}
const css=fs.readFileSync('public/adventure-crafted/categories-v4.css','utf8'),script=fs.readFileSync('public/adventure-crafted/categories-v4.js','utf8');
assert(css.includes('--mc-bg:#294866')&&css.includes('.mc-chapter')&&css.includes('.rating43-podium-seat')&&css.includes('.team-message>p')&&css.includes('.shop43-product'));
for(const name of ['index.html','public/campaign.html'])assert(fs.readFileSync(name,'utf8').includes('adventure-crafted/categories-v4.css'));
const map=fs.readFileSync('public/adventure-crafted/map/live-map.mjs','utf8');
assert(map.includes('chapterGallery:true')&&map.includes('fullMapLevel(n,progress,wallet.bestStars,mapDifficulty(n))')&&map.includes('if(chapterGallery)return mountChapterGallery'));
const campaign=fs.readFileSync('public/campaign.html','utf8');
assert(campaign.includes('data-chapter-gallery="true"'));
assert(campaign.includes('mountCraftedMap({getSnapshot,mapDifficulty,mapResourceSummary,storage})'));
assert(map.includes("chapterGallery=globalThis.document?.body?.dataset?.chapterGallery==='true'"));
// The existing rating tabs move as a node; never replace their event handlers.
let moves=0,observed=0,src='';const watchedTargets=[];
const tabs={parentNode:{}},filters={},rating={querySelector:q=>q==='.rating-tabs'?tabs:filters,insertBefore(n,b){assert.equal(n,tabs);assert.equal(b,filters);tabs.parentNode=this;moves++},style:{setProperty(){}}};
const im={dataset:{},set src(s){src=s}},shop={querySelector:()=>im};
vm.runInNewContext(script,{document:{body:{},baseURI:'https://test.invalid/',querySelector:q=>q.includes('rankings')?rating:q.includes('shop')?shop:null},MutationObserver:class {observe(node,options){observed++;watchedTargets.push({node,options})}},URL,localStorage:{getItem:()=>null}});
assert.equal(moves,1);assert.equal(observed,3);assert(watchedTargets.some(({node,options})=>node===rating&&options.childList&&options.subtree&&options.attributes&&options.attributeFilter.includes('aria-pressed')));assert(src.endsWith('/premium-shop/author-v1/ui/featured-chest.webp'));
const repair=css.slice(css.indexOf('/* Categories V4.1'));
assert(repair.includes('flex:0 0 auto!important;min-width:0!important;max-width:100%!important'));
assert(repair.includes('grid-template-columns:minmax(0,36%) minmax(0,1fr)!important'));
assert(repair.includes('grid-template-rows:auto minmax(26px,auto) auto!important'));
assert(repair.includes('grid-column:2;grid-row:1;inset:auto!important;clip-path:none!important'));
assert(repair.includes('width:100%!important;min-width:0!important;max-width:none!important;height:auto!important'));
assert(repair.includes('padding-top:max(68px,calc(env(safe-area-inset-top,0px) + 16px))'));
assert(repair.includes('background:var(--mc-blue)!important;border:1px solid #94b4ce!important'));
const polish=css.slice(css.indexOf('/* Categories V4.2'));
assert(polish.includes('padding-bottom:var(--ac-dock-bar-height,18.5vw)!important;'));
assert(polish.includes('padding-bottom:calc(24px + var(--ac-dock-lift,5.3vw));'));
assert(polish.includes('padding-bottom:calc(12px + var(--ac-dock-lift,5.3vw))!important;'));
assert(polish.includes('scroll-padding-bottom:calc(12px + var(--ac-dock-lift,5.3vw))!important;'));
assert(css.includes('--mc-radiance:radial-gradient')&&css.includes('.mc-chapter-unlock')&&css.includes('width:min(73%,300px)')&&css.includes('transform:translate(-50%,-50%)')&&css.includes('width:36%!important')&&css.includes('saturate(.60) brightness(.96)')&&css.includes('.mc-chapter:not(:last-child)::after'));
console.log('Categories V4.2 PASS — 200 real campaign positions, six chapter illustrations, locked and QA level actions, cleanup, all four installed views, original rating controls.');

// Ranking V9: real vacancy states and chapter scenery, not fabricated players.
// The three-slot display and real self-avatar/banner selectors are visual only.
const ratingV9=css.slice(css.indexOf('/* Expedition ranking V9'));
assert(ratingV9.startsWith('/* Expedition ranking V9'));
assert(ratingV9.includes('grid-template-areas:"title title" "leader leader" "silver bronze"'));
for(const [place,area] of [[1,'leader'],[2,'silver'],[3,'bronze']]){
 assert(ratingV9.includes('.rating43-podium-seat.rank-'+place));
 assert(ratingV9.includes('grid-area:'+area));
}
for(const world of ['atlantis','jungle','safari']){
 assert(ratingV9.includes('./home-v3/assets/scenes/'+world+'-landscape.webp'));
 assert(fs.existsSync('public/adventure-crafted/home-v3/assets/scenes/'+world+'-landscape.webp'));
}
assert(ratingV9.includes("content:'Место свободно'")&&ratingV9.includes('.rating43-podium-seat.vacant .rating43-podium-caption{display:none!important}'));
assert(ratingV9.includes(':has(.rating43-self-avatar)')&&ratingV9.includes('var(--mc-own-avatar)')&&ratingV9.includes('var(--mc-own-banner)'));
assert(ratingV9.includes('.rating-empty-icon')&&ratingV9.includes('.rating-controls .rating-button'));
assert(ratingV9.includes('@media(max-width:340px)')&&ratingV9.includes('minmax(0,1fr)'));
assert(fs.readFileSync('index.html','utf8').includes('categories-v4.css?v=9'));
console.log('Rating V9 PASS — original chapter scenery, dedicated rank slots, honest vacant/own states, compact status and native controls.');

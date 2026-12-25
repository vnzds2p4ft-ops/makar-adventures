import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const dir='public/adventure-crafted/';
const css=fs.readFileSync(dir+'sapphire-refinement.css','utf8');
const script=fs.readFileSync(dir+'sapphire-refinement.js','utf8');
const helper=fs.readFileSync('src/popups/SapphireSettingsPanel.ts','utf8');
const html=fs.readFileSync('index.html','utf8');
const compactHelper=helper.replace(/\s+/g,'').replace(/"/g,"'");
assert(html.indexOf('sapphire-modals.css?v=8')>=0);
assert(html.indexOf('sapphire-refinement.css?v=2')>html.indexOf('sapphire-modals.css?v=8'));
assert(html.includes('sapphire-refinement.js?v=2'));
assert(css.includes('dialog.sapphire-settings[aria-label="Настройки"]')&&css.includes('height:fit-content!important'));
assert(css.includes('.sm-action:only-child')&&css.includes('grid-template-columns:repeat(2,minmax(0,1fr))'));
assert(compactHelper.includes("make('div','sm-volume-group')")&&compactHelper.includes('volumeGroup.append(wrapper)'));
assert(compactHelper.includes('volume.set(Number(range.value)/100)')&&compactHelper.includes('options.test.open')&&compactHelper.includes('options.close'));
for(const name of ['icons/team.webp','icons/settings.webp','scenes/atlantis-landscape.webp','actions/sapphire-lock.webp','data-sapphire-shop-art','data-sapphire-team-locked','data-state="discovery"'])assert(css.includes(name),name);
assert(!css.includes('#makar-premium-rankings')&&!css.includes('dialog.ac-activity'));
function element(ext={}){
 const attrs=new Map();
 return {...ext,attrs,hasAttribute:k=>attrs.has(k),getAttribute:k=>attrs.get(k),setAttribute:(k,v)=>attrs.set(k,v),removeAttribute:k=>attrs.delete(k)};
}
function card(title){
 const head={textContent:title};return element({head,querySelector:s=>s==='h3'?head:null});
}
function product(src,cls,title=''){
 const parent={classList:{contains:x=>x===cls},querySelector:()=>({textContent:title})};
 const img=element({src,closest:()=>parent,addEventListener(){}});
 img.setAttribute('src',src);
 return img;
}
const locked=card('Команды с 20-го уровня'),other=card('Моя команда');
const cards=[locked,other];
const team=element({querySelectorAll:()=>cards});
const products=[
 product('adventure-crafted/shop/featured.webp','shop43-featured'),
 product('adventure-crafted/shop/chest.webp','shop43-product'),
 product('adventure-crafted/shop/coins.webp','shop43-product'),
 product('adventure-crafted/shop/crystals.webp','shop43-product'),
 product('adventure-crafted/shop/gift.webp','shop-card'),
 product('adventure-crafted/shop/chest.webp','shop-card','Супер-набор'),
 product('adventure-crafted/shop/chest.webp','shop-card','Эпический набор'),
 product('adventure-crafted/shop/chest.webp','shop-card','Легендарный набор'),
 product('adventure-crafted/shop/chest.webp','shop-card','Сундук'),
 product('adventure-crafted/shop/lives.webp','shop-card'),
];
const shop={querySelectorAll:()=>products};
const callbacks=new Map();
class Observer{constructor(fn){this.fn=fn;}observe(el){callbacks.set(el,this.fn);}}
const body={};
const document={body,baseURI:'https://example.com/',querySelector:s=>s.includes('teams')?team:s.includes('shop')?shop:null};
vm.runInNewContext(script,{document,MutationObserver:Observer,WeakSet,URL});
assert(locked.attrs.has('data-sapphire-team-lock'));assert(!other.attrs.size);
assert(team.hasAttribute('data-sapphire-team-locked'));
assert.equal(locked.head.textContent,'Команды с 20-го уровня');
locked.head.textContent='Команда открыта';callbacks.get(team)();assert(!locked.attrs.size);assert(!team.hasAttribute('data-sapphire-team-locked'));
other.head.textContent='Команды скоро откроются';callbacks.get(team)();assert(other.attrs.has('data-sapphire-team-lock'));assert(team.hasAttribute('data-sapphire-team-locked'));
const names=['featured-chest','category-chest','coin-stack','crystal-cluster','gift','super-chest','epic-chest','legendary-chest','standard-chest'];
for(let i=0;i<names.length;i++){
 assert.equal(products[i].src,'https://example.com/premium-shop/author-v1/ui/'+names[i]+'.webp');
 assert.equal(products[i].getAttribute('data-sapphire-shop-art'),names[i]);
}
assert.equal(products[9].src,'adventure-crafted/shop/lives.webp');
products.push(product('adventure-crafted/shop/gift.webp','shop-card'));callbacks.get(shop)();
assert.equal(products.at(-1).getAttribute('data-sapphire-shop-art'),'gift');
console.log('Sapphire Expedition V2: scoped CSS, existing settings, team lock lifecycle, shop art identities and rerender passed.');

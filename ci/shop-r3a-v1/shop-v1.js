/* Original R3A Shop V1. Native controls, prices and economy remain authoritative. */
(()=>{
 const rootPath='premium-shop/author-v1/ui/';
 const hud='adventure-crafted/home-v3/assets/hud-v4/';
 const setArt=(im,file)=>{if(!im)return;const url=new URL(file,document.baseURI).href;if(im.src!==url)im.src=url;};
 function adapt(n){
  if(!n?.matches('#makar-premium-shop.ac-shop'))return;
  n.dataset.shopV1='true';
  const content=n.querySelector('.shop-content');if(!content)return;
  const tab=[...n.querySelectorAll('.shop-tab')].findIndex(b=>b.getAttribute('aria-pressed')==='true');
  n.dataset.shopView=['offers','coins','crystals','lives','chests'][tab]||'offers';
  for(const key of ['coin','heart'])setArt(n.querySelector('.shop-resource[data-resource="'+key+'"] img'),hud+key+'.png');
  setArt(content.querySelector('.shop43-featured>.shop-art'),rootPath+'featured-chest.webp');
  const catalog=content.querySelector('.shop43-quick');
  if(catalog){
   if(!catalog.previousElementSibling?.classList.contains('shop-v1-catalog-title')){
    const h=document.createElement('h3');h.className='shop-section-title shop-v1-catalog-title';h.textContent='Каталог';catalog.before(h)
   }
   const paths={chests:'category-chest.webp',coins:'coin-stack.webp',crystals:'crystal-cluster.webp'};
   for(const card of catalog.querySelectorAll('.shop43-product'))if(paths[card.dataset.product])setArt(card.querySelector('img'),rootPath+paths[card.dataset.product]);
  }
  setArt(content.querySelector('.ac-shop-daily>.shop-art'),rootPath+'gift.webp');
  const packs=[...content.querySelectorAll(':scope > .harmony41-pack')];
  if(packs.length){
   const group=document.createElement('section');group.className='shop-v1-packs';group.setAttribute('aria-label','Наборы');
   packs[0].before(group);for(const [i,row] of packs.entries()){setArt(row.querySelector('.shop-art'),rootPath+['super-chest.webp','epic-chest.webp','legendary-chest.webp'][i]);group.append(row)}
  }
  // Compact life rows share their original purchase buttons and confirmation state.
  for(const row of content.querySelectorAll('.shop-card:not(.harmony41-pack)')){
   const price=row.querySelector('.shop-price'),title=row.querySelector('h3');
   if(!price||!title)continue;
   row.classList.add('shop-v1-life');
   setArt(row.querySelector('.shop-art'),hud+'heart.png');
   const mute=row.querySelector('.shop-muted');
   if(mute){
    const next={'Восстановление одной жизни':'+1 жизнь','Восстановление до 5 жизней':'До 5 жизней','Играй без расхода жизней':'Без расхода жизней'}[mute.textContent];
    if(next)mute.textContent=next;
   }
   const duration=title.textContent.match(/Безлимит (\d+) мин/);
   if(duration)row.dataset.duration=duration[1]+'м';
   else if(title.textContent==='Пополнить жизни')row.dataset.duration='5';
   // Existing price includes currency words, retained for accessibility and fallback.
   const priceIcon=price.querySelector('img');
   const val=price.querySelector('strong');
   if(val&&!val.dataset.shortPrice){const m=val.textContent.match(/^(\d+) (монет|кристаллов)$/);if(m){val.setAttribute('aria-label',val.textContent);val.dataset.shortPrice=m[1];}}
   if(val?.dataset.shortPrice&&val.getAttribute('aria-label')?.includes('монет'))setArt(priceIcon,hud+'coin.png');
  }
  if(n.dataset.shopView==='chests'){
   const cards=content.querySelectorAll(':scope > .shop-card');
   if(cards.length===3)cards.forEach((row,i)=>setArt(row.querySelector('.shop-art'),rootPath+['standard-chest.webp','epic-chest.webp','super-chest.webp'][i]));
  }
  if(n.dataset.shopView==='coins'||n.dataset.shopView==='crystals')setArt(content.querySelector('.shop-card>.shop-art'),rootPath+(n.dataset.shopView==='coins'?'coin-stack.webp':'crystal-cluster.webp'));
 }
 let pending=false;
 function update(){pending=false;adapt(document.querySelector('#makar-premium-shop.ac-shop'))}
 const observer=new MutationObserver(records=>{
  if(pending)return;
  if(records.some(r=>r.target.closest?.('#makar-premium-shop')||[...r.addedNodes].some(n=>n.nodeType===1&&(n.id==='makar-premium-shop'||n.querySelector?.('#makar-premium-shop'))))){pending=true;queueMicrotask(update)}
 });
 observer.observe(document.body,{childList:true,subtree:true});update();
})();

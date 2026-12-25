// Cosmetic adapter for the actual native team/shop dialogs. It never creates
// or enables controls, changes server state, purchases, rewards or messages.
(function(){
 if(typeof document==='undefined'||typeof MutationObserver==='undefined')return;
 const watched=new WeakSet();
 const artRoot='premium-shop/author-v1/ui/';
 const baseArt={featured:'featured-chest',chest:'standard-chest',coins:'coin-stack',crystals:'crystal-cluster',gift:'gift'};
 const mark=(element,attr,value)=>{
  if(value&&!element.hasAttribute(attr))element.setAttribute(attr,'');
  else if(!value&&element.hasAttribute(attr))element.removeAttribute(attr);
 };
 function paintTeam(team){
  let hasLock=false;
  for(const card of team.querySelectorAll('.team-card')){
   const heading=card.querySelector('h3');
   const locked=!!heading&&/^(Команды\s+с\s+20-го\s+уровня|Команды\s+скоро\s+откроются)\s*$/i.test(heading.textContent.trim());
   mark(card,'data-sapphire-team-lock',locked);hasLock=hasLock||locked;
  }
  mark(team,'data-sapphire-team-locked',hasLock);
 }
 function paintShop(shop){
  for(const img of shop.querySelectorAll('.shop-content img.shop-art,.shop-content img.shop43-product-art')){
   const card=img.closest('.shop43-featured,.shop43-product,.shop-card');
   if(!card||img.hasAttribute('data-sapphire-shop-art')||img.hasAttribute('data-sapphire-shop-fallback'))continue;
   const url=new URL(img.getAttribute('src')||'',document.baseURI);
   const match=url.pathname.match(/\/adventure-crafted\/shop\/(featured|chest|coins|crystals|gift)\.webp$/);
   if(!match)continue; // leave all unrelated or already transparent art as supplied
   let name=baseArt[match[1]];
   if(match[1]==='chest'){
    if(card.classList.contains('shop43-product'))name='category-chest';
    else {
     const title=card.querySelector('h3')?.textContent.trim()||'';
     if(/^Супер-набор$/i.test(title))name='super-chest';
     else if(/^Эпический набор$/i.test(title))name='epic-chest';
     else if(/^Легендарный набор$/i.test(title))name='legendary-chest';
    }
   }
   // Preserve the original element (and all UI actions). The authored
   // alpha sprite is the same product identity, not a new offer.
   img.setAttribute('data-sapphire-shop-art',name);
   img.addEventListener('error',()=>{img.setAttribute('data-sapphire-shop-fallback','');img.removeAttribute('data-sapphire-shop-art');img.src=url.href;},{once:true});
   img.src=new URL(artRoot+name+'.webp',document.baseURI).href;
  }
 }
 function mount(selector,paint){
  const dialog=document.querySelector(selector);
  if(!dialog||watched.has(dialog))return;
  watched.add(dialog);paint(dialog);
  new MutationObserver(()=>paint(dialog)).observe(dialog,{childList:true,subtree:true,characterData:true});
 }
 function apply(){
  mount('#makar-premium-teams.ac-team',paintTeam);
  mount('#makar-premium-shop.ac-shop',paintShop);
 }
 function start(){apply();new MutationObserver(apply).observe(document.body,{childList:true})}
 if(document.body)start();else document.addEventListener('DOMContentLoaded',start,{once:true});
})();

// Presentation adapters only. Move existing rating controls, rather than
// reproducing their handlers, and reveal the actual inventory illustrations.
(function(){
 if(typeof document==='undefined'||typeof MutationObserver==='undefined')return;
 const valid=['papa','mama','marsya','emma','makar','mimi'];
 const banners=['atlantis','jungle','safari','dinosaurs','egypt','ice'];
 const watched=new WeakSet();
 function apply(){
  const rating=document.querySelector('#makar-premium-rankings.ac-rating');
  const team=document.querySelector('#makar-premium-teams.ac-team');
  let avatar='makar',banner='atlantis';
  try{const profile=JSON.parse(localStorage.getItem('makar.profile.appearance.ac.v1'));if(valid.includes(profile?.avatarId))avatar=profile.avatarId;if(banners.includes(profile?.bannerId))banner=profile.bannerId}catch{}
  for(const surface of [rating,team])if(surface?.style){surface.style.setProperty('--mc-own-avatar','url("'+new URL('adventure-crafted/home-v3/assets/avatars/'+avatar+'.webp',document.baseURI).href+'")');surface.style.setProperty('--mc-own-banner','url("'+new URL('adventure-crafted/home-v3/assets/banners/'+banner+'.webp',document.baseURI).href+'")')}
  if(rating){
   const tabs=rating.querySelector('.rating-tabs'),filters=rating.querySelector('.rating-filters');
   if(tabs&&filters&&tabs.parentNode!==rating)rating.insertBefore(tabs,filters);

  }
  const shop=document.querySelector('#makar-premium-shop.ac-shop');
  if(shop){
   if(!watched.has(shop)){watched.add(shop);new MutationObserver(apply).observe(shop,{childList:true,subtree:true})}
   // The former all-in-one featured raster already contained labels and a
   // button. Use the original clean chest illustration instead; live controls
   // and their disabled states are untouched.
   const im=shop.querySelector('.shop43-featured>.shop-art');
   if(im&&!im.dataset.mcArt){im.dataset.mcArt='1';im.src=new URL('adventure-crafted/shop/chest.webp',document.baseURI).href}
  }
 }
 function start(){apply();new MutationObserver(apply).observe(document.body,{childList:true})}
 if(document.body)start();else document.addEventListener('DOMContentLoaded',start,{once:true});
})();

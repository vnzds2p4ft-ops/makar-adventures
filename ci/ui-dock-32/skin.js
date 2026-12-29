/* HOME_V3_DOM_DOCK_SKIN — UX32_EXPANDING_DOCK
   A single persistent controller owns routing. The same native buttons
   carry the tile, icon, caption and hit geometry; no overlay intercepts taps. */
(function(){
 if(typeof document==='undefined'||typeof MutationObserver==='undefined')return;
 const tabs=['map','rating','home','team','shop'];
 const labels=['Карта','Рейтинг','Главная','Команда','Магазин'];
 /*__DOCK_GEOMETRY__*/
 const url=name=>new URL('adventure-crafted/dock-32/'+name+'.webp?v=1',document.baseURI).href;
 function E(tag,cls){
  const el=document.createElement(tag);el.className=cls;el.setAttribute('aria-hidden','true');return el;
 }
 function attach(){
  const nav=document.getElementById('makar-shared-dock');if(!nav||nav.dataset.ux32)return;
  const inner=nav.querySelector('.ac-dock-art'),buttons=tabs.map(t=>nav.querySelector('button[data-tab="'+t+'"]'));
  if(!inner||buttons.some(b=>!b||b.parentElement!==inner))return;
  nav.classList?.remove('harmony41-dock','harmony42-dock','polish44-dock');
  const bar=E('div','ux32-full-bar');nav.insertBefore(bar,inner);
  const oldArt=inner.querySelector('.ac-dock-image');
  if(oldArt){oldArt.removeAttribute('src');oldArt.hidden=true;}
  buttons.forEach((b,i)=>{
   const tile=E('span','ux32-tile'),rail=E('span','ux32-rail'),im=E('img','ux32-icon'),label=E('span','ux32-label');
   im.src=url(tabs[i]);im.alt='';im.draggable=false;im.decoding='async';
   // If an optional new sprite fails, retain its existing local legacy icon
   // rather than making the real route unreachable.
   im.onerror=()=>{im.onerror=null;im.src=new URL('adventure-crafted/home-v3/assets/icons/'+(tabs[i]==='rating'?'ranking':tabs[i])+'.webp',document.baseURI).href;};
   label.textContent=labels[i];b.append(tile,rail,im,label);
  });
  function update(){
   const raw=nav.dataset.active;
   let i=raw!==undefined&&raw!==''?Number(raw):NaN;
   if(!Number.isInteger(i)||i<0||i>4)i=tabs.indexOf(raw);
   if(i<0)i=buttons.findIndex(b=>b.getAttribute('aria-current')==='page');
   if(i<0)i=2;
   dockFractions(i).forEach((slot,n)=>{
    const b=buttons[n];b.style.setProperty('--ux32-left',slot.left*100+'%');
    b.style.setProperty('--ux32-width',slot.width*100+'%');
    b.toggleAttribute('data-ux32-selected',slot.selected);
   });
  }
  nav.dataset.v3='true';nav.dataset.ux32='true';
  document.documentElement.classList.add('makar-home-v3-dock');
  update();
  // Commit the initial geometry before enabling transitions. No timer or
  // additional animation frame: a one-time layout read on dock construction.
  void inner.offsetWidth;nav.dataset.ux32Ready='true';
  new MutationObserver(update).observe(nav,{attributes:true,attributeFilter:['data-active','hidden']});
 }
 // Preserve the original shared Home dock acquisition and visibility lifecycle.
 const controller=window.makarDock;
 if(controller&&window.makarAdventureCraftedPreview===true){
  let homeClients=0;
  controller.acquireV3HomeDock=()=>{homeClients++;let live=true;return ()=>{if(live){live=false;homeClients--;}};};
  const mount=controller.mount;
  controller.mount=function(i,fn,visible=true){
   const sharedHome=homeClients>0&&i===2&&document.documentElement.classList.contains('adventure-crafted-home');
   const result=mount.call(this,i,fn,visible||sharedHome);attach();return result;
  };
 }
 function watch(){
  attach();new MutationObserver(records=>{if(records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.id==='makar-shared-dock'||n.querySelector?.('#makar-shared-dock')))))attach();}).observe(document.body,{childList:true});
 }
 if(document.body)watch();else document.addEventListener('DOMContentLoaded',watch,{once:true});
})();

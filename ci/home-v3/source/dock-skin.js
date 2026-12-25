// Persistent visual dock shared by Home and all four categories. The existing
// controller still owns routing, lifecycle, popups, and accessibility.
(function(){
 if(typeof document==='undefined'||typeof MutationObserver==='undefined')return;
 const tabs=['map','rating','home','team','shop'];
 const labels=['Карта','Рейтинг','Главная','Команда','Магазин'];
 const url=name=>new URL('adventure-crafted/home-v3/assets/'+name+'.webp',document.baseURI).href;
 function image(name,cls){
  const im=document.createElement('img');im.src=url(name);im.alt='';im.draggable=false;im.className=cls;im.setAttribute('aria-hidden','true');return im;
 }
 function attach(){
  const nav=document.getElementById('makar-shared-dock');if(!nav||nav.dataset.v3)return;
  const inner=nav.querySelector('.ac-dock-art');
  const buttons=tabs.map(t=>nav.querySelector('button[data-tab="'+t+'"]'));
  // Leave a working legacy dock intact if a different UI variant is active.
  if(!inner||buttons.some(b=>!b||b.parentElement!==inner))return;
  // No previous Harmony skin may paint a second background or change our
  // height. Only the constructed V3 dock loses these decorative classes.
  nav.classList?.remove('harmony41-dock','harmony42-dock','polish44-dock');
  if(!document.getElementById('makar-v3-dock-css')){
   const css=document.createElement('style');css.id='makar-v3-dock-css';css.textContent=`
 html.adventure-crafted-preview.makar-home-v3-dock{--ac-dock-width:min(calc(100vw - env(safe-area-inset-left,0px) - env(safe-area-inset-right,0px)),540px,calc(var(--atlantis-screen-height,100dvh)*.57));--ac-dock-height:calc(var(--ac-dock-width)*.238);--ac-dock-bar-height:calc(var(--ac-dock-width)*.185);--ac-dock-lift:calc(var(--ac-dock-height) - var(--ac-dock-bar-height));--ac-dock-drop:0px;--ac-dock-tail:0px;--author-shared-dock-height:var(--ac-dock-height)!important;--ac-content-bottom:calc(var(--author-shared-dock-height) - var(--ac-dock-height)*.19)}
 html.adventure-crafted-preview.makar-home-v3-dock body #makar-shared-dock.adventure-crafted-dock[data-v3][data-active]{height:var(--ac-dock-height)!important;width:100%!important;background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important}
 html.adventure-crafted-preview.makar-home-v3-dock body #makar-shared-dock[data-v3][data-active] .ac-dock-art{width:var(--ac-dock-width)!important;height:var(--ac-dock-height)!important;background:transparent!important;border:0!important;box-shadow:none!important}
 #makar-shared-dock[data-v3]::before,#makar-shared-dock[data-v3]::after,#makar-shared-dock[data-v3] .ac-dock-art::after{display:none!important;content:none!important}
 #makar-shared-dock[data-v3] .ac-dock-image{display:none!important}
 #makar-shared-dock[data-v3] .ac-dock-art::before{display:none!important;content:none!important;background:none!important}
 #makar-shared-dock[data-v3] .v3-flat-dock{position:absolute;inset:22.2689% 0 0;width:100%;border-radius:0!important;background:linear-gradient(to bottom,#6191ac 0%,#a4c4d3 2.3%,#6298b4 5.2%,#4a85a5 9.5%,#3c7899 18%,#336987 56%,#2b5777 90%,#244963 100%);pointer-events:none}
 #makar-shared-dock[data-v3] .v3-dock-divider{position:absolute;top:31.6%;height:59.85%;width:1px;background:#244e6b;box-shadow:1px 0 #83abc0;pointer-events:none}
 #makar-shared-dock[data-v3] .v3-dock-divider[data-covered]{visibility:hidden!important;box-shadow:none!important}
 #makar-shared-dock[data-v3] .v3-dock-icon{position:absolute;top:30.04%;width:14%;height:61.41%;object-fit:contain;filter:drop-shadow(1px 2px 2px #123150);pointer-events:none;transition:top .26s cubic-bezier(.22,.75,.25,1),left .26s cubic-bezier(.22,.75,.25,1),width .26s cubic-bezier(.22,.75,.25,1),height .26s cubic-bezier(.22,.75,.25,1)}
 #makar-shared-dock[data-v3] .v3-dock-icon[data-selected]{top:6%;width:17.5%;height:62%}
 #makar-shared-dock[data-v3] .v3-lens{position:absolute;left:0;top:0;bottom:0;width:22.5%;pointer-events:none;transform:translate3d(var(--v3-lens-x,172.2222%),0,0);transition:transform .28s cubic-bezier(.22,.75,.25,1)}
 html.golden-immersive.adventure-crafted-home.atlantis-viewport-stable body #makar-shared-dock.adventure-crafted-dock[data-v3][data-active]{position:absolute!important;top:calc(var(--atlantis-screen-height,100lvh) - var(--ac-dock-height))!important;bottom:auto!important}

 #makar-shared-dock[data-v3] .v3-lens-plate{position:absolute;inset:1px;border-radius:20% / 21%;background:linear-gradient(to bottom,#a0bfce 0%,#6c9db5 23%,#214863 100%);box-shadow:0 2px 5px rgba(14,22,33,.57);pointer-events:none}
 #makar-shared-dock[data-v3] .v3-lens-plate::after{content:'';position:absolute;inset:2px;border-radius:18% / 19%;border:1px solid rgba(189,214,234,.38);background:linear-gradient(to bottom,#6194b1 0%,#4380a0 35%,#2d5c79 100%)}
 #makar-shared-dock[data-v3] .v3-dock-label{position:absolute;top:68%;bottom:5%;width:22.5%;pointer-events:none;display:flex;align-items:center;justify-content:center;color:#fff9df;text-align:center;font:900 clamp(11px,4vw,20px) "Makar Sapphire Soft","M PLUS Rounded 1c",Arial,sans-serif;text-shadow:0 2px 2px #123150;line-height:1;white-space:nowrap}
 #makar-shared-dock[data-v3] button[data-tab]{z-index:2;left:var(--v3-slot)!important;width:20%!important;top:var(--v3-top)!important}
 @media(prefers-reduced-motion:reduce){#makar-shared-dock[data-v3] .v3-lens,#makar-shared-dock[data-v3] .v3-dock-icon{transition:none!important}}
 `;document.head.append(css);
  }
  const bar=document.createElement('div');bar.className='v3-flat-dock';bar.setAttribute('aria-hidden','true');nav.insertBefore(bar,inner);
  const dividers=[];for(let n=1;n<5;n++){const divider=document.createElement('span');divider.className='v3-dock-divider';divider.setAttribute('aria-hidden','true');divider.style.left=n*20+'%';inner.insertBefore(divider,buttons[0]);dividers.push(divider);}
  const icons=tabs.map((tab,n)=>{const im=image('icons/'+(tab==='rating'?'ranking':tab),'v3-dock-icon');im.style.left=(n*20+3)+'%';return im;});
  const lens=document.createElement('div');lens.className='v3-lens';
  const plate=document.createElement('div');plate.className='v3-lens-plate';plate.setAttribute('aria-hidden','true');
  lens.setAttribute('aria-hidden','true');lens.append(plate);
  const label=document.createElement('span');label.className='v3-dock-label';label.setAttribute('aria-hidden','true');
  // The plate travels underneath stationary slot icons. Only the destination
  // icon grows; the active label fades in at its new location.
  inner.insertBefore(lens,buttons[0]);for(const im of icons)inner.insertBefore(im,buttons[0]);inner.insertBefore(label,buttons[0]);
  let selected=-1,labelMotion,dividerTimer;const travel=new Set();
  const updateDividers=i=>dividers.forEach((divider,n)=>divider.toggleAttribute('data-covered',n+1===i||n+1===i+1||travel.has(n+1)));
  const update=()=>{
   const raw=nav.dataset.active;
   let i=raw!==undefined&&raw!==''?Number(raw):NaN;
   if(!Number.isInteger(i)||i<0||i>4)i=tabs.indexOf(raw);
   if(i<0)i=buttons.findIndex(b=>b.getAttribute('aria-current')==='page');
   if(i<0)i=2;
   const x=Math.max(0,Math.min(77.5,i*20+10-11.25)),changed=i!==selected;
   // Hide both borders around the destination and any borders crossed by
   // the travelling lens. No separator can peek out around its rounded foot.
   const moving=changed&&selected>=0&&!nav.hidden&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches&&typeof window.setTimeout==='function';
   if(moving){
    window.clearTimeout(dividerTimer);
    for(let boundary=Math.max(1,Math.min(selected,i));boundary<=Math.min(4,Math.max(selected,i)+1);boundary++)travel.add(boundary);
    dividerTimer=window.setTimeout(()=>{travel.clear();updateDividers(selected)},300);
   }else if(changed){window.clearTimeout?.(dividerTimer);travel.clear();}
   updateDividers(i);
   lens.style.setProperty('--v3-lens-x',x/22.5*100+'%');
   label.style.left=x+'%';label.textContent=labels[i];
   icons.forEach((im,n)=>{im.toggleAttribute('data-selected',n===i);im.style.left=(n===i?x+2.5:n*20+3)+'%';});
   if(changed&&selected>=0&&!nav.hidden&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
    labelMotion?.cancel();labelMotion=label.animate?.([{opacity:0},{opacity:1}],{duration:140,delay:105,fill:'backwards',easing:'ease-out'});
   }
   selected=i;
   buttons.forEach((b,n)=>{b.style.setProperty('--v3-slot',n*20+'%');b.style.setProperty('--v3-top',n===i?'0':'22.2689%');});
  };
  nav.dataset.v3='true';document.documentElement.classList.add('makar-home-v3-dock');
  update();new MutationObserver(update).observe(nav,{attributes:true,attributeFilter:['data-active','hidden']});
 }
 // Home used to render a second, static selection in its canvas while the
 // DOM dock was hidden. Keep one DOM instance visible for V3 Home only.
 // A legacy or failed Home load retains its original canvas fallback.
 const controller=window.makarDock;
 if(controller&&window.makarAdventureCraftedPreview===true){
  let homeClients=0;
  controller.acquireV3HomeDock=()=>{homeClients++;let live=true;return ()=>{if(live){live=false;homeClients--;}};};
  const mount=controller.mount;
  controller.mount=function(i,fn,visible=true){
   const sharedHome=homeClients>0&&i===2&&document.documentElement.classList.contains('adventure-crafted-home');
   const result=mount.call(this,i,fn,visible||sharedHome);
   attach();return result;
  };
 }
 function watch(){
  attach();new MutationObserver(records=>{if(records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.id==='makar-shared-dock'||n.querySelector?.('#makar-shared-dock')))))attach();}).observe(document.body,{childList:true});
 }
 if(document.body)watch();else document.addEventListener('DOMContentLoaded',watch,{once:true});
})();




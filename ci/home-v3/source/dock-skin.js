// DOM-only skin. The existing dock controller owns routing, lifecycle, and
// accessibility. No assumptions about its private functions or variables.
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
  if(!document.getElementById('makar-v3-dock-css')){
   const css=document.createElement('style');css.id='makar-v3-dock-css';css.textContent=`
 html.adventure-crafted-preview.makar-home-v3-dock{--ac-dock-height:calc(var(--ac-dock-width)*.238);--ac-dock-drop:0px;--ac-dock-tail:0px;--author-shared-dock-height:var(--ac-dock-height)!important;--ac-content-bottom:calc(var(--author-shared-dock-height) - var(--ac-dock-height)*.19)}
 #makar-shared-dock[data-v3] .ac-dock-image{display:none!important}
 #makar-shared-dock[data-v3] .ac-dock-art::before{display:none!important;content:none!important;background:none!important}
 #makar-shared-dock[data-v3] .v3-flat-dock{position:absolute;inset:22.2689% 0 0;width:100%;border-radius:0!important;background:linear-gradient(to bottom,#4d779a 0%,#7797b1 2.3%,#52789c 5.2%,#3c6187 9.5%,#345a82 18%,#284b71 56%,#203d60 90%,#19334f 100%);pointer-events:none}
 #makar-shared-dock[data-v3] .v3-dock-divider{position:absolute;top:31.6%;height:59.85%;width:1px;background:#213c5c;box-shadow:1px 0 #5e80a0;pointer-events:none}
 #makar-shared-dock[data-v3] .v3-dock-icon{position:absolute;top:30.04%;width:14%;height:61.41%;object-fit:contain;filter:drop-shadow(1px 2px 2px #123150);pointer-events:none}
 #makar-shared-dock[data-v3] .v3-lens{position:absolute;top:0;bottom:0;width:24.8%;pointer-events:none;transition:left .16s ease}
 #makar-shared-dock[data-v3] .v3-lens-plate{position:absolute;inset:1px;border-radius:20% / 21%;background:linear-gradient(to bottom,#87a9c3 0%,#527899 23%,#1b3857 100%);box-shadow:0 2px 5px rgba(14,22,33,.57);pointer-events:none}
 #makar-shared-dock[data-v3] .v3-lens-plate::after{content:'';position:absolute;inset:2px;border-radius:18% / 19%;border:1px solid rgba(189,214,234,.30);background:linear-gradient(to bottom,#527da2 0%,#3b6388 35%,#2b4b6c 100%)}
 #makar-shared-dock[data-v3] .v3-lens>img:nth-child(2){position:absolute;top:6%;left:12.5%;width:75%;height:62%;object-fit:contain;filter:drop-shadow(1px 2px 2px #123150)}
 #makar-shared-dock[data-v3] .v3-lens>span{position:absolute;top:68%;bottom:5%;left:0;right:0;display:flex;align-items:center;justify-content:center;color:#fff9df;text-align:center;font:900 clamp(11px,4vw,20px) "Makar Sapphire Soft","M PLUS Rounded 1c",Arial,sans-serif;text-shadow:0 2px 2px #123150;line-height:1;white-space:nowrap}
 #makar-shared-dock[data-v3] button[data-tab]{z-index:2;left:var(--v3-slot)!important;width:20%!important;top:var(--v3-top)!important}
 @media(prefers-reduced-motion:reduce){#makar-shared-dock[data-v3] .v3-lens{transition:none}}
 `;document.head.append(css);
  }
  const bar=document.createElement('div');bar.className='v3-flat-dock';bar.setAttribute('aria-hidden','true');nav.insertBefore(bar,inner);
  for(let n=1;n<5;n++){const divider=document.createElement('span');divider.className='v3-dock-divider';divider.setAttribute('aria-hidden','true');divider.style.left=n*20+'%';inner.insertBefore(divider,buttons[0]);}
  const icons=tabs.map((tab,n)=>{const im=image('icons/'+(tab==='rating'?'ranking':tab),'v3-dock-icon');im.style.left=(n*20+3)+'%';return im;});
  const lens=document.createElement('div');lens.className='v3-lens';
  const plate=document.createElement('div');plate.className='v3-lens-plate';plate.setAttribute('aria-hidden','true');
  const icon=image('icons/home',''),label=document.createElement('span');lens.append(plate,icon,label);
  for(const im of icons)inner.insertBefore(im,buttons[0]);inner.insertBefore(lens,buttons[0]);
  const update=()=>{
   const raw=nav.dataset.active;
   let i=raw!==undefined&&raw!==''?Number(raw):NaN;
   if(!Number.isInteger(i)||i<0||i>4)i=tabs.indexOf(raw);
   if(i<0)i=buttons.findIndex(b=>b.getAttribute('aria-current')==='page');
   if(i<0)i=2;
   lens.style.left=Math.max(0,Math.min(75.2,i*20+10-12.4))+'%';
   const src=url('icons/'+(tabs[i]==='rating'?'ranking':tabs[i]));if(icon.src!==src)icon.src=src;
   label.textContent=labels[i];
   icons.forEach((im,n)=>{im.style.visibility=n===i?'hidden':'visible';});
   buttons.forEach((b,n)=>{b.style.setProperty('--v3-slot',n*20+'%');b.style.setProperty('--v3-top',n===i?'0':'22.2689%');});
  };
  nav.dataset.v3='true';document.documentElement.classList.add('makar-home-v3-dock');
  update();new MutationObserver(update).observe(nav,{attributes:true,attributeFilter:['data-active','hidden']});
 }
 function watch(){
  attach();new MutationObserver(records=>{if(records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.id==='makar-shared-dock'||n.querySelector?.('#makar-shared-dock')))))attach();}).observe(document.body,{childList:true});
 }
 if(document.body)watch();else document.addEventListener('DOMContentLoaded',watch,{once:true});
})();


// DOM dock skin injected into the existing shared-dock controller. The
// existing routes, category dialog lifecycle and button semantics are kept.
function installV3Dock(inner){
 nav.dataset.v3='true';
 const v3css=document.createElement('style');
 v3css.textContent=`
 html.adventure-crafted-preview:has(#makar-shared-dock[data-v3]){--ac-dock-height:calc(var(--ac-dock-width)*.238);--ac-dock-drop:0px;--ac-dock-tail:var(--ac-dock-safe);--author-shared-dock-height:calc(var(--ac-dock-height) + var(--ac-dock-tail))!important;--ac-content-bottom:calc(var(--author-shared-dock-height) - var(--ac-dock-height)*.19)}
 #makar-shared-dock[data-v3] .ac-dock-image{display:none!important}
 #makar-shared-dock[data-v3] .ac-dock-art::before{top:26.5%;background:#00848c}
 #makar-shared-dock[data-v3] .v3-flat-dock{position:absolute;inset:26.5% 0 auto;width:100%;height:calc(73.5% + var(--ac-dock-tail));pointer-events:none}
 #makar-shared-dock[data-v3] .v3-dock-icon{position:absolute;top:33%;width:14%;height:58%;object-fit:contain;pointer-events:none}
 #makar-shared-dock[data-v3] .v3-lens{position:absolute;top:0;bottom:0;width:24.8%;pointer-events:none;transition:left .16s ease}
 #makar-shared-dock[data-v3] .v3-lens>img:first-child{position:absolute;inset:0;width:100%;height:calc(100% + var(--ac-dock-tail))}
 #makar-shared-dock[data-v3] .v3-lens>img:nth-child(2){position:absolute;top:5%;left:12.5%;width:75%;height:64%;object-fit:contain}
 #makar-shared-dock[data-v3] .v3-lens>span{position:absolute;top:76%;left:0;right:0;color:#fff9df;text-align:center;font:900 clamp(11px,4vw,20px) system-ui,sans-serif;text-shadow:0 1px 2px #07484b;line-height:1.1;white-space:nowrap}
 #makar-shared-dock[data-v3] .ac-dock-hit{z-index:2}
 @media(prefers-reduced-motion:reduce){#makar-shared-dock[data-v3] .v3-lens{transition:none}}
 `;
 document.head.append(v3css);
 const url=(name)=>new URL('adventure-crafted/home-v3/assets/'+name+'.webp',document.baseURI).href;
 const img=(name,cls)=>{const im=document.createElement('img');im.src=url(name);im.alt='';im.draggable=false;im.className=cls;im.setAttribute('aria-hidden','true');return im;};
 inner.insertBefore(img('panels/bottom-nav','v3-flat-dock'),buttons[0]);
 const icons=tabs.map((tab,n)=>{const im=img('icons/'+(tab==='rating'?'ranking':tab),'v3-dock-icon');im.style.left=(n*20+3)+'%';inner.insertBefore(im,buttons[0]);return im;});
 const lens=document.createElement('div');lens.className='v3-lens';
 const icon=img('icons/home',''),label=document.createElement('span');lens.append(img('panels/active-lens',''),icon,label);
 inner.insertBefore(lens,buttons[0]);
 nav.v3SetActive=i=>{
  lens.style.left=Math.max(0,Math.min(75.2,i*20+10-12.4))+'%';
  icon.src=url('icons/'+(tabs[i]==='rating'?'ranking':tabs[i]));label.textContent=labels[i];
  icons.forEach((im,n)=>{im.style.visibility=n===i?'hidden':'visible';});
  buttons.forEach((b,n)=>{b.style.left=n*20+'%';b.style.width='20%';b.style.top=n===i?'0':'26.5%';});
 };
 nav.v3SetActive(active);
}

// Sapphire UI Performance 2.0. Screen changes are immediate; only small controls animate.
(function (win) {
 if (!win || win.makarNavigationMotion) return;
 const doc=win.document, pending=new WeakMap(), nudges=new WeakMap();
 const enabled=()=>doc.documentElement?.classList.contains('adventure-crafted-preview')===true;
 const allowed=()=>enabled()&&!doc.hidden&&!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const names={modal:'ma-window-out',page:'ma-page-out'};
 function reset(node){
  if(!node)return;
  const state=pending.get(node);
  if(state){state.finish();node.inert=state.inert;pending.delete(node);}
  node.removeAttribute('data-ma-leaving');
 }
 function enter(node,kind,dir=1){
  if(!node||!enabled())return;
  reset(node);
  node.style.setProperty('--ma-nav-origin',dir<0?'left':'right');
  node.setAttribute('data-ma-motion',kind);
 }
 function leave(node,kind='modal',dir=1){
  // Never wait for a full-screen fade when the dock is switched.
  if(kind==='category')return Promise.resolve();
  if(!node||!node.isConnected||!allowed()||!names[kind])return Promise.resolve();
  const existing=pending.get(node);if(existing)return existing.promise;
  let resolve,timer,done=false;
  const promise=new Promise(r=>{resolve=r;});
  const inert=node.inert===true;
  const finish=()=>{
   if(done)return;done=true;win.clearTimeout(timer);
   node.removeEventListener('animationend',onEnd);doc.removeEventListener('visibilitychange',onHidden);
   resolve();
  };
  const onEnd=event=>{if(event.animationName===names[kind]&&event.target===node)finish();};
  const onHidden=()=>{if(doc.hidden)finish();};
  pending.set(node,{promise,finish,inert});
  try{
   node.inert=true;
   node.addEventListener('animationend',onEnd);
   doc.addEventListener('visibilitychange',onHidden);
   timer=win.setTimeout(finish,175);
   node.setAttribute('data-ma-leaving',kind);
  }catch{finish();}
  return promise;
 }
 function nudge(node,dir=1){
  if(!node||!node.isConnected||!allowed()||node.closest('[data-ma-leaving]'))return;
  // Animate a single selected button, not the scroll wrapper or its pictures.
  const owner=node.closest('dialog, .ac-profile-root');
  const button=owner?.querySelector(':is(.rating-tabs,.team-tabs,.shop-tabs,.ac-profile-tabs,.ac-activity-tabs) button[aria-pressed="true"]:not(:disabled)');
  if(!button||!button.isConnected)return;
  try{
   nudges.get(button)?.cancel();
   const anim=button.animate?.([{transform:'scale(.975)'},{transform:'none'}],{duration:105,easing:'ease-out'});
   if(anim)nudges.set(button,anim);
  }catch{/* Decoration must never delay navigation. */}
 }
 const art=['featured','chest','coins','crystals','gift'].map(n=>'adventure-crafted/shop/'+n+'.webp').concat(['J1_A10_coin_M','J1_A12_purple_diamond','J1_A11_heart_empty'].map(n=>'atlantis-j-review/assets/Author_UI_2_1/'+n+'.webp'));
 const warmed=[];
 let started=false;
 function idle(fn){if(typeof win.requestIdleCallback==='function')win.requestIdleCallback(fn,{timeout:2000});else win.setTimeout(fn,450);}
 function warmShop(){
  if(started||!enabled()||doc.hidden||typeof win.Image!=='function')return;
  started=true;
  let index=0;
  function next(){
   if(doc.hidden){started=false;return;}
   if(index>=art.length)return;
   idle(()=>{
    if(doc.hidden){started=false;return;}
    const img=new win.Image();img.decoding='async';img.fetchPriority='low';
    let done=false;
    const finish=ok=>{if(done)return;done=true;img.onload=img.onerror=null;if(ok&&warmed.length<art.length)warmed.push(img);index++;next();};
    img.onload=()=>{if(typeof img.decode==='function')img.decode().then(()=>finish(true),()=>finish(true));else finish(true);};
    img.onerror=()=>finish(false);
    img.src=new URL(art[index],doc.baseURI).href;
   });
  }
  next();
 }
 win.makarNavigationMotion={enter,leave,reset,nudge,warmShop};
})(typeof window==='undefined'?undefined:window);

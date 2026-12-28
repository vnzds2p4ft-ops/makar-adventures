// Makar Navigation & Popup Motion 1.0. The owners still close and dispose their
// surfaces; animation never opens a second modal or changes gameplay state.
(function (win) {
 if (!win || win.makarNavigationMotion) return;
 const doc=win.document, pending=new WeakMap(), nudges=new WeakMap();
 const enabled=()=>doc.documentElement?.classList.contains('adventure-crafted-preview')===true;
 const allowed=()=>enabled()&&!doc.hidden&&!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const names={category:'ma-nav-out',modal:'ma-window-out',page:'ma-page-out'};
 function reset(node){
  if(!node)return;
  const state=pending.get(node);
  if(state){state.finish();node.inert=state.inert;pending.delete(node);}
  node.removeAttribute('data-ma-leaving');
 }
 function enter(node,kind,dir=1){
  if(!node||!enabled())return;
  reset(node);
  node.style.setProperty('--ma-nav-in-x',dir<0?'-11px':'11px');
  node.setAttribute('data-ma-motion',kind);
 }
 function leave(node,kind='modal',dir=1){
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
  const onEnd=event=>{
   if(event.animationName!==names[kind])return;
   if(kind==='category'||event.target===node)finish();
  };
  const onHidden=()=>{if(doc.hidden)finish();};
  pending.set(node,{promise,finish,inert});
  try{
   node.inert=true;
   node.style.setProperty('--ma-nav-out-x',dir<0?'8px':'-8px');
   node.addEventListener('animationend',onEnd);
   doc.addEventListener('visibilitychange',onHidden);
   // Bound the delay even when CSS/animation events aren't available.
   timer=win.setTimeout(finish,kind==='category'?135:175);
   node.setAttribute('data-ma-leaving',kind);
  }catch{finish();}
  return promise;
 }
 function nudge(node,dir=1){
  if(!node||!node.isConnected||!allowed()||node.closest('[data-ma-leaving]'))return;
  try{
   nudges.get(node)?.cancel();
   const anim=node.animate?.([{opacity:.80,transform:'translate3d('+(dir<0?-7:7)+'px,0,0)'},{opacity:1,transform:'translate3d(0,0,0)'}],{duration:155,easing:'cubic-bezier(.22,.76,.26,1)'});
   if(anim)nudges.set(node,anim);
  }catch{/* Decorative motion has a static fallback. */}
 }
 win.makarNavigationMotion={enter,leave,reset,nudge};
})(typeof window==='undefined'?undefined:window);

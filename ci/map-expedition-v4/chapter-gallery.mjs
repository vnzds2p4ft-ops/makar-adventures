// Makar's Adventures — original chapter gallery; existing campaign remains authoritative.
import {seenKey,planRoute,createRoutePainter} from './route-motion.mjs?v=4';
import {worlds,activeLimit} from '../../painting-collection-data.mjs';
const ids=['atlantis','jungle','safari','dinosaurs','egypt','ice'];
export function galleryModel(progress,qa){
 const done=new Set(progress.completed),currentLevel=qa?.level??progress.unlocked;
 return worlds.map((w,i)=>{
  const count=Array.from({length:w.last-w.first+1},(_,n)=>w.first+n).filter(n=>done.has(n)).length;
  const ready=!!qa||progress.unlocked>=w.first,finished=!qa&&count===w.last-w.first+1;
  const current=currentLevel>=w.first&&currentLevel<=w.last&&!progress.finished;
  return {...w,art:String(i+1).padStart(2,'0')+'-'+ids[i],count,ready:ready&&w.first<=activeLimit,finished,current,currentLevel};
 });
}
const E=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el};
function button(cls,text,fn){const el=E('button',cls,text);el.type='button';if(fn)el.addEventListener('click',fn);return el}
function link(cls,text,href){const el=E('a',cls,text);el.href=href;return el}
const art=(file,layer)=>new URL('../home-v3/assets/'+layer+'/'+file+'.webp'+(layer==='actions'?'?v=7':''),import.meta.url).href;
function picture(card,large=false,near=false){
 const frame=E('div','mc-picture'+(large?' mc-picture-large':''));
 const id=card.art.slice(3);
 const bg=E('img','mc-picture-bg');bg.alt=card.name;bg.src=art(id+'-landscape','scenes');bg.loading=card.current||large||near?'eager':'lazy';bg.decoding='async';bg.draggable=false;
 const fg=E('img','mc-picture-bg');fg.alt='';if(card.current&&!large)fg.src=art(id+'-foreground','scenes');fg.loading=bg.loading;fg.decoding='async';fg.draggable=false;fg.style.pointerEvents='none';
 frame.append(bg);if(card.current&&!large)frame.append(fg);return frame;
}
export function mountChapterGallery({getSnapshot,providedHost,onAction,signal,qa,levelFor}){
 const embedded=!!providedHost,host=providedHost??document.querySelector('body.premium-map-page main');
 if(!host||signal?.aborted||host.querySelector('.mc-gallery'))return false;
 const legacy=E('div','author-map-legacy');legacy.hidden=true;
 const shell=E('section','mc-gallery mc-expedition');shell.setAttribute('aria-label','Главы приключений');
 const header=E('header','mc-header');header.append(E('h1','','Карта'));
 const menu=button('mc-menu','⋯',openMenu);menu.setAttribute('aria-label','Дополнительные действия карты');header.append(menu);
 const scroll=E('div','mc-scroll');scroll.setAttribute('role','region');scroll.setAttribute('aria-label','Главы приключений');scroll.tabIndex=0;
 const list=E('div','mc-chapters');scroll.append(list);
 const sheet=E('dialog','mc-sheet');sheet.setAttribute('aria-labelledby','mc-sheet-title');
 const top=E('div','mc-sheet-top'),title=E('h2','','');title.id='mc-sheet-title';const close=button('mc-close','×',()=>void dismissSheet());close.setAttribute('aria-label','Закрыть');top.append(title,close);
 const content=E('div','mc-sheet-content');sheet.append(top,content);shell.append(header,scroll,sheet);
 const route=E('canvas','mc-route');route.setAttribute('aria-hidden','true');
 const painter=createRoutePainter(list,route);
 let previous;try{previous=JSON.parse(globalThis.localStorage?.getItem(seenKey)||'null')}catch{}
 const reduce=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 let snapshot,models=[],disposed=false,frame=0,lastFocus=null,moved=[];
 function bar(card,from){const outer=E('div','mc-expedition-progress');outer.setAttribute('role','progressbar');outer.setAttribute('aria-label','Прогресс главы');outer.setAttribute('aria-valuemin','0');outer.setAttribute('aria-valuemax',String(card.last-card.first+1));outer.setAttribute('aria-valuenow',String(card.count));const fill=E('span','mc-expedition-fill');fill.style.width=(100*card.count/(card.last-card.first+1))+'%';if(from!==undefined&&card.count>from){fill.style.setProperty('--me-bar-from',String(from/card.count));fill.dataset.animate='true'}outer.append(fill);return outer}
 
 function restoreAux(){for(const {node,placeholder} of moved)if(placeholder.parentNode)placeholder.replaceWith(node);moved=[];content.replaceChildren()}
 function closeSheet(){if(sheet.open)sheet.close();window.makarNavigationMotion?.reset(sheet)}
 let closingSheet;
 function dismissSheet(){
  if(closingSheet||!sheet.open||disposed)return closingSheet;
  const motion=window.makarNavigationMotion;
  closingSheet=Promise.resolve().then(()=>motion?.leave(sheet,'modal')).catch(()=>{}).then(()=>{if(!disposed&&sheet.open)closeSheet()}).finally(()=>{closingSheet=undefined});
  return closingSheet;
 }
 function start(name){
  if(!sheet.open)lastFocus=document.activeElement;
  restoreAux();title.textContent=name;
  if(!sheet.open){if(typeof sheet.showModal==='function')sheet.showModal();else sheet.setAttribute('open','');window.makarNavigationMotion?.enter(sheet,'modal')}
 }
 sheet.addEventListener('close',()=>{window.makarNavigationMotion?.reset(sheet);restoreAux();lastFocus?.focus?.();lastFocus=null});
 sheet.addEventListener('cancel',event=>{event.preventDefault();void dismissSheet()});
 sheet.addEventListener('click',event=>{if(event.target===sheet){const b=sheet.getBoundingClientRect();if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)void dismissSheet()}});
 function levelAction(n,cls,label){
  if(qa)return button(cls,label,()=>{closeSheet();qa.select(n)});
  const m=levelFor(n,snapshot.progress,snapshot.wallet);
  if(m.open&&m.href)return link(cls,label,m.href);
  const b=button(cls,label);b.disabled=true;return b;
 }
 function details(card){
  if(!card.ready)return;
  start(card.name);content.append(picture(card,true));
  const caption=E('p','mc-detail-caption','Уровни '+card.first+'–'+card.last);content.append(caption,bar(card),E('p','mc-progress-caption',card.count+' / '+(card.last-card.first+1)));
  if(card.current&&card.ready)content.append(levelAction(card.currentLevel,'mc-action mc-continue','Продолжить · '+card.currentLevel));
  const grid=E('div','mc-levels');grid.setAttribute('aria-label','Уровни главы');
  for(let n=card.first;n<=card.last;n++){
   const b=levelAction(n,'mc-level',String(n));
   if(n===card.currentLevel){b.dataset.current='true';b.setAttribute('aria-current','step')}
   if(snapshot.progress.completed.includes(n))b.dataset.done='true';
   b.setAttribute('aria-label','Уровень '+n);grid.append(b);
  }
  content.append(grid);
 }
 function jump(smooth=false,includePrevious=false){
  const cards=Array.from(list.querySelectorAll('.mc-chapter'));
  const index=cards.findIndex(c=>c.dataset.current==='true');
  const card=cards[Math.max(0,index-(includePrevious?1:0))];
  if(!card)return;
  // Align the current chapter to the first content row; no clipped previous card on entry.
  const y=scroll.scrollTop+card.getBoundingClientRect().top-scroll.getBoundingClientRect().top-12;
  scroll.scrollTo({top:Math.max(0,y),behavior:smooth&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'smooth':'auto'});
 }
 function send(action){closeSheet();onAction?.(action)}
 function moveAux(id){
  const node=document.getElementById(id);if(!node?.parentNode||shell.contains(node))return;
  const placeholder=document.createComment('gallery restore '+id);node.before(placeholder);moved.push({node,placeholder});content.append(node);if(node.tagName==='DETAILS')node.open=true;
 }
 function openMenu(){
  start(qa?'Тестовая карта':'Карта');
  const items=E('div','mc-menu-list');items.append(button('mc-action','К текущей главе',()=>{closeSheet();jump(true)}));
  if(qa){
   items.append(button('mc-action','Выбрать препятствие',()=>{closeSheet();qa.picker()}),button('mc-action','Выйти из тестового режима',()=>{closeSheet();qa.exit()}));
  }else if(embedded){
   items.append(button('mc-action','Награды',()=>send('rewards')),button('mc-action','Ежедневные награды',()=>send('shop')),button('mc-action','Коллекция картин',()=>send('gallery')),link('mc-action','Дневник','./story.html'));
  }else{
   items.append(button('mc-action','Награды',()=>{start('Награды');['map-rewards','map-daily','chapter-rewards-preview'].forEach(moveAux)}),button('mc-action','Коллекция и обучение',()=>{start('Коллекция');['painting-collection-preview','makar-tutorial'].forEach(moveAux)}),link('mc-action','Дневник','./story.html'));
  }
  content.append(items);
 }
 function render(){
  snapshot=getSnapshot();models=galleryModel(snapshot.progress,qa);list.replaceChildren(route);
  const plan=planRoute(previous,models,{qa:!!qa,reduced:reduce()});
  for(const [index,card] of models.entries()){
   const el=E('article','mc-chapter');el.dataset.chapter=String(card.chapter);el.dataset.state=card.finished?'done':card.current?'current':card.ready?'open':'locked';if(card.current)el.dataset.current='true';
   const h=E('h2','mc-chapter-name',card.name);
   const node=E('span','mc-route-node',card.finished?'✓':String(card.chapter));node.setAttribute('aria-hidden','true');
   const photo=picture(card,false,index<3);
   if(card.ready){const hit=button('mc-picture-hit','',()=>details(card));hit.setAttribute('aria-label','Открыть главу '+card.name);photo.append(hit)}
   const lock=()=>{const im=E('img','mc-lock');im.src=art('sapphire-lock','actions');im.alt='Глава закрыта';im.draggable=false;im.loading='lazy';im.decoding='async';return im};
   if(!card.ready)photo.append(lock());
   if(plan.reveals.includes(card.chapter)){el.dataset.reveal='true';const fx=lock();fx.className='mc-unlock-fx';fx.alt='';fx.setAttribute('aria-hidden','true');fx.addEventListener('animationend',()=>{fx.remove();delete el.dataset.reveal});photo.append(fx)}
   el.append(photo,h,node);
   const unlock=E('div','mc-chapter-unlock','Уровень '+card.first);
   unlock.setAttribute('aria-label','Глава открывается с уровня '+card.first);
   if(card.current&&card.ready){
    const foot=E('div','mc-expedition-footer');const left=E('div','mc-expedition-stats');left.append(E('p','mc-range','Уровни '+card.first+'–'+card.last),bar(card,plan.from[index].count),E('span','mc-progress-caption',card.count+' / '+(card.last-card.first+1)));
    foot.append(left,button('mc-action','Открыть',()=>details(card)));el.append(unlock,foot);unlock.hidden=true;
   }else{
    const status=E('div','mc-expedition-status');status.append(E('strong','',card.finished?'Глава пройдена':card.ready?'Глава открыта':'Откроется с уровня '+card.first),E('small','','Уровни '+card.first+'–'+card.last));el.append(status,unlock);unlock.hidden=true;
   }
   list.append(el);
  }
  painter.update(plan);
  if(!qa){previous=plan.next;try{globalThis.localStorage?.setItem(seenKey,JSON.stringify(plan.next))}catch{}}

 }
 function refresh(event){if(event?.key===seenKey)return;if(!disposed){const y=scroll.scrollTop;render();scroll.scrollTop=y}}
 function onPageHide(event){if(event.persisted){closeSheet();return;}destroy()}
 function onPageShow(event){if(event.persisted&&!disposed)refresh()}
 function destroy(){
  if(disposed)return;disposed=true;painter.destroy();if(frame)cancelAnimationFrame(frame);window.removeEventListener('storage',refresh);window.removeEventListener('pagehide',onPageHide);window.removeEventListener('pageshow',onPageShow);signal?.removeEventListener('abort',destroy);
  closeSheet();restoreAux();shell.remove();if(embedded)legacy.remove();else {host.append(...Array.from(legacy.children));legacy.remove();document.body.classList.remove('mc-gallery-active','author-map-active','ac-map-active')}
 }
 try{
  const old=Array.from(host.children);old.forEach(n=>legacy.append(n));host.append(legacy,shell);
  if(!embedded)document.body.classList.add('mc-gallery-active','author-map-active','ac-map-active');
  render();frame=requestAnimationFrame(()=>{frame=0;if(!disposed)jump(false,true)});
  window.addEventListener('storage',refresh);window.addEventListener('pagehide',onPageHide);window.addEventListener('pageshow',onPageShow);signal?.addEventListener('abort',destroy,{once:true});
  return embedded?destroy:true;
 }catch(error){destroy();throw error}
}



// Makar's Adventures — original chapter gallery; existing campaign remains authoritative.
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
const art=(file,layer)=>new URL('../home-v3/assets/'+layer+'/'+file+'.webp',import.meta.url).href;
function picture(card,large=false){
 const frame=E('div','mc-picture'+(large?' mc-picture-large':''));
 const id=card.art.slice(3);
 const bg=E('img','mc-picture-bg');bg.alt=card.name;bg.src=art(id+'-landscape','scenes');bg.loading=card.current||large?'eager':'lazy';bg.decoding='async';bg.draggable=false;
 const fg=E('img','mc-picture-bg');fg.alt='';fg.src=art(id+'-foreground','scenes');fg.loading=bg.loading;fg.decoding='async';fg.draggable=false;fg.style.pointerEvents='none';
 frame.append(bg,fg);return frame;
}
export function mountChapterGallery({getSnapshot,providedHost,onAction,signal,qa,levelFor}){
 const embedded=!!providedHost,host=providedHost??document.querySelector('body.premium-map-page main');
 if(!host||signal?.aborted||host.querySelector('.mc-gallery'))return false;
 const legacy=E('div','author-map-legacy');legacy.hidden=true;
 const shell=E('section','mc-gallery');shell.setAttribute('aria-label','Главы приключений');
 const header=E('header','mc-header');header.append(E('h1','','Карта'));
 const menu=button('mc-menu','⋯',openMenu);menu.setAttribute('aria-label','Дополнительные действия карты');header.append(menu);
 const scroll=E('div','mc-scroll');scroll.setAttribute('role','region');scroll.setAttribute('aria-label','Главы приключений');scroll.tabIndex=0;
 const list=E('div','mc-chapters');scroll.append(list);
 const sheet=E('dialog','mc-sheet');sheet.setAttribute('aria-labelledby','mc-sheet-title');
 const top=E('div','mc-sheet-top'),title=E('h2','','');title.id='mc-sheet-title';const close=button('mc-close','×',()=>sheet.close());close.setAttribute('aria-label','Закрыть');top.append(title,close);
 const content=E('div','mc-sheet-content');sheet.append(top,content);shell.append(header,scroll,sheet);
 let snapshot,models=[],disposed=false,frame=0,lastFocus=null,moved=[];
 function restoreAux(){for(const {node,placeholder} of moved)if(placeholder.parentNode)placeholder.replaceWith(node);moved=[];content.replaceChildren()}
 function closeSheet(){if(sheet.open)sheet.close()}
 function start(name){
  if(!sheet.open)lastFocus=document.activeElement;
  restoreAux();title.textContent=name;
  if(!sheet.open){if(typeof sheet.showModal==='function')sheet.showModal();else sheet.setAttribute('open','')}
 }
 sheet.addEventListener('close',()=>{restoreAux();lastFocus?.focus?.();lastFocus=null});
 sheet.addEventListener('click',event=>{if(event.target===sheet){const b=sheet.getBoundingClientRect();if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)closeSheet()}});
 function levelAction(n,cls,label){
  if(qa)return button(cls,label,()=>{closeSheet();qa.select(n)});
  const m=levelFor(n,snapshot.progress,snapshot.wallet);
  if(m.open&&m.href)return link(cls,label,m.href);
  const b=button(cls,label);b.disabled=true;return b;
 }
 function details(card){
  if(!card.ready)return;
  start(card.name);content.append(picture(card,true));
  const caption=E('p','mc-detail-caption','Уровни '+card.first+'–'+card.last);content.append(caption);
  const grid=E('div','mc-levels');grid.setAttribute('aria-label','Уровни главы');
  for(let n=card.first;n<=card.last;n++){
   const b=levelAction(n,'mc-level',String(n));
   if(n===card.currentLevel){b.dataset.current='true';b.setAttribute('aria-current','step')}
   if(snapshot.progress.completed.includes(n))b.dataset.done='true';
   b.setAttribute('aria-label','Уровень '+n);grid.append(b);
  }
  content.append(grid);
 }
 function jump(smooth=false){
  const card=list.querySelector('[data-current="true"]')??list.firstElementChild;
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
  snapshot=getSnapshot();models=galleryModel(snapshot.progress,qa);list.replaceChildren();
  // Future worlds above; previous worlds below. The current card opens aligned to the content top.
  for(const card of [...models].reverse()){
   const el=E('article','mc-chapter');el.dataset.chapter=String(card.chapter);el.dataset.state=card.finished?'done':card.current?'current':card.ready?'open':'locked';if(card.current)el.dataset.current='true';
   const h=E('h2','mc-chapter-name',card.name);el.append(h);
   const photo=picture(card);
   if(card.ready){const hit=button('mc-picture-hit','',()=>details(card));hit.setAttribute('aria-label','Открыть главу '+card.name);photo.append(hit)}
   if(!card.ready){const locked=E('span','mc-lock','Закрыто');photo.append(locked)}
   el.append(photo);
   const foot=E('div','mc-chapter-foot');
   const info=E('div','mc-chapter-range');info.append(E('strong','','Уровни '+card.first+'–'+card.last));
   if(card.finished)info.append(E('small','','Пройдено'));else if(card.current)info.append(E('small','','Текущая глава'));
   foot.append(info);
   if(card.current&&card.ready)foot.append(levelAction(card.currentLevel,'mc-action mc-continue',String(card.currentLevel)));
   else if(card.ready)foot.append(button('mc-action mc-view',card.finished?'Смотреть':'Уровни',()=>details(card)));
   el.append(foot);list.append(el);
  }
 }
 function refresh(){if(!disposed){const y=scroll.scrollTop;render();scroll.scrollTop=y}}
 function destroy(){
  if(disposed)return;disposed=true;if(frame)cancelAnimationFrame(frame);window.removeEventListener('storage',refresh);window.removeEventListener('pagehide',destroy);signal?.removeEventListener('abort',destroy);
  closeSheet();restoreAux();shell.remove();if(embedded)legacy.remove();else {host.append(...Array.from(legacy.children));legacy.remove();document.body.classList.remove('mc-gallery-active','author-map-active','ac-map-active')}
 }
 try{
  const old=Array.from(host.children);old.forEach(n=>legacy.append(n));host.append(legacy,shell);
  if(!embedded)document.body.classList.add('mc-gallery-active','author-map-active','ac-map-active');
  render();frame=requestAnimationFrame(()=>{frame=0;if(!disposed)jump()});
  window.addEventListener('storage',refresh);window.addEventListener('pagehide',destroy,{once:true});signal?.addEventListener('abort',destroy,{once:true});
  return embedded?destroy:true;
 }catch(error){destroy();throw error}
}



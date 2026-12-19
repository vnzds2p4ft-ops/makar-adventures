// Read-only map diary projection; reward claims remain in the native gallery.
import {readCollection} from './painting-collection-model.mjs';
import {worlds,activeLimit} from './painting-collection-data.mjs';
const root=document.getElementById('painting-collection-preview');
if(root){
 const list=document.getElementById('painting-collection-list'),summary=document.getElementById('painting-collection-summary');
 const assets=['atlantis','jungle','safari'];
 const icon='./premium-shop/author-v1/ui/epic-chest.webp';
 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
 root.classList.add('author-collection-v2');
 const oldHint=root.querySelector(':scope > p');if(oldHint)oldHint.textContent='Собирай картины, проходя новые уровни.';
 const lightbox=make('dialog','collection-fullscreen'),back=make('button','collection-close','Назад'),title=make('h2','collection-full-title'),full=make('img','collection-full-image');
 back.type='button';full.alt='';lightbox.append(title,full,back);document.body.append(lightbox);
 const close=()=>{if(lightbox.open)lightbox.close();};
 back.addEventListener('click',close);lightbox.addEventListener('close',()=>{full.removeAttribute('src');});
 full.addEventListener('error',()=>{full.removeAttribute('src');title.textContent='Картина пока недоступна';});
 window.addEventListener('pagehide',close);
 const open=(name,path)=>{title.textContent=name;full.alt=name;full.src=path;if(!lightbox.open)lightbox.showModal();};
 const render=()=>{
  let result,wallet={};
  try{result=readCollection(window.localStorage,worlds,activeLimit);wallet=JSON.parse(window.localStorage.getItem('makar.economy.v1')||'{}')||{};}
  catch{result=readCollection({getItem(){throw Error('unavailable');}},worlds,activeLimit);}
  const claimed=Array.isArray(wallet?.rewards?.claimed)?wallet.rewards.claimed:[];
  summary.textContent=result.unavailable?'Прогресс недоступен':result.finished+' из 6 картин';
  list.replaceChildren();
  for(const p of result.paintings){
   const complete=p.status==='completed',available=result.completed>=p.first-1&&p.playable>0,art=complete&&assets[p.chapter-1]?'./premium-home/'+assets[p.chapter-1]+'.png':null;
   const card=make('article','collection-card'),heading=make('h3','collection-card-name',p.name),preview=make('div','collection-card-art');
   const image=make('img',art?'collection-painted':'collection-chest');image.src=art||icon;image.alt=art?p.name:'';image.loading='lazy';
   const hint=make('span','collection-art-hint',complete?'Изображение готовится':!p.playable?'Скоро':!available?'Мир закрыт':p.chapter===1?Math.min(25,p.revealed)+'/25 пазлов':p.revealed+'/30 фрагментов');
   hint.hidden=!!art;preview.append(image,hint);
   const view=make('button','collection-view','Смотреть картину');view.type='button';view.hidden=!art;view.addEventListener('click',()=>{if(art)open(p.name,art);});
   image.addEventListener('error',()=>{if(art){image.src=icon;image.className='collection-chest';image.alt='';hint.hidden=false;hint.textContent='Картина пока недоступна';view.hidden=true;}else image.hidden=true;},{once:true});
   const progress=make('progress','collection-meter');progress.max=30;progress.value=p.revealed;progress.setAttribute('aria-label',p.revealed+' из 30 уровней');
   const status=make('p','collection-status',p.revealed+'/30 уровней · '+(complete?'В коллекции':!p.playable?'Мир готовится':!available?'Мир закрыт':'Собирается'));
   const reward=make('p','collection-reward',claimed.includes('painting'+p.chapter)?'Награда получена':complete&&p.chapter<=3?'Награда доступна на главной':'Награда после завершения');
   card.append(heading,preview,status,progress,view,reward);list.append(card);
  }
 };
 root.addEventListener('toggle',()=>{if(root.open)render();});window.addEventListener('pageshow',()=>{if(root.open)render();});window.addEventListener('storage',e=>{if(root.open&&(e.key===null||e.key==='makar.economy.v1'))render();});render();
}

'use strict';
/* Review-only state; no account, gameplay, persistence or network calls. */
const root=document.querySelector('#game'),dialog=root.querySelector('dialog'),modalTitle=dialog.querySelector('#modal-title'),modalContent=dialog.querySelector('.modal-content');
const slots={map:0,rating:1,home:2,team:3,shop:4};
const worlds=[
 {id:'atlantis',name:'Атлантида',first:1,last:30},
 {id:'jungle',name:'Таинственные джунгли',first:31,last:60,short:'Джунгли'},
 {id:'safari',name:'Дикое сафари',first:61,last:90,short:'Сафари'},
 {id:'dinosaurs',name:'Затерянный мир динозавров',first:91,last:120,short:'Динозавры'},
 {id:'egypt',name:'Тайны Древнего Египта',first:121,last:150,short:'Древний Египет'},
 {id:'ice',name:'Ледяное королевство',first:151,last:200,short:'Ледяное королевство'}
];
const E=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;};
const picture=(key,cls='',alt='')=>{const im=E('img',cls);im.alt=alt;im.draggable=false;im.src=ART[key];if(!im.src)throw Error('Missing review art '+key);return im;};
function fillArt(scope=document){for(const im of scope.querySelectorAll('[data-art]')){const key=im.dataset.art;if(!ART[key])throw Error('Missing review art '+key);im.src=ART[key];im.draggable=false;}}
fillArt();
const grid=root.querySelector('#chapter-grid');
for(let n=1;n<worlds.length;n++){
 const w=worlds[n],b=E('button','lock-card');b.dataset.chapter=String(n);b.type='button';b.setAttribute('aria-label',w.name+', открывается с уровня '+w.first);
 const preview=E('div','lock-picture');preview.append(picture('scenes/'+w.id+'-landscape.webp','locked-art'),picture('actions/sapphire-lock.webp','lock'));
 b.append(preview,E('h3','',w.short),E('small','','С уровня '+w.first));grid.append(b);
}
const samples={
 players:[
  ['Север','avatars/makar.webp',2840],['Лагуна','avatars/mimi.webp',2510],['Капитан','avatars/mama.webp',2375],['Аврора','avatars/emma.webp',2180],
  ['Риф','avatars/marsya.webp',2050],['Искатель','avatars/papa.webp',1990],['Шторм','avatars/makar.webp',1850],['Парус','avatars/mimi.webp',1720],['Орион','avatars/emma.webp',1680],['Нова','avatars/mama.webp',1540]
 ],
 friends:[
  ['Лагуна','avatars/mimi.webp',2510],['Капитан','avatars/mama.webp',2375],['Риф','avatars/marsya.webp',2050],['Аврора','avatars/emma.webp',1800],['Искатель','avatars/papa.webp',1600]
 ],
 teams:[
  ['Искатели','team/crest-1.webp',9540],['Океан','team/crest-2.webp',8710],['Сапфиры','team/crest-3.webp',8340],['Компас','team/crest-4.webp',7810],
  ['Горизонт','team/crest-1.webp',7530],['Корабли','team/crest-2.webp',7010],['Следопыты','team/crest-3.webp',6580],['Волна','team/crest-4.webp',6240]
 ]
};
const format=n=>new Intl.NumberFormat('ru-RU').format(n);
const medal=['gold','silver','bronze'];
function rankMedal(i){const b=E('span','rank-medallion');b.setAttribute('aria-label','Место '+(i+1));b.append(picture('premium-rating/author-v1/ui/medal-'+medal[i]+'.webp'),E('b','',String(i+1)));return b;}
let activeMode='players',activeRegion='global',lastFocus=null;
const regionSamples={national:[['Аврора','avatars/emma.webp',2460],['Капитан','avatars/mama.webp',2375],['Лагуна','avatars/mimi.webp',2150],['Риф','avatars/marsya.webp',1980],['Север','avatars/makar.webp',1910],['Парус','avatars/mimi.webp',1720]],weekly:[['Шторм','avatars/makar.webp',680],['Лагуна','avatars/mimi.webp',630],['Капитан','avatars/mama.webp',590],['Риф','avatars/marsya.webp',540],['Аврора','avatars/emma.webp',490],['Орион','avatars/emma.webp',460]]};
function rankRow(n,entry){
 const row=E('div','rank-row');row.append(E('span','place',String(n)),picture(entry[1],'person'),E('b','rank-name',entry[0]),E('strong','score',format(entry[2])));return row;
}
function renderRating(mode=activeMode,region=activeRegion){
 if(!samples[mode]||!['global','national','weekly'].includes(region))return;
 activeMode=mode;activeRegion=region;const arr=mode==='players'&&region!=='global'?regionSamples[region]:samples[mode],tile=root.querySelector('#leaders'),list=root.querySelector('#rank-list'),pin=root.querySelector('#own-rank');
 tile.replaceChildren();list.replaceChildren();pin.replaceChildren();
 const leader=E('article','leader material'),portrait=E('div','leader-portrait'),info=E('div','leader-main');
 portrait.append(picture(arr[0][1]),rankMedal(0));
 info.append(E('small','','Лидер рейтинга'),E('strong','',arr[0][0]),E('span','leader-score',format(arr[0][2])+' очков'));
 leader.append(portrait,info,picture('premium-rating/ui43/trophy.webp','leader-trophy'));tile.append(leader);
 const pairs=E('div','runner-grid');
 for(let i=1;i<3;i++){
  const x=E('article','runner material'),pic=E('div','runner-img'),txt=E('div','runner-info');
  pic.append(picture(arr[i][1]),rankMedal(i));
  txt.append(E('b','',arr[i][0]),E('span','',format(arr[i][2])));x.append(pic,txt);pairs.append(x);
 }
 tile.append(pairs);
 for(let i=3;i<arr.length;i++)list.append(rankRow(i+1,arr[i]));
 pin.append(rankRow(mode==='teams'?9:mode==='friends'?6:region==='weekly'?14:region==='national'?8:12,mode==='teams'?['Ваша команда (пример)','team/crest-4.webp',5910]:['Вы (пример)','avatars/papa.webp',region==='weekly'&&mode==='players'?360:1170]));
 for(const b of root.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
 root.querySelector('.region-switch').hidden=mode!=='players';
 for(const b of root.querySelectorAll('[data-region]'))b.setAttribute('aria-pressed',String(b.dataset.region===region));
}
renderRating();
function paintPuzzle(){
 const canvas=root.querySelector('canvas.puzzle-seams'),ctx=canvas.getContext('2d');if(!ctx)return;
 const open=homeVisualOpen(1,[0,2,4,6,8,10,12,14,16,18,20]);
 ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle='rgba(104,128,141,.28)';
 for(let n=0;n<HOME_VISUAL_TOTAL;n++){if(open.has(n))continue;ctx.beginPath();homeVisualPiecePath(ctx,n,1);ctx.fill();}
 ctx.beginPath();homeLockedSeams(ctx,1,open);ctx.strokeStyle='rgba(22,57,79,.39)';ctx.lineWidth=1.45;ctx.stroke();
}
paintPuzzle();
function selectScreen(name){
 if(!(name in slots))return false;
 if(root.dataset.screen===name)return true;
 if(dialog.open)dialog.close();
 for(const el of root.querySelectorAll('[data-view]')){const selected=el.dataset.view===name;el.hidden=!selected;el.removeAttribute('data-enter');if(selected)el.dataset.enter='true';}
 root.dataset.screen=name;root.querySelector('.dock').style.setProperty('--selected-slot',slots[name]);
 for(const b of root.querySelectorAll('[data-tab]')){const selected=b.dataset.tab===name;b.classList.toggle('selected',selected);if(selected)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}
 return true;
}
function showModal(title,...children){
 if(!dialog.open)lastFocus=document.activeElement;modalTitle.textContent=title;modalContent.replaceChildren(...children);
 if(!dialog.open)dialog.showModal();
}
function text(s){return E('p','',s)}
function modalButton(label,action){const b=E('button','cta',label);b.type='button';b.addEventListener('click',action,{once:true});return b;}
function showLevel(level=12){
 showModal('Уровень '+level,text('В этой версии проверяется только оформление и движение интерфейса. Игровой уровень не запускается, прогресс не меняется.'),modalButton('Назад',()=>dialog.close()));
}
function chapterDetails(i){
 const w=worlds[i];if(!w)return;
 const art=picture('scenes/'+w.id+'-landscape.webp','modal-art',w.name);
 if(i!==0){showModal(w.name,art,text('Откроется на уровне '+w.first+'. Уровни '+w.first+'–'+w.last+'.'),modalButton('Понятно',()=>dialog.close()));return;}
 const levels=E('div','levels');
 for(let n=1;n<=30;n++){
  const b=E('button','',String(n));b.type='button';if(n===12)b.dataset.current='true';if(n>12)b.disabled=true;
  b.setAttribute('aria-label','Уровень '+n);b.onclick=()=>showLevel(n);levels.append(b);
 }
 showModal(w.name,art,text('Уровни 1–30 · в примере пройдено 11'),levels,modalButton('Продолжить',()=>showLevel(12)));
}
function setWorldMode(mode){
 const control=root.querySelector('.world-switch'),note=root.querySelector('.world-preview-note');
 control.dataset.worldMode=mode;
 for(const button of control.querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.action===mode));
 note.hidden=mode!=='island';
}
function action(name){
 if(name==='play'){showLevel(12);return}
 if(name==='profile'){showModal('Профиль',picture('avatars/papa.webp','mini-avatar','Аватар'),picture('banners/atlantis.webp','modal-art','Баннер'),text('Аватар и баннер показаны в утверждённой графике. В прототипе настройки профиля не изменяются.'));return;}
 if(name==='settings'){showModal('Настройки',text('Здесь проверяется общий материал и появление окон. Настройки игры не изменяются.'),modalButton('Закрыть',()=>dialog.close()));return;}
 if(name==='tasks'){showModal('Задания',picture('actions/sapphire-tasks.webp','mini-avatar'),text('Пример окна заданий: прогресс и награды будут подключены на следующем этапе.'),modalButton('Закрыть',()=>dialog.close()));return;}
 if(name==='events'){showModal('События',picture('actions/sapphire-events.webp','mini-avatar'),text('Пример окна событий. Красная метка на главной демонстрирует доступное событие.'),modalButton('Закрыть',()=>dialog.close()));return;}
 if(name==='island'||name==='puzzle'){setWorldMode(name);return;}
}
root.addEventListener('click',event=>{
 const b=event.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.tab)selectScreen(b.dataset.tab);
 else if(b.dataset.mode)renderRating(b.dataset.mode);
 else if(b.dataset.region)renderRating('players',b.dataset.region);
 else if(b.dataset.chapter!==undefined)chapterDetails(Number(b.dataset.chapter));
 else if(b.dataset.action)action(b.dataset.action);
});
dialog.querySelector('.close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>{lastFocus?.focus?.();lastFocus=null;});
document.addEventListener('visibilitychange',()=>{root.classList.toggle('paused',document.hidden)});
Object.defineProperty(window,'__experience31',{value:Object.freeze({selectScreen,renderRating,chapterDetails}),configurable:false});

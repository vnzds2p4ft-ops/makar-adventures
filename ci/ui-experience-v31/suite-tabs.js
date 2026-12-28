/* Offline presentation of the real team's locked state and shop categories.
   All names, balances, progress and actions are review-only. Never mutate
   the production progress, purchase state, account or send a message. */
const teamBody=root.querySelector('#team-body'),teamDiscovery=root.querySelector('#team-discovery'),teamDemo=root.querySelector('#team-demo'),teamContent=root.querySelector('#team-content');
const shopContent=root.querySelector('#shop-content');
const shopArt='premium-shop/author-v1/ui/';
const gemArt='atlantis-j-review/assets/Author_UI_2_1/J1_A12_purple_diamond.webp';
function suiteButton(label,callback,opts={}){
 const b=E('button','suite-button'+(opts.subtle?' subtle':''),label);b.type='button';b.disabled=!!opts.disabled;
 if(callback)b.addEventListener('click',callback);
 return b;
}
function suiteHeading(parent,name){parent.append(E('h2','suite-heading',name))}
function openDemoTeam(demo){
 teamDiscovery.hidden=demo;teamDemo.hidden=!demo;
 root.querySelector('#team-caption').textContent=demo?'Демонстрационный пример':'Лагерь исследователей';
 if(demo)renderTeamSection('members');
 teamBody.scrollTop=0;
}
function renderTeamSection(section='members'){
 for(const b of root.querySelectorAll('[data-team-section]'))b.setAttribute('aria-pressed',String(b.dataset.teamSection===section));
 teamContent.replaceChildren();
 if(section==='members'){
  suiteHeading(teamContent,'Участники команды');const roster=E('div','team-roster');
  for(const [name,avatar,level,role] of [['Север','makar',46,'Лидер'],['Лагуна','mimi',38,'Участник'],['Капитан','mama',33,'Участник'],['Риф','marsya',28,'Участник']]){
   const row=E('div','rank-row'),info=E('div');info.append(E('b','rank-name',name),E('small','',role));row.append(picture('avatars/'+avatar+'.webp','person'),info,E('strong','score','Ур. '+level));roster.append(row);
  }
  teamContent.append(roster);
  teamContent.append(E('p','suite-note','Имена и уровни условные. Остальные участники не подключены.'));
 }else if(section==='chat'){
  suiteHeading(teamContent,'Пример командного чата');
  for(const [name,avatar,msg] of [['Север','makar','Привет, искатели! Готовимся к новой экспедиции.'],['Лагуна','mimi','Удачи всем на уровнях!']]){
   const box=E('article','suite-card team-message'),info=E('div');info.append(E('strong','',name),E('p','',msg));box.append(picture('avatars/'+avatar+'.webp'),info);teamContent.append(box);
  }
  const disabled=E('div','suite-card');disabled.append(E('p','','Отправка сообщений недоступна.'),suiteButton('Написать сообщение',null,{disabled:true}));teamContent.append(disabled);
 }else if(section==='duel'||section==='rewards'){
  const card=E('article','suite-card suite-info-card'),detail=E('div');const duel=section==='duel';
  detail.append(E('h3','',duel?'Дуэль команд':'Командные награды'),E('p','',duel?'Соревнования пока не подключены.':'Награды появятся после подключения командных соревнований.'),suiteButton('Скоро',null,{disabled:true}));
  card.append(picture('premium-team/author-v1/ui/'+(duel?'duel-emblem':'rewards-emblem')+'.webp'),detail);teamContent.append(card);
 }
}
function product(parent,{title,art,description,price,currency,button,click,disabled=false,progress}){
 const row=E('article','suite-card suite-product'),details=E('div');
 details.append(E('h3','',title));
 if(description)details.append(E('p','',description));
 if(price!==undefined){const cost=E('div','suite-price');cost.append(picture(currency==='crystals'?gemArt:'icons/coin.webp'),E('b','',String(price)+' '+(currency==='crystals'?'кристаллов':'монет')));details.append(cost)}
 if(progress){const line=E('div','progress-track'),bar=E('i');bar.style.width=String(Math.min(100,progress[0]/progress[1]*100))+'%';line.setAttribute('role','progressbar');line.setAttribute('aria-label',title);line.setAttribute('aria-valuemin','0');line.setAttribute('aria-valuemax',String(progress[1]));line.setAttribute('aria-valuenow',String(progress[0]));line.append(bar);details.append(line)}
 if(button)details.append(suiteButton(button,click,{disabled}));
 row.append(picture(art),details);parent.append(row);return row;
}
function demoAction(title,description,art){
 showModal(title,...(art?[picture(art,'mini-avatar')]:[]),text(description),text('Это визуальный прототип: баланс, награды и прогресс не изменяются.'),modalButton('Закрыть',()=>dialog.close()));
}
function offerProduct(title,art,section){const card=E('article','suite-card');card.append(picture(art),E('h3','',title),suiteButton('Смотреть',()=>renderShopSection(section)));return card}
const demoLives=[
 ['Одна жизнь','Восстановление одной жизни',90,'coins',true],
 ['Пополнить жизни','Восстановление до 5 жизней',300,'coins',true],
 ['Безлимит 15 мин','Играй без расхода жизней',400,'coins',false],
 ['Безлимит 30 мин','За монеты',750,'coins',false],
 ['Безлимит 30 мин','За кристаллы',10,'crystals',false],
 ['Безлимит 60 мин','За кристаллы',18,'crystals',true]
];
function showLifeOffers(parent){
 suiteHeading(parent,'Жизни и безлимит');
 for(const [title,description,price,currency,disabled] of demoLives)product(parent,{title,art:'icons/heart.webp',description,price,currency,disabled,button:disabled?(title.includes('60')?'Мало средств':'Жизни полные'):'Купить',click:()=>demoAction(title,'Стоимость: '+price+' '+(currency==='coins'?'монет':'кристаллов')+'. Покупка не производится.','icons/heart.webp')});
}
function renderShopSection(section='offers'){
 if(!['offers','coins','crystals','lives','chests'].includes(section))return;
 for(const b of root.querySelectorAll('[data-shop-section]'))b.setAttribute('aria-pressed',String(b.dataset.shopSection===section));
 shopContent.replaceChildren();shopContent.scrollTop=0;
 if(section==='offers'){
  const hero=E('article','suite-card shop-featured'),detail=E('div');
  detail.append(E('h2','','Набор сокровищ'),suiteButton('Предложения',()=>renderShopSection('lives')));
  hero.append(picture(shopArt+'featured-chest.webp'),detail);shopContent.append(hero);
  const quick=E('div','shop-quick');
  quick.append(offerProduct('Сундуки',shopArt+'category-chest.webp','chests'),offerProduct('Монеты',shopArt+'coin-stack.webp','coins'),offerProduct('Кристаллы',shopArt+'crystal-cluster.webp','crystals'));shopContent.append(quick);
  product(shopContent,{title:'Ежедневный подарок',art:shopArt+'gift.webp',description:'Серия 0 / 7',button:'Забрать 50 монет',click:()=>demoAction('Ежедневный подарок','Пример получения 50 монет.',shopArt+'gift.webp')});
  shopContent.append(E('p','suite-note','Платные наборы появятся после подключения покупок.'));
  suiteHeading(shopContent,'Наборы');
  for(const [title,art] of [['Супер-набор','super-chest'],['Эпический набор','epic-chest'],['Легендарный набор','legendary-chest']])product(shopContent,{title,art:shopArt+art+'.webp',description:'Будущее предложение',button:'Скоро',disabled:true});
  suiteHeading(shopContent,'Ежедневные награды');
  product(shopContent,{title:'Ежедневное задание',art:shopArt+'coin-stack.webp',description:'Победы 1 / 3',button:'Забрать 100 монет',disabled:true});
  showLifeOffers(shopContent);
 }else if(section==='lives'){showLifeOffers(shopContent)}
 else if(section==='chests'){
  suiteHeading(shopContent,'Сокровища экспедиции');
  for(const [title,art,now,max,coins,crystals] of [['15 звёзд','standard-chest',15,15,150,2],['45 звёзд','epic-chest',24,45,400,5],['10 уровней','super-chest',10,10,200,3]]){
   product(shopContent,{title,art:shopArt+art+'.webp',description:now+' / '+max+' · '+coins+' монет + '+crystals+' кристалла',progress:[now,max],button:now<max?'Закрыто':'Забрать',disabled:now<max,click:()=>demoAction(title,'Пример награды: '+coins+' монет и '+crystals+' кристалла.',shopArt+art+'.webp')});
  }
 }else{
  const coins=section==='coins';suiteHeading(shopContent,coins?'Монеты':'Кристаллы');
  const card=E('article','suite-card suite-info-card'),detail=E('div');
  detail.append(E('h3','','Покупки пока недоступны'),E('p','','Получай игровые ресурсы за победы и награды. Оплата реальными деньгами не подключена.'),suiteButton('Сундуки и награды',()=>renderShopSection('chests')));
  if(coins)detail.append(suiteButton('Жизни за монеты',()=>renderShopSection('lives'),{subtle:true}));
  card.append(picture(shopArt+(coins?'coin-stack':'crystal-cluster')+'.webp'),detail);shopContent.append(card);
 }
}
root.addEventListener('click',event=>{
 const button=event.target.closest('button');if(!button||button.disabled)return;
 if(button.dataset.teamDemo)openDemoTeam(button.dataset.teamDemo==='open');
 else if(button.dataset.teamSection)renderTeamSection(button.dataset.teamSection);
 else if(button.dataset.shopSection)renderShopSection(button.dataset.shopSection);
});
renderShopSection();

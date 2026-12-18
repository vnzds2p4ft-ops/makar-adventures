import {validateMapManifest,worldLevels,scrollTarget,centerScroll} from './map-model.mjs';
const base=new URL('./',import.meta.url),ui=n=>new URL('ui/'+n+'.webp',base).href;
const hud=n=>new URL('../atlantis-j-review/assets/Author_UI_2_1/'+n+'.webp',base).href;
const element=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
const img=(src,cls='')=>{const e=element('img',cls);e.src=src;e.alt='';e.draggable=false;return e;};
const button=(cls,label,fn)=>{const e=element('button',cls);e.type='button';e.setAttribute('aria-label',label);e.addEventListener('click',fn);return e;};
const link=(href,cls,label)=>{const e=element('a',cls,label);e.href=href;return e;};
const labels={easy:'лёгкий',medium:'средний',hard:'сложный'};
export async function mountAuthorMap({regions,progress,wallet,regionStatus,mapDifficulty,mapResourceSummary,storage}){
 const host=document.querySelector('body.premium-map-page main');
 if(!host||host.querySelector('.author-map-shell'))return;
 const response=await fetch(new URL('manifest.json',base));
 if(!response.ok)throw Error('Map art manifest unavailable');
 const manifest=validateMapManifest(await response.json());
 const currentRegion=regions.find(r=>progress.unlocked>=r.first&&progress.unlocked<=r.last)||regions[0];
 let active=currentRegion,renderToken=0,lastFocus=null,moved=[],timer=0,observer=null,manualScroll=false;
 const shell=element('section','author-map-shell');shell.setAttribute('aria-label','Карта приключений');
 const head=element('div','author-map-head'),hudRow=element('div','author-map-hud');
 const avatar=element('div','author-map-avatar');avatar.append(img('./atlantis-j-review/assets/A_Top_UI/J1_A09_avatar_portrait.png','author-avatar-picture'),img(hud('A06_avatar_frame'),'author-avatar-frame'));hudRow.append(avatar);
 const makeWallet=(kind,label,icon,plaque,href)=>{const e=href?link(href,'author-map-resource author-resource-'+kind):element('div','author-map-resource author-resource-'+kind);e.setAttribute('aria-label',label);e.style.setProperty('--plaque','url("'+hud(plaque)+'")');const iconEl=img(hud(icon),'author-resource-icon');const value=element('span','author-resource-value','—');e.append(iconEl,value);if(href)e.append(img(hud('J1_A13_green_plus'),'author-resource-plus'));hudRow.append(e);return{e,value,label};};
 const coins=makeWallet('coins','Монеты','J1_A10_coin_M','A03_coins_plaque','./?tab=shop');
 const lives=makeWallet('lives','Жизни','J1_A11_heart_empty','A04_lives_plaque');
 const crystals=makeWallet('crystals','Кристаллы','J1_A12_purple_diamond','A05_gems_plaque','./?tab=shop');
 const worldBar=element('div','author-map-worldbar'),nameBlock=element('div','author-map-nameblock'),title=element('h1','author-map-title');title.style.backgroundImage='url("'+hud('B01_R2_world_title_plaque')+'")';
 const meter=element('div','author-map-meter');meter.setAttribute('role','progressbar');meter.setAttribute('aria-label','Прогресс мира');
 const bar=element('span','author-map-meter-track'),fill=element('span','author-map-meter-fill');bar.append(fill);
 const count=element('span','author-map-count');meter.append(img(hud('B05_progress_gold_star'),'author-map-meter-star'),bar,count);nameBlock.append(title,meter);
 const worldBtn=button('author-map-round author-map-world-button','Выбрать мир',openWorlds);worldBtn.append(img(ui('button-worlds')));
 worldBar.append(nameBlock,worldBtn);head.append(hudRow,worldBar);
 const scroll=element('div','author-map-scroll');scroll.setAttribute('role','region');scroll.setAttribute('aria-label','Маршрут уровней');scroll.tabIndex=0;for(const event of ['pointerdown','wheel','touchstart','keydown'])scroll.addEventListener(event,()=>{manualScroll=true;},{passive:true});
 const stage=element('div','author-map-stage');scroll.append(stage);
 const floating=element('div','author-map-floating');
 const rewardsBtn=button('author-map-round author-map-rewards-button','Награды',()=>openAux('Награды',['map-rewards','map-daily','chapter-rewards-preview']));rewardsBtn.append(img(ui('button-rewards')));
 const diaryBtn=button('author-map-round author-map-diary-button','Дневник и коллекция',openDiary);diaryBtn.append(img(ui('button-diary')));
 const jumpBtn=button('author-map-jump','К текущему уровню',()=>{if(active.id!==currentRegion.id){active=currentRegion;renderWorld();}else goCurrent('smooth');});jumpBtn.textContent='К уровню '+progress.unlocked;
 floating.append(rewardsBtn,diaryBtn,jumpBtn);
 const view=element('div','author-map-view');view.append(scroll,floating);shell.append(head,view);
 const dialog=element('dialog','author-map-dialog');dialog.setAttribute('aria-labelledby','author-map-dialog-title');const dlgHead=element('div','author-dialog-head'),dlgTitle=element('h2','author-dialog-title');dlgTitle.id='author-map-dialog-title';const close=button('author-dialog-close','Закрыть',()=>dialog.close());close.textContent='×';dlgHead.append(dlgTitle,close);const dlgBody=element('div','author-dialog-body');dialog.append(dlgHead,dlgBody);shell.append(dialog);
 // Keep every existing section and its bound handlers; only hide the old surface after successful mount.
 const oldChildren=Array.from(host.children),legacy=element('div','author-map-legacy');legacy.hidden=true;
 function restoreMoved(){
  for(const {node,placeholder} of moved)if(placeholder.parentNode)placeholder.replaceWith(node);
  moved=[];dlgBody.replaceChildren();
 }
 function startDialog(titleText){
  if(dialog.open)dialog.close();
  restoreMoved();lastFocus=document.activeElement;dlgTitle.textContent=titleText;
 }
 function showDialog(){if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');}
 dialog.addEventListener('close',()=>{restoreMoved();lastFocus?.focus?.();lastFocus=null;});
 dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();}});
 function insertOld(id){
  const node=document.getElementById(id);if(!node||!node.parentNode||shell.contains(node))return;
  const placeholder=document.createComment('author-map restore '+id);node.before(placeholder);moved.push({node,placeholder});dlgBody.append(node);if(node.tagName==='DETAILS')node.open=true;
 }
 function openAux(titleText,ids){startDialog(titleText);ids.forEach(insertOld);showDialog();}
 function openDiary(){startDialog('Дневник');dlgBody.append(link('./story.html','author-dialog-action','Дневник приключений'));['makar-tutorial','painting-collection-preview','chapter-rewards-preview','campaign-expansion-preview'].forEach(insertOld);showDialog();}
 function openWorlds(){
  startDialog('Миры приключений');
  const list=element('div','author-world-list');for(const region of regions){
   const state=regionStatus(region,progress),row=button('author-world-option'+(region.id===active.id?' selected':''),region.title,()=>{dialog.close();if(region.id!==active.id){active=region;renderWorld();}});row.setAttribute('aria-pressed',String(region.id===active.id));const icon=element('span','author-world-symbol');icon.append(img(ui(state.locked?'lock':'button-worlds')));const words=element('span','author-world-text');words.append(element('strong','',region.title),element('small','',region.first+'–'+region.last+' · '+state.count+'/'+state.size+(state.locked?' · Закрыт':'')));row.append(icon,words);list.append(row);
  }dlgBody.append(list);showDialog();
 }
 function updateWallet(){
  const state=mapResourceSummary(storage,Date.now());for(const [item,value] of [[coins,state.coins],[crystals,state.crystals],[lives,state.unlimitedUntil?'∞':state.lives]]){const text=state.unavailable?'—':String(value);item.value.textContent=text;item.e.setAttribute('aria-label',item.label+': '+text);}
 }
 function makeLevel(model){
  const node=model.open?link(model.href,'author-map-level'):element('div','author-map-level');node.dataset.level=String(model.level);node.dataset.state=model.done?'done':model.current?'current':model.open?'open':'locked';
  if(!model.open)node.setAttribute('aria-disabled','true');if(model.current)node.setAttribute('aria-current','step');
  node.setAttribute('aria-label','Уровень '+model.level+' · '+labels[model.tone]+' · '+(model.done?'пройден'+(model.stars?' · звёзд '+model.stars:''):model.current?'играть':model.open?'доступен':'закрыт'));
  node.append(img(ui(model.asset),'author-level-medallion'));
  if(model.current){node.append(img(ui('current-ring'),'author-level-ring'),img(ui('current-pointer'),'author-level-pointer'));}
  node.append(element('span','author-level-number',String(model.level)));
  if(!model.open){node.append(img(ui('lock'),'author-level-lock'));}
  if(model.done&&model.stars){const stars=element('span','author-level-stars');for(let i=0;i<3;i++)stars.append(img(ui(i<model.stars?'star-filled':'star-empty')));node.append(stars);}
  if(model.done&&!model.stars)node.append(element('span','author-level-check','✓'));
  return node;
 }
 function goCurrent(behavior='auto'){
  const target=stage.querySelector('[data-level="'+scrollTarget(active,progress)+'"]');if(!target)return;
  const offset=target.getBoundingClientRect().top-scroll.getBoundingClientRect().top+scroll.scrollTop;
  const top=centerScroll(offset,scroll.clientHeight,scroll.scrollHeight,target.getBoundingClientRect().height);if(behavior==='smooth'&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)scroll.scrollTo({top,behavior:'smooth'});else scroll.scrollTop=top;
 }
 function renderWorld(){
  const token=++renderToken;manualScroll=false;const state=regionStatus(active,progress);title.textContent=active.title;title.classList.toggle('long',active.title.length>16);count.textContent=state.count+'/'+state.size;meter.setAttribute('aria-valuemin','0');meter.setAttribute('aria-valuemax',state.size);meter.setAttribute('aria-valuenow',state.count);fill.style.width=100*state.count/state.size+'%';
  jumpBtn.textContent=active.id===currentRegion.id?'К уровню '+progress.unlocked:'К текущему миру';jumpBtn.setAttribute('aria-label',jumpBtn.textContent);
  stage.replaceChildren();stage.dataset.world=active.id;
  const levels=worldLevels(active,progress,wallet.bestStars,mapDifficulty),byLevel=new Map(levels.map(l=>[l.level,l]));
  if(active.id==='atlantis'){
   for(const [index,segment] of [...manifest.segments].sort((a,b)=>b.first-a.first).entries()){
    if(index){const seam=element('div','author-map-checkpoint');seam.setAttribute('aria-hidden','true');stage.append(seam);}
    const scene=element('section','author-map-segment');scene.setAttribute('aria-label','Уровни '+segment.first+'–'+segment.last);
    const background=img(new URL(segment.file,base).href,'author-map-scene');background.width=887;background.height=1774;background.loading=progress.unlocked>=segment.first&&progress.unlocked<=segment.last?'eager':'lazy';background.decoding='async';scene.append(background);
    // Reverse DOM order to reflect visual top-to-bottom traversal and keep sequential keyboard focus.
    for(let i=segment.centers.length-1;i>=0;i--){const [x,y]=segment.centers[i],node=makeLevel(byLevel.get(segment.first+i));node.style.left=x*100+'%';node.style.top=y*100+'%';scene.append(node);}stage.append(scene);
   }
  }else{
   // Other worlds retain a playable list until their own environment art is approved.
   const simple=element('section','author-map-simple');const message=element('p','author-map-region-state',state.locked?'Откроется после предыдущего мира':state.finished?'Мир пройден':'Уровни мира');simple.append(message);const grid=element('div','author-map-level-grid');for(const level of levels)grid.append(makeLevel(level));simple.append(grid);stage.append(simple);
  }
  const align=()=>{if(token===renderToken&&!manualScroll)goCurrent();};requestAnimationFrame(()=>requestAnimationFrame(align));window.setTimeout(align,140);
 }
 function dockSize(){
  const embedded=document.body.classList.contains('makar-map-embedded')||(window.parent!==window&&new URLSearchParams(location.search).get('embedded')==='1');
  const dock=document.getElementById('makar-shared-dock');shell.style.setProperty('--author-map-dock',embedded?'0px':dock?Math.ceil(dock.getBoundingClientRect().height)+'px':'calc(clamp(58px,16.1vw,86px) + env(safe-area-inset-bottom,0px))');
 }
 try{
  // Build before hiding old UI; on exception the legacy surface remains usable.
  oldChildren.forEach(node=>legacy.append(node));host.append(legacy,shell);document.body.classList.add('author-map-active');
  renderWorld();updateWallet();dockSize();
  timer=window.setInterval(updateWallet,1000);window.addEventListener('resize',dockSize);window.addEventListener('pagehide',()=>{window.clearInterval(timer);observer?.disconnect();window.removeEventListener('resize',dockSize);},{once:true});
  const dock=document.getElementById('makar-shared-dock');if(dock&&typeof ResizeObserver==='function'){observer=new ResizeObserver(dockSize);observer.observe(dock);}
 }catch(error){window.clearInterval(timer);observer?.disconnect();document.body.classList.remove('author-map-active');oldChildren.forEach(node=>host.append(node));legacy.remove();shell.remove();throw error;}
}

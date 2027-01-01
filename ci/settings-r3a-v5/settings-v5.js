/* V5: native settings dialog becomes an opaque, full-screen route.
   Original controls own all changes: audio ranges, effect & haptic callbacks,
   test action, close and focus restoration. Future rows are disabled. */
(()=>{
 const previousVolumes=new Map();
 function el(tag,cls,txt){const n=document.createElement(tag);n.className=cls;if(txt!==undefined)n.textContent=txt;return n}
 function action(cls,label,fn){const b=el('button',cls,label);b.type='button';if(fn)b.addEventListener('click',fn);return b}
 function setRange(input,value){input.value=String(value);input.dispatchEvent(new Event('input',{bubbles:true}))}
 function build(dialog){
  if(dialog.dataset.settingsV5)return;
  const header=dialog.querySelector('.sm-header'),title=header?.querySelector('h1'),close=header?.querySelector('.sm-close'),content=dialog.querySelector('.sm-content');
  const ranges=Array.from(content?.querySelectorAll('.sm-slider input[type=range]')||[]),group=content?.querySelector('.sm-volume-group'),switches=content?.querySelector('.sm-switches'),actions=content?.querySelector('.sm-actions');
  if(!header||!title||!close||!content||!group||!switches||!actions||ranges.length!==3||switches.querySelectorAll('.sm-toggle-wrap').length!==2)return;
  dialog.dataset.settingsV5='true';dialog.dataset.settingsPage='main';
  const main=el('section','sv5-main'),volume=el('section','sv5-volume');volume.hidden=true;
  const back=action('sv5-back','‹',()=>go('main'));back.setAttribute('aria-label','Назад в настройки');back.hidden=true;header.prepend(back);
  function go(page){
   const detail=page==='volume';dialog.dataset.settingsPage=page;
   main.hidden=detail;volume.hidden=!detail;back.hidden=!detail;title.textContent=detail?'Громкость':'Настройки';
   dialog.setAttribute('aria-label',detail?'Громкость':'Настройки');content.scrollTop=0;
   if(detail)back.focus({preventScroll:true});else volumeEntry.focus({preventScroll:true});
  }
  const quick=el('div','sv5-quick');quick.setAttribute('role','group');quick.setAttribute('aria-label','Быстрые настройки');
  function audioControl(label,kind,range,index){
   const holder=el('div','sv5-quick-item'),state=el('span','sv5-state'),button=action('sv5-round','',()=>{
    const v=Number(range.value);
    if(v>0){previousVolumes.set(index,v);setRange(range,0)}
    else setRange(range,previousVolumes.get(index)||100);
    sync();
   });
   button.dataset.kind=kind;button.setAttribute('role','switch');button.setAttribute('aria-label',label);
   function sync(){const value=Number(range.value);if(value>0)previousVolumes.set(index,value);button.setAttribute('aria-checked',String(value>0));state.textContent=value>0?'Вкл.':'Выкл.'}
   range.addEventListener('input',sync);range.addEventListener('change',sync);sync();
   holder.append(button,el('span','sv5-label',label),state);return holder;
  }
  quick.append(audioControl('Музыка','music',ranges[1],1),audioControl('Звуки','volume',ranges[2],2));
  [...switches.querySelectorAll('.sm-toggle-wrap')].forEach((wrap,i)=>{
   const native=wrap.querySelector('.sm-switch'),label=wrap.querySelector('span:first-child'),state=wrap.querySelector('.sm-state');
   if(!native||!label||!state)return;
   native.classList.add('sv5-round');native.dataset.kind=i===0?'vibration':'effects';label.classList.add('sv5-label');state.classList.add('sv5-state');
   wrap.classList.add('sv5-quick-item');wrap.append(native,label,state);quick.append(wrap);
  });
  const volumeEntry=action('sv5-row sv5-volume-entry','Громкость',()=>go('volume'));volumeEntry.dataset.icon='sliders';
  const future=(label,icon,style='')=>{const b=action('sv5-row sv5-future '+style,label);b.dataset.icon=icon;b.disabled=true;b.append(el('span','sv5-soon','Скоро'));return b};
  const notifications=future('Уведомления','notify','sv5-notifications');
  const section=el('div','sv5-account');section.append(el('h2','sv5-section-title','Аккаунт и игра'),future('Сохранение прогресса','progress','sv5-progress'),future('Язык','language'),future('Помощь','help'));
  main.append(quick,volumeEntry,notifications,section);
  const test=actions.querySelector('.sm-action.secondary');if(test){test.classList.add('sv5-test');test.dataset.icon='test';main.append(test)}
  const terms=el('div','sv5-terms');terms.append(el('span','','Условия и конфиденциальность'),el('small','','Планируется'));main.append(terms);
  for(const [i,row] of [...group.querySelectorAll('.sm-slider')].entries())row.dataset.icon=['volume','music','sound'][i];
  volume.append(group);content.append(main,volume);
  switches.hidden=true;actions.hidden=true;
  // The native close element remains focused and retains exactly the original callback.
  // A disabled native haptic switch still reports "Недоступно" and cannot toggle.
 }
 function update(){for(const d of document.querySelectorAll('dialog.sapphire-settings[open]'))build(d)}
 const obs=new MutationObserver(records=>{if(records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches?.('dialog.sapphire-settings')||n.querySelector?.('dialog.sapphire-settings')))))update()});
 obs.observe(document.body,{childList:true,subtree:true});
 update();
})();

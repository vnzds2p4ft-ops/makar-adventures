// Team V3: presentation adapter only. Existing DOM controls, permission state,
// backend callbacks and storage remain authoritative. No demonstration data.
(function(){
 if(typeof document==='undefined'||typeof MutationObserver==='undefined')return;
 const selector='#makar-premium-teams.ac-team.makar-category.premium-team';
 const attached=new WeakMap();
 const E=(tag,cls,txt)=>{const n=document.createElement(tag);n.className=cls;if(txt)n.textContent=txt;return n};
 const move=(parent,node,before=null)=>{if(!parent||!node)return;if(node.parentNode!==parent||(before&&node.nextSibling!==before))parent.insertBefore(node,before)};
 const hidden=(node,v)=>{if(node&&node.hidden!==v)node.hidden=v};
 function attach(dialog){
  if(attached.has(dialog))return;
  const h=dialog.querySelector('.team-header'),scroll=dialog.querySelector('.ac-team-scroll'),body=dialog.querySelector('.team-body'),camp=dialog.querySelector('.team43-camp'),title=dialog.querySelector('.ac-team-find-title'),actions=dialog.querySelector('.team43-actions'),info=dialog.querySelector('.team-info'),nav=dialog.querySelector('.team-tabs');
  if(!h||!scroll||!body||!camp||!title||!actions)return;
  const welcome=E('section','team-v3-welcome'),copy=E('p','team-v3-welcome-copy','Общайтесь, помогайте друг другу и отправляйтесь в новые приключения.');
  welcome.append(camp,title,copy);scroll.insertBefore(welcome,body);
  camp.setAttribute('aria-label','Герб исследователей Атлантиды');
  const gate=E('section','team-v3-gate');
  let joined=false,navOpen=false,infoButton=null;
  let activeComposer=null,composerOpen=false;
  function update(){
   if(!dialog.isConnected)return;
   const isJoined=dialog.dataset.state==='joined';
   const locked=!!body.querySelector('.team43-unavailable')&&!isJoined;
   hidden(welcome,isJoined||camp.hidden&&title.hidden);
   if(locked){
    move(scroll,gate,scroll.querySelector('.team-controls'));
    move(gate,body);move(gate,actions);
   }else{
    // Return live nodes to their normal order for directory and joined states.
    if(gate.parentNode){move(scroll,actions,gate);move(scroll,body,gate);gate.remove()}
    else if(body.parentNode===scroll&&actions.parentNode!==scroll)move(scroll,actions,body);
   }
   if(isJoined&&!joined){
    joined=true;navOpen=false;
    // Select the actual Chat tab once upon entering, never an imitation of it.
    const tab=nav&&Array.from(nav.querySelectorAll('.team-tab')).find(n=>n.textContent.trim()==='Чат');
    if(tab&&!tab.disabled&&tab.getAttribute('aria-pressed')!=='true')tab.click();
   }else if(!isJoined){joined=false;navOpen=false}
   if(isJoined&&info&&nav&&!nav.hidden){
    if(!infoButton){
     infoButton=E('button','team-v3-info-btn','Инфо');infoButton.type='button';
     infoButton.setAttribute('aria-label','Разделы и информация о команде');
     infoButton.addEventListener('click',()=>{navOpen=!navOpen;update();if(navOpen)nav.querySelector('.team-tab')?.focus()});
    }
    move(info,infoButton);infoButton.setAttribute('aria-expanded',String(navOpen));
    hidden(infoButton,false);
   }else if(infoButton)hidden(infoButton,true);
   const navValue=isJoined&&navOpen?'open':'closed';
   if(dialog.dataset.v3Nav!==navValue)dialog.dataset.v3Nav=navValue;
   // Existing message/life groups render as a single visual sequence without
   // detaching or cloning their rows (delegated event handlers stay intact).
   if(isJoined){
    const rows=Array.from(body.querySelectorAll('.team-message,.team-life-row'));
    const stamps=rows.map(n=>{const raw=n.dataset.timestamp||n.querySelector('time[datetime]')?.dateTime;if(!raw)return NaN;const num=Number(raw);return Number.isFinite(num)?num:Date.parse(raw)});
    const sortable=rows.length>1&&stamps.every(Number.isFinite);
    if(sortable){const sorted=rows.map((n,i)=>({n,t:stamps[i],i})).sort((a,b)=>a.t-b.t||a.i-b.i);sorted.forEach(({n},i)=>{n.style.order=String(i+1)})}
    else rows.forEach(n=>{if(n.style.order)n.style.removeProperty('order')});
   }
   const composer=dialog.querySelector('.ac-team-composer'),input=composer?.querySelector('input,textarea'),send=composer?.querySelector('.ac-team-send');
   if(isJoined&&composer&&!composer.hidden&&input&&send){
    let toggle=composer.querySelector('.team-v3-message-btn');
    if(activeComposer!==composer||!toggle){
     activeComposer=composer;composerOpen=false;
     if(!toggle){
      toggle=E('button','team-v3-message-btn','Сообщение');toggle.type='button';
      toggle.addEventListener('click',()=>{composerOpen=!composerOpen;update();if(composerOpen)composer.querySelector('input,textarea')?.focus()});composer.append(toggle);
     }
    }
    // Preserve unsent text and existing send action. Only reveal the real field.
    const v=composerOpen?'open':'closed';if(composer.dataset.v3Composer!==v)composer.dataset.v3Composer=v;
    toggle.setAttribute('aria-expanded',String(composerOpen));
    // Actual control stays in the same composer/form; CSS can collapse only
    // when known field and send selectors are present.
    const field=input.closest('.team-field');if(field)field.classList.add('team-v3-message-field');
   }else if(composer?.dataset.v3Composer){delete composer.dataset.v3Composer;const t=composer.querySelector('.team-v3-message-btn');if(t)t.remove()}
  }
  const observer=new MutationObserver(update);
  attached.set(dialog,observer);dialog.dataset.teamV3='true';update();
  observer.observe(dialog,{childList:true,subtree:true,attributes:true,attributeFilter:['data-state','hidden']});
  dialog.addEventListener('close',()=>{observer.disconnect();attached.delete(dialog)},{once:true});
 }
 function scan(){const d=document.querySelector(selector);if(d)attach(d)}
 function start(){scan();new MutationObserver(scan).observe(document.body,{childList:true})}
 if(document.body)start();else document.addEventListener('DOMContentLoaded',start,{once:true});
})();

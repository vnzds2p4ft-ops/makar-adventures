/* Release-candidate smoke on the exact local CI artifact. No live account,
 * no external requests, no source injection, no iPhone FPS assertion. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PW_MODULE||'playwright-core');
const base=process.env.QA_URL||'http://127.0.0.1:8765/',origin=new URL(base).origin;
const out=path.resolve(process.env.QA_OUTPUT||'qa-release-evidence'),dist=path.resolve(process.env.QA_DIST||'dist');
fs.mkdirSync(out,{recursive:true});
const checks=[],errors=[],blocked=new Set();
const record=(name,pass,details)=>{checks.push({name,pass:!!pass,...(details===undefined?{}:{details})});console.log(name,pass?'PASS':'FAIL');return pass};
const requireCheck=(name,pass,details)=>{if(!record(name,pass,details))throw Error(name)};
const url=(params={})=>{const u=new URL(base);for(const [k,v] of Object.entries(params))u.searchParams.set(k,v);return u.href};
const options={viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,acceptDownloads:true,locale:'ru-RU'};
const ids=['#makar-premium-map','#makar-premium-rankings','#makar-premium-teams','#makar-premium-shop'];
const keys=['makar.economy.v1','makar.campaign.completed.v2','makar.chapter1.completed','makar.chapter1.unlocked'];
const storage=page=>page.evaluate(ks=>Object.fromEntries(ks.map(k=>[k,localStorage.getItem(k)])),keys);
const screenshot=(page,name)=>page.screenshot({path:path.join(out,name+'.png'),timeout:60000});
async function context(browser,overrides={}){
 const c=await browser.newContext({...options,...overrides});
 await c.route('**/*',route=>{
  const u=new URL(route.request().url());if(u.origin===origin||['blob:','data:','about:'].includes(u.protocol))return route.continue();
  blocked.add(u.origin);return route.abort('blockedbyclient');
 });
 const p=await c.newPage();p.setDefaultTimeout(30000);
 p.on('pageerror',e=>errors.push({kind:'JavaScript',message:String(e)}));
 p.on('response',r=>{const u=new URL(r.url());if(u.origin===origin&&r.status()>=400&&!u.pathname.endsWith('favicon.ico'))errors.push({kind:'HTTP',status:r.status(),url:u.pathname})});
 p.on('requestfailed',r=>{const u=new URL(r.url()),why=r.failure()?.errorText||'';if(u.origin===origin&&!/ERR_ABORTED/.test(why))errors.push({kind:'request',url:u.pathname,error:why})});
 p.on('dialog',d=>{errors.push({kind:'unexpected-dialog',message:d.message()});void d.dismiss().catch(()=>{})});
 return {c,p};
}
async function canvas(p){
 return p.evaluate(()=>{const c=[...document.querySelectorAll('canvas')].sort((a,b)=>b.clientWidth*b.clientHeight-a.clientWidth*a.clientHeight)[0];if(!c)throw Error('canvas missing');const r=c.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,bw:c.width,bh:c.height,vw:innerWidth,vh:innerHeight};});
}
async function home(p){
 await p.waitForFunction(()=>!document.getElementById('startup-loading')&&document.documentElement.classList.contains('adventure-crafted-home')&&!!document.querySelector('#makar-shared-dock:not([hidden])'),{},{timeout:120000});
 await p.waitForSelector('#makar-shared-dock [data-tab="home"][aria-current="page"]',{timeout:30000});
}
const dock=(p,tab)=>p.locator('#makar-shared-dock [data-tab="'+tab+'"]');
async function waitForMotion(p,selector){
 await p.waitForFunction(s=>{const n=document.querySelector(s);return !!n&&!n.getAnimations({subtree:true}).some(a=>{const t=a.effect?.getComputedTiming();return (a.playState==='running'||a.pending)&&Number.isFinite(t?.endTime)&&t.endTime<=1000})},selector,{timeout:15000});
}
async function categoryBox(p,id){
 return p.locator(id).evaluate(n=>{
  const r=n.getBoundingClientRect();
  const surfaces=[n,...n.querySelectorAll('.rating-header,.team-header,.shop-header,.mc-header,.rating-tabs,.team-tabs,.shop-tabs,.ac-rating-scroll,.ac-team-scroll,.shop-content,.mc-chapters')].filter(x=>x.getBoundingClientRect().width>0);
  const opaque=surfaces.every(x=>{const c=getComputedStyle(x);return Number(c.opacity)===1&&c.animationName==='none'&&c.transform==='none'});
  return {opaque,left:r.left,right:r.right,width:r.width,height:r.height,vw:innerWidth,client:n.clientWidth,scroll:n.scrollWidth,
   inner:[...n.querySelectorAll('.ac-rating-scroll,.ac-team-scroll,.shop-content,.mc-scroll')].filter(x=>x.clientWidth>0).map(x=>({class:x.className,client:x.clientWidth,scroll:x.scrollWidth}))};
 });
}
const fits=b=>b.width>0&&b.height>0&&b.left>=-2&&b.right<=b.vw+2&&b.scroll<=b.client+2;
async function checkCategoryMotion(p,tab,id){
 const during=await categoryBox(p,id);
 await waitForMotion(p,id);
 const settled=await categoryBox(p,id);
 const pass=record(tab+' category during and after motion',during.opaque&&settled.opaque&&fits(during)&&fits(settled)&&settled.inner.every(x=>x.scroll<=x.client+2),{during,settled});
 if(!pass){await screenshot(p,'failure-'+tab);throw Error(tab+' category overflow');}
}
async function category(p,tab,id){
 await dock(p,tab).tap();await p.waitForSelector(id+'[open]');
 await p.waitForFunction(({id,tab})=>document.querySelectorAll('dialog.makar-category[open]').length===1&&document.querySelector(id+'[open][data-ma-motion=category]')&&document.querySelector('#makar-shared-dock [data-tab="'+tab+'"][aria-current="page"]'),{id,tab});
 await checkCategoryMotion(p,tab,id);
 await checkV5Header(p,id+' :is(.rating-header,.team-header,.shop-header,.mc-header)',tab);
}
async function checkV5Header(p,selector,name){
 const h=p.locator(selector).first();await h.waitFor({state:'visible'});
 const v=await h.evaluate(n=>{const r=n.getBoundingClientRect(),c=getComputedStyle(n),pseudo=getComputedStyle(n,'::before');return {x:r.x,y:r.y,right:r.right,viewport:innerWidth,background:c.backgroundImage,decoration:pseudo.display}});
 requireCheck('V5 '+name+' full-width top header',Math.abs(v.x)<=2&&Math.abs(v.y)<=2&&Math.abs(v.right-v.viewport)<=2&&v.background.includes('rgb(101, 64, 163)')&&v.background.includes('rgb(142, 104, 201)')&&v.decoration==='none',v);
}
async function goHome(p){await dock(p,'home').tap();await p.waitForFunction(()=>!document.querySelector('dialog.makar-category[open]'));await home(p)}
async function hit(p,name,layout){
 const c=await canvas(p),scale=Math.max(1,375/c.w,700/c.h),w=c.w*scale,h=c.h*scale;
 const l=layout(w,h,{},'atlantis'),b=l.hits.find(x=>x.name===name)?.box;assert(b,name);
 await p.touchscreen.tap(c.x+(b[0]+b[2]/2)*c.w/w,c.y+(b[1]+b[3]/2)*c.h/h);
}
async function visibleBox(p,selector,label){
 await waitForMotion(p,selector);
 const b=await p.locator(selector).evaluate(n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,w:r.width,h:r.height,vw:innerWidth,vh:innerHeight}});
 requireCheck(label,b.w>0&&b.h>0&&b.x>=-2&&b.y>=-2&&b.right<=b.vw+2&&b.bottom<=b.vh+2,b);
}
async function interfaceAudit(browser){
 // Interact with the deployed HUD's geometry, not the underlying legacy layout.
 const {layout:baseLayout}=await import(pathToFileURL(path.join(dist,'adventure-crafted/home-v3/layout.mjs')));
 const {hudLayoutV4}=await import(pathToFileURL(path.join(dist,'adventure-crafted/home-v3/hud-v4.mjs')));
 const {homeC03Layout}=await import(pathToFileURL(path.join(dist,'adventure-crafted/home-v3/reference-home.mjs')));
 const {dockC0401Layout}=await import(pathToFileURL(path.join(dist,'adventure-crafted/home-v3/dock-c0401.mjs')));
 const layout=(...args)=>homeC03Layout(hudLayoutV4(dockC0401Layout(baseLayout(...args))),true);
 const {c,p}=await context(browser);
 try{
  await p.goto(url(),{waitUntil:'domcontentloaded',timeout:90000});await home(p);
  requireCheck('ordinary home is crafted',await p.evaluate(()=>window.makarAdventureCraftedPreview===true));
  requireCheck('ordinary home has no QA probe',await p.locator('#makar-perf-probe').count()===0);
  requireCheck('ordinary home has no analytics collection or interface',await p.locator('#makar-analytics-toggle').count()===0&&await p.evaluate(()=>localStorage.getItem('makar.analytics.local.v1')===null));
  const cv=await canvas(p);requireCheck('home canvas bounds',cv.w<=cv.vw+2&&cv.h<=cv.vh+2&&cv.bw*cv.bh<=4050000,cv);await screenshot(p,'01-home-390');
  const readDock=()=>p.evaluate(()=>{const bar=document.querySelector('.ux32-full-bar'),active=document.querySelector('button[data-ux32-selected]'),label=active?.querySelector('.ux32-label');return {rail:getComputedStyle(bar,'::before').backgroundImage,railY:bar.getBoundingClientRect().y,railHeight:parseFloat(getComputedStyle(bar,'::before').height),labelBottom:label?.getBoundingClientRect().bottom,viewport:innerHeight,selected:active?.dataset.tab,barWidth:bar.getBoundingClientRect().width,iconWidth:active?.querySelector('.ux32-icon')?.getBoundingClientRect().width,labelFont:parseFloat(getComputedStyle(label).fontSize),labelHeight:label?.getBoundingClientRect().height,labelFits:label?.scrollWidth<=label?.clientWidth+1};});
  await p.waitForFunction(()=>{const icons=[...document.querySelectorAll('#makar-shared-dock .ux32-icon')];return icons.length===5&&icons.every(i=>i.complete&&i.naturalWidth>0&&i.src.includes('/assets/visual-harmony-c2/dock-'));});
  requireCheck('C04.01 five reference glyphs loaded',true);
  const initialDock=await readDock();requireCheck('C04.01 volume and raised label',initialDock.rail.includes('rgb(98, 66, 142)')&&initialDock.rail.includes('rgb(190, 166, 229)')&&initialDock.railHeight>=6&&initialDock.labelBottom<=initialDock.viewport-3,initialDock);
  const polishedDock=d=>Math.abs(d.iconWidth/d.barWidth-.26015)<.003&&Math.abs(d.labelFont-Math.min(d.labelHeight/1.05,Math.max(12.32,Math.min(d.barWidth*.0364,22.4))))<.3&&d.labelFits;
  requireCheck('C04.02 active icon and caption scale in the real DOM',polishedDock(initialDock),initialDock);
  const before=await storage(p),failed=[];
  async function exercise(name,fn){
   try{await fn()}catch(e){
    failed.push(name);record(name+' interface exercise',false,String(e));
    await screenshot(p,'error-'+name).catch(()=>{});
    await p.goto(url(),{waitUntil:'domcontentloaded',timeout:90000});await home(p);
   }
  }
  await exercise('map',async()=>{
   await category(p,'map',ids[0]);await p.waitForSelector('.mc-gallery .mc-chapter[data-current=true]');requireCheck('six chapter cards',await p.locator('.mc-gallery .mc-chapter').count()===6);
   requireCheck('V4 chronological expedition path and six waypoints',await p.evaluate(()=>{const cards=[...document.querySelectorAll('.mc-expedition .mc-chapter')],route=document.querySelector('.mc-expedition .mc-route');return cards.map(x=>+x.dataset.chapter).join(',')==='1,2,3,4,5,6'&&document.querySelectorAll('.mc-route-node').length===6&&route?.width>0&&route?.height>0&&getComputedStyle(route).pointerEvents==='none'&&cards.filter(c=>c.dataset.state==='locked').every(c=>!c.querySelector('.mc-picture-hit'))}));
   requireCheck('V4 actual progress bar',await p.locator('.mc-chapter[data-current=true] [role=progressbar]').count()===1);
   await screenshot(p,'02-map');await p.locator('.mc-chapter[data-current=true] .mc-picture-hit').first().tap();await p.waitForSelector('.mc-sheet[open]');await visibleBox(p,'.mc-sheet','chapter detail within screen');await screenshot(p,'03-map-detail');
   await p.locator('.mc-sheet .mc-close').tap();await p.waitForFunction(()=>!document.querySelector('.mc-sheet[open]'));
  });
  await exercise('rating',async()=>{
   await category(p,'rating',ids[1]);
   const podium=await p.locator('#makar-premium-rankings .rating43-podium').evaluate(async el=>{
    const root=el.closest('dialog'),b=el.getBoundingClientRect();
    const seats=[...el.querySelectorAll('.rating43-podium-seat')].map(n=>{
     const r=n.getBoundingClientRect(),css=getComputedStyle(n),a=n.querySelector('.rating-avatar').getBoundingClientRect();
     return {rank:n.className.match(/rank-(\d)/)?.[1],image:css.backgroundImage,left:r.left,right:r.right,bottom:r.bottom,avatarTop:a.top,avatarBottom:a.bottom,visible:r.width>0&&r.height>0};
    });
    const sources=[getComputedStyle(el).backgroundImage,...seats.map(r=>r.image)].map(s=>s.match(/url\(["']?(.*?)["']?\)/)?.[1]);
    const loaded=await Promise.all(sources.map(src=>new Promise(resolve=>{const im=new Image();im.onload=()=>resolve(im.naturalWidth>0);im.onerror=()=>resolve(false);im.src=src||'about:blank';})));
    return {seats,loaded,stage:{left:b.left,right:b.right,top:b.top,bottom:b.bottom},gradient:getComputedStyle(root).backgroundImage,beta:!!root.querySelector('.rating-empty')};
   });
   const p1=podium.seats.find(r=>r.rank==='1'),p2=podium.seats.find(r=>r.rank==='2'),p3=podium.seats.find(r=>r.rank==='3');
   requireCheck('Rating R3A V3 stage preserved real seats, gradient and exact assets',podium.beta&&podium.seats.length===3&&podium.loaded.every(Boolean)&&podium.gradient.includes('radial-gradient')&&!podium.gradient.includes('url(')&&p2.left<p1.left&&p1.left<p3.left&&p1.avatarTop<p2.avatarTop&&p1.avatarTop<p3.avatarTop&&podium.seats.every(s=>s.visible&&s.left>=podium.stage.left-1&&s.right<=podium.stage.right+1&&s.avatarBottom<=podium.stage.bottom&&s.image.includes('/rating-r3a/pedestal-'+s.rank+'.png')),podium);
   await screenshot(p,'04-rating');
   const tab=p.locator('.rating-tabs .rating-tab').filter({hasText:'Команды'});
   await tab.tap();await p.waitForFunction(()=>[...document.querySelectorAll('.rating-tabs .rating-tab')].some(b=>b.textContent.trim()==='Команды'&&b.getAttribute('aria-pressed')==='true'));
   await checkCategoryMotion(p,'rating teams subtab',ids[1]);
   await p.waitForSelector('#makar-premium-rankings .rating-r3a-team-guide');
   requireCheck('Rating R3A V3 real team beta message and guide',await p.locator('#makar-premium-rankings .rating-empty p').textContent()==='Командные очки пока не подключены.'&&await p.locator('#makar-premium-rankings .rating-r3a-team-guide').textContent()==='Управление командой — в нижней вкладке «Команда».');
  });
  await exercise('team',async()=>{
   await category(p,'team',ids[2]);await p.waitForSelector('#makar-premium-teams[data-team-v3] .team-v3-welcome');
   requireCheck('Team V3 actual closed beta uses native disabled controls',await p.evaluate(()=>{const d=document.querySelector('#makar-premium-teams[data-team-v3]'),gate=d.querySelector('.team-v3-gate'),actions=gate?.querySelector('.team43-actions');return d.dataset.state==='discovery'&&!!gate?.querySelector('.team43-unavailable')&&!!actions?.querySelector('.team43-search-btn:disabled')&&!!actions?.querySelector('.team43-create-btn:disabled')&&d.querySelectorAll('.team-v3-welcome').length===1&&!d.querySelector('.team-v3-message-btn')}));
   await p.locator('#makar-premium-teams .team-controls button').filter({hasText:'Обновить'}).tap();
   await p.waitForSelector('#makar-premium-teams .team-v3-gate .team43-create-btn:disabled');
   requireCheck('Team V3 refresh preserves gate and only one welcome panel',await p.locator('#makar-premium-teams .team-v3-welcome').count()===1);
   await screenshot(p,'05-team')
  });
  await exercise('shop',async()=>{
   await category(p,'shop',ids[3]);
   await p.waitForFunction(()=>{const a=[...document.querySelectorAll('.shop43-featured img,.shop43-product-art,.ac-shop-daily img')];return a.length>=4&&a.every(x=>x.complete&&x.naturalWidth>0)});
   await p.waitForSelector('#makar-premium-shop[data-shop-v1][data-shop-view=offers]');
   requireCheck('Shop V1 wallet and approved offers preserve real controls',await p.evaluate(()=>{const n=document.querySelector('#makar-premium-shop[data-shop-v1]');const wallet=[...n.querySelectorAll('.shop-resource')];return wallet.length===4&&wallet.every(x=>x.querySelector('img').getBoundingClientRect().width>0&&getComputedStyle(x.querySelector('img')).opacity==='1')&&n.querySelectorAll('.shop-v1-packs .shop-button:disabled').length===3&&n.querySelector('.shop43-featured img').src.includes('premium-shop/author-v1/ui/featured-chest.webp')&&n.querySelectorAll('.shop43-product-art').length===3}));
   await screenshot(p,'06-shop');
   const shopTabs=p.locator('#makar-premium-shop .shop-tab');
   await shopTabs.nth(3).tap();await p.waitForSelector('#makar-premium-shop[data-shop-view=lives] .shop-v1-life');
   requireCheck('Shop V1 exact existing six life prices',JSON.stringify(await p.locator('#makar-premium-shop .shop-price strong').allTextContents())===JSON.stringify(['90 монет','300 монет','400 монет','750 монет','10 кристаллов','18 кристаллов']));
   await checkCategoryMotion(p,'shop lives',ids[3]);await screenshot(p,'06-shop-lives');
   await shopTabs.nth(4).tap();await p.waitForSelector('#makar-premium-shop[data-shop-view=chests] progress');requireCheck('Shop V1 three real milestone rewards',await p.locator('#makar-premium-shop progress').count()===3);
   for(const i of [1,2,0]){await shopTabs.nth(i).tap();await p.waitForFunction(i=>document.querySelectorAll('#makar-premium-shop .shop-tab')[i]?.getAttribute('aria-pressed')==='true',i);await checkCategoryMotion(p,'shop subtab '+i,ids[3])}
   await goHome(p);
  });
  await exercise('repeat tab switching',async()=>{
   const starts=Date.now();
   for(const [tab,id] of [['map',ids[0]],['rating',ids[1]],['team',ids[2]],['shop',ids[3]],['rating',ids[1]],['team',ids[2]],['shop',ids[3]]]){
    await category(p,tab,id);
    await waitForMotion(p,'#makar-shared-dock');const d=await readDock();requireCheck('C04.01 rail unchanged '+tab,d.rail===initialDock.rail&&Math.abs(d.railY-initialDock.railY)<=1&&d.selected===tab&&d.labelBottom<=d.viewport-3&&polishedDock(d),d);
   }
   await goHome(p);requireCheck('seven repeat dock switches remain usable',true,{elapsedMs:Date.now()-starts,environment:'software Chromium; not device latency'});
  });
  await exercise('profile',async()=>{
   await home(p);await hit(p,'avatar',layout);await p.waitForSelector('.ac-profile-root');await p.locator('.ac-profile-tabs button').filter({hasText:'Баннеры'}).tap();await p.waitForSelector('.ac-profile-grid.banners');
   requireCheck('profile has actual banner choices',await p.locator('.ac-profile-grid.banners .ac-profile-choice').count()>0);await screenshot(p,'07-profile');
   await p.locator('.ac-profile-close').tap();await p.waitForFunction(()=>!document.querySelector('.ac-profile-root'));await home(p);
  });
  await exercise('settings',async()=>{
   await home(p);await hit(p,'gear',layout);await p.waitForSelector('dialog.sapphire-settings[open][data-settings-v5]');
   await visibleBox(p,'dialog.sapphire-settings','settings within screen');
   await checkV5Header(p,'dialog.sapphire-settings .sm-header','settings');
   const d=p.locator('dialog.sapphire-settings[open]');
   const music=d.locator('.sv5-round[data-kind=music]'),range=d.locator('.sm-slider input').nth(1);
   const beforeMusic=await range.inputValue(),beforeState=await music.getAttribute('aria-checked');
   await music.tap();requireCheck('V5 quick music changes original native range',await music.getAttribute('aria-checked')!==beforeState&&(beforeState==='true'?await range.inputValue()==='0':Number(await range.inputValue())>0));
   await music.tap();requireCheck('V5 unmute restores previous native volume',await range.inputValue()===beforeMusic);
   requireCheck('V5 unavailable features cannot be activated',await d.locator('.sv5-future:disabled').count()===4);
   await screenshot(p,'08-settings');
   await d.locator('.sv5-volume-entry').tap();await d.locator('.sv5-volume .sm-slider input').first().waitFor({state:'visible'});
   requireCheck('V5 detail page exposes three real sliders',await d.locator('.sv5-volume .sm-slider input:visible').count()===3&&await d.locator('.sm-header h1').textContent()==='Громкость');
   await screenshot(p,'08b-settings-volume');
   await d.locator('.sv5-back').tap();requireCheck('V5 returns to settings with current values',await d.locator('.sv5-main').isVisible()&&!(await d.locator('.sv5-volume').isVisible())&&await range.inputValue()===beforeMusic);
   await p.locator('dialog.sapphire-settings .sm-close').tap();await p.waitForFunction(()=>!document.querySelector('dialog.sapphire-settings[open]'));await home(p);
  });
  // V1: anchored menu only; every selected real destination is a full-height V5 page.
  const hubSelector=(name)=>'dialog.activity-v1-menu[data-hub="'+name+'"][open]';
  const pageSelector=(name)=>'dialog.activity-v1-page[data-route="'+name+'"][open]';
  async function openHub(name){
   await home(p);await hit(p,name,layout);const sel=hubSelector(name);await p.waitForSelector(sel);await visibleBox(p,sel,name+' anchored menu within screen');
   const c=await canvas(p),scale=Math.max(1,375/c.w,700/c.h),b=layout(c.w*scale,c.h*scale,{},'atlantis').hits.find(x=>x.name===name).box;
   const expected={x:c.x+(b[0]+b[2]/2)/scale,y:c.y+b[1]/scale};
   const box=await p.locator(sel).evaluate(n=>{const r=n.getBoundingClientRect();return {left:r.left,right:r.right,bottom:r.bottom,point:parseFloat(n.style.getPropertyValue('--av1-arrow'))}});
   requireCheck(name+' menu points to its own stone button',box.left+box.point>=expected.x-24&&box.left+box.point<=expected.x+24&&box.bottom<=expected.y+12, {box,expected});
   return sel;
  }
  await exercise('V1 tasks and events',async()=>{
   for(const [name,routeList,num] of [['tasks',['daily','weekly','treasures'],'09'],['events',['race','challenges','team'],'10']]){
    let sel=await openHub(name);
    requireCheck(name+' correct V1 item count',await p.locator(sel+' .av1-menu-row').count()===(name==='tasks'?3:6));
    if(name==='events')requireCheck('wheel is visibly unavailable; no chance mechanic or fake reward',await p.locator(sel+' [data-route=wheel]').isDisabled());
    await screenshot(p,num+'-'+name+'-menu');await p.keyboard.press('Escape');await p.waitForFunction(s=>!document.querySelector(s),sel);
    for(const route of routeList){
     sel=await openHub(name);await p.locator(sel+' [data-route="'+route+'"]').tap();const r=pageSelector(route);
     await p.waitForSelector(r,{state:'visible'});await visibleBox(p,r,route+' page within screen');await checkV5Header(p,r+' .av1-page-header',route);
     if(route==='daily'||route==='weekly'){
      requireCheck(route+' compact mission cards and chest',await p.locator(r+' .mv1-card[data-mission]').count()===(route==='daily'?3:4)&&await p.locator(r+' .mv1-chest[data-mission]').count()===1);
      requireCheck(route+' has real progress and unique mission rows',await p.locator(r+' [data-mission] [role=progressbar]').count()===(route==='daily'?4:5)&&await p.locator(r+' [data-mission]').evaluateAll(list=>new Set(list.map(n=>n.dataset.mission)).size===list.length));
      requireCheck(route+' all fresh goals are not yet claimable',await p.locator(r+' .mv1-claim:not(:disabled)').count()===0);
      requireCheck(route+' page uses native tabs',await p.locator(r+' .mv1-tab').count()===2);
     }else if(route==='race'||route==='challenges'){
      const expected=route==='race'?['race']:['challenge','weekend'];
      const modes=await p.locator(r+' [data-event-mode]').evaluateAll(list=>list.map(n=>n.dataset.eventMode));
      requireCheck(route+' renders exactly its personal event tracks',JSON.stringify(modes)===JSON.stringify(expected),modes);
      const stages=p.locator(r+' [data-event-stage]');
      requireCheck(route+' has three unique progress stages per track',await stages.count()===expected.length*3&&await stages.evaluateAll(list=>new Set(list.map(n=>n.dataset.eventStage)).size===list.length)&&await p.locator(r+' [data-event-stage] [role=progressbar]').count()===expected.length*3);
      requireCheck(route+' zero progress and no fresh reward claims',await stages.evaluateAll(list=>list.every(n=>n.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow')==='0'&&n.querySelector('button')?.disabled)));
      await p.waitForFunction(sel=>[...document.querySelectorAll(sel+' .ev1-art img, '+sel+' img.ev1-art')].every(i=>i.complete&&i.naturalWidth>0),r);
      requireCheck(route+' exact event header art loaded',await p.locator(r+' img.ev1-art').count()===expected.length);
     }else if(route==='team'){
      requireCheck('team explicitly unavailable instead of fake competition',await p.locator(r+' .av1-scope').textContent()==='Командные соревнования пока недоступны. Ранее заработанные награды можно забрать.'&&await p.locator(r+' [data-event-stage], '+r+' .av1-claim:not(:disabled)').count()===0);
     }else{
      requireCheck(route+' has real progress and no duplicate visible reward rows',await p.locator(r+' .av1-card [role=progressbar]').count()>0&&await p.locator(r+' .av1-card[data-reward-row]').evaluateAll(list=>new Set(list.map(n=>n.dataset.rewardRow)).size===list.length));
     }
     await screenshot(p,num+'-'+route);
     if(route==='treasures'){
      await p.locator(r+' .av1-page-tab').filter({hasText:'Ежедневный подарок'}).tap();
      await p.waitForSelector(pageSelector('gift'));requireCheck('real daily gift available through treasures',await p.locator(pageSelector('gift')+' .av1-card').count()>0);
     }
     await p.locator('dialog.activity-v1-page[open] .av1-close').tap();await p.waitForFunction(()=>!document.querySelector('dialog.activity-v1-page[open]'));await home(p);
    }
   }
  });
  await exercise('events hub puzzle and island navigation',async()=>{
   for(const route of ['puzzle','island']){
    const sel=await openHub('events');
    await p.locator(sel+' [data-route="'+route+'"]').tap();await p.waitForFunction(s=>!document.querySelector(s),sel);
    await screenshot(p,'10-'+route);
    await hit(p,'backHome',layout);await home(p);
    const next=await openHub('events');await p.keyboard.press('Escape');await p.waitForFunction(s=>!document.querySelector(s),next);
   }
  });
  // On a fresh local account, viewing screens must not grant currency or
  // advance a campaign. Ignore wallet timestamp/regen metadata.
  const after=await storage(p),economic=s=>{try{const x=JSON.parse(s||'null');return x?{coins:x.coins,crystals:x.crystals,bestStars:x.bestStars}:null}catch{return s}};
  requireCheck('navigation leaves campaign and currency unchanged',JSON.stringify(economic(before[keys[0]]))===JSON.stringify(economic(after[keys[0]]))&&keys.slice(1).every(k=>before[k]===after[k]));
  // Isolated browser fixture: the native wallet is loaded again, not DOM-injected.
  await exercise('Missions 1.1 rotating art and progress',async()=>{
   await p.evaluate(()=>{const key='makar.economy.v1',wallet=JSON.parse(localStorage.getItem(key));
    wallet.missions.daily.variant='scarab';wallet.missions.daily.gameplay=0;
    wallet.missions.weekly.variant='crate';wallet.missions.weekly.gameplay=0;
    localStorage.setItem(key,JSON.stringify(wallet));
   });
   await p.reload({waitUntil:'domcontentloaded',timeout:90000});await home(p);
   const sel=await openHub('tasks');await p.locator(sel+' [data-route=daily]').tap();
   const daily=pageSelector('daily'),scarab=p.locator(daily+' .mv1-card').filter({hasText:'Активируй 2 скарабея'});
   await scarab.waitFor({state:'visible'});
   requireCheck('daily scarab icon uses current scarab atlas and zero native progress',await scarab.locator('.mv1-scarab-frame').evaluate(n=>getComputedStyle(n).backgroundImage.includes('scarab-v12-orbit-aqua.webp'))&&await scarab.locator('[role=progressbar]').getAttribute('aria-valuenow')==='0'&&await scarab.locator('.mv1-claim').isDisabled());
   await screenshot(p,'09b-missions-scarab');
   await p.locator(daily+' .mv1-tab').filter({hasText:'Еженедельные'}).tap();
   const weekly=pageSelector('weekly'),crate=p.locator(weekly+' .mv1-card').filter({hasText:'Разрушь 16 ящиков'});
   await crate.waitFor({state:'visible'});
   await p.waitForFunction(()=>[...document.querySelectorAll('dialog.mission-v1-page[open] .mv1-icon img')].some(i=>i.src.includes('crate-1.webp')&&i.complete&&i.naturalWidth>0));
   requireCheck('weekly crate mission has real icon, correct target and blocked claim',await crate.locator('[role=progressbar]').getAttribute('aria-valuemax')==='16'&&await crate.locator('.mv1-claim').isDisabled());
   await screenshot(p,'09c-missions-crate');
   await p.locator(weekly+' .av1-close').tap();await home(p);
  });
  // Isolated fixture only: load a previously earned race stage from native wallet storage.
  // Tap the real button, verify native persisted currency and a single receipt after reload.
  await exercise('Events 1.0 native stage payout',async()=>{
   const old=await p.evaluate(()=>{const key='makar.economy.v1',wallet=JSON.parse(localStorage.getItem(key));
    if(!wallet.eventSeason)throw Error('Events season absent');
    wallet.eventSeason.current.race.value=2;
    localStorage.setItem(key,JSON.stringify(wallet));
    return {coins:wallet.coins,crystals:wallet.crystals,week:wallet.eventSeason.current.week};
   });
   await p.reload({waitUntil:'domcontentloaded',timeout:90000});await home(p);
   let sel=await openHub('events');await p.locator(sel+' [data-route=race]').tap();
   const r=pageSelector('race'),stage=r+' [data-event-stage="'+old.week+':race:0"]';
   await p.waitForSelector(stage+' [role=progressbar]');
   requireCheck('earned race stage is ready and only it can be claimed',await p.locator(stage+' [role=progressbar]').getAttribute('aria-valuenow')==='2'&&await p.locator(stage+' .av1-claim').isEnabled()&&await p.locator(r+' .av1-claim:not(:disabled)').count()===1);
   await screenshot(p,'10b-event-race-ready');
   await p.locator(stage+' .av1-claim').tap();
   await p.waitForFunction(sel=>document.querySelector(sel)?.dataset.rewardStatus==='claimed',stage);
   const after=await p.evaluate(()=>JSON.parse(localStorage.getItem('makar.economy.v1')));
   requireCheck('native event claim pays 30 coins once',after.coins===old.coins+30&&after.crystals===old.crystals&&after.eventSeason.current.race.claimed.join(',')==='0');
   await p.locator(r+' .av1-close').tap();await p.reload({waitUntil:'domcontentloaded',timeout:90000});await home(p);
   sel=await openHub('events');await p.locator(sel+' [data-route=race]').tap();await p.waitForSelector(stage+' .av1-claim:disabled');
   requireCheck('event reward remains claimed after reload',await p.locator(stage).getAttribute('data-reward-status')==='claimed'&&await p.evaluate(()=>JSON.parse(localStorage.getItem('makar.economy.v1')).coins)===old.coins+30);
   await screenshot(p,'10c-event-race-claimed');await p.locator(r+' .av1-close').tap();await home(p);
  });
  // Compact iPhone-like viewport with reduced motion; no device benchmark.
  await p.emulateMedia({reducedMotion:'reduce'});await p.setViewportSize({width:375,height:667});await home(p);
  await exercise('compact-shop',async()=>{await category(p,'shop',ids[3]);await screenshot(p,'11-shop-compact');await goHome(p)});
  await exercise('compact-settings',async()=>{
   await hit(p,'gear',layout);await p.waitForSelector('dialog.sapphire-settings[open][data-settings-v5]');await visibleBox(p,'dialog.sapphire-settings','compact settings within screen');await checkV5Header(p,'dialog.sapphire-settings .sm-header','compact settings');await screenshot(p,'12-settings-compact');
   await p.locator('dialog.sapphire-settings .sm-close').tap();await p.waitForFunction(()=>!document.querySelector('dialog.sapphire-settings[open]'));
  });
  await exercise('compact V1 events menu and race',async()=>{
   await home(p);await hit(p,'events',layout);const sel=hubSelector('events');await p.waitForSelector(sel);await visibleBox(p,sel,'compact events menu within screen');
   await p.locator(sel+' [data-route=race]').tap();await p.waitForSelector(pageSelector('race'));await visibleBox(p,pageSelector('race'),'compact race page within screen');
   requireCheck('compact race stage controls stay inside viewport',await p.locator(pageSelector('race')+' .ev1-stage button').evaluateAll(list=>list.length===3&&list.every(n=>{const r=n.getBoundingClientRect();return r.width>0&&r.left>=-2&&r.right<=innerWidth+2})));
   await screenshot(p,'12b-events-race-compact');
   await p.locator(pageSelector('race')+' .av1-close').tap();await p.waitForFunction(()=>!document.querySelector('dialog.activity-v1-page[open]'));
   await home(p);await hit(p,'events',layout);await p.waitForSelector(sel);await p.locator(sel+' [data-route=challenges]').tap();await p.waitForSelector(pageSelector('challenges'));await visibleBox(p,pageSelector('challenges'),'compact challenge page within screen');
   requireCheck('compact challenge and weekend stage controls stay inside viewport',await p.locator(pageSelector('challenges')+' .ev1-stage button').evaluateAll(list=>list.length===6&&list.every(n=>{const r=n.getBoundingClientRect();return r.width>0&&r.left>=-2&&r.right<=innerWidth+2})));
   await screenshot(p,'12c-events-challenges-compact');
   await p.locator(pageSelector('challenges')+' .av1-close').tap();await p.waitForFunction(()=>!document.querySelector('dialog.activity-v1-page[open]'));
  });
  if(failed.length)throw Error('Failed interface exercises: '+failed.join(', '));
 }finally{await c.close()}
}
async function historyAudit(browser){
 const {c,p}=await context(browser,{reducedMotion:'reduce'});
 try{
  await p.addInitScript(()=>{window.__qaPersisted=false;window.addEventListener('pageshow',e=>{window.__qaPersisted=e.persisted})});
  await p.goto(new URL('campaign.html',base).href,{waitUntil:'domcontentloaded',timeout:90000});await p.waitForSelector('.mc-gallery .mc-chapter[data-current=true]',{timeout:120000});
  await p.goto(new URL('story.html',base).href,{waitUntil:'domcontentloaded',timeout:90000});
  await p.goBack({waitUntil:'domcontentloaded',timeout:90000});await p.waitForSelector('.mc-gallery .mc-chapter[data-current=true]',{timeout:120000});
  requireCheck('real browser history returns to chapter gallery',await p.locator('.mc-gallery .mc-chapter').count()===6,{persisted:await p.evaluate(()=>window.__qaPersisted===true)});
 }finally{await c.close()}
}
async function report(p,name){
 const pending=p.waitForEvent('download',{timeout:30000});await p.getByRole('button',{name:'Отчёт JSON'}).click();const d=await pending,file=path.join(out,name+'.json');await d.saveAs(file);return JSON.parse(fs.readFileSync(file,'utf8'));
}
async function analyticsAudit(browser){
 const {c,p}=await context(browser,{reducedMotion:'reduce'});
 const key='makar.analytics.local.v1';
 const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),key);
 try {
  await p.goto(url({analytics:1}),{waitUntil:'domcontentloaded',timeout:90000});await home(p);
  await p.locator('#makar-analytics-toggle').tap();await p.waitForSelector('#makar-analytics-dialog[open]');
  const first=await read(),before=await storage(p);
  requireCheck('opt-in diagnostics has one local visit and no fabricated plays',Object.values(first.days).reduce((a,d)=>a+d.visits,0)===1&&Object.keys(first.levels).length===0);
  requireCheck('analytics summary has zero actual attempts',(await p.locator('#makar-analytics-summary').textContent()).includes('Попытки: 0'));
  const downloading=p.waitForEvent('download');await p.locator('#makar-analytics-export').tap();const downloaded=await downloading;
  const report=JSON.parse(fs.readFileSync(await downloaded.path(),'utf8'));
  requireCheck('analytics manual export is a local report',report.schema==='makar-analytics-local-v1'&&report.totals.starts===0&&report.winRate===null&&report.retention.D1===null);
  await screenshot(p,'18-local-analytics');
  await p.locator('#makar-analytics-close').tap();await p.reload({waitUntil:'domcontentloaded',timeout:90000});await home(p);
  requireCheck('opt-in local visit persists through reload',Object.values((await read()).days).reduce((a,d)=>a+d.visits,0)===2);
  await p.locator('#makar-analytics-toggle').tap();await p.locator('#makar-analytics-clear').tap();
  requireCheck('analytics clear deletes only diagnostic records',await read()===null&&JSON.stringify(await storage(p))===JSON.stringify(before));
  await p.locator('#makar-analytics-close').tap();
 }finally{await c.close()}
}
async function gameAudit(browser){
 const {c,p}=await context(browser,{reducedMotion:'reduce',viewport:{width:375,height:667}});
 try{
  await p.goto(url({qaLevel:2,qaPlay:1,perf:1,analytics:1,qaBonuses:'special-row'}),{waitUntil:'domcontentloaded',timeout:90000});
  await p.waitForSelector('#makar-playtest-badge',{timeout:120000});await p.waitForFunction(()=>!document.getElementById('startup-loading')&&/\d+ FPS/.test(document.querySelector('#makar-perf-probe output')?.textContent||''),{},{timeout:120000});
  requireCheck('QA level never installs analytics even with flag',await p.locator('#makar-analytics-toggle').count()===0&&await p.evaluate(()=>localStorage.getItem('makar.analytics.local.v1')===null));
  const b=await canvas(p),before=await storage(p);requireCheck('test level render buffer',b.w>0&&b.h>0&&b.bw*b.bh<=4050000,b);
  const first=await report(p,'game-before');requireCheck('opt-in profiler is live',first.schema==='makar-device-profile-v1'&&first.foreground.frames>0&&first.timeline.some(x=>x.level===2));await screenshot(p,'13-game-before');
  // One centered test spear, not a heavy simultaneous combo benchmark.
  // Level 2's approved 9x7 layout has its centre at row 4, column 3.
  const scale=Math.max(1,375/b.w,700/b.h),w=b.w*scale,h=b.h*scale;
  const unit=Math.max(.05,Math.min(w/375,h/667,1.45)),top=Math.max(154*unit,h*.23),bottom=h-123*unit;
  await p.touchscreen.tap(b.x+b.w/2,b.y+(top+bottom)/2*b.h/h);
  let data=first;const deadline=Date.now()+180000;let seq=0;
  while(Date.now()<deadline){
   await p.waitForTimeout(5000);data=await report(p,'game-spear-'+(++seq));
   if(data.operations.completed>first.operations.completed&&!data.operations.stillActive)break;
  }
  requireCheck('single spear actual operation observed',data.phases.action.frames>first.phases.action.frames||data.phases.cascade.frames>first.phases.cascade.frames);
  requireCheck('single spear settled',data.operations.completed>first.operations.completed&&!data.operations.stillActive,data.operations);
  requireCheck('practice wallet and campaign unchanged',JSON.stringify(await storage(p))===JSON.stringify(before));await screenshot(p,'14-game-settled');
  // Presentation-only evidence from the same settled attempt: hide QA overlays
  // in the screenshot, not in the production bundle, then exercise both tall sizes.
  await p.evaluate(()=>{for(const id of ['makar-perf-probe','makar-playtest-badge']){const n=document.getElementById(id);if(n)n.style.visibility='hidden';}});
  for(const [width,height] of [[390,844],[402,874]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(2400);
   const resized=await canvas(p);
   requireCheck('Field V3 resized canvas '+width,resized.w>0&&resized.h>0&&resized.x>=-2&&resized.y>=-2&&resized.x+resized.w<=width+2&&resized.y+resized.h<=height+2,resized);
   await screenshot(p,'field-v3-'+width);
  }
  requireCheck('Field V3 resize preserves practice wallet',JSON.stringify(await storage(p))===JSON.stringify(before));
 }finally{await c.close()}
}
async function comboAudit(browser){
 const {c,p}=await context(browser,{reducedMotion:'no-preference',viewport:{width:375,height:667}});
 try{
  await p.goto(url({qaLevel:73,qaPlay:1,perf:1,qaObstacle2:'mixed5',qaBonuses:'special-blast,special-row'}),{waitUntil:'domcontentloaded',timeout:90000});
  await p.waitForSelector('#makar-playtest-badge',{timeout:120000});
  await p.waitForFunction(()=>!document.getElementById('startup-loading')&&/\d+ FPS/.test(document.querySelector('#makar-perf-probe output')?.textContent||''),{},{timeout:120000});
  const b=await canvas(p),wallet=await storage(p),first=await report(p,'combo-before');
  requireCheck('mixed obstacle practice profiler ready',first.schema==='makar-device-profile-v1'&&first.timeline.some(x=>x.level===73));
  await screenshot(p,'15-combo-before');
  const scale=Math.max(1,375/b.w,700/b.h),w=Math.ceil(b.w*scale),h=Math.ceil(b.h*scale);
  const unit=Math.max(.05,Math.min(w/375,h/667,1.45)),top=Math.max(154*unit,h*.23),bottom=h-123*unit;
  const cell=Math.min((w-43*unit)/367,(bottom-top)/467,2)*50*b.w/w;
  const x=b.x+b.w/2-cell,y=b.y+(top+bottom)/2*b.h/h;
  const session=await c.newCDPSession(p),point=x=>({x,y,id:1,radiusX:4,radiusY:4,force:1});
  try{
   await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point(x)]});
   for(let i=1;i<=6;i++){await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[point(x+i*cell/6)]});await p.waitForTimeout(30)}
   await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }finally{await session.detach()}
  await screenshot(p,'16-combo-during');
  let data=first,seq=0;const deadline=Date.now()+240000;
  while(Date.now()<deadline){
   await p.waitForTimeout(6000);data=await report(p,'combo-'+(++seq));
   if(data.operations.completed>first.operations.completed&&!data.operations.stillActive)break;
  }
  requireCheck('mixed obstacle combo action observed',data.phases.action.frames>first.phases.action.frames||data.phases.cascade.frames>first.phases.cascade.frames);
  requireCheck('mixed obstacle combo settled',data.operations.completed>first.operations.completed&&!data.operations.stillActive,data.operations);
  requireCheck('mixed obstacle practice wallet and campaign unchanged',JSON.stringify(await storage(p))===JSON.stringify(wallet));
  await screenshot(p,'17-combo-settled');
 }finally{await c.close()}
}
(async()=>{
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true,timeout:60000,ignoreDefaultArgs:['--disable-back-forward-cache'],args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  // Continue independent scenarios after a failure to preserve useful evidence.
  for(const [name,fn] of [['interface',interfaceAudit],['history',historyAudit],['analytics',analyticsAudit],['game',gameAudit],['normal-motion combo',comboAudit]]){
   try{await fn(browser);record(name+' scenario complete',true)}catch(e){record(name+' scenario complete',false,String(e));errors.push({kind:'scenario',name,message:String(e).slice(0,1200)})}
  }
  const runtimeErrors=errors.filter(e=>['JavaScript','HTTP','request','unexpected-dialog'].includes(e.kind));
  record('no JavaScript or local asset errors',runtimeErrors.length===0,runtimeErrors);
 }catch(e){record('browser launch',false,String(e));errors.push({kind:'harness',message:String(e)})}
 finally{
  await browser?.close();const summary={candidate:process.env.GITHUB_SHA||null,environment:'Chromium mobile touch emulation, software WebGL, isolated local artifact; not iPhone measurements',checks,errors,blockedExternalOrigins:[...blocked],passed:checks.filter(x=>x.pass).length,total:checks.length};
  fs.writeFileSync(path.join(out,'browser-audit.json'),JSON.stringify(summary,null,2));console.log('Browser audit',summary.passed+'/'+summary.total);if(errors.length||checks.some(x=>!x.pass))process.exitCode=1;
 }
})().catch(e=>{console.error(e);process.exitCode=1});



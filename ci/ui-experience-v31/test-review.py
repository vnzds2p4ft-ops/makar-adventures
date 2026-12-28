from playwright.sync_api import sync_playwright
from pathlib import Path
import json, os, sys
p=Path(__file__).resolve().parent
file=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else p/'output/UI_Experience_3.1N_Preview.html'
browser_path=os.environ.get('CHROMIUM_EXECUTABLE')
output=Path(os.environ.get('REVIEW_OUTPUT',str(p/'output'))).resolve();output.mkdir(parents=True,exist_ok=True)
checks=[]
def check(name,condition):
 assert condition,name
 checks.append(name)
def clean(page):
 return page.evaluate('document.fonts.ready.then(()=>Promise.all(Array.from(document.images).map(i=>i.decode().then(()=>true,()=>false))))')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=browser_path,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'],timeout=20000)
 for w,h in [(390,844),(320,568),(430,932)]:
  page=b.new_page(viewport={'width':w,'height':h},device_scale_factor=2 if w==390 else 1,is_mobile=True,has_touch=True)
  errors=[];network=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('request',lambda r:network.append(r.url) if r.url.startswith(('http:','https:')) else None)
  page.goto(file.as_uri(),wait_until='load')
  check(f'{w}×{h} initial images decode',all(clean(page)))
  for tab in ['home','map','team','shop','rating']:
   page.locator(f'[data-tab="{tab}"]').click()
   page.wait_for_timeout(310)
   check(f'{w} {tab} visible',page.locator(f'[data-view="{tab}"]').is_visible())
   metrics=page.evaluate('''()=>{let g=document.querySelector('#game'),s=g.querySelector('[data-view]:not([hidden])'),d=g.querySelector('.dock'),a=s.querySelector('.page-scroll');return {root:g.getBoundingClientRect().width,scroll:g.scrollWidth,screen:s.getBoundingClientRect().width,cw:a?.clientWidth,sw:a?.scrollWidth,br:d.getBoundingClientRect().bottom,gr:g.getBoundingClientRect().bottom}}''')
   check(f'{w} {tab} no horizontal overflow',metrics['scroll']<=metrics['root']+1 and (metrics['sw'] is None or metrics['sw']<=metrics['cw']+1))
   check(f'{w} {tab} dock anchored',abs(metrics['gr']-metrics['br'])<1)
   check(f'{w} {tab} one active nav',page.locator('.dock [aria-current="page"]').count()==1)
   check(f'{w} {tab} sculpted layers remain behind content',page.evaluate('''()=>[...document.querySelectorAll('.screen:not([hidden]) :is(.home-hud,.category-head,.chapter-current,.leader,.runner,.lock-card,.rank-row)')].every(el=>{let a=getComputedStyle(el,'::before'),b=getComputedStyle(el,'::after');return Number(a.zIndex)<Number(b.zIndex)&&Number(b.zIndex)<0&&a.clipPath!=='none'&&b.clipPath!=='none'&&a.pointerEvents==='none'&&b.pointerEvents==='none'})'''))

   lens=page.evaluate('''()=>{const d=document.querySelector('.dock').getBoundingClientRect(),l=document.querySelector('.dock-lens').getBoundingClientRect(),a=document.querySelector('.dock .selected').getBoundingClientRect(),g=document.querySelector('#game').getBoundingClientRect(),i=document.querySelector('.dock .selected img').getBoundingClientRect(),idle=document.querySelector('.dock button:not(.selected) img').getBoundingClientRect();return {lift:d.top-l.top,width:l.width/g.width,height:l.height/g.width,left:l.left,right:l.right,gLeft:g.left,gRight:g.right,activeTop:a.top,lensTop:l.top,activeIcon:i.width,idleIcon:idle.width}}''')
   check(f'{w} {tab} original 5.3% dock lift',abs(lens['lift']-w*.053)<1.5)
   check(f'{w} {tab} original 22.5% lens width',abs(lens['width']-.225)<.004)
   check(f'{w} {tab} original 23.8% lens height',abs(lens['height']-.238)<.005)
   check(f'{w} {tab} lower lens frame has no bottom border',page.evaluate('''()=>{let n=document.querySelector('.dock-lens'),a=getComputedStyle(n,'::before'),b=getComputedStyle(n,'::after');return a.bottom===b.bottom&&parseFloat(b.bottom)<=-1&&a.borderRadius==='0px'&&b.borderRadius==='0px'}'''))
   check(f'{w} {tab} straight rounded lens with a single 2px concentric rim and retained lagoon face',page.evaluate("""()=>{const n=document.querySelector('.dock-lens'),a=getComputedStyle(n,'::before'),b=getComputedStyle(n,'::after'),r=x=>x.clipPath.split('round ')[1]?.match(/[0-9.]+(?=px)/g)?.map(Number);const ar=r(a),br=r(b);return a.clipPath.startsWith('inset(0px round ')&&b.clipPath.startsWith('inset(0px round ')&&ar?.length===4&&br?.length===4&&ar[0]===ar[1]&&br[0]===br[1]&&ar[2]===0&&ar[3]===0&&br[2]===0&&br[3]===0&&Math.abs(ar[0]-br[0]-2)<.02&&parseFloat(b.top)-parseFloat(a.top)===2&&parseFloat(b.left)-parseFloat(a.left)===2&&parseFloat(b.right)-parseFloat(a.right)===2&&a.backgroundImage.includes('rgb(163, 200, 195)')&&b.backgroundImage.includes('rgb(121, 177, 170)')}"""))

   check(f'{w} {tab} lens remains inside viewport',lens['left']>=lens['gLeft']-1 and lens['right']<=lens['gRight']+1)
   check(f'{w} {tab} enlarged active icon and raised hitbox',lens['activeIcon']>lens['idleIcon'] and abs(lens['activeTop']-lens['lensTop'])<1.5)
   if tab=='rating':
    check(f'{w} personal rank clear of elevated lens',page.locator('.own-rank .rank-row').bounding_box()['y']+page.locator('.own-rank .rank-row').bounding_box()['height']<=lens['lensTop']+1)

   if w==390:page.screenshot(path=str(output/f'{tab}.png'),animations='allow')
   if w==320:page.screenshot(path=str(output/f'compact-{tab}.png'),animations='allow')
  check(f'{w} lighter selected category with dark text',page.evaluate('''()=>{const a=document.querySelector('.segment[aria-pressed=true]'),b=document.querySelector('.segment[aria-pressed=false]');return getComputedStyle(a).color==='rgb(24, 58, 80)'&&getComputedStyle(a,'::after').backgroundImage!==getComputedStyle(b,'::after').backgroundImage}'''))
  check(f'{w} primary and scope silhouettes differ',page.evaluate('''()=>getComputedStyle(document.querySelector('.segment'),'::after').clipPath!==getComputedStyle(document.querySelector('.region-chip'),'::after').clipPath'''))
  check(f'{w} selector surfaces have no leftover separate shadow',page.evaluate('''()=>[...document.querySelectorAll('.segment,.region-chip')].every(el=>[null,'::before','::after'].every(p=>getComputedStyle(el,p).boxShadow==='none'))'''))

  check(f'{w} primary tabs have three coordinated but distinct silhouettes',page.evaluate('''()=>new Set([...document.querySelectorAll('.segment')].map(el=>getComputedStyle(el,'::after').clipPath)).size===3'''))
  check(f'{w} matching jigsaw edges touch and central piece extends both ways',page.evaluate('''()=>{const [a,m,b]=[...document.querySelectorAll('.segment')],ar=a.getBoundingClientRect(),mr=m.getBoundingClientRect(),br=b.getBoundingClientRect(),p=getComputedStyle(m,'::before');return Math.abs(ar.right-mr.left)<1&&Math.abs(mr.right-br.left)<1&&parseFloat(p.left)<0&&parseFloat(p.right)<0}'''))

  check(f'{w} sculpted world and action overlays behind controls',page.evaluate('''()=>[...document.querySelectorAll('.world-switch,.cta')].every(el=>['::before','::after'].every(p=>{const s=getComputedStyle(el,p);return Number(s.zIndex)<0&&s.pointerEvents==='none'&&s.clipPath!=='none'}))'''))

  check(f'{w} all selector labels fit',page.evaluate('''()=>[...document.querySelectorAll('.segment,.region-chip')].every(x=>{const r=document.createRange();r.selectNodeContents(x);const t=r.getBoundingClientRect(),b=x.getBoundingClientRect();return t.left>=b.left-1&&t.right<=b.right+1&&t.top>=b.top-1&&t.bottom<=b.bottom+1})'''))
  check(f'{w} exactly three rating categories',page.locator('[data-mode]').count()==3)
  check(f'{w} exactly three rating scopes',page.locator('[data-region]').count()==3)
  for region,leader in [('national','Аврора'),('weekly','Шторм'),('global','Север')]:
   page.locator(f'[data-region="{region}"]').click()
   check(f'{w} {region} scope actual state',page.locator('#leaders .leader-main strong').inner_text()==leader and page.locator('[data-region][aria-pressed=true]').count()==1 and page.locator(f'[data-region="{region}"]').get_attribute('aria-pressed')=='true')
   if w==390 and region=='national':page.screenshot(path=str(output/'rating-national.png'),animations='allow')
  page.locator('[data-mode="friends"]').click()
  check(f'{w} friends simulation',page.locator('#leaders .leader-main strong').inner_text()=='Лагуна' and not page.locator('.region-switch').is_visible())
  page.locator('[data-mode="teams"]').click()
  check(f'{w} team hides region filters',not page.locator('.region-switch').is_visible())
  check(f'{w} team simulation',page.locator('#leaders .leader-main strong').inner_text()=='Искатели' and 'Ваша команда' in page.locator('#own-rank').inner_text())
  page.locator('[data-mode="players"]').click()
  check(f'{w} player scope restored',page.locator('.region-switch').is_visible())
  check(f'{w} player simulation',page.locator('#leaders .leader-main strong').inner_text()=='Север')
  check(f'{w} rank emblems fit portraits',page.evaluate('''()=>[...document.querySelectorAll('#leaders .rank-medallion')].every(x=>{let a=x.getBoundingClientRect(),p=x.parentElement.getBoundingClientRect();return a.width<=p.width*.57&&a.height<=p.height*.57})'''))
  page.locator('[data-tab="map"]').click()
  check(f'{w} all six chapter cards',page.locator('[data-chapter]').count()==7)
  check(f'{w} locked map icons centered',page.evaluate('''()=>[...document.querySelectorAll('.lock-picture .lock')].every(x=>{const a=x.getBoundingClientRect(),b=x.parentElement.getBoundingClientRect();return Math.abs(a.x+a.width/2-b.x-b.width/2)<1&&Math.abs(a.y+a.height/2-b.y-b.height/2)<1})'''))

  page.locator('.current-picture').click()
  check(f'{w} modal level grid',page.locator('dialog[open] .levels button').count()==30)
  check(f'{w} locked levels',page.locator('dialog[open] .levels button:disabled').count()==18)
  page.locator('dialog .close').click()
  check(f'{w} modal closes and restores focus',page.locator('dialog[open]').count()==0 and page.evaluate("document.activeElement.classList.contains('current-picture')"))
  page.locator('.lock-card').first.click()
  check(f'{w} locked chapter info','31' in page.locator('dialog[open]').inner_text())
  page.locator('dialog .close').click()
  page.locator('[data-tab="home"]').click()
  check(f'{w} fixed aligned HUD',page.evaluate('''()=>{let r=document.querySelector('.home-hud').getBoundingClientRect(),a=[...document.querySelector('.home-hud').children].filter(x=>!x.classList.contains('gear')).map(x=>x.getBoundingClientRect());return a.every(x=>x.top>=r.top&&x.bottom<=r.bottom&&x.left>=r.left&&x.right<=r.right)}'''))
  check(f'{w} portrait, banner and wallet share centerline',page.evaluate('''()=>{let rr=['.avatar','.banner','.wallet'].map(s=>{let r=document.querySelector(s).getBoundingClientRect();return r.top+r.height/2});return Math.max(...rr)-Math.min(...rr)<=1}'''))
  check(f'{w} enlarged avatar and wide centered banner',page.evaluate('''()=>{const a=document.querySelector('.avatar').getBoundingClientRect(),b=document.querySelector('.banner').getBoundingClientRect(),h=document.querySelector('.home-hud').getBoundingClientRect();return a.width>=52&&b.width>=105&&b.right<h.right&&Math.abs(a.y+a.height/2-b.y-b.height/2)<=1}'''))
  check(f'{w} reduced HUD and wider banner fit',page.evaluate('''()=>{const h=document.querySelector('.home-hud').getBoundingClientRect(),b=document.querySelector('.banner').getBoundingClientRect(),g=document.querySelector('.gear').getBoundingClientRect();return h.height<=74&&b.width>=110&&b.top>=h.top+4&&b.bottom<=h.bottom-4&&g.width<=32.5&&h.bottom-g.top>=6}'''))

  check(f'{w} settings overlaps lower HUD edge without covering banner',page.evaluate('''()=>{const a=document.querySelector('.gear').getBoundingClientRect(),b=document.querySelector('.banner').getBoundingClientRect(),h=document.querySelector('.home-hud').getBoundingClientRect();return a.top<h.bottom&&a.bottom>h.bottom&&a.top>=b.bottom-1}'''))
  check(f'{w} panoramic 3.6:1 banner preserves aspect of art',page.evaluate("""()=>{const n=document.querySelector('.banner'),r=n.getBoundingClientRect(),im=n.querySelector('img');return Math.abs(r.width/r.height-3.6)<.02&&getComputedStyle(im).objectFit==='cover'&&im.naturalWidth>im.naturalHeight}"""))
  check(f'{w} gear embedded 13–18px in HUD with lower protrusion',page.evaluate("""()=>{const h=document.querySelector('.home-hud').getBoundingClientRect(),g=document.querySelector('.gear').getBoundingClientRect(),b=document.querySelector('.banner').getBoundingClientRect();return h.bottom-g.top>=12.8&&h.bottom-g.top<=18&&g.bottom-h.bottom>=14&&g.top>=b.bottom-.5}"""))
  check(f'{w} wallet content fits and coin close to avatar',page.evaluate('''()=>{const a=document.querySelector('.avatar').getBoundingClientRect(),c=document.querySelector('.resource img').getBoundingClientRect(),b=document.querySelector('.banner').getBoundingClientRect(),w=document.querySelector('.wallet').getBoundingClientRect(),t=document.querySelector('.resource.hearts b').getBoundingClientRect();return c.left-a.right<18&&c.left>=a.right&&t.right<b.left&&w.right<=b.left}'''))
  check(f'{w} two-part scope-style world toggle',page.evaluate('''()=>{const [a,b]=document.querySelectorAll('.world-switch button'),n=document.querySelector('.world-selection');return getComputedStyle(a.parentElement).clipPath!=='none'&&getComputedStyle(n,'::before').clipPath!=='none'&&Math.abs(a.getBoundingClientRect().right-b.getBoundingClientRect().left)<1&&document.querySelectorAll('.world-selection').length===1}'''))

  check(f'{w} portrait separate and level plaque intentionally protrudes',page.evaluate('''()=>{const a=document.querySelector('.avatar').getBoundingClientRect(),l=document.querySelector('.level').getBoundingClientRect(),h=document.querySelector('.home-hud').getBoundingClientRect();return a.top>=h.top+4&&l.bottom>h.bottom&&l.top<h.bottom&&l.top>=a.bottom-1&&l.bottom-h.bottom<=16}'''))

  check(f'{w} home action labels removed',page.locator('.scene-action span').count()==0 and all(page.locator('.scene-action').nth(i).inner_text()=='' for i in range(3)))
  check(f'{w} home action accessible',all(page.locator('.scene-action').nth(i).get_attribute('aria-label') for i in range(3)))
  page.locator('.gear').click();check(f'{w} overlapping settings remains clickable',page.locator('dialog[open] #modal-title').inner_text()=='Настройки');page.locator('dialog .close').click()
  start=page.locator('.world-selection').bounding_box()['x']
  page.locator('.world-switch [data-action="island"]').click();page.wait_for_timeout(300)
  check(f'{w} island selected and single insert travels',page.locator('.world-switch [data-action="island"]').get_attribute('aria-pressed')=='true' and page.locator('.world-selection').bounding_box()['x']>start+60 and page.locator('.world-preview-note').is_visible())
  page.locator('.world-switch [data-action="puzzle"]').click();page.wait_for_timeout(300)
  check(f'{w} puzzle selected and insert returns',page.locator('.world-switch [data-action="puzzle"]').get_attribute('aria-pressed')=='true' and abs(page.locator('.world-selection').bounding_box()['x']-start)<1 and not page.locator('.world-preview-note').is_visible())
  check(f'{w} one seamless slider stays within shaped track',page.evaluate('''()=>{const a=document.querySelector('.world-switch').getBoundingClientRect(),b=document.querySelector('.world-selection').getBoundingClientRect();return a.width>=150&&b.left>a.left&&b.right<a.right&&b.top>a.top&&b.bottom<a.bottom}'''))

  # Pixel-geometry QA for the actual three focal surfaces.
  check(f'{w} settings anchored directly to HUD',page.evaluate("document.querySelector('.gear').parentElement.classList.contains('home-hud')"))
  check(f'{w} HUD radius inset stays concentric',page.evaluate("""()=>{const n=document.querySelector('.home-hud'),a=getComputedStyle(n,'::before'),b=getComputedStyle(n,'::after');return a.clipPath==='inset(0px round 22px)'&&b.clipPath==='inset(0px round 19px)'&&b.top==='3px'&&b.left===b.right&&b.top===b.bottom}"""))
  check(f'{w} paired selector centers match',page.evaluate("""()=>{const n=document.querySelector('.world-selection').getBoundingClientRect(),a=document.querySelector('.world-switch [data-action=puzzle]').getBoundingClientRect();return Math.abs(n.x+n.width/2-a.x-a.width/2)<.5&&Math.abs(n.y+n.height/2-a.y-a.height/2)<.5}"""))
  page.locator('.world-switch [data-action="island"]').click();page.wait_for_timeout(280)
  check(f'{w} opposite selector centers match and both ends have equal clearance',page.evaluate("""()=>{const n=document.querySelector('.world-selection').getBoundingClientRect(),a=document.querySelector('.world-switch [data-action=island]').getBoundingClientRect(),p=document.querySelector('.world-switch').getBoundingClientRect();return Math.abs(n.x+n.width/2-a.x-a.width/2)<.5&&Math.abs(n.y+n.height/2-a.y-a.height/2)<.5&&Math.abs(p.right-n.right-5)<.5}"""))
  if w==390: page.screenshot(path=str(output/'home-island.png'))
  page.locator('.world-switch [data-action="puzzle"]').click();page.wait_for_timeout(280)
  page.locator('[data-action="play"]').click();check(f'{w} review play dialog','прогресс не меняется' in page.locator('dialog[open]').inner_text());page.locator('dialog .close').click()
  # Both additional destinations and every internal local-only state.
  page.locator('[data-tab="team"]').click();page.wait_for_timeout(310)
  check(f'{w} team discovery preserves level20 access gate',page.locator('#team-discovery .suite-pair button:disabled').count()==2 and '20-го уровня' in page.locator('#team-discovery').inner_text())
  page.locator('[data-team-demo="open"]').click()
  check(f'{w} team example explicit and 4 sample rows',page.locator('#team-demo').is_visible() and page.locator('#team-content .rank-row').count()==4 and 'Демонстрационный' in page.locator('#team-caption').inner_text())
  check(f'{w} team tab labels fit',page.evaluate("""()=>[...document.querySelectorAll('[data-team-section]')].every(x=>{const r=document.createRange();r.selectNodeContents(x);const t=r.getBoundingClientRect(),b=x.getBoundingClientRect();return t.left>=b.left-1&&t.right<=b.right+1&&t.top>=b.top-1&&t.bottom<=b.bottom+1})"""))
  if w==390:page.screenshot(path=str(output/'team-members.png'),animations='allow')
  for section,label in [('chat','Отправка сообщений недоступна'),('duel','Дуэль команд'),('rewards','Командные награды'),('members','Участники команды')]:
   page.locator(f'[data-team-section="{section}"]').click()
   check(f'{w} {section} team section routes and selects',label in page.locator('#team-content').inner_text() and page.locator('[data-team-section][aria-pressed=true]').count()==1 and page.locator(f'[data-team-section="{section}"]').get_attribute('aria-pressed')=='true')
   check(f'{w} {section} new internal team fits',page.evaluate("document.querySelector('#team-body').scrollWidth<=document.querySelector('#team-body').clientWidth+1"))
   if w==390 and section!='members':page.screenshot(path=str(output/f'team-{section}.png'),animations='allow')
  page.locator('[data-team-demo="close"]').click()
  check(f'{w} return to locked team state',page.locator('#team-discovery').is_visible() and not page.locator('#team-demo').is_visible())
  page.locator('[data-tab="shop"]').click();page.wait_for_timeout(310)
  check(f'{w} shop five original categories',page.locator('[data-shop-section]').count()==5)
  check(f'{w} real money offers disabled',page.get_by_role('button',name='Скоро',exact=True).count()==3 and all(page.get_by_role('button',name='Скоро',exact=True).nth(i).is_disabled() for i in range(3)))
  balances=page.locator('.shop-wallet').inner_text()
  page.get_by_role('button',name='Забрать 50 монет',exact=True).click()
  check(f'{w} daily demo opens clearly labeled modal',page.locator('dialog[open] #modal-title').inner_text()=='Ежедневный подарок' and 'не изменяются' in page.locator('dialog[open]').inner_text())
  page.locator('dialog .close').click()
  check(f'{w} no demo balance mutation',balances==page.locator('.shop-wallet').inner_text())
  for section,heading in [('coins','Покупки пока недоступны'),('crystals','Покупки пока недоступны'),('lives','Жизни и безлимит'),('chests','Сокровища экспедиции'),('offers','Набор сокровищ')]:
   page.locator(f'[data-shop-section="{section}"]').click()
   check(f'{w} {section} shop category routes and selects',heading in page.locator('#shop-content').inner_text() and page.locator('[data-shop-section][aria-pressed=true]').count()==1 and page.locator(f'[data-shop-section="{section}"]').get_attribute('aria-pressed')=='true')
   check(f'{w} {section} shop scroll no overflow',page.evaluate("document.querySelector('#shop-content').scrollWidth<=document.querySelector('#shop-content').clientWidth+1"))
   check(f'{w} {section} all available images decode',all(clean(page)))
   if w==390 and section!='offers':page.screenshot(path=str(output/f'shop-{section}.png'),animations='allow')
  check(f'{w} shop tab labels fit',page.evaluate("""()=>[...document.querySelectorAll('.shop-internal button')].every(x=>{const r=document.createRange();r.selectNodeContents(x);const t=r.getBoundingClientRect(),b=x.getBoundingClientRect();return t.left>=b.left-1&&t.right<=b.right+1})"""))
  check(f'{w} shop cards use matching concentric rim',page.evaluate("""()=>[...document.querySelectorAll('.shop .suite-card')].every(n=>{const a=getComputedStyle(n,'::before'),b=getComputedStyle(n,'::after');return a.clipPath.startsWith('inset(0px round ')&&b.clipPath.startsWith('inset(0px round ')&&a.pointerEvents==='none'&&b.pointerEvents==='none'&&a.zIndex==='-2'&&b.zIndex==='-1'})"""))
  for i in range(30):page.evaluate('n=>window.__experience31.selectScreen(["map","rating","home","team","shop"][n%5])',i)
  check(f'{w} 30 rapid switches, one screen',page.locator('.screen:not([hidden])').count()==1)
  check(f'{w} no web requests',not network)
  check(f'{w} no JS errors',not errors)
  baseline=os.environ.get('REVIEW_BASELINE')
  if baseline:
   old=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
   old.goto(Path(baseline).resolve().as_uri(),wait_until='load');clean(old)
   snapshot='''()=>{const p=['top','left','width','height','bottom','transform','transitionDuration'];const nodes=['.dock','.dock-lens','.dock .selected','.dock .selected img','.dock .selected span'];return nodes.map(sel=>{const n=document.querySelector(sel),style=getComputedStyle(n);return p.map(k=>style[k])})}'''
   positions='''()=>Object.fromEntries(['.scene-action.task','.scene-action.events','.scene-action.play','.category-head','.rating-switch','.region-switch','.chapter-current'].map(s=>{const el=document.querySelector('[data-view]:not([hidden]) '+s);return [s,el?[el.getBoundingClientRect().left,el.getBoundingClientRect().top,el.getBoundingClientRect().width,el.getBoundingClientRect().height].map(v=>Math.round(v*100)/100):null]}))'''
   for tab in ['home','map','rating']:
    for pg in [page,old]:
     pg.evaluate('tab=>{window.__experience31.selectScreen(tab);document.querySelectorAll(".page-scroll").forEach(x=>x.scrollTop=0)}',tab);pg.wait_for_timeout(470)
    if tab=='home':
     dims="""()=>{const b=document.querySelector('.banner').getBoundingClientRect(),g=document.querySelector('.gear').getBoundingClientRect(),h=document.querySelector('.home-hud').getBoundingClientRect();return {width:b.width,height:b.height,overlap:h.bottom-g.top,profile:h.height,outline:getComputedStyle(document.querySelector('.dock-lens'),'::before').clipPath}}"""
     n,o=page.evaluate(dims),old.evaluate(dims)
     check(f'{w} banner width and HUD height exactly preserved',abs(n['width']-o['width'])<.1 and abs(n['profile']-o['profile'])<.1)
     check(f'{w} panoramic banner height unchanged',abs(n['height']-o['height'])<.1)
     check(f'{w} gear attachment unchanged',abs(n['overlap']-o['overlap'])<.1)
     check(f'{w} approved lagoon lens contour unchanged',n['outline']==o['outline'])
    newsnap,oldsnap=page.evaluate(snapshot),old.evaluate(snapshot)
    if newsnap!=oldsnap: print('dock geometry delta',w,tab,newsnap,oldsnap,flush=True)
    check(f'{w} {tab} approved lens and dock geometry and travel unchanged',newsnap==oldsnap)
    newpos,oldpos=page.evaluate(positions),old.evaluate(positions)
    if newpos!=oldpos: print('layout delta',w,tab,newpos,oldpos,flush=True)
    check(f'{w} {tab} main layout positions unchanged',newpos==oldpos)
   old.close()
  page.close()
 page=b.new_page(viewport={'width':390,'height':844},reduced_motion='reduce',is_mobile=True,has_touch=True)
 page.goto(file.as_uri(),wait_until='load')
 check('reduced motion all static',page.evaluate("getComputedStyle(document.querySelector('.water-life i')).animationName")=='none')
 page.locator('[data-tab="map"]').click()
 check('reduced motion dock transition disabled',page.evaluate("getComputedStyle(document.querySelector('.dock-lens')).transitionDuration")=='0s')
 page.close();b.close()
print(f'PASS {len(checks)}/{len(checks)} review checks')
(output/'review-audit.json').write_text(json.dumps({'pass':len(checks),'checks':checks},ensure_ascii=False,indent=2))

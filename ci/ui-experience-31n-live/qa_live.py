from playwright.sync_api import sync_playwright
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
import json,os,sys,time
p=Path(__file__).parent; dist=Path(os.environ.get('QA_DIST',str(p/'dist'))).resolve(); out=Path(os.environ.get('QA_OUTPUT',str(p/'qa')));out.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=str(dist)))
Thread(target=server.serve_forever,daemon=True).start();origin='http://127.0.0.1:'+str(server.server_port)
checks=[];errors=[];bad_http=[]
def check(label,result):
 assert result,label
 checks.append(label);print('PASS',label,flush=True)
def snap(page,tab,w):page.screenshot(path=str(out/f'live-{w}-{tab}.png'),timeout=45000)
def category(page,tab):
 page.locator(f'#makar-shared-dock [data-tab={tab}] .ux32-tile').tap()
 if tab=='home':
  page.wait_for_function("!document.querySelector('dialog.makar-category[open]')")
 else:page.wait_for_selector('dialog.makar-category[open]',timeout=20000)
 page.wait_for_function("tab=>document.querySelector('#makar-shared-dock [data-tab='+tab+'][aria-current=page]')",arg=tab)
 page.wait_for_timeout(280)
 if tab!='home':
  check(tab+' single active primary dialog',page.locator('dialog.makar-category[open]').count()==1)
  check(tab+' content scroll fits',page.evaluate("""()=>[...document.querySelectorAll('dialog.makar-category[open],dialog.makar-category[open] :is(.ac-rating-scroll,.ac-team-scroll,.shop-content,.mc-scroll)')].filter(n=>n.clientWidth>0).every(n=>n.scrollWidth<=n.clientWidth+2&&n.getBoundingClientRect().left>=-2&&n.getBoundingClientRect().right<=innerWidth+2)"""))
def store(page):return page.evaluate("""()=>{const k=['makar.economy.v1','makar.campaign.completed.v2','makar.chapter1.completed','makar.chapter1.unlocked'];let a=k.map(x=>localStorage.getItem(x));try{let x=JSON.parse(a[0]||'null');a[0]=x?{coins:x.coins,crystals:x.crystals,bestStars:x.bestStars}:null}catch{}return JSON.stringify(a)}""")
def hit(page,action):
 data=page.evaluate("""async name=>{const c=[...document.querySelectorAll('canvas')].sort((a,b)=>b.clientWidth*b.clientHeight-a.clientWidth*a.clientHeight)[0],r=c.getBoundingClientRect(),scale=Math.max(1,375/r.width,700/r.height),w=r.width*scale,h=r.height*scale,{layout}=await import('./adventure-crafted/home-v3/layout.mjs'),q=layout(w,h,{},'atlantis').hits.find(x=>x.name===name).box;return {x:r.x+(q[0]+q[2]/2)*r.width/w,y:r.y+(q[1]+q[3]/2)*r.height/h}}""",action)
 page.touchscreen.tap(data['x'],data['y'])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/workspace/scratch/1d9d228354ac/b18-work/chromium/chrome/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1,locale='ru-RU',reduced_motion='reduce')
 c.route('**/*',lambda route:route.continue_() if route.request.url.startswith((origin,'data:','blob:','about:')) else route.abort())
 pg=c.new_page();pg.on('pageerror',lambda e:errors.append(str(e)));pg.on('response',lambda r:bad_http.append([r.status,r.url]) if r.status>=400 and r.url.startswith(origin) and not r.url.endswith('favicon.ico') else None)
 pg.goto(origin+'/',wait_until='domcontentloaded',timeout=90000);pg.wait_for_selector('#makar-shared-dock [data-tab=home][aria-current=page]',timeout=120000);pg.wait_for_function("!document.getElementById('startup-loading')",timeout=120000);pg.wait_for_timeout(600)
 check('ordinary real Home, not a review document',pg.evaluate("window.makarAdventureCraftedPreview===true&&!!document.querySelector('canvas')&&!document.querySelector('#makar-demo')"))
 check('new production stylesheet loaded',pg.evaluate("Array.from(document.styleSheets).some(x=>x.href?.includes('ui-experience-31n-r2.css'))"))
 before=store(pg)
 for w,h in [(390,844),(320,568),(430,932)]:
  pg.set_viewport_size({'width':w,'height':h});pg.wait_for_timeout(350)
  for tab in ['home','map','rating','team','shop']:
   category(pg,tab)
   check(f'{w} {tab} one expanded V3 selection and straight rail',pg.evaluate("""()=>{let n=document.querySelector('#makar-shared-dock[data-ux32]'),s=n.querySelector('.ac-dock-art').getBoundingClientRect(),buttons=[...n.querySelectorAll('button[data-tab]')],a=n.querySelector('button[aria-current=page]'),r=a.getBoundingClientRect(),rail=n.querySelector('.ux32-full-bar'),style=getComputedStyle(rail,'::before');return buttons.length===5&&n.querySelectorAll('[aria-current=page]').length===1&&n.querySelectorAll('[data-ux32-selected]').length===1&&Math.abs(r.width/s.width-.32)<.004&&Math.abs(r.height/s.width-.238)<.004&&buttons.every((b,i)=>Math.abs(b.getBoundingClientRect().width/s.width-(b===a?.32:.17))<.004&&(i===4||Math.abs(b.getBoundingClientRect().right-buttons[i+1].getBoundingClientRect().left)<1))&&style.borderTopLeftRadius==='0px'&&style.borderTopRightRadius==='0px'}"""))
   if tab=='map':
    check(f'{w} map current then next accessible through real gallery',pg.locator('.mc-chapter').count()==6 and pg.locator('.mc-chapter').first.get_attribute('data-current')=='true')
    pg.wait_for_function("()=>[...document.querySelectorAll('.mc-chapter:nth-child(-n+2) .mc-picture-bg')].every(im=>im.complete&&im.naturalWidth>0)",timeout=20000)
    check(f'{w} visible world pictures decoded',True)
    check(f'{w} locks centered',pg.evaluate("""()=>[...document.querySelectorAll('.mc-lock')].every(a=>{let r=a.getBoundingClientRect(),b=a.parentElement.getBoundingClientRect();return Math.abs(r.x+r.width/2-b.x-b.width/2)<1&&Math.abs(r.y+r.height/2-b.y-b.height/2)<1})"""))
    if w==390:snap(pg,'map',w)
    pg.locator('.ux31-map-footer .mc-action').tap();pg.wait_for_selector('.mc-sheet[open]')
    check(f'{w} real chapter levels and locked actions preserved',pg.locator('.mc-sheet .mc-level').count()==30 and pg.locator('.mc-sheet .mc-level:disabled').count()==29)
    pg.locator('.mc-sheet .mc-close').tap();pg.wait_for_function("!document.querySelector('.mc-sheet[open]')")
   if tab=='rating':
    check(f'{w} actual ranking placeholders, no fake players', 'Рейтинг скоро откроется' in pg.locator('#makar-premium-rankings').inner_text())
    for sel in ['Страна','Неделя','Мир']:
     btn=pg.locator('.rating-filters button').filter(has_text=sel);btn.tap();check(f'{w} scope {sel}',btn.get_attribute('aria-pressed')=='true');check(f'{w} scope silhouette {sel}',btn.evaluate("n=>getComputedStyle(n,'::before').clipPath!=='none'&&getComputedStyle(n).backgroundImage==='none'"))
    for sel in ['Друзья','Команды','Игроки']:
     btn=pg.locator('.rating-tabs button').filter(has_text=sel);btn.tap();check(f'{w} rating {sel}',btn.get_attribute('aria-pressed')=='true')
   if tab=='team':
    check(f'{w} real server-confirmed level20 gate',pg.locator('.team43-search-btn').is_disabled() and pg.locator('.team43-create-btn').is_disabled() and '20-го уровня' in pg.locator('#makar-premium-teams').inner_text())
    check(f'{w} team info above actions',pg.evaluate("()=>{const b=document.querySelector('.team-body').getBoundingClientRect(), a=document.querySelector('.team43-actions').getBoundingClientRect();return Math.abs(b.bottom-a.top)<3&&b.height>0}"))
    check(f'{w} unavailable internal team tabs remain hidden',not pg.locator('.team-tabs').is_visible())
   if tab=='shop':
    check(f'{w} featured art frameless',pg.locator('.shop43-featured>.shop-art').evaluate("n=>getComputedStyle(n).borderTopWidth==='0px'&&getComputedStyle(n).boxShadow==='none'"))
    check(f'{w} all four live wallet resources visible',pg.locator('.shop-wallet .shop-resource:visible').count()==4 and pg.locator('.shop-wallet .shop-resource[data-resource=star] img').is_visible())
    check(f'{w} five live shop labels fit',pg.evaluate("""()=>[...document.querySelectorAll('.shop-tabs button')].every(n=>{let t=document.createRange();t.selectNodeContents(n);let r=t.getBoundingClientRect(),b=n.getBoundingClientRect();return r.left>=b.left-1&&r.right<=b.right+1&&r.top>=b.top-1&&r.bottom<=b.bottom+1})"""))
    check(f'{w} all real money offers remain disabled',pg.get_by_role('button',name='Скоро',exact=True).count()==3 and all(pg.get_by_role('button',name='Скоро',exact=True).nth(i).is_disabled() for i in range(3)))
    for sel in ['Монеты','Кристаллы','Жизни','Сундуки','Акции']:
     btn=pg.locator('.shop-tabs button').filter(has_text=sel);btn.tap();check(f'{w} shop {sel}',btn.get_attribute('aria-pressed')=='true')
     if w==390 and sel=='Сундуки':snap(pg,'shop-chests',w)
   if tab!='map' or w!=390:snap(pg,tab,w)
  category(pg,'home')
 check('navigation did not change progress or currency',store(pg)==before)
 # Canvas hit targets from production layout, not test overlay.
 pg.set_viewport_size({'width':390,'height':844});pg.wait_for_timeout(350)
 for act,sel,close in [('gear','dialog.sapphire-settings[open]','.sm-close'),('avatar','.ac-profile-root','.ac-profile-close')]:
  hit(pg,act);pg.wait_for_selector(sel,timeout=10000);check('real '+act+' hit opens original UI',True);pg.locator(sel+' '+close).tap();pg.wait_for_function("sel=>!document.querySelector(sel)",arg=sel)
 hit(pg,'gemWell');pg.wait_for_selector('#makar-premium-shop[open]',timeout=10000);check('crystals open original shop',True);category(pg,'home')
 # Actual Puzzle/Island toggles; normal motion also exercises panoramic banner.
 pg.emulate_media(reduced_motion='no-preference')
 hit(pg,'islandView');pg.wait_for_timeout(650);snap(pg,'island',390)
 hit(pg,'puzzleView');pg.wait_for_timeout(650);snap(pg,'home-motion',390)
 check('real world selector did not change progress or currency',store(pg)==before)
 check('zero application JavaScript errors',not errors)
 check('zero local asset errors',not bad_http)
 c.close();b.close()
(out/'live-audit.json').write_text(json.dumps({'passed':len(checks),'checks':checks,'errors':errors,'http':bad_http},ensure_ascii=False,indent=2))
print('PASS',len(checks),'live interface checks',flush=True)


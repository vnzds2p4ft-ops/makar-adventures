from playwright.sync_api import sync_playwright
from pathlib import Path
import json, os, sys
p=Path(__file__).resolve().parent
file=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else p/'output/UI_Experience_3.1_Preview.html'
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
  for tab in ['home','map','rating']:
   page.locator(f'[data-tab="{tab}"]').click()
   page.wait_for_timeout(260)
   check(f'{w} {tab} visible',page.locator(f'[data-view="{tab}"]').is_visible())
   metrics=page.evaluate('''()=>{let g=document.querySelector('#game'),s=g.querySelector('[data-view]:not([hidden])'),d=g.querySelector('.dock'),a=s.querySelector('.page-scroll');return {root:g.getBoundingClientRect().width,scroll:g.scrollWidth,screen:s.getBoundingClientRect().width,cw:a?.clientWidth,sw:a?.scrollWidth,br:d.getBoundingClientRect().bottom,gr:g.getBoundingClientRect().bottom}}''')
   check(f'{w} {tab} no horizontal overflow',metrics['scroll']<=metrics['root']+1 and (metrics['sw'] is None or metrics['sw']<=metrics['cw']+1))
   check(f'{w} {tab} dock anchored',abs(metrics['gr']-metrics['br'])<1)
   check(f'{w} {tab} one active nav',page.locator('.dock [aria-current="page"]').count()==1)
   if w==390:page.screenshot(path=str(output/f'{tab}.png'),animations='allow')
   if w==320:page.screenshot(path=str(output/f'compact-{tab}.png'),animations='allow')
  page.locator('[data-mode="teams"]').click()
  check(f'{w} team simulation',page.locator('#leaders .leader-main strong').inner_text()=='Искатели' and 'Ваша команда' in page.locator('#own-rank').inner_text())
  page.locator('[data-mode="players"]').click()
  check(f'{w} player simulation',page.locator('#leaders .leader-main strong').inner_text()=='Север')
  check(f'{w} rank emblems fit portraits',page.evaluate('''()=>[...document.querySelectorAll('#leaders .rank-medallion')].every(x=>{let a=x.getBoundingClientRect(),p=x.parentElement.getBoundingClientRect();return a.width<=p.width*.57&&a.height<=p.height*.57})'''))
  page.locator('[data-tab="map"]').click()
  check(f'{w} all six chapter cards',page.locator('[data-chapter]').count()==7)
  page.locator('.current-picture').click()
  check(f'{w} modal level grid',page.locator('dialog[open] .levels button').count()==30)
  check(f'{w} locked levels',page.locator('dialog[open] .levels button:disabled').count()==18)
  page.locator('dialog .close').click()
  check(f'{w} modal closes and restores focus',page.locator('dialog[open]').count()==0 and page.evaluate("document.activeElement.classList.contains('current-picture')"))
  page.locator('.lock-card').first.click()
  check(f'{w} locked chapter info','31' in page.locator('dialog[open]').inner_text())
  page.locator('dialog .close').click()
  page.locator('[data-tab="home"]').click()
  check(f'{w} fixed aligned HUD',page.evaluate('''()=>{let r=document.querySelector('.home-hud').getBoundingClientRect(),a=[...document.querySelector('.home-hud').children].map(x=>x.getBoundingClientRect());return a.every(x=>x.top>=r.top&&x.bottom<=r.bottom&&x.left>=r.left&&x.right<=r.right)}'''))
  page.locator('[data-action="play"]').click();check(f'{w} review play dialog','прогресс не меняется' in page.locator('dialog[open]').inner_text());page.locator('dialog .close').click()
  for i in range(30):page.evaluate('n=>window.__experience31.selectScreen(["map","rating","home"][n%3])',i)
  check(f'{w} 30 rapid switches, one screen',page.locator('.screen:not([hidden])').count()==1)
  check(f'{w} no web requests',not network)
  check(f'{w} no JS errors',not errors)
  page.close()
 page=b.new_page(viewport={'width':390,'height':844},reduced_motion='reduce',is_mobile=True,has_touch=True)
 page.goto(file.as_uri(),wait_until='load')
 check('reduced motion all static',page.evaluate("getComputedStyle(document.querySelector('.water-life i')).animationName")=='none')
 page.locator('[data-tab="map"]').click()
 check('reduced motion dock transition disabled',page.evaluate("getComputedStyle(document.querySelector('.dock-lens')).transitionDuration")=='0s')
 page.close();b.close()
print(f'PASS {len(checks)}/{len(checks)} review checks')
(output/'review-audit.json').write_text(json.dumps({'pass':len(checks),'checks':checks},ensure_ascii=False,indent=2))

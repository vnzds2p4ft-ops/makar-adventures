/* The exact compiled Beta artifact, a disposable local origin, real Chromium touch input.
 * No source injection, no live account, no deployment, no device FPS assertions. */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PW_MODULE || 'playwright-core');
const base = process.env.QA_URL || 'http://127.0.0.1:8765/';
const origin = new URL(base).origin;
const out = path.resolve(process.env.QA_OUTPUT || 'qa-browser-evidence');
fs.mkdirSync(out, { recursive: true });
const checks=[];const failures=[];const errors=[];const external=new Set();
const check=(name,value,details)=>{checks.push({name,pass:!!value,details});if(!value)failures.push(name)};
const storageKeys=['makar.economy.v1','makar.campaign.completed.v2','makar.chapter1.completed','makar.chapter1.unlocked'];
const seeded=['special-blast','special-tnt','special-row','special-snitch-green','special-colour'].join(',');
const url=(params)=>{const u=new URL(base);for(const [k,v] of Object.entries(params))u.searchParams.set(k,String(v));return u.href};
async function storage(page){return page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),storageKeys)}
async function enter(page,params){
 await page.goto(url(params),{waitUntil:'domcontentloaded',timeout:90_000});
 await page.waitForSelector('#makar-playtest-badge',{state:'visible',timeout:120_000});
 await page.waitForFunction(()=>!document.getElementById('startup-loading') && [...document.querySelectorAll('canvas')].some(c=>c.width>0&&c.height>0),{},{timeout:120_000});
 if(params.perf){
  await page.waitForSelector('#makar-perf-probe output',{state:'visible',timeout:120_000});
  await page.waitForFunction(()=>/\d+ FPS/.test(document.querySelector('#makar-perf-probe output')?.textContent||''),{},{timeout:90_000});
 }
}
async function canvas(page){
 return page.evaluate(()=>{
  const c=[...document.querySelectorAll('canvas')].sort((a,b)=>b.clientWidth*b.clientHeight-a.clientWidth*a.clientHeight)[0],r=c.getBoundingClientRect();
  return {x:r.x,y:r.y,width:r.width,height:r.height,backingWidth:c.width,backingHeight:c.height,crafted:window.makarAdventureCraftedPreview===true,viewportWidth:innerWidth,viewportHeight:innerHeight};
 });
}
function verifyCanvas(label,c){
 check(label+' portrait canvas visible',c.width>0&&c.height>0&&c.width<=c.viewportWidth+2&&c.height<=c.viewportHeight+2,c);
 check(label+' render buffer bounded',c.backingWidth*c.backingHeight<=4_050_000,c.backingWidth*c.backingHeight);
}
function tile(c,row,col){
 // Production layout: 9x7 cells (50 units), scene centered, existing crafted/matte shelf padding.
 const scale=Math.max(1,375/c.width,700/c.height),w=Math.ceil(c.width*scale),h=Math.ceil(c.height*scale);
 const hud=c.crafted?Math.max(.05,Math.min(w/375,h/667,1.45)):Math.min(w/375,h/650,1.45);
 const top=c.crafted?Math.max(154*hud,h*.23):190*hud;
 const bottom=h-(c.crafted?123:172)*hud;
 const pad=c.crafted?17:24.5;
 const boardScale=Math.min((w-(c.crafted?43:25.5)*hud)/(350+pad),(bottom-top)/(450+pad),2);
 return {x:c.x+(w/2+(col-3)*50*boardScale)*c.width/w,y:c.y+((top+bottom)/2+(row-4)*50*boardScale)*c.height/h};
}
async function swipe(page,from,to){
 const session=await page.context().newCDPSession(page);
 const point=p=>({x:p.x,y:p.y,id:1,radiusX:4,radiusY:4,force:1});
 try{
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point(from)]});
  for(let i=1;i<=6;i++){
   await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[point({x:from.x+(to.x-from.x)*i/6,y:from.y+(to.y-from.y)*i/6})]});
   await page.waitForTimeout(30);
  }
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 }finally{await session.detach()}
}
async function report(page,name){
 const pending=page.waitForEvent('download',{timeout:30_000});
 await page.getByRole('button',{name:'Отчёт JSON'}).click();
 const d=await pending,file=path.join(out,name+'.json');await d.saveAs(file);
 const data=JSON.parse(fs.readFileSync(file,'utf8'));
 check(name+' correct report schema',data.schema==='makar-device-profile-v1');
 check(name+' finite frame records',data.foreground.frames>0&&Number.isFinite(data.foreground.fps),{frames:data.foreground.frames});
 check(name+' bounded timeline',data.timeline.length<=300);
 return data;
}
async function play(page,label,level,extra={}){
 await enter(page,{qaLevel:level,qaPlay:1,perf:1,qaBonuses:seeded,...extra});
 const c=await canvas(page);verifyCanvas(label,c);
 await page.screenshot({path:path.join(out,label+'-before.png')});
 const baseline=await storage(page);
 // QA seed path in these two approved scenarios is centered on row 4:
 // adjacent TNT (column 2) and spear (column 3). Genuine touch input only.
 const from=tile(c,4,2),to=tile(c,4,3);
 await swipe(page,from,to);
 await page.waitForTimeout(1800);
 await page.screenshot({path:path.join(out,label+'-during.png')});
 // Software rendering can be slow; wait for the in-game profiler to observe a settled phase.
 // Explicitly not a frame-time benchmark. Fail if the action never settles.
 // The first CI run progressed through five waves but SwiftShader only
 // supplied 163 active frames before its wall-clock deadline. Give the
 // exact same normal-motion scenario up to four minutes; still require
 // a genuinely settled operation, never treat a timeout as a pass.
 const deadline=Date.now()+240_000;
 let data;let seq=0;
 while(Date.now()<deadline){
  await page.waitForTimeout(6000);
  data=await report(page,label+'-observed-'+(++seq));
  const active=data.phases.action.frames+data.phases.cascade.frames;
  if(active>0 && !data.operations.stillActive && (data.operations.completed>0||data.phases.result.frames>0||data.phases.menu.frames>0))break;
 }
 assert(data,'report unavailable');
 const observed=data.phases.action.frames+data.phases.cascade.frames;
 check(label+' level reached',data.timeline.some(x=>x.level===level),{level});
 check(label+' actual touch started gameplay',observed>0,{action:data.phases.action.frames,cascade:data.phases.cascade.frames});
 check(label+' cascade or result observed',data.phases.cascade.frames>0||data.phases.result.frames>0);
 check(label+' operation settled',!data.operations.stillActive&&(data.operations.completed>0||data.phases.result.frames>0||data.phases.menu.frames>0),data.operations);
 check(label+' real render work sampled',data.sampledLoadPeaks?.pieces>0,data.sampledLoadPeaks);
 check(label+' isolated QA wallet and campaign',JSON.stringify(await storage(page))===JSON.stringify(baseline));
 await page.screenshot({path:path.join(out,label+(data.operations.stillActive?'-timeout.png':'-settled.png'))});
 return data;
}
(async()=>{
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH || undefined,headless:true,timeout:60_000,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,acceptDownloads:true,locale:'ru-RU',userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'});
  // Block external connections: the candidate is tested on a new local origin; never write to live services.
  await context.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin===origin||['data:','blob:'].includes(u.protocol))return route.continue();external.add(u.origin);return route.abort('blockedbyclient')});
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push({type:'pageerror',message:String(e)}));
  page.on('response',r=>{if(new URL(r.url()).origin===origin&&r.status()>=400&&!new URL(r.url()).pathname.endsWith('favicon.ico'))errors.push({type:'local HTTP',status:r.status(),url:new URL(r.url()).pathname})});
  page.on('requestfailed',r=>{if(new URL(r.url()).origin===origin&&!r.failure()?.errorText.includes('ERR_ABORTED'))errors.push({type:'local request',url:new URL(r.url()).pathname,error:r.failure()?.errorText})});
  await enter(page,{qaLevel:73});verifyCanvas('menu',await canvas(page));
  check('profiler absent from ordinary QA menu',await page.locator('#makar-perf-probe').count()===0);
  await page.screenshot({path:path.join(out,'menu.png')});
  const initial=await storage(page);
  await play(page,'level-2-open-combo',2);
  check('ordinary test leaves campaign data intact',JSON.stringify(await storage(page))===JSON.stringify(initial));
  if(process.env.QA_FOCUS!=='open'){
  await page.setViewportSize({width:375,height:667});
  const mixed=await play(page,'level-73-mixed5-combo',73,{qaObstacle2:'mixed5'});
  check('second level leaves campaign data intact',JSON.stringify(await storage(page))===JSON.stringify(initial));
  // Pause and resume diagnostics through the actual controls, not source hooks.
  await page.getByRole('button',{name:'Пауза записи'}).click();
  const paused=await report(page,'paused');
  await page.waitForTimeout(1800);
  const pausedAgain=await report(page,'paused-again');
  check('paused diagnostic frame count does not change',paused.foreground.frames===pausedAgain.foreground.frames);
  await page.getByRole('button',{name:'Продолжить запись'}).click();
  await page.waitForTimeout(5000);
  const resumed=await report(page,'resumed');
  check('resume records new foreground frames',resumed.foreground.frames>pausedAgain.foreground.frames);
  check('resume excludes transition interval',resumed.segments.skippedIntervals>pausedAgain.segments.skippedIntervals);
  check('obstacle scenario captured real render work',mixed.sampledLoadPeaks?.effectLayerNodes>0||mixed.sampledLoadPeaks?.vectorEffects>0||mixed.sampledLoadPeaks?.fragmentSprites>0,mixed.sampledLoadPeaks);
  }
  check('no JavaScript or local asset errors',errors.length===0,errors);
  await context.close();
 }catch(e){errors.push({type:'harness',message:String(e),stack:e.stack});failures.push('browser harness completed');}
 finally{
  await browser?.close();
  const result={candidate:process.env.QA_SOURCE_SHA||null,environment:'headless Chromium, mobile touch emulation, software WebGL, local artifact; not iPhone measurements',checks,failures,errors,blockedExternalOrigins:[...external],passed:checks.filter(x=>x.pass).length,total:checks.length};
  fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(result,null,2));
  console.log(JSON.stringify(result,null,2)); if(failures.length||errors.length)process.exitCode=1;
 }
})().catch(e=>{console.error(e);process.exitCode=1});

// Exact transaction, clock and real full-shop confirmation checks.
{
 const now0=Date.UTC(2026,11,28,12),{SHOP_OFFERS,COIN_SHOP_OPTIONS,MAX_UNLIMITED_MS}=core;
 assert.deepEqual(SHOP,{refill:{currency:'coins',price:300},unlimited15:{currency:'coins',price:400},unlimited30:{currency:'crystals',price:10},unlimited60:{currency:'crystals',price:18}});
 assert.deepEqual(COIN_SHOP_OPTIONS,{life1:{currency:'coins',price:90},unlimited30coins:{currency:'coins',price:750}});
 assert.deepEqual(Object.keys(SHOP_OFFERS),['life1','refill','unlimited15','unlimited30coins','unlimited30','unlimited60']);
 const make=(state)=>{
  let now=now0,fail=false,raw=JSON.stringify(state);
  const store={getItem:k=>k===ECONOMY_KEY?raw:null,setItem:(k,v)=>{assert.equal(k,ECONOMY_KEY);if(fail)throw Error('disk failure');raw=v;}};
  return {store,clock:()=>now,advance:ms=>now+=ms,fail:v=>fail=v,wallet:()=>new Economy(store,()=>now)};
 };
 const t=make({coins:3000,crystals:20,lives:2,nextLifeAt:now0+12345});
 let w=t.wallet();
 assert.equal(w.purchaseStatus('life1'),'available');
 assert.equal(w.buy('life1'),true);
 assert.deepEqual([w.snapshot().coins,w.snapshot().lives,w.snapshot().nextLifeAt],[2910,3,now0+12345]);
 w=t.wallet();assert.equal(w.snapshot().lives,3,'reload persisted single life');
 assert.equal(w.buy('life1'),true);assert.equal(w.snapshot().nextLifeAt,now0+12345,'timer preserved below full');
 t.advance(12345);assert.equal(w.snapshot().lives,5,'original free recovery still due');
 assert.equal(w.purchaseStatus('life1'),'full');assert.equal(w.buy('life1'),false);
 assert.equal(w.snapshot().coins,2820);
 const q=make({coins:1000,lives:4,nextLifeAt:now0+12345});
 w=q.wallet();assert.equal(w.buy('life1'),true);assert.deepEqual([w.snapshot().coins,w.snapshot().lives,w.snapshot().nextLifeAt],[910,5,0]);
 assert.equal(w.buy('unlimited30coins'),true);
 assert.deepEqual([w.snapshot().coins,w.snapshot().unlimitedUntil],[160,now0+1800000]);
 assert.equal(w.purchaseStatus('unlimited30coins'),'funds');
 assert.equal(w.buy('unlimited30coins'),false);assert.equal(w.snapshot().coins,160);
 const a=make({coins:2000,lives:1,unlimitedUntil:now0+900000});
 w=a.wallet();assert.equal(w.buy('unlimited30coins'),true);assert.equal(w.snapshot().unlimitedUntil,now0+2700000);
 w=a.wallet();assert.equal(w.snapshot().unlimitedUntil,now0+2700000);
 assert.equal(w.snapshot().coins,1250);assert.equal(w.snapshot().lives,1);
 let attempt=w.begin(1);assert.ok(attempt);
 for(const id of Object.keys(SHOP_OFFERS)){assert.equal(w.purchaseStatus(id),'busy');assert.equal(w.buy(id),false);}
 w.cancel(attempt);
 a.fail(true);const before=w.snapshot();
 assert.equal(w.buy('life1'),false);assert.equal(w.buy('unlimited30coins'),false);assert.deepEqual(w.snapshot(),before);
 a.fail(false);assert.equal(w.buy('__proto__'),false);assert.equal(w.purchaseStatus('not-product'),'invalid');
 const capCase=make({coins:1000,lives:2,unlimitedUntil:now0+MAX_UNLIMITED_MS-1800000});
 w=capCase.wallet();assert.equal(w.buy('unlimited30coins'),true);assert.equal(w.snapshot().unlimitedUntil,now0+MAX_UNLIMITED_MS);
 const capped=make({coins:2000,lives:2,unlimitedUntil:now0+MAX_UNLIMITED_MS-1800000+1});
 w=capped.wallet();assert.equal(w.purchaseStatus('unlimited30coins'),'limit');assert.equal(w.buy('unlimited30coins'),false);assert.equal(w.snapshot().coins,2000);
 const poor=make({coins:89,lives:0,nextLifeAt:now0+LIFE_INTERVAL});w=poor.wallet();
 assert.equal(w.buy('life1'),false);assert.equal(w.snapshot().coins,89);
 poor.advance(LIFE_INTERVAL);assert.equal(w.snapshot().lives,1,'free recovery without purchase');
 assert.equal(new Economy(undefined,()=>now0).purchaseStatus('life1'),'unavailable');

 // Same actual UI as the mobile full shop; small synthetic DOM, no pixel claims.
 const {ShopConfirmation}=runtimeModule('ShopConfirmation')??pure('ShopConfirmation');
 class Element{
  constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.dataset={};this._text='';this.className='';this.open=false;this.disabled=false;this.events={};this.scrollTop=0;this.classList={add:(...n)=>this.className=[this.className,...n].filter(Boolean).join(' ')};}
  set textContent(v){this._text=String(v);this.children=[];}get textContent(){return this._text+this.children.map(n=>n.textContent).join('');}
  append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);}}
  insertBefore(n,anchor){n.remove();n.parent=this;this.children.splice(this.children.indexOf(anchor),0,n);}
  replaceChildren(){for(const c of this.children)c.parent=null;this.children=[];this._text='';}
  setAttribute(k,v){this.attrs[k]=String(v);}
  addEventListener(k,v){this.events[k]=v;}
  get parentElement(){return this.parent;}
  get isConnected(){return this.tag==='body'||!!this.parent?.isConnected;}
  show(){this.open=true;}close(){this.open=false;this.events.close?.();}
  remove(){if(this.parent){this.parent.children=this.parent.children.filter(n=>n!==this);this.parent=null;}}
  getBoundingClientRect(){return {left:5,top:8,width:36,height:36,bottom:44};}
  querySelectorAll(q){const match=n=>q[0]==='.'?n.className.split(' ').includes(q.slice(1)):n.tag===q;return this.children.flatMap(n=>[...(match(n)?[n]:[]),...n.querySelectorAll(q)]);}
  querySelector(q){return this.querySelectorAll(q)[0]||null;}
 }
 const dom=new Element('body'),ui=make({coins:2000,crystals:20,lives:3,nextLifeAt:now0+LIFE_INTERVAL}),wallet=ui.wallet();
 let perf=1000,interval;
 const globals={...core,ShopConfirmation,economy:wallet,timerText:()=> '00:00',feedback:()=>{},
  RewardFlight:class{play(){}stop(){}},rewardQueue:{has:()=>false,take:()=>[],clear:()=>{}},
  Date:class extends Date{static now(){return ui.clock();}},performance:{now:()=>perf},innerWidth:390,innerHeight:844,
  document:{body:dom,baseURI:'https://beta.test/',createElement:t=>new Element(t),getElementById:id=>dom.children.find(n=>n.id===id)},
  window:{makarAdventureCraftedPreview:true,setInterval:f=>{interval=f;return 1;},clearInterval:()=>{}}
 };
 const source=fs.readFileSync(path.join(root,'src/ui/PremiumShop.ts'),'utf8');
 const script=source.replace(/^import\s[\s\S]*?;\s*$/gm,'').replace(/^export\s+/gm,'');
 new Function(...Object.keys(globals),stripTypeScriptTypes(script,{mode:'transform'})+'\nopenPremiumShop();')(...Object.values(globals));
 const d=dom.children[0];
 assert.ok(d.className.includes('ac-shop'));
 const button=(parent,title)=>parent.querySelectorAll('button').find(b=>b.textContent===title);
 const click=(parent,title)=>{const b=button(parent,title);assert.ok(b&& !b.disabled,title);b.onclick();return b;};
 const card=(title)=>d.querySelectorAll('.shop-card').find(c=>c.querySelector('h3')?.textContent===title);
 click(d,'Монеты');click(d,'Жизни за монеты');
 assert.equal(d.querySelectorAll('.shop-card').length,6);
 const single=()=>card('Одна жизнь'),long=()=>card('Безлимит 30 мин за монеты');
 assert.ok(single().textContent.includes('90 монет'));assert.ok(long().textContent.includes('750 монет'));
 assert.ok(card('Безлимит 30 мин').textContent.includes('10 кристаллов'));
 const early=click(single(),'Купить');click(single(),'Подтвердить покупку');assert.equal(wallet.snapshot().coins,2000);
 click(single(),'Отменить');assert.ok(button(single(),'Купить'));
 click(single(),'Купить');perf+=500;const confirm=click(single(),'Подтвердить покупку');
 assert.deepEqual([wallet.snapshot().coins,wallet.snapshot().lives],[1910,4]);
 early.onclick();confirm.onclick();assert.equal(wallet.snapshot().coins,1910,'stale UI cannot charge again');
 click(long(),'Купить');click(d,'Акции');click(d,'Жизни');assert.ok(button(long(),'Купить'),'tab switch cancels');
 click(long(),'Купить');perf+=500;ui.fail(true);click(long(),'Подтвердить покупку');assert.equal(wallet.snapshot().coins,1910);
 ui.fail(false);click(long(),'Купить');perf+=500;const bought=click(long(),'Подтвердить покупку');
 assert.deepEqual([wallet.snapshot().coins,wallet.snapshot().unlimitedUntil],[1160,now0+1800000]);
 bought.onclick();assert.equal(wallet.snapshot().coins,1160);
 assert.equal(d.querySelectorAll('.shop-resource')[2].querySelector('strong').textContent,'∞');
 interval();d.close();bought.onclick();assert.equal(wallet.snapshot().coins,1160);assert.equal(dom.children.length,0);
 console.log('Economy 1.2 direct checks: exact optional prices, no timer reset below full, cap, busy/storage failure, confirmed live-shop cards, cancellation and stale taps passed.');
}

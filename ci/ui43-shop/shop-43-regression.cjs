// Real shop screen and real economy, isolated in a synthetic DOM without rendering or server writes.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require(process.env.TYPESCRIPT_PATH||'typescript'),{createHash}=require('node:crypto');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const economyModule=require('../src/match3/Economy.ts'),{Economy,SHOP,MILESTONES,DAILY_REWARDS}=economyModule;
const {ShopConfirmation}=require('../src/match3/ShopConfirmation.ts');
assert.deepEqual(SHOP,{refill:{currency:'coins',price:300},unlimited15:{currency:'coins',price:250},unlimited30:{currency:'crystals',price:10},unlimited60:{currency:'crystals',price:18}});
let now=Date.now(),perf=1000,storage=JSON.stringify({coins:1000,crystals:20,lives:3,bestStars:{1:3,2:3,3:3,4:3,5:3},rewards:{day:Math.floor(now/86400000),lastDaily:-1,wins:3}}),fail=false;
const economy=new Economy({getItem:()=>storage,setItem:(_k,v)=>{if(fail)throw Error('disk');storage=v;}},()=>now);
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
const root=new Element('body');let plays=0,clears=0,interval=()=>{};
const context={exports:{},URL,Date,innerWidth:390,innerHeight:844,performance:{now:()=>perf},document:{body:root,baseURI:'https://beta.test/',createElement:t=>new Element(t),getElementById:id=>root.children.find(x=>x.id===id)},window:{setInterval:f=>{interval=f;return 1;},clearInterval:()=>{}},console,require:p=>{
 if(p.endsWith('/Economy'))return economyModule;
 if(p.endsWith('/ShopConfirmation'))return {ShopConfirmation};
 if(p.endsWith('/economy'))return {economy,timerText:()=> '00:00'};
 if(p.endsWith('/gameFeedback'))return {feedback:()=>{}};
 if(p.endsWith('/RewardFlight'))return {RewardFlight:class{play(){plays++;}stop(){}}};
 if(p.endsWith('/RewardMotionModel'))return {rewardQueue:{has:()=>true,take:()=>[],clear:()=>clears++}};
 throw Error('unknown '+p);
}};
const source=fs.readFileSync('src/ui/PremiumShop.ts','utf8');
vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,context);
context.exports.openPremiumShop();const d=root.children[0];assert.ok(d.className.includes('shop43'));assert.equal(d.children[0].className,'shop-wallet');
const sel=(q)=>d.querySelectorAll('.'+q),byText=(parent,name)=>parent.querySelectorAll('button').find(b=>b.textContent===name);
const click=(parent,name)=>{const b=byText(parent,name);assert.ok(b,name);assert.equal(b.disabled,false,name+' enabled');b.onclick();return b;};
const tab=(name)=>{click(d,name);assert.equal(sel('shop-tab').find(b=>b.textContent===name).attrs['aria-pressed'],'true');};
assert.equal(sel('shop43-featured').length,1);assert.equal(sel('shop43-product').length,3);assert.deepEqual(sel('shop43-product').map(c=>c.querySelector('h3').textContent),['Сундуки','Монеты','Кристаллы']);
assert.equal(sel('shop43-payment-note')[0].textContent,'Платные наборы появятся после подключения покупок.');
assert.equal(d.querySelectorAll('button').filter(b=>b.textContent==='Скоро'&&b.disabled).length,3);
const before=economy.snapshot();
for(const [i,name] of [[0,'Сундуки'],[1,'Монеты'],[2,'Кристаллы']]){
 d.scrollTop=300;click(sel('shop43-product')[i],'Смотреть');assert.equal(d.scrollTop,0);
 assert.equal(sel('shop-tab').find(b=>b.textContent===name).attrs['aria-pressed'],'true');
 if(i>0){assert.ok(d.textContent.includes('Оплата реальными деньгами не подключена.'));assert.equal(d.querySelectorAll('button').filter(b=>b.textContent==='Купить').length,0);}
 assert.deepEqual(economy.snapshot(),before);
 tab('Акции');
}
click(sel('shop43-featured')[0],'Предложения');assert.equal(sel('shop-tab').find(b=>b.textContent==='Жизни').attrs['aria-pressed'],'true');
const refill=()=>sel('shop-card').find(c=>c.querySelector('h3').textContent==='Пополнить жизни');
const first=click(refill(),'Купить');assert.equal(economy.snapshot().coins,1000);
click(refill(),'Подтвердить покупку');assert.equal(economy.snapshot().coins,1000,'too early');
perf+=500;const confirm=click(refill(),'Подтвердить покупку');assert.equal(economy.snapshot().coins,700);assert.equal(economy.snapshot().lives,5);
first.onclick();confirm.onclick();assert.equal(economy.snapshot().coins,700,'stale click cannot charge twice');
assert.ok(byText(refill(),'Жизни полные').disabled);
const lifeBundle=()=>sel('shop-card').find(c=>c.querySelector('h3').textContent==='Безлимит 30 мин');
click(lifeBundle(),'Купить');tab('Акции');tab('Жизни');assert.ok(byText(lifeBundle(),'Купить'),'tab switching clears pending confirmation');
click(lifeBundle(),'Купить');perf+=500;fail=true;click(lifeBundle(),'Подтвердить покупку');assert.equal(economy.snapshot().crystals,20);
fail=false;click(lifeBundle(),'Купить');perf+=500;click(lifeBundle(),'Подтвердить покупку');assert.equal(economy.snapshot().crystals,10);assert.ok(economy.snapshot().unlimitedUntil>now);
tab('Акции');const daily=()=>sel('shop-card').find(c=>c.querySelector('h3').textContent==='Ежедневный подарок');
const reward=click(daily(),'Забрать '+DAILY_REWARDS[0]+' монет');assert.equal(economy.snapshot().coins,700+DAILY_REWARDS[0]);reward.onclick();assert.equal(economy.snapshot().coins,750);assert.ok(byText(daily(),'Сегодня получено').disabled);
const quest=()=>sel('shop-card').find(c=>c.querySelector('h3').textContent==='Ежедневное задание');click(quest(),'Забрать 100 монет');assert.equal(economy.snapshot().coins,850);
tab('Сундуки');const chest=()=>sel('shop-card').find(c=>c.querySelector('h3').textContent==='15 звёзд');const claim=click(chest(),'Забрать');assert.equal(economy.snapshot().coins,850+MILESTONES.chest15.coins);claim.onclick();assert.ok(byText(chest(),'Получено').disabled);
assert.equal(economy.snapshot().coins,850+MILESTONES.chest15.coins);assert.equal(plays,5);
interval();const last=economy.snapshot();d.close();claim.onclick();assert.deepEqual(economy.snapshot(),last);assert.equal(root.children.length,0);assert.equal(clears,1);
const css=fs.readFileSync('public/golden-home-polish.css','utf8');
assert.match(css,/shop43-featured[^{}]*\{[^}]*aspect-ratio:1\.5\/1/);assert.match(css,/shop43-quick[^{}]*\{[^}]*repeat\(3,minmax\(0,1fr\)\)/);assert.match(css,/data-active="4"[^}]*shop-43\.webp/);
assert.match(css,/shop43[^{}]+shop-tab-icon\{display:none!important/);
const records=JSON.parse(fs.readFileSync('scripts/shop43-assets.json','utf8'));assert.equal(records.length,4);
for(const r of records){const b=fs.readFileSync('public/premium-shop/ui43/'+r.name);assert.equal(b.length,r.size);assert.equal(createHash('sha256').update(b).digest('hex'),r.sha);assert.equal(b.toString('ascii',8,12),'WEBP');}
console.log('Shop 4.3: 5 tabs, 3 truthful shortcuts, all purchase and confirmation safeguards, live wallet, daily/quest/milestone rewards, 4 verified images.');

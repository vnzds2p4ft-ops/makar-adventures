// Real transpiled view executed with a small DOM and synthetic test-only server.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require(process.env.TYPESCRIPT_PATH||'typescript'),{createHash}=require('node:crypto');
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.textContent='';this.className='';this.hidden=false;this.open=false;this.disabled=false;this.events={};this.style={};this.classList={add:(...names)=>{this.className=[this.className,...names].filter(Boolean).join(' ');}};}
 append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);}}
 replaceChildren(){this.children=[];}
 setAttribute(k,v){this.attrs[k]=String(v);}
 addEventListener(k,v){this.events[k]=v;}
 get isConnected(){return this.tag==='body'||!!this.parent?.isConnected;}
 show(){this.open=true;}showModal(){this.open=true;}
 close(){this.open=false;this.events.close?.();}
 remove(){if(this.parent){this.parent.children=this.parent.children.filter(n=>n!==this);this.parent=null;}}
 querySelectorAll(sel){const match=n=>sel[0]==='.'?n.className.split(' ').includes(sel.slice(1)):n.tag===sel;return this.children.flatMap(n=>[...(match(n)?[n]:[]),...n.querySelectorAll(sel)]);}
 querySelector(sel){return this.querySelectorAll(sel)[0]||null;}
}
const body=new Element('body'),calls=[],context={exports:{},document:{body,baseURI:'https://beta.test/',createElement:t=>new Element(t),getElementById:id=>body.children.find(e=>e.id===id)},window:{setInterval:()=>1,clearInterval:()=>{}},URL,AbortSignal,Date,Error,location:{hostname:'beta.test',protocol:'https:'},__MAKAR_CLOUD_BETA__:false};
const fixtures=[{rank:1,alias:'Verified A',country:'UA',score:92,own:false},{rank:2,alias:'Verified B',country:'UA',score:84,own:false},{rank:3,alias:'Verified C',country:'PL',score:72,own:false},{rank:4,alias:'Verified D',country:'UA',score:65,own:false},{rank:12,alias:'Verified Self',country:'UA',score:31,own:true}];
let rows=fixtures,ownRank=12,fail=false;
context.fetch=async(url,options)=>{
 const path=url.replace('/social-api','');calls.push({path,body:options.body?JSON.parse(options.body):null,auth:options.headers.Authorization});
 const payload=path==='/rankings/participation'?{ok:true}:{mode:path.includes('/pilot/')?'verified-pilot-wins':'verified-first-clears',scope:path.split('/').pop(),participation:{alias:'Verified Self',country:'UA'},rows,own_rank:ownRank,ends_at:null};
 if(fail)throw Error('test connection');
 return {ok:true,status:200,headers:{get:()=> 'application/json'},json:async()=>payload};
};
const source=fs.readFileSync('src/utils/socialAccount.ts','utf8');
vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText+'\nexports.__testToken=(value)=>{token=value;}',context);
const wait=()=>new Promise(resolve=>setTimeout(resolve,0));
const wallet={snapshot:()=>({coins:3330,lives:5,crystals:2,unlimitedUntil:0})};
const open=()=>{context.exports.openPremiumRankings(24,wallet);return body.children[0];};
const select=(d,cls)=>d.querySelectorAll('.'+cls);
const button=(d,label)=>d.querySelectorAll('button').find(b=>b.textContent===label);
const click=async(d,label)=>{const b=button(d,label);assert.ok(b,label);b.onclick();await wait();};
(async()=>{
 let d=open();assert.equal(select(d,'rating-tab').map(e=>e.textContent).join(','),'Друзья,Игроки,Команды');assert.equal(select(d,'rating43-podium-seat').length,3);assert.equal(select(d,'vacant').length,3);assert.equal(select(d,'rating-row').length,0);assert.equal(calls.length,0);assert.equal(select(d,'rating-empty')[0].querySelector('h3').textContent,'Рейтинг скоро откроется');
 await click(d,'Друзья');assert.equal(select(d,'rating43-podium-seat').length,0);assert.equal(select(d,'rating43-advanced')[0].hidden,true);
 await click(d,'Команды');assert.equal(select(d,'rating43-podium-seat').length,0);await click(d,'Игроки');assert.equal(select(d,'vacant').length,3);d.close();
 context.__MAKAR_CLOUD_BETA__=true;d=open();assert.ok(button(d,'Войти'));assert.equal(calls.length,0);d.close();
 context.exports.__testToken('fixture-auth');d=open();await wait();assert.equal(calls.at(-1).path,'/rankings/v1/global');assert.equal(calls.at(-1).auth,'Bearer fixture-auth');
 assert.equal(select(d,'rating43-podium-seat').length,3);assert.equal(select(d,'vacant').length,0);assert.equal(select(d,'rating43-medal').map(e=>e.textContent).join(','),'2,1,3');
 assert.equal(select(d,'rating43-list')[0].querySelectorAll('.rating-row').length,1);
 assert.equal(select(d,'rating43-own-result').length,1);assert.equal(select(d,'rating43-own-result')[0].querySelector('.rating-name').textContent,'Verified Self');assert.equal(select(d,'rating43-own-result')[0].querySelector('.rating-score').querySelector('strong').textContent,'31');
 await click(d,'Страна');assert.equal(calls.at(-1).path,'/rankings/v1/national');await click(d,'Неделя');assert.equal(calls.at(-1).path,'/rankings/v1/weekly');await click(d,'Тестовая лига');assert.equal(calls.at(-1).path,'/rankings/pilot/weekly');
 assert.ok(button(d,'Играть в тестовой лиге'));await click(d,'Основная игра');assert.equal(calls.at(-1).path,'/rankings/v1/weekly');
 rows=[fixtures[0]];ownRank=12;await click(d,'Обновить');assert.equal(select(d,'vacant').length,2);assert.equal(select(d,'rating43-own-result').length,0);assert.equal(select(d,'rating-status')[0].textContent,'Твоё место: 12');
 rows=[];ownRank=null;await click(d,'Обновить');assert.equal(select(d,'vacant').length,3);assert.equal(select(d,'rating43-own-result').length,0);
 fail=true;await click(d,'Обновить');assert.ok(button(d,'Повторить'));assert.equal(select(d,'vacant').length,3);fail=false;rows=fixtures;ownRank=12;await click(d,'Повторить');assert.equal(select(d,'vacant').length,0);
 const inputs=d.querySelectorAll('input');inputs[0].value='Updated';inputs[1].value='ua';await click(d,'Сохранить изменения');assert.ok(calls.some(c=>c.path==='/rankings/participation'&&c.body.alias==='Updated'&&c.body.country==='UA'));await click(d,'Скрыть меня из рейтинга');assert.ok(calls.some(c=>c.path==='/rankings/participation'&&c.body.enabled===false));d.close();
 const css=fs.readFileSync('public/golden-home-polish.css','utf8');assert.match(css,/data-active="1"[^}]+trophy\.webp/);assert.match(css,/rating43-pedestal[^{]*\{[^}]+aspect-ratio/);assert.match(css,/rating43-list[^{]*\{[^}]+flex-direction:column/);
 for(const record of JSON.parse(fs.readFileSync('scripts/rating43-assets.json','utf8'))){const b=fs.readFileSync('public/premium-rating/ui43/'+record.name);assert.equal(b.length,record.size);assert.equal(createHash('sha256').update(b).digest('hex'),record.sha);assert.equal(b.toString('ascii',8,12),'WEBP');}
 console.log('Rating 4.3: real data only, closed beta and login states, podium order, own score, partial/empty/error states, all scopes and leagues, participation actions, 9 verified assets.');
})().catch(e=>{console.error(e);process.exitCode=1;});

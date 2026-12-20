// Real transpiled team view, synthetic DOM/server test fixtures only.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require(process.env.TYPESCRIPT_PATH||'typescript'),{createHash}=require('node:crypto');
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.dataset={};this.textContent='';this.value='';this.className='';this.hidden=false;this.open=false;this.disabled=false;this.events={};this.style={};this.classList={add:(...names)=>{this.className=[this.className,...names].filter(Boolean).join(' ');}};}
 append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);}}
 replaceChildren(){this.children=[];}
 setAttribute(k,v){this.attrs[k]=String(v);}
 addEventListener(k,v){this.events[k]=v;}
 get isConnected(){return this.tag==='body'||!!this.parent?.isConnected;}
 focus(){this.focused=true;}
 show(){this.open=true;}showModal(){this.open=true;}
 close(){this.open=false;this.events.close?.();}
 remove(){if(this.parent){this.parent.children=this.parent.children.filter(n=>n!==this);this.parent=null;}}
 querySelectorAll(sel){const match=n=>sel[0]==='.'?n.className.split(' ').includes(sel.slice(1)):n.tag===sel;return this.children.flatMap(n=>[...(match(n)?[n]:[]),...n.querySelectorAll(sel)]);}
 querySelector(sel){return this.querySelectorAll(sel)[0]||null;}
}
const body=new Element('body'),calls=[],context={exports:{},document:{body,baseURI:'https://beta.test/',createElement:t=>new Element(t),getElementById:id=>body.children.find(e=>e.id===id)},window:{setInterval:()=>1,clearInterval:()=>{}},URL,AbortSignal,Date,Error,location:{hostname:'beta.test',protocol:'https:'},__MAKAR_CLOUD_BETA__:false,confirm:()=>true};
const directory=[{id:'real-team-1',name:'Verified Explorers',members:24},{id:'real-team-2',name:'Verified Ruins',members:37},{id:'real-team-full',name:'Full',members:50}];
let eligible=true,team=null,fail=false;
const members=[{id:'real-self',name:'Verified Self',level:25,role:'leader',own:true},{id:'real-friend',name:'Verified Friend',level:24,role:'member',own:false}];
context.fetch=async(url,options)=>{
 const path=url.replace('/social-api',''),data=options.body?JSON.parse(options.body):null;calls.push({path,body:data,auth:options.headers.Authorization});
 if(fail&&path==='/teams/v1/state')throw Error('test failure');
 let payload;
 if(path==='/teams/v1/state')payload={mode:'verified-teams',level:eligible?25:19,eligible,team,directory};
 else if(path==='/teams/v1/chat')payload={messages:[{id:7,name:'Verified Friend',body:'Test message',can_delete:true}]};
 else if(path==='/teams/lives/v1')payload={mode:'cloud-wallet-life-transfer-v1',wallet:{lives:4},requests:[{id:'q',name:'Verified Friend',target:5,received:1,own:false,sent:false}],donations_left:2,request_ready:true};
 else if(path==='/teams/v1/action' || path==='/teams/lives/v1/action')payload={ok:true,...(data?.action==='invite'?{code:'fixture-code'}:{})};
 else throw Error('unexpected '+path);
 return {ok:true,status:200,headers:{get:()=> 'application/json'},json:async()=>payload};
};
const source=fs.readFileSync('src/utils/socialAccount.ts','utf8');
vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText+'\nexports.__testToken=(value)=>{token=value;}',context);
const wait=()=>new Promise(resolve=>setTimeout(resolve,0));
const wallet={snapshot:()=>({coins:3330,lives:5,crystals:2,unlimitedUntil:0})};
const open=()=>{context.exports.openPremiumTeams(24,wallet);return body.children[0];};
const select=(d,cls)=>d.querySelectorAll('.'+cls);
const button=(d,label)=>d.querySelectorAll('button').find(b=>b.textContent===label);
const click=async(d,label)=>{const b=button(d,label);assert.ok(b,label);assert.equal(b.disabled,false,label+' enabled');b.onclick();await wait();};
const action=(name,path='/teams/v1/action')=>calls.filter(c=>c.path===path&&c.body?.action===name).at(-1);
(async()=>{
 let d=open();assert.equal(select(d,'team43-camp').length,1);assert.equal(select(d,'team43-directory-row').length,0);assert.equal(button(d,'Найти команду').disabled,true);assert.equal(button(d,'Создать').disabled,true);assert.equal(select(d,'team-tabs')[0].hidden,true);assert.equal(calls.length,0);assert.equal(select(d,'team43-unavailable')[0].querySelector('h3').textContent,'Команды скоро откроются');d.close();
 context.__MAKAR_CLOUD_BETA__=true;d=open();assert.ok(button(d,'Войти'));assert.equal(button(d,'Создать').disabled,true);assert.equal(calls.length,0);d.close();
 context.exports.__testToken('fixture-auth');eligible=false;d=open();await wait();assert.equal(calls.at(-1).path,'/teams/v1/state');assert.equal(calls.at(-1).auth,'Bearer fixture-auth');assert.equal(button(d,'Найти команду').disabled,true);assert.equal(select(d,'team43-directory-row').length,0);d.close();
 eligible=true;d=open();await wait();assert.equal(select(d,'team43-directory-row').length,3);assert.equal(select(d,'team43-directory-name')[0].textContent,'Verified Explorers');assert.equal(select(d,'team43-capacity')[0].textContent,'24/50');assert.equal(button(d,'Команда заполнена').disabled,true);const crest=select(d,'team43-directory-row')[0].querySelector('.team43-crest').dataset.crest;
 assert.equal(select(d,'team-tabs')[0].hidden,true);assert.equal(select(d,'team43-searchbox')[0].hidden,true);
 await click(d,'Найти команду');assert.equal(select(d,'team43-searchbox')[0].hidden,false);const search=select(d,'team43-searchbox')[0].querySelector('input');assert.equal(search.focused,true);search.value='Ruins';search.oninput();assert.equal(select(d,'team43-directory-row').length,1);assert.equal(select(d,'team43-directory-name')[0].textContent,'Verified Ruins');await click(d,'Вступить');assert.equal(action('join').body.team,'real-team-2');await wait();
 assert.equal(select(d,'team43-directory-row').length,3);await click(d,'Создать');assert.equal(select(d,'team43-createbox')[0].hidden,false);select(d,'team43-createbox')[0].querySelector('input').value='Verified New';await click(d,'Создать команду');assert.equal(action('create').body.name,'Verified New');
 select(d,'team43-invite')[0].querySelector('input').value='  code  ';await click(d,'Вступить по коду');assert.equal(action('redeem').body.code,'code');
 team={id:'real-team-1',name:'Verified Explorers',role:'leader',open:true,members};await click(d,'Обновить');assert.equal(select(d,'team43-actions')[0].hidden,true);assert.equal(select(d,'team-tabs')[0].hidden,false);assert.equal(select(d,'team43-profile-open')[0].querySelector('.team43-crest').dataset.crest,crest);assert.equal(select(d,'team43-capacity')[0].textContent,'2/50');assert.equal(select(d,'team-member').length,2);
 await click(d,'Назначить заместителем');assert.equal(action('deputy').body.player,'real-friend');await click(d,'Создать приглашение');assert.equal(action('invite').body.action,'invite');await click(d,'Закрыть свободный вход');assert.equal(action('open').body.open,false);
 await click(d,'Чат');assert.equal(select(d,'team-message').length,1);const msg=select(d,'team-field').find(x=>x.textContent==='Сообщение').querySelector('input');msg.value='hello';await click(d,'Отправить');assert.equal(action('chat').body.body,'hello');await click(d,'Удалить');assert.equal(action('delete').body.id,7);await click(d,'Попросить жизни');assert.ok(action('request','/teams/lives/v1/action'));await click(d,'Помочь');assert.equal(action('donate','/teams/lives/v1/action').body.id,'q');
 await click(d,'Соревнования');assert.equal(select(d,'team-duel').length,1);await click(d,'Награды');assert.equal(select(d,'team43-unavailable').length,1);
 await click(d,'Участники');await click(d,'Передать лидерство');assert.equal(action('transfer').body.player,'real-friend');await click(d,'Исключить');assert.equal(action('kick').body.player,'real-friend');await click(d,'Покинуть команду');assert.ok(action('leave'));
 fail=true;await click(d,'Обновить');assert.ok(button(d,'Повторить'));assert.equal(button(d,'Найти команду').disabled,true);fail=false;await click(d,'Повторить');assert.equal(select(d,'team-member').length,2);d.close();
 const css=fs.readFileSync('public/golden-home-polish.css','utf8');assert.match(css,/data-active="3"[^}]+group\.webp/);assert.match(css,/team43-camp[^{]*\{[^}]+aspect-ratio:2\.07\/1/);assert.match(css,/team43-directory-row[^{]*\{[^}]+minmax\(0,1fr\)/);
 const records=JSON.parse(fs.readFileSync('scripts/team43-assets.json','utf8'));assert.equal(records.length,10);
 for(const record of records){const b=fs.readFileSync('public/premium-team/ui43/'+record.name);assert.equal(b.length,record.size);assert.equal(createHash('sha256').update(b).digest('hex'),record.sha);assert.equal(b.toString('ascii',8,12),'WEBP');}
 console.log('Team 4.3: beta/login/eligibility gating, real directory and stable crests, search/create/join/invite, roster/roles/chat/life transfers, error recovery and ten verified assets.');
})().catch(e=>{console.error(e);process.exitCode=1;});

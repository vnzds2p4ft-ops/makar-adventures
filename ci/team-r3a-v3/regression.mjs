import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),pub=path.resolve(process.argv[2]||'public'),dir=path.join(pub,'adventure-crafted/team-r3a-v3');
const css=fs.readFileSync(path.join(dir,'team-v3.css'),'utf8'),js=fs.readFileSync(path.join(dir,'team-v3.js'),'utf8');
assert.equal(css,fs.readFileSync(path.join(here,'team-v3.css'),'utf8'));assert.equal(js,fs.readFileSync(path.join(here,'team-v3.js'),'utf8'));
for(const a of JSON.parse(fs.readFileSync(path.join(here,'assets.json'),'utf8'))){const b=fs.readFileSync(path.join(dir,a.name));assert.equal(b.length,a.bytes);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),a.sha256)}
assert(css.includes('@layer makar-team-v3')&&css.includes('team-v3-welcome')&&css.includes('team-v3-gate')&&css.includes('data-v3-composer')&&css.includes('data-v3-nav')&&css.includes('team-life-row'));
assert(!/Искатели Атлантиды|24\/30|Всем привет|Маша|2\/5|4\/5/.test(js+css),'No concept player names, teams, messages or progress should ship');
assert(!/\b(fetch|localStorage|sessionStorage|XMLHttpRequest|WebSocket)\b/.test(js),'Presentation must never request or write backend/progress state');
const html=fs.readFileSync(path.resolve('index.html'),'utf8');assert(html.includes('team-r3a-v3/team-v3.css?v=3')&&html.includes('team-r3a-v3/team-v3.js?v=3'));
class Node{
 constructor(tag,cls=''){this.tagName=tag.toUpperCase();this.className=cls;this.children=[];this.attrs={};this.dataset={};this.hidden=false;this.disabled=false;this.textContent='';this.events={};this.style={order:'',removeProperty:k=>{this.style[k]=''}};this.classList={add:k=>{if(!this.className.split(' ').includes(k))this.className+=' '+k}}}
 get isConnected(){return this.tagName==='BODY'||!!this.parentNode?.isConnected}
 get nextSibling(){if(!this.parentNode)return null;return this.parentNode.children[this.parentNode.children.indexOf(this)+1]||null}
 append(...nodes){for(const n of nodes)this.insertBefore(n,null)}
 insertBefore(n,b){assert(!b||b.parentNode===this);n.remove();n.parentNode=this;const i=b?this.children.indexOf(b):this.children.length;this.children.splice(i,0,n);return n}
 remove(){if(this.parentNode){let a=this.parentNode.children;a.splice(a.indexOf(this),1);this.parentNode=null}}
 replaceChildren(...n){[...this.children].forEach(n=>n.remove());this.append(...n)}
 setAttribute(k,v){this.attrs[k]=String(v)}
 getAttribute(k){return this.attrs[k]}
 addEventListener(k,f){this.events[k]=f}
 click(){if(!this.disabled)this.events.click?.({target:this})}
 focus(){this.focused=true}
 matches(q){return q.startsWith('.')?this.className.split(' ').includes(q.slice(1)):q.startsWith('time[')?this.tagName==='TIME'&&!!this.attrs.datetime:this.tagName.toLowerCase()===q}
 querySelectorAll(q){let parts=q.split(',');return this.children.flatMap(n=>[...(parts.some(q=>n.matches(q))?[n]:[]),...n.querySelectorAll(q)])}
 querySelector(q){return this.querySelectorAll(q)[0]||null}
 closest(q){return this.matches(q)?this:this.parentNode?.closest(q)||null}
}
const root=new Node('body'),dialog=new Node('dialog','ac-team makar-category premium-team');dialog.dataset.state='discovery';
const add=(parent,tag,cls,txt)=>{const n=new Node(tag,cls);if(txt)n.textContent=txt;parent.append(n);return n};
root.append(dialog);
const head=add(dialog,'header','team-header');add(head,'h2','team-sr','Команда');
const camp=add(dialog,'div','team43-camp'),info=add(dialog,'section','team-info'),title=add(dialog,'h3','ac-team-find-title','Найди свою команду'),actions=add(dialog,'div','team43-actions');
const find=add(actions,'button','team-button team43-search-btn','Найти'),create=add(actions,'button','team-button team43-create-btn','Создать');find.disabled=create.disabled=true;
const nav=add(dialog,'nav','team-tabs');nav.hidden=true;const members=add(nav,'button','team-tab','Участники'),chat=add(nav,'button','team-tab','Чат'),duel=add(dialog,'button','ac-team-duel-banner');duel.hidden=true;
const scroll=add(dialog,'div','ac-team-scroll'),body=add(scroll,'section','team-body'),controls=add(scroll,'div','team-controls'),refresh=add(controls,'button','team-button','Обновить');
const composer=add(dialog,'section','ac-team-composer');composer.hidden=true;
function lock(){body.replaceChildren(add(new Node('section'),'section','team-card team43-unavailable'));const n=body.children[0];add(n,'h3','','Команды скоро откроются');add(n,'p','','Нужен подтверждённый уровень.')};lock();
const observers=[];let called=0;
class MO{constructor(fn){this.fn=fn;observers.push(this)}observe(n){this.node=n}disconnect(){this.disconnected=true}}
const document={body:root,querySelector:()=>dialog,createElement:t=>new Node(t)};
vm.runInNewContext(js,{document,MutationObserver:MO});
const update=()=>observers.find(o=>o.node===dialog).fn();
assert.equal(dialog.dataset.teamV3,'true');
const welcome=dialog.querySelector('.team-v3-welcome'),gate=dialog.querySelector('.team-v3-gate');
assert(welcome&&gate);assert.equal(camp.parentNode,welcome);assert.equal(title.parentNode,welcome);assert.equal(actions.parentNode,gate);assert.equal(body.parentNode,gate);assert(find.disabled&&create.disabled);
refresh.addEventListener('click',()=>{called++;lock()});refresh.click();update();update();assert.equal(called,1);assert.equal(dialog.querySelectorAll('.team-v3-gate').length,1);assert.equal(actions.parentNode,gate);
assert.equal(find.disabled,true);
assert.equal(dialog.querySelectorAll('.team-v3-message-btn').length,0);
assert.equal(dialog.querySelectorAll('.team-v3-info-btn').length,0);
// Synthetic fixture tests the currently dormant joined DOM shape; not production team data.
dialog.dataset.state='joined';nav.hidden=false;actions.hidden=true;camp.hidden=title.hidden=true;info.hidden=false;composer.hidden=false;
chat.setAttribute('aria-pressed','false');let tabClicks=0;chat.addEventListener('click',()=>{tabClicks++;chat.setAttribute('aria-pressed','true')});
body.replaceChildren();const lives=add(body,'div','ac-team-lives'),messages=add(body,'div','ac-team-chat');const row=add(lives,'div','team-life-row'),msg=add(messages,'div','team-message');row.dataset.timestamp='200';msg.dataset.timestamp='100';
const help=add(row,'button','team-button','Помочь');let helpCalls=0;help.addEventListener('click',()=>helpCalls++);
const reqSlot=add(composer,'div','ac-team-request-slot'),req=add(reqSlot,'button','team-button ac-team-request','Запросить жизни'),field=add(composer,'div','team-field'),input=add(field,'input',''),send=add(composer,'button','team-button ac-team-send','Отправить');
let sent=0;send.addEventListener('click',()=>sent++);
update();update();assert.equal(tabClicks,1);assert.equal(dialog.querySelector('.team-v3-gate'),null);assert(welcome.hidden);assert.equal(body.parentNode,scroll);assert.equal(actions.parentNode,scroll);assert.equal(dialog.dataset.v3Nav,'closed');assert.equal(msg.style.order,'1');assert.equal(row.style.order,'2');assert.equal(row.parentNode,lives);help.click();assert.equal(helpCalls,1);
const infoBtn=dialog.querySelector('.team-v3-info-btn');assert(infoBtn);infoBtn.click();assert.equal(dialog.dataset.v3Nav,'open');infoBtn.click();assert.equal(dialog.dataset.v3Nav,'closed');
const messageBtn=dialog.querySelector('.team-v3-message-btn');assert.equal(composer.dataset.v3Composer,'closed');messageBtn.click();assert.equal(composer.dataset.v3Composer,'open');assert(input.focused);send.click();assert.equal(sent,1);assert.equal(req.parentNode,reqSlot);assert.equal(dialog.querySelectorAll('.team-v3-message-btn').length,1);
dialog.events.close();assert(observers.find(o=>o.node===dialog).disconnected);
console.log('Team V3 PASS — exact seven V3 button textures; access lock and native refresh preserved; synthetic joined fixture keeps real controls, sorted real timestamps, disclosure and send; no fabricated player or network data.');

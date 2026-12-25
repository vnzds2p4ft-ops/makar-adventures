import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const dir='public/adventure-crafted/';
const css=fs.readFileSync(dir+'sapphire-refinement.css','utf8');
const script=fs.readFileSync(dir+'sapphire-refinement.js','utf8');
const helper=fs.readFileSync('src/popups/SapphireSettingsPanel.ts','utf8');
const html=fs.readFileSync('index.html','utf8');
// The build formats generated TypeScript before executing regressions.
const compactHelper=helper.replace(/\s+/g,'').replace(/"/g,"'");
assert(html.indexOf('sapphire-modals.css?v=8')>=0);
assert(html.indexOf('sapphire-refinement.css?v=1')>html.indexOf('sapphire-modals.css?v=8'));
assert(html.includes('sapphire-refinement.js?v=1'));
assert(css.includes('dialog.sapphire-settings[aria-label="Настройки"]')&&css.includes('height:fit-content!important'));
assert(css.includes('.sm-action:only-child')&&css.includes('grid-template-columns:repeat(2,minmax(0,1fr))'));
assert(compactHelper.includes("make('div','sm-volume-group')")&&compactHelper.includes('volumeGroup.append(wrapper)'));
assert(compactHelper.includes('volume.set(Number(range.value)/100)')&&compactHelper.includes('options.test.open')&&compactHelper.includes('options.close'));
for(const name of ['icons/team.webp','icons/settings.webp','scenes/atlantis-landscape.webp','actions/sapphire-lock.webp'])assert(css.includes(name));
assert(!css.includes('#makar-premium-rankings')&&!css.includes('dialog.ac-activity'));
// Adapter must only style the actual locked-team notice and must preserve content.
function card(title){
 const head={textContent:title},attrs=new Set();
 return {head,attrs,querySelector:s=>s==='h3'?head:null,hasAttribute:k=>attrs.has(k),setAttribute:k=>attrs.add(k),removeAttribute:k=>attrs.delete(k)};
}
let locked=card('Команды с 20-го уровня'),other=card('Моя команда');
const team={querySelectorAll:()=>[locked,other]};
const callbacks=[];
class Observer{constructor(fn){this.fn=fn;}observe(){callbacks.push(this.fn);}}
const document={body:{},querySelector:()=>team};
vm.runInNewContext(script,{document,MutationObserver:Observer,WeakSet});
assert(locked.attrs.has('data-sapphire-team-lock'));assert(!other.attrs.size);
assert.equal(locked.head.textContent,'Команды с 20-го уровня');
locked.head.textContent='Команда открыта';callbacks[0]();assert(!locked.attrs.size);
other.head.textContent='Команды с 20-го уровня';callbacks[0]();assert(other.attrs.has('data-sapphire-team-lock'));
console.log('Sapphire refinement regression: scoped styles, compact settings wiring and real lock-state presentation passed.');

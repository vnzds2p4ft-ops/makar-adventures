import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as nodeModule from 'node:module';
const css=fs.readFileSync('public/adventure-crafted/sapphire-modals.css','utf8');
const popup=fs.readFileSync('src/popups/SettingsPopup.ts','utf8');
const helper=fs.readFileSync('src/popups/SapphireSettingsPanel.ts','utf8');
const html=fs.readFileSync('index.html','utf8');
assert(css.includes('aria-label="Задания"')&&css.includes('aria-label="События"'));
assert(css.includes('::backdrop{background:rgba(12,29,43,.50)')&&css.includes('max-height:76dvh')&&css.includes('margin:auto!important'));
assert(html.includes('sapphire-modals.css?v=8'));
for(const method of ['getMasterVolume','setMasterVolume','getBgmVolume','setBgmVolume','getSfxVolume','setSfxVolume','showPlaytestPicker','hapticsAvailable','setHaptics','setExtraCues','dismissPopup'])assert(popup.includes(method));
assert(popup.includes('this.window.visible = false')&&popup.includes('await this.window.show()')&&popup.includes('await this.window.hide()')&&popup.includes('dialog.remove()'));
// Test the real dialog helper with minimal DOM; keep official values behind callbacks.
const js=nodeModule.stripTypeScriptTypes?nodeModule.stripTypeScriptTypes(helper):(await import('typescript')).default.transpileModule(helper,{compilerOptions:{module:99,target:9}}).outputText;
const {openSapphireSettings}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
class E{
 constructor(tag){this.tag=tag;this.children=[];this.events={};this.attrs={};this.style={setProperty:(k,v)=>this.style[k]=v};this.isConnected=false;}
 append(...nodes){for(const n of nodes){n.isConnected=true;this.children.push(n)}}
 setAttribute(k,v){this.attrs[k]=v}
 addEventListener(k,f){this.events[k]=f}
 showModal(){this.open=true}
 focus(){}
 remove(){this.isConnected=false}
}
globalThis.HTMLElement=E;
globalThis.document={createElement:tag=>new E(tag),activeElement:new E('button'),body:new E('body')};
let value=.45,on=false,close=0,test=0;
const modal=openSapphireSettings({volumes:[{label:'Музыка',get:()=>value,set:v=>value=v}],toggles:[{label:'Эффекты',get:()=>on,toggle:()=>on=!on,available:()=>true},{label:'Вибрация',get:()=>false,toggle:()=>assert.fail('disabled toggle'),available:()=>false}],close:()=>close++,test:{label:'Тест',open:()=>test++}});
const all=e=>[e,...e.children.flatMap(all)],nodes=all(modal),range=nodes.find(e=>e.tag==='input'),toggles=nodes.filter(e=>e.attrs.role==='switch');
assert.equal(modal.open,true);assert.equal(range.value,'45');range.value='72';range.events.input();assert.equal(value,.72);assert.equal(range.style['--sm-value'],'72%');
assert.equal(toggles[0].attrs['aria-checked'],'false');toggles[0].events.click();assert.equal(on,true);assert.equal(toggles[0].attrs['aria-checked'],'true');
assert.equal(toggles[1].disabled,true);toggles[1].events.click();assert.equal(on,true);
nodes.find(e=>e.textContent==='Тест').events.click();assert.equal(test,1);
nodes.find(e=>e.textContent==='Готово').events.click();assert.equal(close,1);
modal.events.cancel({preventDefault(){}});assert.equal(close,2);
delete globalThis.document;delete globalThis.HTMLElement;assert.equal(openSapphireSettings({}),null);
console.log('Sapphire modal regression: original settings callbacks, native dismiss, disabled haptics, QA and scoped backdrop passed.');

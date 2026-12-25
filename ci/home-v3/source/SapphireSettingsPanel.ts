/** Settings display only; audio values and gameplay preferences remain owned by SettingsPopup. */
type Volume = {label:string;get:()=>number;set:(value:number)=>void};
type Toggle = {label:string;get:()=>boolean;toggle:()=>void;available:()=>boolean};
type Options = {volumes:Volume[];toggles:Toggle[];close:()=>void;test?:{label:string;open:()=>void}};
export function openSapphireSettings(options:Options):HTMLDialogElement|null {
    if(typeof document==='undefined')return null;
    const dialog=document.createElement('dialog');
    if(typeof dialog.showModal!=='function')return null;
    dialog.className='sapphire-settings';
    dialog.setAttribute('aria-label','Настройки');
    dialog.setAttribute('aria-modal','true');
    const previous=document.activeElement;
    const make=<K extends keyof HTMLElementTagNameMap>(tag:K,css:string,text?:string):HTMLElementTagNameMap[K]=>{
        const e=document.createElement(tag);e.className=css;if(text!==undefined)e.textContent=text;return e;
    };
    const button=(css:string,text:string,action:()=>void)=>{
        const e=make('button',css,text);e.type='button';e.addEventListener('click',action);return e;
    };
    const header=make('header','sm-header');
    const close=button('sm-close','×',options.close);close.setAttribute('aria-label','Закрыть настройки');
    header.append(make('h1','','Настройки'),close);dialog.append(header);
    const content=make('section','sm-content');dialog.append(content);
    const volumeGroup=make('div','sm-volume-group');content.append(volumeGroup);
    options.volumes.forEach((volume,index)=>{
        const wrapper=make('div','sm-slider'),label=make('label','',volume.label),out=make('output','');
        const range=make('input','');range.type='range';range.min='0';range.max='100';range.step='1';range.id='sm-volume-'+index;label.htmlFor=range.id;out.setAttribute('for',range.id);
        range.value=String(Math.round(Math.max(0,Math.min(1,volume.get()))*100));
        const paint=()=>{out.textContent=range.value+'%';range.style.setProperty('--sm-value',range.value+'%');};
        paint();range.addEventListener('input',()=>{volume.set(Number(range.value)/100);paint();});
        label.append(out);wrapper.append(label,range);volumeGroup.append(wrapper);
    });
    const switches=make('div','sm-switches');
    options.toggles.forEach(toggle=>{
        const wrapper=make('div','sm-toggle-wrap'),state=make('span','sm-state');
        const control=button('sm-switch','',()=>{if(toggle.available()){toggle.toggle();refresh();}});
        control.setAttribute('role','switch');control.setAttribute('aria-label',toggle.label);
        function refresh(){const available=toggle.available(),on=available&&toggle.get();control.disabled=!available;control.setAttribute('aria-checked',String(on));state.textContent=!available?'Недоступно':on?'Вкл.':'Выкл.';}
        refresh();wrapper.append(make('span','',toggle.label),control,state);switches.append(wrapper);
    });content.append(switches);
    const actions=make('div','sm-actions');
    if(options.test)actions.append(button('sm-action secondary',options.test.label,options.test.open));
    actions.append(button('sm-action','Готово',options.close));content.append(actions);
    dialog.addEventListener('cancel',e=>{e.preventDefault();options.close();});
    dialog.addEventListener('close',()=>{if(dialog.isConnected)options.close();if(previous instanceof HTMLElement&&previous.isConnected)previous.focus();});
    document.body.append(dialog);
    try{dialog.showModal();close.focus({preventScroll:true});return dialog;}catch{dialog.remove();return null;}
}
